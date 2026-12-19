/* Draws the game's icons (spells, controls, outfits, shops) as SVG and saves each as a PNG in assets/icons.
   Run with: node scripts/make-icons.cjs   (needs Playwright's Chromium; the PNGs are checked in, so only to change them). */
const { chromium } = require('playwright');
const path = require('path');

const BG = {
  fire: ['#ffb056', '#e2441c', '#6e1408'],
  frost: ['#a8ecff', '#2f8fdc', '#0d2f66'],
  storm: ['#e2c8ff', '#8a52e8', '#2c1466'],
  arcane: ['#fff0a8', '#e0a02c', '#6a3c08'],
  life: ['#b8ffc0', '#32b85a', '#0c5228'],
  steel: ['#9aa0e8', '#4a45a8', '#17133c'],
  royal: ['#ffd9f4', '#b04ad8', '#3a0f66'],
  bone: ['#d8e0d0', '#6a8a78', '#1c2c2a'],
  dark: ['#8a80a8', '#3a3058', '#0e0a1c'],
  earth: ['#ffe0a0', '#c07a2a', '#4a2a0a'],
  wind: ['#c8ffe8', '#2fb88a', '#0a4a3a'],
  shadow: ['#e8b0ff', '#8a2ac8', '#2a0a4a'],
  light: ['#fff8d8', '#e8b040', '#7a4a08'],
};

const FLAME = 'M50 12 C58 28 76 38 74 60 C73 76 61 88 50 88 C39 88 27 76 26 60 C25 47 35 42 37 29 C44 35 46 40 46 47 C52 38 53 25 50 12 Z';
const BOLT = 'M58 8 L26 54 L45 54 L38 92 L74 42 L54 42 Z';
const flake = () => {
  let s = '';
  for (let i = 0; i < 6; i++) s += `<g transform="rotate(${i * 60} 50 50)"><path d="M50 50 V12 M50 24 l-9 -9 M50 24 l9 -9 M50 36 l-7 -7 M50 36 l7 -7" /></g>`;
  return `<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round">${s}</g>`;
};
const helm = (slit) => `<path d="M50 14 C28 14 22 34 22 52 V78 H42 V60 H58 V78 H78 V52 C78 34 72 14 50 14 Z"/><path d="M46 4 h8 v16 h-8 z"/>${slit}`;

