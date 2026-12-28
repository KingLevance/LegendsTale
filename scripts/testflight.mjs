/* What the TestFlight workflow (.github/workflows/testflight.yml) needs besides EAS CLI. Nothing here changes anything at
   Apple: it only looks.

     node scripts/testflight.mjs key <file>   Writes the App Store Connect key from ASC_KEY_P8 to a file, mending the line
                                              breaks a phone's copy and paste can lose.
     node scripts/testflight.mjs look         Says what Apple has for this app: its bundle id, its app record.
     node scripts/testflight.mjs ready        The same, but fails without an app record; then fills in eas.json, on the
                                              runner only, with the record's id and where the key is.
     node scripts/testflight.mjs expo         Says what the Expo account has saved to sign and send this app with (EXPO_TOKEN).
     node scripts/testflight.mjs sendable     The same, but fails if that isn't all of it; then fills in eas.json, on the
                                              runner only, with the app record's id.
     ... | node scripts/testflight.mjs tidy   Passes a command's output on without names, emails, teams or certificates.

   This repository is public, and so are its workflow logs: EAS CLI prints the Apple team's name (a person's own name, on
   an individual membership) and testers' emails, so everything it says goes through `tidy`. */
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const { ASC_KEY_P8 = '', ASC_KEY_ID = '', ASC_ISSUER_ID = '', EXPO_ASC_API_KEY_PATH = '' } = process.env;
const { owner, slug, ios } = JSON.parse(readFileSync('app.json', 'utf8')).expo;
const bundleId = ios.bundleIdentifier;

function fail(message) {
  console.log(`::error::${message}`);
  process.exit(1);
}

function writeKey(file) {
  const body = ASC_KEY_P8.replace(/-----[^-]*-----/g, '').replace(/\s+/g, '');
  const pem = `-----BEGIN PRIVATE KEY-----\n${(body.match(/.{1,64}/g) ?? []).join('\n')}\n-----END PRIVATE KEY-----\n`;
  try {
    createPrivateKey(pem);
  } catch {
    fail('ASC_KEY_P8 is not a whole key: it should be everything in the .p8 file, from BEGIN to END.');
  }
  writeFileSync(file, pem, { mode: 0o600 });
}

async function apple(path) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = `${part({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' })}.${part({ iss: ASC_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  const signed = sign('sha256', Buffer.from(head), { key: readFileSync(EXPO_ASC_API_KEY_PATH), dsaEncoding: 'ieee-p1363' });
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${head}.${signed.toString('base64url')}` },
  });
  if (res.status === 401) fail('Apple refused the key: check ASC_KEY_ID and ASC_ISSUER_ID, and that the key is a team key that has not been revoked.');
  if (!res.ok) fail(`Apple answered ${res.status} for ${path.split('?')[0]}: the key needs the Admin role, and the latest agreements signed.`);
  return (await res.json()).data;
}

/** Has GitHub star out, in everything this run prints from here on, the names and emails on the Apple account. */
async function hidePeople() {
  const people = await apple('users?limit=200');
  const certs = await apple('certificates?limit=200');
  const words = [
    ...people.flatMap(({ attributes: a }) => [`${a.firstName} ${a.lastName}`, a.firstName, a.lastName, a.username, a.email]),
    ...certs.flatMap(({ attributes: a }) => [a.displayName, a.name, a.serialNumber]),
  ];
  for (const word of new Set(words)) if (word && word.length > 2) console.log(`::add-mask::${word}`);
  return certs;
}

async function look(needed) {
  const certs = await hidePeople();
  // (Apple's filters can also find ids that only begin the same way.)
  const registered = (await apple(`bundleIds?filter[identifier]=${bundleId}&limit=200`)).some((b) => b.attributes.identifier === bundleId);
  const app = (await apple(`apps?filter[bundleId]=${bundleId}&limit=200`)).find((a) => a.attributes.bundleId === bundleId);
  const dist = certs.filter((c) => /^(IOS_)?DISTRIBUTION$/.test(c.attributes.certificateType) && new Date(c.attributes.expirationDate) > new Date());
  console.log('The key works.');
  console.log(`Distribution certificates in date at Apple: ${dist.length}`);
  console.log(`Bundle id ${bundleId}: ${registered ? 'registered' : 'NOT registered yet (the "signing" step does it)'}`);
  console.log(`App record in App Store Connect: ${app ? 'there' : 'NOT there yet (made by hand: Apps, +, New App)'}`);
  if (!needed) return;
  if (!app) fail(`App Store Connect has no app for ${bundleId}. Make it first; nothing has been built.`);
  const eas = JSON.parse(readFileSync('eas.json', 'utf8'));
  eas.submit.production.ios = { ascAppId: app.id, ascApiKeyPath: EXPO_ASC_API_KEY_PATH, ascApiKeyId: ASC_KEY_ID, ascApiKeyIssuerId: ASC_ISSUER_ID };
  writeFileSync('eas.json', JSON.stringify(eas, null, 2) + '\n');
}

