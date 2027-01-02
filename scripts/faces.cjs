/* Takes the pictures of people there are in the game, on their new bodies (assets/icons/new/*.png), in the game itself: every form's for
   its card, and the head of everybody in the city and everybody hunted. They're what's shown while the new look's on; the old ones
   (cutouts.cjs, heads.cjs) are for when it's off. Build the web version, serve it, and run
     node scripts/faces.cjs http://localhost:8766            (all of them)
     node scripts/faces.cjs http://localhost:8766 warchief,snowchief,pit,temper     (or only these)
   Whoever hasn't a new body yet is left as they were, and says so: run it again with their names once they have. It writes down what
   there is in src/ui/newfaces.ts, so there's nothing else to do. (RAW=folder: the pictures as they were taken are kept there, and
   `again` for the address does those over.) */
/* global Buffer, __dirname, __runtime, __scene, __renderer, go, shoot */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const [, , url, some] = process.argv;
const only = some?.split(',');
const asked = (i) => !only || only.includes(i);
const read = (f) => fs.readFileSync(`${__dirname}/../src/engine/${f}.ts`, 'utf8');
const outfits = read('outfits');
const OUT = `${__dirname}/../assets/icons/new`;
const RAW = process.env.RAW;
/** How big they're taken, and how big they're kept: as many dots as the largest they're shown has on a phone. */
const BIG = 384;
const SIZE = 176;
/** (The last of the forms has a page to itself, on the King's Stair.) */
const LARGE = { kingsfear: 352, kingsfear_her: 352 };

const forms = [...outfits.matchAll(/^ {2}(\w+): o\(\{ id:/gm)].map((m) => m[1]);
/** These go by whether it's a man or a woman that's being tried: what you are in no clothes but your own, and whatever's cut for both (see world/twin.ts). */
const world = (f) => fs.readFileSync(`${__dirname}/../src/world/${f}.ts`, 'utf8');
const both = new Set([...world('twin').matchAll(/FOR_(?:HER|HIM) = \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1])));
const EITHER = ['wizard', 'starself', 'kingsfear', ...[.../MADE_OF[^=]+= \{([^}]+)\}/.exec(world('scene'))[1].matchAll(/(\w+): '(\w+)'/g)].filter((m) => both.has(m[2])).map((m) => m[1])];
const color = (i) => new RegExp(`id: '${i}'.*?color: '(#\\w+)'`).exec(outfits)?.[1] ?? null;
const hat = (i) => new RegExp(`id: '${i}'.*?hat: '(\\w+)'`).exec(outfits)?.[1] ?? 'own';
/** Where everybody is: which place, and which of its keepers. */
const PLACES = [
  [{ kind: 'hub', asking: true }, { venn: 'contracts', orla: 'staffs', bim: 'robes', rook: 'rook', reed: 'reed', hob: 'hob' }],
  [{ kind: 'pets' }, { tuck: 'tuck' }],
  [{ kind: 'tower' }, { rime: 'rime' }],
  ...['fire', 'frost', 'storm', 'earth', 'wind', 'shadow', 'light', 'arcane'].map((e) => [{ kind: 'school', school: e }, { [e]: 'teacher' }]),
];
/** ...and everybody hunted, by the contract. */
const cards = read('questcards');
const heads = [.../HEADS = new Set\(\[([^\]]+)\]/.exec(cards)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
/** (Their shoulders are as high as their chins.) */
const STOOPS = ['pit', 'coldcinder'];
const hunted = heads.filter((h) => !PLACES.some(([, who]) => h in who));

/** A card's: nothing behind it, a little stronger, and a dark line round it. */
async function card(raw, size) {
  const art = await sharp(raw).resize(size, size).modulate({ brightness: 1.03, saturation: 1.05 }).png().toBuffer();
  const k = size / 168;
  const edge = await sharp(art).extractChannel(3).blur(2.4 * k).linear(7, -330).raw().toBuffer();
  const line = await sharp({ create: { width: size, height: size, channels: 3, background: '#1a0f12' } }).joinChannel(edge, { raw: { width: size, height: size, channels: 1 } }).png().toBuffer();
  return sharp(line).composite([{ input: art }]);
}
/** A head's: in a gold ring, on blue, or on red if it's somebody hunted. */
async function badge(raw, size, red) {
  const svg = (s) => Buffer.from(`<svg width="${size}" height="${size}" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#a5681f"/></linearGradient><radialGradient id="b" cx=".5" cy=".38" r=".62"><stop offset="0" stop-color="${red ? '#c4564d' : '#5f86dc'}"/><stop offset="1" stop-color="${red ? '#8d2724' : '#32529f'}"/></radialGradient></defs>${s}</svg>`);
  return sharp(svg('<circle cx="64" cy="64" r="61" fill="url(#b)"/>'))
    .composite([
      { input: await (await card(raw, size)).png().toBuffer() },
      { input: svg('<circle cx="64" cy="64" r="59" fill="none" stroke="#1d1238" stroke-width="10"/><circle cx="64" cy="64" r="59" fill="none" stroke="url(#g)" stroke-width="6"/>') },
      { input: svg('<circle cx="64" cy="64" r="61" fill="#fff"/>'), blend: 'dest-in' },
    ]);
}
async function keep(kind, name, raw) {
  const pic = kind === 'cut' ? await card(raw, LARGE[name] ?? SIZE) : await badge(raw, SIZE, hunted.includes(name));
  await pic.png({ palette: true, colours: 128, effort: 10 }).toFile(`${OUT}/${kind}_${name}.png`);
  console.log('ok', kind, name);
}
/** What there is, for ui/Icon.tsx. */
function list() {
  const all = fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).sort();
  fs.writeFileSync(
    `${__dirname}/../src/ui/newfaces.ts`,
    `/* (Written by scripts/faces.cjs: whoever there's a picture of on their new body, by the name of their old one.) */
import type { ImageSourcePropType } from 'react-native';

export const NEW_FACES: Record<string, ImageSourcePropType> = {
${all.map((f) => `  ${f.slice(0, -4)}: require('../../assets/icons/new/${f}'),`).join('\n')}
};
`,
  );
  const bytes = all.reduce((n, f) => n + fs.statSync(`${OUT}/${f}`).size, 0);
  console.log(`${all.length} pictures, ${Math.round(bytes / 1024)} KB in all`);
}

