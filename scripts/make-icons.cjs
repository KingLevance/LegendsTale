/* Draws the game's icons (spells, controls, outfits, shops) as SVG and saves each as a PNG in assets/icons.
   Run with: node scripts/make-icons.cjs   (needs Playwright's Chromium; the PNGs are checked in, so only to change them),
   then: python3 scripts/shrink-icons.py   (a palette each: a fifth of the size). */
const { chromium } = require('playwright');
const path = require('path');

// One colour an element, none like another's, and every spell and weapon wears its own element's: bright, mid, outline.
const BG = {
  fire: ['#ff8a1a', '#ee2a08', '#4e0800'],
  frost: ['#35ccff', '#0878ee', '#031f5a'],
  storm: ['#a058ff', '#5f14ea', '#1e0452'],
  arcane: ['#4d5cf5', '#1d1f9e', '#07083c'],
  gold: ['#ffd01a', '#f59000', '#522600'],
  earth: ['#b5652a', '#74350f', '#260e02'],
  wind: ['#35eeb0', '#00aa78', '#003628'],
  shadow: ['#50186e', '#190329', '#080010'],
  light: ['#ffffff', '#ffe690', '#5a2c00'],
  blood: ['#ff3a52', '#b4001e', '#3a0008'],
  life: ['#62ec3c', '#0ca636', '#033a18'],
  steel: ['#5c80dc', '#26408e', '#080f30'],
  royal: ['#ff70dc', '#d2109e', '#44033a'],
  bone: ['#9cc8ae', '#48806a', '#0e2620'],
  dark: ['#6a5c98', '#2e2250', '#0a0616'],
  // (Shadow's, for the one that's written in blood.)
  bloodink: ['#50186e', '#190329', '#080010'],
};
/** The sign on each badge, top and bottom: white, but gold bolts for storm, a glow in the dark for shadow, gold on ivory
    for light. */