async function expo(query, variables, orElse = (message) => fail(`Expo answered: ${message}`)) {
  const res = await fetch('https://api.expo.dev/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.EXPO_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const { data, errors } = await res.json();
  if (errors?.length) return orElse(errors.map((e) => e.message).join('; '));
  return data;
}

/** What's saved on Expo's servers: how many there are of each, and whether they'd do. (Never whose, nor which.) */
async function saved(needed) {
  const { account } = await expo(
    `query ($name: String!) { account { byName(accountName: $name) {
      appleDistributionCertificatesPaginated(first: 50) { edges { node { validityNotAfter appleTeam { id } } } }
      appStoreConnectApiKeysPaginated(first: 50) { edges { node { id issuerIdentifier roles appleTeam { id } } } } } } }`,
    { name: owner },
  );
  const certs = account.byName.appleDistributionCertificatesPaginated.edges.map((e) => e.node).filter((c) => new Date(c.validityNotAfter) > new Date());
  const keys = account.byName.appStoreConnectApiKeysPaginated.edges.map((e) => e.node);
  console.log(`Distribution certificates in date on the Expo account: ${certs.length}`);
  console.log(`App Store Connect keys on the Expo account: ${keys.length}`);
  keys.forEach((k, i) => console.log(`  key ${i + 1}: ${k.issuerIdentifier ? 'a team key' : 'an individual key (sends only, cannot sign)'}, roles ${k.roles?.join(' ') || 'not said'}, ${certs.some((c) => c.appleTeam?.id && c.appleTeam.id === k.appleTeam?.id) ? 'same team as a certificate' : 'no certificate of its team'}`));
  const asked = await expo(
    `query ($name: String!, $id: String!) { account { byName(accountName: $name) { appStoreConnectApiKeysPaginated(first: 50) { edges { node { remoteAppStoreConnectApps(bundleIdentifier: $id) { bundleIdentifier ascAppIdentifier } } } } } } }`,
    { name: owner, id: bundleId },
    () => null,
  );
  const at = asked?.account.byName.appStoreConnectApiKeysPaginated.edges.flatMap((e) => e.node.remoteAppStoreConnectApps).filter((a) => a.bundleIdentifier === bundleId);
  console.log(`App record in App Store Connect, asked with those keys: ${at ? (at.length ? 'there' : 'not found') : 'Apple refused a key'}`);
  const { app } = await expo(
    `query ($name: String!) { app { byFullName(fullName: $name) { iosAppCredentials { appleAppIdentifier { bundleIdentifier } appStoreConnectApiKeyForSubmissions { id }
      iosAppBuildCredentialsList { iosDistributionType provisioningProfile { id } } } } } }`,
    { name: `@${owner}/${slug}` },
  );
  const mine = app.byFullName.iosAppCredentials.find((c) => c.appleAppIdentifier.bundleIdentifier === bundleId);
  const signed = !!mine?.iosAppBuildCredentialsList.some((b) => b.iosDistributionType === 'APP_STORE' && b.provisioningProfile);
  console.log(`Signing saved for ${bundleId}: ${signed ? 'yes' : 'no'}`);
  console.log(`A key given to ${bundleId}: ${mine?.appStoreConnectApiKeyForSubmissions ? 'yes' : 'no'}`);
  if (!needed) return;
  if (!signed || !mine.appStoreConnectApiKeyForSubmissions || !at?.length) fail('Expo has not got all it needs to send this app. Nothing has been built.');
  const eas = JSON.parse(readFileSync('eas.json', 'utf8'));
  eas.submit.production.ios = { ascAppId: at[0].ascAppIdentifier };
  writeFileSync('eas.json', JSON.stringify(eas, null, 2) + '\n');
}

async function tidy() {
  let last = '';
  for await (const raw of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    for (const piece of raw.split('\r')) {
      // eslint-disable-next-line no-control-regex
      let line = piece.replace(/\u001b\[[0-9;?]*[A-Za-z]/g, '').replace(/\u0007/g, '').trimEnd();
      // (The Expo account's own name has "team" in it, and is in every link.)
      if (/\bteam\b|serial|developer portal|access enabled for|\bname:|cert id/i.test(line.replaceAll(owner, ''))) line = '(a line about the Apple account, left out)';
      line = line.replace(/[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}/gi, '(email)');
      if (!line || line === last) continue;
      last = line;
      console.log(line);
    }
  }
}

const [what, file] = process.argv.slice(2);
if (what === 'key' && file) writeKey(file);
else if (what === 'look') await look(false);
else if (what === 'ready') await look(true);
else if (what === 'expo') await saved(false);
else if (what === 'sendable') await saved(true);
else if (what === 'tidy') await tidy();
else fail('Say what to do: key <file>, look, ready, expo, sendable or tidy.');