const ICONS = {
  // --- Spells
  firebolt: ['fire', `<g transform="rotate(50 50 50)"><path d="${FLAME}" transform="translate(0 -6) scale(1 0.9)"/><path d="M36 84 v12 M50 88 v12 M64 84 v12" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></g>`],
  fireball: ['fire', `<path d="${FLAME}"/><circle cx="50" cy="64" r="13" fill="#ffd24a"/>`],
  meteor: ['fire', `<path d="M92 6 L58 34 C70 40 74 52 70 62 L96 30 L74 44 Z" opacity=".75"/><circle cx="40" cy="62" r="26"/><circle cx="32" cy="56" r="6" fill="#e2441c" opacity=".55"/><circle cx="48" cy="72" r="8" fill="#e2441c" opacity=".55"/>`],
  flamewave: ['fire', `<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M14 66 A38 38 0 0 1 86 66"/><path d="M26 78 A26 26 0 0 1 74 78" opacity=".8"/></g><path d="${FLAME}" transform="translate(27 2) scale(.46)"/>`],
  frostshard: ['frost', `<path d="M70 10 L84 30 L34 90 L18 78 Z"/><path d="M70 10 L52 52 L84 30 Z" fill="#cfefff"/><path d="M24 22 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z"/>`],
  icelance: ['frost', `<path d="M88 8 L72 44 L22 92 L8 92 L8 78 L56 28 Z"/><path d="M40 34 L66 60 L74 52 L48 26 Z" fill="#cfefff"/>`],
  frostnova: ['frost', flake()],
  blizzard: ['frost', `<path d="M26 50 a16 16 0 0 1 4 -31 a20 20 0 0 1 38 -2 a17 17 0 0 1 6 33 Z"/><path d="M28 62 l-7 20 l12 -8 z M52 62 l-7 26 l13 -12 z M76 62 l-7 20 l12 -8 z"/>`],
  spark: ['storm', `<path d="${BOLT}"/>`],
  chainlightning: ['storm', `<path d="M14 26 L40 44 L30 54 L62 70 L54 78 L88 88" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="14" cy="26" r="10"/><circle cx="46" cy="52" r="8"/><circle cx="86" cy="86" r="10"/>`],
  thunderclap: ['storm', `<circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="14 10" opacity=".8"/><path d="${BOLT}" transform="translate(11 11) scale(.78)"/>`],
  volley: ['arcane', [-36, -18, 0, 18, 36].map((a) => `<g transform="rotate(${a} 50 96)"><path d="M50 8 L58 30 L53 30 L53 56 L47 56 L47 30 L42 30 Z"/></g>`).join('')],
  arcaneorb: ['arcane', `<circle cx="50" cy="50" r="22"/><ellipse cx="50" cy="50" rx="40" ry="14" fill="none" stroke="#fff" stroke-width="5" transform="rotate(-28 50 50)"/><circle cx="43" cy="43" r="7" fill="#e0a02c" opacity=".5"/>`],
  mend: ['life', `<path d="M50 88 C20 66 10 48 14 32 C18 16 40 14 50 30 C60 14 82 16 86 32 C90 48 80 66 50 88 Z"/><path d="M44 34 h12 v12 h12 v12 h-12 v12 h-12 v-12 h-12 v-12 h12 z" fill="#32b85a"/>`],
  ward: ['arcane', `<path d="M50 8 L84 20 V48 C84 70 68 86 50 94 C32 86 16 70 16 48 V20 Z"/><path d="M50 26 l7 16 l17 2 l-13 11 l4 17 l-15 -9 l-15 9 l4 -17 l-13 -11 l17 -2 z" fill="#e0a02c"/>`],
  // --- Controls
  staff: ['steel', `<path d="M26 92 L20 86 L62 34 L70 40 Z"/><circle cx="72" cy="26" r="17"/><circle cx="72" cy="26" r="8" fill="#7fe0ff"/>`],
  grimoire: ['steel', `<path d="M50 28 C40 18 24 16 10 20 V78 C24 74 40 76 50 86 C60 76 76 74 90 78 V20 C76 16 60 18 50 28 Z"/><path d="M50 30 V84" stroke="#4a45a8" stroke-width="4"/><path d="M20 36 h20 M20 48 h20 M20 60 h20 M60 36 h20 M60 48 h20 M60 60 h20" stroke="#4a45a8" stroke-width="4" stroke-linecap="round" opacity=".6"/>`],
  sword: ['steel', `<path d="M86 8 L90 14 L44 66 L34 56 Z" fill="#7fe0ff"/><path d="M86 8 L40 60 L34 56 Z"/><path d="M22 52 L48 78 L42 84 L16 58 Z"/><path d="M30 70 L16 84 L22 90 L36 76 Z"/>`],
  // --- The arms
  chains: ['arcane', `<g fill="none" stroke="#fff" stroke-width="8">${[20, 40, 60, 80].map((c, i) => `<ellipse cx="${c}" cy="${c}" rx="15" ry="${i % 2 ? 7 : 10}" transform="rotate(45 ${c} ${c})"/>`).join('')}</g><path d="M4 4 L26 10 L10 26 Z"/>`],
  scythe: ['shadow', `<path d="M20 94 L14 90 L58 12 L64 16 Z"/><path d="M56 10 C82 6 98 26 96 54 C86 36 72 28 50 28 Z"/>`],
  gauntlets: ['fire', `<circle cx="32" cy="34" r="9"/><circle cx="46" cy="29" r="9"/><circle cx="60" cy="29" r="9"/><circle cx="73" cy="35" r="8"/><path d="M23 36 H80 V58 C80 70 70 78 58 78 H38 C28 78 23 70 23 60 Z"/><path d="M18 48 C8 50 8 66 20 68 L34 62 V50 Z"/><path d="M34 80 H68 V96 H34 Z"/><path d="M32 46 H72" stroke="#e2441c" stroke-width="4" opacity=".6"/>`],
  bow: ['light', `<path d="M30 8 C84 26 84 74 30 92" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M30 8 V92" stroke="#fff" stroke-width="3"/><path d="M12 50 H76" stroke="#fff" stroke-width="5"/><path d="M94 50 L72 38 V62 Z"/>`],
  spear: ['storm', `<path d="M10 94 L4 88 L64 28 L70 34 Z"/><path d="M96 4 L84 46 L52 14 Z"/><path d="M48 40 l-14 2 l10 10 z" opacity=".8"/>`],
  daggers: ['frost', [-34, 34].map((a) => `<g transform="rotate(${a} 50 58)"><path d="M50 2 L59 54 H41 Z"/><path d="M32 54 H68 V62 H32 Z"/><path d="M45 62 H55 V84 H45 Z"/><circle cx="50" cy="89" r="6"/></g>`).join('')],
  hammer: ['earth', `<g transform="rotate(-28 50 50)"><path d="M14 10 H86 V50 H14 Z"/><path d="M43 50 H57 V98 H43 Z"/><path d="M26 10 V50 M74 10 V50" stroke="#c07a2a" stroke-width="5"/></g>`],
  fans: ['wind', `<path d="M50 92 L4 54 A60 60 0 0 1 96 54 Z"/><g stroke="#2fb88a" stroke-width="4">${[-36, -18, 0, 18, 36].map((a) => `<path d="M50 92 V34" transform="rotate(${a} 50 92)"/>`).join('')}</g><circle cx="50" cy="90" r="7"/>`],
  talismans: ['shadow', `<g transform="rotate(-14 50 50)"><path d="M26 4 H62 V92 H26 Z" opacity=".55"/></g><g transform="rotate(10 50 50)"><path d="M34 6 H72 V96 H34 Z"/><g fill="none" stroke="#8a2ac8" stroke-width="5" stroke-linecap="round"><circle cx="53" cy="30" r="10"/><path d="M53 46 V80 M42 56 H64 M44 70 H62"/></g></g>`],
  cannon: ['arcane', `<path d="M8 38 L66 30 V72 L8 64 Z"/><path d="M66 22 H80 V80 H66 Z"/><path d="M22 36 V66 M40 33 V69" stroke="#e0a02c" stroke-width="5"/><path d="M92 30 l3 14 l-9 7 l9 7 l-3 14 l-8 -12 v-18 z"/><path d="M20 66 l-6 26 h14 l4 -24 z"/>`],
  jump: ['steel', `<path d="M50 12 L84 46 H64 L50 32 L36 46 H16 Z M50 48 L84 82 H64 L50 68 L36 82 H16 Z"/>`],
  blink: ['steel', `<path d="M56 14 L92 50 L56 86 V62 H44 V38 H56 Z"/><path d="M34 38 V62 M22 42 V58 M10 46 V54" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/>`],
  special: ['royal', `<path d="M50 4 L59 34 L88 20 L70 46 L98 56 L68 62 L78 92 L52 72 L34 96 L34 66 L4 64 L28 48 L10 24 L40 34 Z"/><circle cx="51" cy="52" r="11" fill="#ffd24a"/>`],
  target: ['steel', `<circle cx="50" cy="50" r="28" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 6 V28 M50 72 V94 M6 50 H28 M72 50 H94" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#ff6a4a"/>`],
  // --- Outfits
  outfitWizard: ['steel', `<path d="M52 6 C46 30 36 50 28 64 H74 C68 46 62 28 52 6 Z"/><ellipse cx="50" cy="72" rx="42" ry="12"/><path d="M30 60 H72 L74 66 H27 Z" fill="#e0a02c"/>`],
  outfitKnight: ['steel', helm('<path d="M28 44 H72 V50 H28 Z" fill="#17133c"/>')],
  outfitRanger: ['life', `<path d="M50 8 C24 14 18 44 18 70 L30 92 H70 L82 70 C82 44 76 14 50 8 Z"/><path d="M50 30 C36 32 32 48 34 64 C40 74 60 74 66 64 C68 48 64 32 50 30 Z" fill="#0c5228"/>`],
  outfitWild: ['fire', `<path d="M50 26 C32 26 26 42 26 56 V80 H74 V56 C74 42 68 26 50 26 Z"/><path d="M28 40 C10 36 6 20 10 8 C16 20 26 24 36 28 Z M72 40 C90 36 94 20 90 8 C84 20 74 24 64 28 Z"/><path d="M34 54 H66 V62 H34 Z" fill="#6e1408"/>`],
  outfitLich: ['bone', `<path d="M50 10 C28 10 16 26 16 46 C16 58 22 66 30 70 V84 H70 V70 C78 66 84 58 84 46 C84 26 72 10 50 10 Z"/><circle cx="36" cy="46" r="9" fill="#1c2c2a"/><circle cx="64" cy="46" r="9" fill="#1c2c2a"/><path d="M50 56 l-5 10 h10 z M40 74 v10 M50 74 v10 M60 74 v10" fill="#1c2c2a" stroke="#1c2c2a" stroke-width="3"/>`],
  outfitDread: ['dark', helm('<path d="M30 40 L50 50 L70 40 V48 L50 58 L30 48 Z" fill="#ff5a4a"/>')],
  // --- Shops
  contracts: ['arcane', `<path d="M24 14 H70 C78 14 82 20 82 26 H68 V78 C68 86 62 90 56 90 H22 C28 90 32 86 32 80 V24 C32 18 28 14 24 14 Z"/><path d="M40 34 h20 M40 46 h20 M40 58 h14" stroke="#e0a02c" stroke-width="5" stroke-linecap="round"/>`],
  robes: ['life', `<path d="M36 10 L50 20 L64 10 L90 30 L78 46 L70 40 V90 H30 V40 L22 46 L10 30 Z"/><path d="M50 20 V90" stroke="#32b85a" stroke-width="4"/>`],
};