const INK = { storm: ['#fff45a', '#ffc400'], shadow: ['#ff9cff', '#d930ff'], light: ['#ffae00', '#e06a00'], arcane: ['#ffffff', '#b9c6ff'], bloodink: ['#ff5a6c', '#e0001e'] };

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
  mend: ['light', `<path d="M50 88 C20 66 10 48 14 32 C18 16 40 14 50 30 C60 14 82 16 86 32 C90 48 80 66 50 88 Z"/><path d="M44 34 h12 v12 h12 v12 h-12 v12 h-12 v-12 h-12 v-12 h12 z" fill="#32b85a"/>`],
  ward: ['arcane', `<path d="M50 8 L84 20 V48 C84 70 68 86 50 94 C32 86 16 70 16 48 V20 Z"/><path d="M50 26 l7 16 l17 2 l-13 11 l4 17 l-15 -9 l-15 9 l4 -17 l-13 -11 l17 -2 z" fill="#e0a02c"/>`],
  // --- The second book of spells (spells2.ts)
  phoenix: ['fire', `<path d="M50 34 C40 16 20 10 4 18 C18 22 24 32 26 44 C16 42 10 46 6 52 C20 52 30 60 38 70 L50 96 L62 70 C70 60 80 52 94 52 C90 46 84 42 74 44 C76 32 82 22 96 18 C80 10 60 16 50 34 Z"/><path d="M50 6 L58 26 H42 Z"/>`],
  hellgate: ['fire', `<path d="M12 94 V40 C12 12 88 12 88 40 V94 H72 V44 C72 30 28 30 28 44 V94 Z"/><path d="${FLAME}" transform="translate(26 38) scale(.48 .62)"/>`],
  dragonbreath: ['fire', `<path d="M8 50 L90 12 C80 26 82 34 94 42 C82 44 82 54 96 58 C82 62 80 72 90 88 Z"/><path d="M2 34 L24 42 L6 48 Z M2 66 L24 58 L6 52 Z"/>`],
  supernova: ['fire', `${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M50 2 L57 26 H43 Z" transform="rotate(${i * 45} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="12" fill="#ffd24a"/>`],
  glacierpath: ['frost', `<path d="M2 94 L12 66 L22 94 Z M20 94 L34 48 L48 94 Z M42 94 L60 28 L78 94 Z M68 94 L86 6 L98 94 Z"/><path d="M60 28 L60 94 M86 6 L84 94" stroke="#2f8fdc" stroke-width="3"/>`],
  absolutezero: ['frost', `<circle cx="50" cy="50" r="45" fill="none" stroke="#fff" stroke-width="5"/><g transform="translate(14 14) scale(.72)">${flake()}</g>`],
  frozencoffin: ['frost', `<path d="M50 2 L84 26 V74 L50 98 L16 74 V26 Z"/><path d="M50 2 V40 M16 26 L50 40 L84 26" stroke="#2f8fdc" stroke-width="4" fill="none"/><circle cx="50" cy="54" r="8" fill="#0d2f66"/><path d="M41 65 H59 V88 H41 Z" fill="#0d2f66"/>`],
  winterspears: ['frost', `<g transform="rotate(38 50 50)">${[-26, 0, 26].map((o) => `<path d="M50 ${o ? 10 : -2} L59 ${o ? 36 : 24} H54 V98 H46 V${o ? 36 : 24} H41 Z" transform="translate(${o} 0)"/>`).join('')}</g>`],
  judgment: ['storm', `<path d="${BOLT}" transform="translate(9 -8) scale(.84)"/><ellipse cx="50" cy="84" rx="42" ry="11" fill="none" stroke="#fff" stroke-width="6"/>`],
  lightningstep: ['storm', `<path d="M2 60 L34 28 L31 47 L62 28 L58 45 L98 40 L62 74 L66 55 L36 72 L39 55 Z"/>`],
  tempestorb: ['storm', `${[20, 110, 200, 290].map((a) => `<path d="M50 0 L42 18 H49 L45 30 L59 14 H52 L56 0 Z" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="22"/><circle cx="43" cy="43" r="7" fill="#8a52e8" opacity=".5"/>`],
  stormwrath: ['storm', `<path d="M22 46 a16 16 0 0 1 4 -31 a22 22 0 0 1 42 -2 a17 17 0 0 1 8 33 Z"/>${[0, 24, 48].map((o) => `<path d="M24 52 L16 72 H24 L18 96 L38 66 H29 L36 52 Z" transform="translate(${o} 0)"/>`).join('')}`],
  singularity: ['arcane', `${[0, 120, 240].map((a) => `<path d="M50 6 A44 44 0 0 1 92 38" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="27"/><circle cx="50" cy="50" r="19" fill="#3a2004"/>`],
  prismray: ['light', `<path d="M46 14 L82 80 H10 Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M0 62 L34 50" stroke="#fff" stroke-width="5"/><path d="M58 42 L100 26 V38 Z M62 52 L100 48 V60 Z M66 62 L100 70 V82 Z"/>`],
  thousandblades: ['light', [-34, -17, 0, 17, 34].map((a) => `<g transform="rotate(${a} 50 -20)"><path d="M50 98 L57 72 H54 V46 H62 V40 H38 V46 H46 V72 H43 Z"/></g>`).join('')],
  chronolock: ['arcane', `<circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 50 V22 M50 50 L70 60" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M50 10 v8 M50 82 v8 M10 50 h8 M82 50 h8" stroke="#fff" stroke-width="5"/><circle cx="50" cy="50" r="6"/>`],
  earthenfangs: ['earth', `<path d="M2 96 L6 58 L24 96 Z M20 96 L34 26 L50 96 Z M44 96 L66 6 L74 96 Z M68 96 L94 44 L98 96 Z"/><path d="M34 26 L38 96 M66 6 L62 96" stroke="#c07a2a" stroke-width="3"/>`],
  titansthrow: ['earth', `<path d="M36 34 L60 22 L86 34 L94 60 L78 86 L48 90 L28 70 Z"/><path d="M48 40 L62 54 L54 72 M62 54 L82 50" stroke="#c07a2a" stroke-width="4" fill="none"/><path d="M6 18 L24 32 M2 40 L18 48 M14 4 L32 22" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>`],
  worldshaker: ['earth', `<path d="M50 4 L42 30 L56 44 L44 62 L54 76 L48 96" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"><path d="M30 30 A28 28 0 0 0 30 70"/><path d="M70 30 A28 28 0 0 1 70 70"/><path d="M14 20 A44 44 0 0 0 14 80"/><path d="M86 20 A44 44 0 0 1 86 80"/></g>`],
  bulwark: ['earth', `<path d="M50 4 L88 18 V48 C88 72 68 90 50 98 C32 90 12 72 12 48 V18 Z"/><path d="M12 38 H88 M20 64 H80 M50 4 V38 M32 38 V64 M68 38 V64 M50 64 V98" stroke="#c07a2a" stroke-width="4" fill="none"/>`],
  vacuumblades: ['wind', `<path d="M4 58 C20 22 56 4 92 8 C60 16 36 36 24 66 Z"/><path d="M18 78 C34 46 64 30 96 32 C68 40 48 56 38 84 Z" opacity=".85"/><path d="M40 96 C52 72 74 60 98 60 C78 68 64 80 58 98 Z" opacity=".7"/>`],
  cyclone: ['wind', `${[[50, 12, 44, 9], [46, 30, 35, 8], [53, 46, 27, 7], [47, 61, 19, 6], [52, 75, 12, 5], [49, 88, 6, 4]].map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('')}`],
  downburst: ['wind', `<path d="M50 4 V52 M24 8 V40 M76 8 V40" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M50 74 L30 48 H70 Z M24 60 L10 40 H38 Z M76 60 L62 40 H90 Z"/><ellipse cx="50" cy="88" rx="46" ry="9" fill="none" stroke="#fff" stroke-width="6"/>`],
  eyeofstorm: ['wind', `<path d="M14 50 C32 26 68 26 86 50 C68 74 32 74 14 50 Z"/><circle cx="50" cy="50" r="12" fill="#0a4a3a"/><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M22 14 A46 46 0 0 1 88 26"/><path d="M78 86 A46 46 0 0 1 12 74"/></g>`],
  graspingdark: ['shadow', `<path d="M30 98 V62 L18 38 L27 33 L38 54 L35 14 L45 12 L49 50 L54 8 L64 10 L61 52 L73 22 L82 27 L71 64 V98 Z"/><ellipse cx="50" cy="94" rx="44" ry="6" opacity=".6"/>`],
  nightpiercer: ['shadow', `<path d="M8 94 L2 88 L66 24 L72 30 Z"/><path d="M98 2 L84 44 L56 16 Z"/><path d="M66 56 A20 20 0 1 0 94 80 A16 16 0 1 1 66 56 Z" opacity=".85"/>`],
  eclipse: ['shadow', `${[...Array(12).keys()].map((i) => `<path d="M50 0 L55 16 H45 Z" transform="rotate(${i * 30} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="35"/><circle cx="50" cy="50" r="28" fill="#1c0630"/>`],
  reaperstoll: ['shadow', `<path d="M50 24 C30 24 20 38 20 56 C20 66 25 73 32 76 V92 H68 V76 C75 73 80 66 80 56 C80 38 70 24 50 24 Z"/><circle cx="38" cy="56" r="8" fill="#2a0a4a"/><circle cx="62" cy="56" r="8" fill="#2a0a4a"/><path d="M50 64 l-4 9 h8 z M42 82 v10 M50 82 v10 M58 82 v10" fill="#2a0a4a" stroke="#2a0a4a" stroke-width="3"/><path d="M4 26 C28 -4 72 -4 96 26 C70 10 30 10 4 26 Z"/>`],
  dawnlances: ['light', `${[-28, 0, 28].map((o) => `<path d="M50 ${o ? 2 : 12} L58 ${o ? 22 : 32} H54 V${o ? 72 : 84} H46 V${o ? 22 : 32} H42 Z" transform="translate(${o} 0)"/>`).join('')}<ellipse cx="50" cy="84" rx="46" ry="11" fill="none" stroke="#fff" stroke-width="5"/>`],
  sanctuary: ['light', `<circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="6"/><path d="M43 18 h14 v25 h25 v14 h-25 v25 h-14 v-25 h-25 v-14 h25 z"/>`],
  starfall: ['arcane', `<path d="M34 42 L41 59 L59 61 L45 73 L49 91 L34 81 L19 91 L23 73 L9 61 L27 59 Z"/><path d="M50 44 L92 4 M62 62 L98 30 M36 32 L66 4" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><path d="M82 60 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z"/>`],
  halo: ['light', `<ellipse cx="50" cy="16" rx="24" ry="8" fill="none" stroke="#fff" stroke-width="7"/>${['', 'translate(100 0) scale(-1 1)'].map((tf) => `<path transform="${tf}" d="M47 42 C36 30 16 30 2 44 C12 46 17 52 19 60 C25 58 30 62 32 70 C38 66 44 68 47 78 Z"/>`).join('')}<circle cx="50" cy="40" r="8"/><path d="M44 50 H56 L60 92 H40 Z"/>`],
  // --- The fourth book of spells (spells4.ts), and the last of the arms.
  rampart: ['earth', ''],
  dawnsentinel: ['light', ''],
  latticeward: ['arcane', ''],
  scalesoftruth: ['light', ''],
  grudgestar: ['storm', ''],
  locustswarm: ['earth', ''],
  parasite: ['shadow', ''],
  downpour: ['storm', ''],
  snowstorm: ['frost', ''],
  drought: ['fire', ''],
  blooddraw: ['bloodink', ''],
  drum: ['earth', ''],
  mirror: ['light', ''],
  puppet: ['shadow', ''],
  // --- Controls
  riftrend: ['shadow', `<path d="M10 78 L90 22 L94 28 L16 84 Z"/><path d="M50 50 C40 38 30 36 22 40 M50 50 C62 62 72 64 80 60 M50 50 L40 74 M50 50 L62 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M38 60 C44 46 56 40 64 40 C58 54 46 60 38 60 Z" fill="#3a0208"/>`],
  genesis: ['arcane', `<path d="M50 4 L57 43 L96 50 L57 57 L50 96 L43 57 L4 50 L43 43 Z"/><circle cx="50" cy="50" r="10" fill="#9a5aff"/>${[...Array(5).keys()].map((i) => `<path d="M${18 + i * 16} 70 l-6 22" stroke="#ffd66a" stroke-width="5" stroke-linecap="round"/>`).join('')}`],
  galecrescent: ['wind', `<path d="M14 50 C14 26 34 10 58 12 C40 18 28 32 28 50 C28 68 42 82 62 86 C36 92 14 74 14 50 Z"/><path d="M86 50 C86 66 74 78 58 80 C68 74 74 64 74 52 C74 38 64 26 50 24 C70 22 86 34 86 50 Z" opacity=".8"/>`],
  pyrebeast: ['fire', `<path d="M18 86 L24 44 L34 58 L40 30 L50 50 L60 30 L66 58 L76 44 L82 86 Z"/><path d="M30 22 L40 38 L34 40 Z M70 22 L60 38 L66 40 Z"/><circle cx="41" cy="62" r="4" fill="#3a0a02"/><circle cx="59" cy="62" r="4" fill="#3a0a02"/><circle cx="50" cy="80" r="8" fill="#3a0a02"/>`],
  skyspiral: ['wind', `<circle cx="50" cy="36" r="24"/><path d="M50 36 m-16 0 a16 16 0 1 1 16 16 a10 10 0 1 1 -8 -10" fill="none" stroke="#2a6a9a" stroke-width="4"/><path d="M40 64 L50 94 L60 64" opacity=".8"/>`],
  thunderfang: ['storm', `<path d="M8 30 L34 52 L28 56 L54 78 L50 82 L92 92 L60 70 L66 66 L40 46 L46 42 Z"/><path d="M92 8 L66 30 L72 34 L46 56" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/>`],
  hundredpalms: ['arcane', `<path d="M38 88 L38 50 C38 44 46 44 46 50 L46 22 C46 16 54 16 54 22 L54 46 L54 18 C54 12 62 12 62 18 L62 48 L62 24 C62 18 70 18 70 24 L70 60 C70 78 60 88 50 88 Z"/>${[0, 1, 2].map((i) => `<path d="M${22 - i * 6} ${40 + i * 14} l-10 0" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`).join('')}`],
  tidewyrm: ['frost', `<path d="M14 84 C26 60 52 74 58 52 C64 30 44 22 56 10 C60 26 80 30 74 54 C68 78 40 72 30 90 Z"/><circle cx="60" cy="18" r="3" fill="#0d2f66"/><path d="M10 90 Q30 80 50 90 T90 90" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>`],
  blackpyre: ['shadow', `<path d="M50 6 L68 40 L60 94 L40 94 L32 40 Z"/><path d="M50 6 L50 94 M32 40 L68 40" stroke="#3a0a4a" stroke-width="3" fill="none"/><path d="M14 92 C18 76 26 80 24 66 C34 76 30 86 28 92 Z M86 92 C82 76 74 80 76 66 C66 76 70 86 72 92 Z" fill="#1a0428"/>`],
  gravemoon: ['earth', `<circle cx="50" cy="40" r="26"/><path d="M36 30 L44 36 L40 46 M58 26 L62 38 L56 44 M50 54 L58 58" stroke="#6a3c08" stroke-width="3" fill="none"/>${[0, 1, 2, 3].map((i) => `<path d="M${22 + i * 18} 94 L${26 + i * 18} 78 L${30 + i * 18} 94 Z" opacity=".8"/>`).join('')}`],
  stormdrake: ['storm', `<circle cx="72" cy="22" r="14"/><path d="M68 34 C50 40 64 56 44 60 C26 64 36 80 20 90 L26 92 C40 82 34 70 50 66 C70 62 58 46 74 38 Z"/><circle cx="72" cy="22" r="6" fill="#fff"/>`],
  abyssorbs: ['storm', `${[0, 1, 2, 3, 4].map((i) => `<circle cx="${18 + i * 16}" cy="${30 + Math.abs(i - 2) * 8}" r="7" fill="#1a0f2c" stroke="#fff" stroke-width="2"/>`).join('')}<path d="M8 72 L40 64 L36 70 L92 60 L60 74 L64 68 Z" fill="#cfe8ff"/>`],
  stillwind: ['wind', ''],
  heavenbreak: ['shadow', `<circle cx="50" cy="34" r="20" fill="none" stroke="#fff" stroke-width="4"/><path d="M50 16 L62 48 L34 28 L66 28 L38 48 Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M10 66 L34 60 L28 74 L52 64 L48 82 L70 66 L74 80 L92 62 L92 92 L10 92 Z" fill="#3a0208" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`],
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
  axe: ['frost', `<g transform="rotate(32 50 50)"><path d="M47 6 H57 V98 H47 Z"/><path d="M47 20 C38 20 32 12 26 4 C2 22 2 56 22 72 C26 60 36 54 47 54 Z"/><path d="M57 24 L84 34 L57 40 Z M57 38 L76 52 L57 52 Z" fill="#cfefff"/><path d="M24 14 C8 30 8 52 20 62" fill="none" stroke="#cfefff" stroke-width="5"/></g>`],
  flail: ['earth', `<path d="M8 96 L2 90 L40 50 L47 57 Z"/><g fill="none" stroke="#fff" stroke-width="5"><ellipse cx="47" cy="46" rx="6" ry="9" transform="rotate(20 47 46)"/><ellipse cx="52" cy="32" rx="6" ry="9" transform="rotate(50 52 32)"/></g><circle cx="70" cy="32" r="18"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M64 15 L70 2 L76 15 Z" transform="rotate(${a} 70 32)"/>`).join('')}<circle cx="70" cy="32" r="9" fill="#c07a2a"/>`],
  throwring: ['earth', ''],
  hammer: ['earth', `<g transform="rotate(-28 50 50)"><path d="M14 10 H86 V50 H14 Z"/><path d="M43 50 H57 V98 H43 Z"/><path d="M26 10 V50 M74 10 V50" stroke="#c07a2a" stroke-width="5"/></g>`],
  fans: ['wind', `<path d="M50 92 L4 54 A60 60 0 0 1 96 54 Z"/><g stroke="#2fb88a" stroke-width="4">${[-36, -18, 0, 18, 36].map((a) => `<path d="M50 92 V34" transform="rotate(${a} 50 92)"/>`).join('')}</g><circle cx="50" cy="90" r="7"/>`],
  talismans: ['shadow', `<g transform="rotate(-14 50 50)"><path d="M26 4 H62 V92 H26 Z" opacity=".55"/></g><g transform="rotate(10 50 50)"><path d="M34 6 H72 V96 H34 Z"/><g fill="none" stroke="#8a2ac8" stroke-width="5" stroke-linecap="round"><circle cx="53" cy="30" r="10"/><path d="M53 46 V80 M42 56 H64 M44 70 H62"/></g></g>`],
  cannon: ['arcane', `<path d="M8 38 L66 30 V72 L8 64 Z"/><path d="M66 22 H80 V80 H66 Z"/><path d="M22 36 V66 M40 33 V69" stroke="#e0a02c" stroke-width="5"/><path d="M92 30 l3 14 l-9 7 l9 7 l-3 14 l-8 -12 v-18 z"/><path d="M20 66 l-6 26 h14 l4 -24 z"/>`],
  jump: ['steel', `<path d="M50 12 L84 46 H64 L50 32 L36 46 H16 Z M50 48 L84 82 H64 L50 68 L36 82 H16 Z"/>`],
  blink: ['steel', `<path d="M56 14 L92 50 L56 86 V62 H44 V38 H56 Z"/><path d="M34 38 V62 M22 42 V58 M10 46 V54" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/>`],
  special: ['royal', `<path d="M50 4 L59 34 L88 20 L70 46 L98 56 L68 62 L78 92 L52 72 L34 96 L34 66 L4 64 L28 48 L10 24 L40 34 Z"/><circle cx="51" cy="52" r="11" fill="#ffd24a"/>`],
  target: ['steel', `<circle cx="50" cy="50" r="28" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 6 V28 M50 72 V94 M6 50 H28 M72 50 H94" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#ff6a4a"/>`],
  heavy: ['steel', ''],
  // --- The corners of the screen, the contract board, and small signs beside words
  signpost: ['light', ''],
  notes: ['earth', ''],
  bed: ['royal', ''],
  bag: ['life', ''],
  menu: ['steel', ''],
  retreat: ['blood', ''],
  exam: ['gold', ''],
  hunt: ['shadow', ''],
  front: ['blood', ''],
  raid: ['bone', ''],
  lantern: ['fire', ''],
  ask: ['frost', ''],
  lock: ['dark', ''],
  testing: ['wind', ''],
  fallen: ['dark', ''],
  // --- Outfits
  outfitWizard: ['steel', `<path d="M52 6 C46 30 36 50 28 64 H74 C68 46 62 28 52 6 Z"/><ellipse cx="50" cy="72" rx="42" ry="12"/><path d="M30 60 H72 L74 66 H27 Z" fill="#e0a02c"/>`],
  outfitKnight: ['steel', helm('<path d="M28 44 H72 V50 H28 Z" fill="#17133c"/>')],
  outfitRanger: ['life', `<path d="M50 8 C24 14 18 44 18 70 L30 92 H70 L82 70 C82 44 76 14 50 8 Z"/><path d="M50 30 C36 32 32 48 34 64 C40 74 60 74 66 64 C68 48 64 32 50 30 Z" fill="#0c5228"/>`],
  outfitWild: ['fire', `<path d="M50 26 C32 26 26 42 26 56 V80 H74 V56 C74 42 68 26 50 26 Z"/><path d="M28 40 C10 36 6 20 10 8 C16 20 26 24 36 28 Z M72 40 C90 36 94 20 90 8 C84 20 74 24 64 28 Z"/><path d="M34 54 H66 V62 H34 Z" fill="#6e1408"/>`],
  outfitLich: ['bone', `<path d="M50 10 C28 10 16 26 16 46 C16 58 22 66 30 70 V84 H70 V70 C78 66 84 58 84 46 C84 26 72 10 50 10 Z"/><circle cx="36" cy="46" r="9" fill="#1c2c2a"/><circle cx="64" cy="46" r="9" fill="#1c2c2a"/><path d="M50 56 l-5 10 h10 z M40 74 v10 M50 74 v10 M60 74 v10" fill="#1c2c2a" stroke="#1c2c2a" stroke-width="3"/>`],
  outfitDread: ['dark', helm('<path d="M30 40 L50 50 L70 40 V48 L50 58 L30 48 Z" fill="#ff5a4a"/>')],
  outfitDuelist: ['earth', `<path d="M50 10 C38 10 30 20 30 32 C30 44 38 54 50 54 C62 54 70 44 70 32 C70 20 62 10 50 10 Z"/><path d="M22 92 C22 70 34 60 50 60 C66 60 78 70 78 92 Z"/><path d="M36 62 L50 78 L64 62" fill="none" stroke="#4a2a0a" stroke-width="5"/><path d="M26 30 H74 V36 H26 Z" fill="#4a2a0a"/>`],
  outfitWayfarer: ['wind', `<path d="M50 8 C24 14 18 44 18 70 L30 92 H70 L82 70 C82 44 76 14 50 8 Z"/><path d="M50 30 C36 32 32 48 34 64 C40 74 60 74 66 64 C68 48 64 32 50 30 Z" fill="#0a4a3a"/><path d="M78 16 L92 6 M84 26 L96 18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`],
  outfitPaladin: ['light', helm('<path d="M46 30 H54 V44 H68 V52 H54 V70 H46 V52 H32 V44 H46 Z" fill="#7a4a08"/>')],
  outfitBlackIron: ['dark', helm('<path d="M28 44 H72 V50 H28 Z" fill="#0e0a1c"/><path d="M22 52 L6 40 L14 64 Z M78 52 L94 40 L86 64 Z" fill="#fff"/>')],
  outfitGravecrown: ['shadow', `<path d="M50 26 C30 26 20 40 20 56 C20 66 25 73 32 76 V88 H68 V76 C75 73 80 66 80 56 C80 40 70 26 50 26 Z"/><circle cx="38" cy="56" r="8" fill="#2a0a4a"/><circle cx="62" cy="56" r="8" fill="#2a0a4a"/><path d="M26 24 L30 6 L40 18 L50 4 L60 18 L70 6 L74 24 Z" fill="#ffd24a"/>`],
  outfitWarchief: ['life', `<path d="M50 12 C30 12 22 28 22 46 C22 66 32 84 50 84 C68 84 78 66 78 46 C78 28 70 12 50 12 Z"/><path d="M22 40 L6 30 L20 54 Z M78 40 L94 30 L80 54 Z"/><path d="M36 70 L32 52 L42 66 Z M64 70 L68 52 L58 66 Z" fill="#0c5228"/><path d="M32 40 H44 M56 40 H68" stroke="#0c5228" stroke-width="6" stroke-linecap="round"/>`],
  whiteout: ['frost', ''],
  longwaydown: ['earth', ''],
  subjugate: ['arcane', ''],
  mercenary: ['earth', ''],
  medic: ['light', ''],
  dowser: ['frost', ''],
  quartermaster: ['wind', ''],
  windborne: ['wind', ''],
  nestofnight: ['shadow', ''],
  quicksand: ['earth', ''],
  bladechoir: ['light', ''],
  shadowtravel: ['shadow', ''],
  slipstream: ['wind', ''],
  // --- What's on the King's Stair (stairgifts.ts), besides its forms, weapons and scrolls
  purse: ['gold', ''],
  kingsmark: ['royal', ''],
  drop: ['frost', ''],
  shoe: ['gold', ''],
  trail: ['royal', ''],
  title: ['gold', ''],
  dice: ['royal', ''],
  key: ['gold', ''],
  // --- The pets', and what they eat (engine/pets.ts)
  treat: ['royal', ''],
  pets: ['royal', ''],
  biscuit: ['storm', ''],
  tart: ['shadow', ''],
  cake: ['fire', ''],
  // --- Sky fishing (engine/fishing.ts): the rods, the baits, and what isn't a snack
  bottle: ['light', ''],
  junk: ['steel', ''],
  back: ['steel', ''],
  crumbs: ['earth', ''],
  pennies: ['gold', ''],
  jam: ['shadow', ''],
  // --- Shops
  contracts: ['gold', `<path d="M24 14 H70 C78 14 82 20 82 26 H68 V78 C68 86 62 90 56 90 H22 C28 90 32 86 32 80 V24 C32 18 28 14 24 14 Z"/><path d="M40 34 h20 M40 46 h20 M40 58 h14" stroke="#e0a02c" stroke-width="5" stroke-linecap="round"/>`],
  robes: ['royal', `<path d="M36 10 L50 20 L64 10 L90 30 L78 46 L70 40 V90 H30 V40 L22 46 L10 30 Z"/><path d="M50 20 V90" stroke="#32b85a" stroke-width="4"/>`],
};

// The kinds of weapon there are of more than one element have a badge for each (see weaponIcon in ui/icons.ts).
for (const [kind, of] of Object.entries({ staff: ['arcane', 'fire', 'storm', 'frost', 'earth'], grimoire: ['arcane', 'fire', 'storm', 'frost', 'shadow'], sword: ['arcane', 'shadow'], spear: ['storm', 'light'], rod: ['earth', 'life', 'arcane', 'frost', 'storm'] }))
  for (const e of of) ICONS[`${kind}_${e}`] = [kind === 'rod' && e === 'arcane' ? 'gold' : e, '']; // (that rod's copper)

/* The glyphs are game-icons.net's (CC BY 3.0: Lorc, Delapouite and the other contributors), picked per icon in
   icon-glyphs.json (those named "(own)" there, are our own); the hand-drawn shapes above only choose each badge's colours now. */
const GLYPHS = require('./icon-glyphs.json').bodies;

const svg = ([bg], id) => {
  const [a, b, c] = BG[bg];
  const [top, low] = INK[bg] ?? ['#ffffff', '#ffffff'];
  const body = GLYPHS[GLYPHS[id] ? id : id.split('_')[0]].replace(/fill="currentColor"/g, '');
  // (Flat, full colours with hard-edged shade and shine, like a cartoon: a haze over it all washes them out.)
  return `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" viewBox="0 0 128 128" width="144" height="144">
  <defs>
    <radialGradient id="g${id}" cx="50%" cy="38%" r="66%"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>
    <linearGradient id="r${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".45" stop-color="#ffc02a"/><stop offset="1" stop-color="#b8620a"/></linearGradient>
    <linearGradient id="i${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient>
    <radialGradient id="mg${id}" cx="50%" cy="50%" r="50%"><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="m${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><circle cx="64" cy="64" r="50" fill="url(#mg${id})"/></mask>
    <clipPath id="c${id}"><circle cx="64" cy="64" r="53"/></clipPath>
    <filter id="f${id}" x="-20%" y="-20%" width="140%" height="150%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="15" result="thick"/>
      <feOffset in="thick" dy="16" result="under"/>
      <feMerge result="both"><feMergeNode in="thick"/><feMergeNode in="under"/></feMerge>
      <feFlood flood-color="${c}"/><feComposite in2="both" operator="in" result="edge"/>
      <feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="64" cy="64" r="63" fill="#140c06"/>
  <circle cx="64" cy="64" r="60.5" fill="url(#r${id})"/>
  <circle cx="64" cy="64" r="55.5" fill="${c}"/>
  <g clip-path="url(#c${id})">
    <circle cx="64" cy="64" r="53" fill="url(#g${id})"/>
    <path d="M0 64 A64 58 0 0 0 128 64 V128 H0 Z M11 64 A53 45 0 0 0 117 64 V128 H11 Z" fill="${c}" opacity=".22"/>
    <path d="M20 46 A48 48 0 0 1 108 46 A56 42 0 0 0 20 46 Z" fill="#fff" opacity="${bg === 'shadow' || bg === 'bloodink' ? 0.2 : 0.42}"/>
  </g>
  <g mask="url(#m${id})"><g transform="translate(24 23) scale(.157)" fill="url(#i${id})" filter="url(#f${id})">${body}</g></g>
</svg>`;
};

(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'assets', 'icons');
  // (ONLY=a,b: just those.)
  const only = process.env.ONLY?.split(',');
  if (only) for (const id of Object.keys(ICONS)) if (!only.includes(id)) delete ICONS[id];
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0;background:transparent">${Object.entries(ICONS).map(([id, v]) => svg(v, id)).join('')}</body>`);
  for (const id of Object.keys(ICONS)) await (await p.$('#' + id)).screenshot({ path: path.join(out, id + '.png'), omitBackground: true });
  await p.setViewportSize({ width: 192 * 8, height: 192 * 4 });
  await p.screenshot({ path: process.argv[3] || '/dev/null', omitBackground: false }).catch(() => {});
  await b.close();
  console.log(Object.keys(ICONS).length, 'icons');
})();