/** Into the game, somewhere, held still. */
async function open(b, look, mode, save) {
  const p = await (await b.newContext({ viewport: { width: 420, height: 300 }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(150000);
  p.on('pageerror', (e) => !/play\(\)/.test(e.message) && console.log('ERR', e.message.slice(0, 200)));
  await p.addInitScript(([m, l, s]) => {
    globalThis.__LEGENDSTALE_TEST__ = true;
    globalThis.__MODE = m;
    localStorage.setItem('legendstale.newlook', l);
    if (s) localStorage.setItem('legendstale.save', s);
  }, [mode, look, save]);
  await p.goto(url);
  if (!save) {
    await p.waitForSelector('input');
    await p.fill('input', 'Aria');
    await p.click('text=School of Embers');
    await p.click('text=Begin');
    await p.waitForFunction(() => !!localStorage.getItem('legendstale.save'));
    save = await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('legendstale.save'));
      Object.assign(s.hero, { licensed: true, level: 61, renown: 40000, quests: { 'pet-wind': 1 } });
      return JSON.stringify(s);
    });
    await p.context().close();
    return save;
  }
  await p.waitForSelector('text=Continue');
  for (let k = 0; k < 40 && !(await p.evaluate(() => !!globalThis.__runtime)); k++) {
    await p.click('text=Continue', { force: true }).catch(() => {});
    await p.waitForTimeout(1500);
  }
  await p.waitForFunction(() => globalThis.__runtime && globalThis.__scene && !/TIP|Raising|Readying/.test(document.body.innerText));
  // (Hardly any of it's shown: it's only the pictures that are wanted, and it's a great deal quicker.)
  await p.setViewportSize({ width: 160, height: 120 });
  await p.evaluate((n) => {
    const r = __runtime, s = __scene, frame = r.frame.bind(r), up = s.update.bind(s), draw = s.render.bind(s);
    r.frame = s.update = () => {};
    globalThis.go = (k) => { for (; k > 0; k--) { r.sim.player.hp = 9e5; frame(1 / 30); up(r.sim, r.input, r.aim, 1 / 30, null); } };
    /** Somebody's picture, stood still with their chin up (nothing, if they're not on a new body). */
    globalThis.shoot = (body, round, above) => {
      if (!body?.ch) return 'not there';
      if (!body.ch.acted) return 'no new body yet';
      body.ch.release?.();
      // (Long hair goes back to how it was cut first, as it does on somebody too far off to see: it may have been blown about. See locks.ts.)
      // (...and with their chin up: people look at their feet now and then. Whoever's always bowed is taken so, in the end.)
      const head = body.root.getObjectByName('head');
      const down = () => { body.root.updateMatrixWorld(true); const m = head.matrixWorld.elements; return -m[9] / Math.hypot(m[8], m[9], m[10]); };
      for (let k = 0; k < 60 || (k < 500 && down() > 0.06 + k * 0.0006); k++) { body.ch.far = !k; body.ch.locomote(0, false); body.ch.update(1 / 30); }
      const shown = body.root.visible;
      body.root.visible = true;
      draw(__renderer);
      const it = s.sit(__renderer, { size: n, round, above }, body);
      let at;
      do at = it.next(); while (!at.done);
      body.root.visible = shown;
      let str = '';
      for (let y = n - 1; y >= 0; y--) str += String.fromCharCode(...at.value.subarray(y * n * 4, (y + 1) * n * 4));
      return { px: btoa(str) };
    };
  }, BIG);
  return p;
}
async function took(kind, name, got) {
  if (typeof got === 'string') return console.log('--', kind, name, got);
  const raw = await sharp(Buffer.from(got.px, 'base64'), { raw: { width: BIG, height: BIG, channels: 4 } }).png().toBuffer();
  if (RAW) fs.writeFileSync(`${RAW}/${kind}_${name}.png`, raw);
  await keep(kind, name, raw);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (url === 'again') {
    for (const f of fs.readdirSync(RAW)) {
      const [, kind, name] = /^(cut|head)_(\w+)\.png$/.exec(f) ?? [];
      if (kind && asked(name)) await keep(kind, name, fs.readFileSync(path.join(RAW, f)));
    }
    return list();
  }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const save = await open(b, 'him', { kind: 'hub' });
  for (const look of ['him', 'her']) {
    const mine = forms.filter((i) => (look === 'him' ? asked(i) : EITHER.includes(i) && (asked(i) || asked(`${i}_her`))));
    if (!mine.length) continue;
    const p = await open(b, look, { kind: 'hub' }, save);
    for (const id of mine) {
      const wore = await p.evaluate(([outfit, robe, headwear]) => {
        const r = __runtime, look = { ...r.look, robe, weapon: 'wand', enchant: undefined, flies: undefined, appearance: { ...r.look.appearance, outfit, headwear, weapon: false, hat: true, cape: true } };
        __scene.hero.old = true;
        r.setLook(look);
      }, [id, color(id), hat(id)]).then(() => p.waitForFunction(() => !__scene.hero.old && __scene.hero.ch, null, { timeout: 120000 })).catch(() => null);
      if (!wore) { console.log('-- cut', id, 'never came'); continue; }
      await took('cut', look === 'him' ? id : `${id}_her`, await p.evaluate(() => { go(50); return shoot(__scene.hero); }));
    }
    await p.context().close();
  }
  for (const [mode, who] of PLACES) {
    const mine = Object.entries(who).filter(([name]) => asked(name));
    if (!mine.length) continue;
    try {
      const p = await open(b, 'him', mode, save);
      for (const [name, at] of mine) await took('head', name, await p.evaluate((station) => { go(5); return shoot(__scene.keepers.find((k) => k.station === station)?.body, true); }, at));
      await p.context().close();
    } catch (e) {
      console.log('-- head', Object.keys(who).join(), e.message.slice(0, 160));
    }
  }
  for (const id of hunted.filter(asked)) {
    try {
      const p = await open(b, 'him', { kind: 'battle', contract: id, seed: 3 }, save);
      await took('head', id, await p.evaluate((above) => {
        // (Straight to wherever they are, with everybody else sent home.)
        for (let n = 0; n < 60; n++) {
          const { sim } = __runtime, { hunt } = sim.battle, me = sim.player, it = hunt.who && __scene.units.get(hunt.who.uid);
          if (it) return shoot(it.body, true, above);
          me.travel = null;
          sim.units = sim.units.filter((u) => u.team === 0);
          Object.assign(me, { x: hunt.lair.x + 9, z: hunt.lair.z + 9 });
          go(12);
        }
        return 'never came';
      }, STOOPS.includes(id) ? 0.17 : undefined));
      await p.context().close();
    } catch (e) {
      console.log('-- head', id, e.message.slice(0, 160));
    }
  }
  await b.close();
  list();
})();