const svg = ([bg, glyph], id) => {
  const [a, b, c] = BG[bg];
  return `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" viewBox="0 0 128 128" width="192" height="192">
  <defs>
    <radialGradient id="g${id}" cx="38%" cy="28%" r="85%"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>
    <linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="f${id}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="${c}" flood-opacity=".9"/></filter>
  </defs>
  <circle cx="64" cy="64" r="62" fill="${c}"/>
  <circle cx="64" cy="64" r="58" fill="url(#g${id})"/>
  <ellipse cx="64" cy="36" rx="46" ry="26" fill="url(#s${id})"/>
  <g transform="translate(22 22) scale(.84)" fill="#fff" filter="url(#f${id})">${glyph}</g>
  <circle cx="64" cy="64" r="60" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
</svg>`;
};

(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'assets', 'icons');
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0;background:transparent">${Object.entries(ICONS).map(([id, v]) => svg(v, id)).join('')}</body>`);
  for (const id of Object.keys(ICONS)) await (await p.$('#' + id)).screenshot({ path: path.join(out, id + '.png'), omitBackground: true });
  await p.setViewportSize({ width: 192 * 8, height: 192 * 4 });
  await p.screenshot({ path: process.argv[3] || '/dev/null', omitBackground: false }).catch(() => {});
  await b.close();
  console.log(Object.keys(ICONS).length, 'icons');
})();
