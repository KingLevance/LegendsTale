/* Draws the pictures the screens are framed with (src/ui/kit.tsx): the name of the game, parchment, the book covers'
   leather, ribbon ends, the grades' medals, coins and such, and the night over Magacia behind the loading screen. The same
   hand as the badges (make-icons.cjs): thick dark outlines, gold rims, hard-edged shade and shine.
   Run with: node scripts/make-ui.cjs   (needs Playwright's Chromium; the pictures are checked in, so only to change them). */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'ui');
const INK = '#140c06';
const FONT = fs.readFileSync(path.join(ROOT, 'assets', 'fonts', 'Sansita-Black.ttf')).toString('base64');

const gold = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".45" stop-color="#ffc02a"/><stop offset="1" stop-color="#b8620a"/></linearGradient>`;
const two = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
/** A star of `n` points, out to `R` and in to `r`. */
const star = (n, R, r, cx, cy, turn = 0) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + turn;
  const d = i % 2 ? r : R;
  return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * d).toFixed(2)} ${(cy + Math.sin(a) * d).toFixed(2)}`;
}).join(' ') + 'Z';
const spark = (R, cx, cy) => `M${cx} ${cy - R} Q${cx + R * 0.12} ${cy - R * 0.12} ${cx + R} ${cy} Q${cx + R * 0.12} ${cy + R * 0.12} ${cx} ${cy + R} Q${cx - R * 0.12} ${cy + R * 0.12} ${cx - R} ${cy} Q${cx - R * 0.12} ${cy - R * 0.12} ${cx} ${cy - R}Z`;

/** [name, width, height (in points), scale, svg body, 'png' or 'jpg'] */
const ART = [];
const add = (name, w, h, k, body, kind = 'png') => ART.push([name, w, h, k, body, kind]);

// ---- The name.
{
  const word = (t, x, y, size) => {
    const at = `x="${x}" y="${y}" font-size="${size}" font-family="Tale" text-anchor="middle"`;
    return [
      `<text ${at} transform="translate(0 7)" fill="${INK}" stroke="${INK}" stroke-width="21" stroke-linejoin="round">${t}</text>`,
      `<text ${at} fill="${INK}" stroke="${INK}" stroke-width="21" stroke-linejoin="round">${t}</text>`,
      `<text ${at} transform="translate(0 2.5)" fill="#4a1d8f" stroke="#4a1d8f" stroke-width="14" stroke-linejoin="round">${t}</text>`,
      `<text ${at} fill="#8d4bff" stroke="#8d4bff" stroke-width="13" stroke-linejoin="round">${t}</text>`,
      `<text ${at} transform="translate(0 3)" fill="#2a0d5c" stroke="#2a0d5c" stroke-width="6" stroke-linejoin="round">${t}</text>`,
      `<text ${at} fill="#2a0d5c" stroke="#2a0d5c" stroke-width="6" stroke-linejoin="round">${t}</text>`,
      `<text ${at} fill="url(#face)">${t}</text>`,
    ].join('');
  };
  add('logo', 352, 170, 3, `<defs>
    <linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe473"/><stop offset=".52" stop-color="#ffc02a"/><stop offset=".86" stop-color="#f08a10"/></linearGradient>${gold('g')}${two('orb', '#4fd0ff', '#0a5fe0')}</defs>
    <g transform="translate(21 1) rotate(-4 165 84)">
      ${word('Legends', 153, 80, 78)}
      ${word('Tale', 196, 143, 78)}
      <g transform="translate(75 119)">
        <circle r="30" cy="2.5" fill="${INK}"/><circle r="28.5" fill="${INK}"/><circle r="26.5" fill="url(#g)"/><circle r="21.5" fill="${INK}"/><circle r="20" fill="url(#orb)"/>
        <path d="M-17 -7 A18.5 18.5 0 0 1 17 -7 A22 16 0 0 0 -17 -7Z" fill="#fff" opacity=".45"/>
        <path d="${spark(16, 0, 1.5)}" fill="#fff" stroke="#08286e" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>
      </g>
      ${[[301, 33, 11], [20, 34, 8], [283, 100, 7]].map(([x, y, r]) => `<path d="${spark(r, x, y)}" fill="#fff6c8" stroke="${INK}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/>`).join('')}
    </g>`);
}

// ---- The grades: a medal each, the better ones with more to them.
const GRADES = { S: ['#ffd01a', '#f08a00', '#5a2400', 16], A: ['#5fe06a', '#0f9a3c', '#033a18', 12], B: ['#4fb4ff', '#1766d8', '#08225c', 12], C: ['#a79ccc', '#6a5c98', '#241a44', 10], D: ['#ff6a5a', '#c01e1e', '#48080a', 10] };
for (const [g, [a, b, c, n]] of Object.entries(GRADES))
  add(`seal_${g}`, 104, 104, 3, `<defs>${gold('g')}${two('e', a, b)}<clipPath id="in"><circle cx="52" cy="50" r="33"/></clipPath></defs>
    <path d="${star(n, 50, 42.5, 52, 53.5)}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="${star(n, 48.5, 41.5, 52, 50)}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="${star(n, 46, 40, 52, 50)}" fill="url(#g)" stroke="url(#g)" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="52" cy="50" r="35.5" fill="${c}"/><circle cx="52" cy="50" r="33" fill="url(#e)"/>
    <g clip-path="url(#in)"><path d="M19 50 A33 29 0 0 0 85 50 V90 H19Z" fill="${c}" opacity=".25"/><path d="M23 39 A31 31 0 0 1 81 39 A38 27 0 0 0 23 39Z" fill="#fff" opacity=".45"/></g>
    <circle cx="52" cy="50" r="29.5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="2 3"/>
    <text x="52" y="69.5" font-size="56" font-family="Tale" text-anchor="middle" fill="${c}" stroke="${c}" stroke-width="9" stroke-linejoin="round" transform="translate(0 2.5)">${g}</text>
    <text x="52" y="69.5" font-size="56" font-family="Tale" text-anchor="middle" fill="${c}" stroke="${c}" stroke-width="9" stroke-linejoin="round">${g}</text>
    <text x="52" y="69.5" font-size="56" font-family="Tale" text-anchor="middle" fill="#fff">${g}</text>`);

// ---- Ribbon ends (the left one: the right is it turned about). 34 wide by 42; the band is 32 tall, set 0 to 32, its tail 8 lower.
const RIBBON = { ruby: ['#ff5a4a', '#c8161e', '#7a0a14'], royal: ['#8d5cff', '#5423c8', '#2c0d7a'], slate: ['#8388a8', '#4f5478', '#2a2d48'], leaf: ['#4ed46a', '#149245', '#075226'], sky: ['#4fb4ff', '#1a68dc', '#0a357c'] };
for (const [name, [a, b, c]] of Object.entries(RIBBON))
  add(`ribbon_${name}`, 34, 44, 3, `<defs>${two('e', a, b)}${two('d', b, c)}</defs>
    <path d="M2 11 H30 V41 H2 L12 26 Z" fill="url(#d)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M7.5 14.5 H30 M7.5 37.5 H30" stroke="#ffc02a" stroke-width="1.6"/>
    <path d="M20 33 L30 33 L30 41 Z" fill="${INK}"/>
    <path d="M34 1.5 H20 V33 H34" fill="url(#e)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);

// ---- A book's corner, in brass (top left; the others are it turned).
add('corner', 30, 30, 3, `<defs>${gold('g')}</defs>
  <path d="M2 28 V12 A10 10 0 0 1 12 2 H28 C24 6 22 9 15 10 C12 10.500 10.500 12 10 15 C9 22 6 24 2 28Z" fill="url(#g)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  <circle cx="9" cy="9" r="3" fill="#fff6c8" stroke="${INK}" stroke-width="1.6"/><path d="M4.500 20 V12.500 A8 8 0 0 1 12.500 4.500 H20" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3" stroke-linecap="round"/>`);

// ---- Small things: what's counted.
const coin = `<circle cx="12" cy="13" r="10.500" fill="${INK}"/><circle cx="12" cy="11.500" r="10.500" fill="${INK}"/><circle cx="12" cy="11.500" r="8.600" fill="url(#g)"/><circle cx="12" cy="11.500" r="5.800" fill="#f0a010" stroke="#8a4a04" stroke-width="1"/><path d="${star(5, 4.4, 2, 12, 11.7)}" fill="#fff3b0"/><path d="M5.500 8.500 A7.200 7.200 0 0 1 12 4.200" stroke="#fff" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".9"/>`;
add('coin', 24, 24, 3, `<defs>${gold('g')}</defs>${coin}`);
add('fame', 24, 24, 3, `<defs>${two('e', '#ffa0e8', '#d2109e')}</defs><path d="${star(5, 11, 5.4, 12, 13.6)}" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${star(5, 10, 5, 12, 12.2)}" fill="url(#e)" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/><path d="M9.200 9.800 L12 4.800" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".9"/>`);
add('gem', 24, 24, 3, `<defs>${two('e', '#8df0ff', '#0a7fe8')}</defs><path d="M12 2.500 L21 10 L12 23 L3 10Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M12 2.500 L20.500 9.800 L12 21.500 L3.500 9.800Z" fill="url(#e)"/><path d="M12 2.500 L15.800 9.800 L12 21.500 L8.200 9.800Z" fill="#fff" opacity=".35"/><path d="M3.500 9.800 H20.500" stroke="#0a4fa0" stroke-width="1" opacity=".7"/><path d="M6.300 8.200 L10.600 4.600" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>`);
const heart = 'M12 20.5 C4 14.500 2 11 2.600 7.600 C3.200 3.600 8.600 2.400 12 6.600 C15.400 2.400 20.800 3.600 21.400 7.600 C22 11 20 14.500 12 20.500Z';
add('heart', 24, 24, 3, `<defs>${two('e', '#ff7a7a', '#d8102a')}</defs><path d="${heart}" transform="translate(0 1.400)" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${heart}" fill="url(#e)" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round" paint-order="stroke"/><path d="M5.600 8.800 C5.800 6.800 7.200 6 8.600 6.400" stroke="#fff" stroke-width="1.900" fill="none" stroke-linecap="round"/>`);
add('level', 34, 36, 3, `<defs>${gold('g')}${two('e', '#4f8dff', '#1b3fc0')}</defs><path d="M17 2.500 L31 7.500 V20 C31 27 24 31.500 17 34 C10 31.500 3 27 3 20 V7.500Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M17 2.500 L31 7.500 V19 C31 26 24 30 17 32.500 C10 30 3 26 3 19 V7.500Z" fill="url(#g)"/><path d="M17 6 L27.800 9.800 V18.800 C27.800 24 22.500 27 17 29.200 C11.500 27 6.200 24 6.200 18.800 V9.800Z" fill="url(#e)" stroke="${INK}" stroke-width="1.300"/><path d="M8 11.200 L17 8 L26 11.200 C20 11.600 13 12.600 8 15Z" fill="#fff" opacity=".4"/>`);
add('spark', 24, 24, 3, `<path d="${spark(11, 12, 12)}" fill="#fff"/>`);
// (What to press to go on.)
add('next', 22, 18, 3, `<defs>${gold('g')}</defs><path d="M3 3.500 H19 L11 14.500Z" fill="url(#g)" stroke="${INK}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><path d="M6 5.200 H14" stroke="#fff" stroke-width="1.400" stroke-linecap="round" opacity=".9"/>`);

// ---- The gate that turns on the loading screen, and the light behind a good result.
add('gate', 132, 132, 3, `<defs>${gold('g')}</defs>
  <circle cx="66" cy="66" r="55" fill="none" stroke="${INK}" stroke-width="15"/><circle cx="66" cy="66" r="55" fill="none" stroke="url(#g)" stroke-width="10.500"/>
  <circle cx="66" cy="66" r="55" fill="none" stroke="#7a3a04" stroke-width="3.600" stroke-dasharray="7 4.520" />
  <circle cx="66" cy="66" r="59.200" fill="none" stroke="#fff6c8" stroke-width="1.200" opacity=".8"/>
  ${[0, 90, 180, 270].map((r) => `<g transform="rotate(${r} 66 66)"><path d="M66 1.500 L75 11 L66 20.500 L57 11Z" fill="url(#g)" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="M66 6 L70.500 11 L66 16 L61.500 11Z" fill="#35ccff" stroke="${INK}" stroke-width="1.200"/></g>`).join('')}
  ${[45, 135, 225, 315].map((r) => `<circle cx="66" cy="11" r="4.600" transform="rotate(${r} 66 66)" fill="url(#g)" stroke="${INK}" stroke-width="2.200"/>`).join('')}`);
add('rays', 240, 240, 2, `<defs><radialGradient id="f"><stop offset=".12" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  ${Array.from({ length: 14 }, (_, i) => `<path d="M120 120 L${108 + (i % 2) * 3} 2 H${132 - (i % 2) * 3}Z" transform="rotate(${(i * 360) / 14} 120 120)" fill="url(#f)" opacity="${i % 2 ? 0.55 : 0.95}"/>`).join('').replace(/url\(#f\)/g, 'url(#u)')}
  <radialGradient id="u" gradientUnits="userSpaceOnUse" cx="120" cy="120" r="120"><stop offset=".1" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);

// ---- Paper and leather. (Stretched over whatever they're put on, so nothing on them may be a thing in itself.)
add('paper', 480, 280, 1.5, `<defs>
  <filter id="mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .36  0 0 0 0 .12  .9 0 0 0 -.36"/></filter>
  <filter id="fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5 .09" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .25  0 0 0 0 .1  .5 0 0 0 -.24"/></filter>
  <radialGradient id="v" cx="50%" cy="46%" r="72%"><stop offset=".55" stop-color="#b9822e" stop-opacity="0"/><stop offset="1" stop-color="#9a5f1c" stop-opacity=".5"/></radialGradient></defs>
  <rect width="480" height="280" fill="#f8ebc8"/><rect width="480" height="280" filter="url(#mottle)" opacity=".5"/><rect width="480" height="280" filter="url(#fibre)" opacity=".5"/><rect width="480" height="280" fill="url(#v)"/>`, 'jpg');
add('leather', 480, 270, 1.5, `<defs>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 .1  .9 0 0 0 -.38"/></filter>
  <radialGradient id="l" cx="50%" cy="20%" r="95%"><stop offset="0" stop-color="#5442b8"/><stop offset=".55" stop-color="#392a8c"/><stop offset="1" stop-color="#211660"/></radialGradient>
  <pattern id="p" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 H34 M0 0 V34" stroke="#8f7cf0" stroke-opacity=".13" stroke-width="1.200"/><path d="${spark(5, 17, 17)}" fill="#a895ff" fill-opacity=".16"/></pattern></defs>
  <rect width="480" height="270" fill="url(#l)"/><rect width="480" height="270" fill="url(#p)"/><rect width="480" height="270" filter="url(#grain)" opacity=".55"/>`, 'jpg');

// ---- Night over Magacia.
{
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const W = 960;
  const H = 440;
  const stars = Array.from({ length: 150 }, () => `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * 300).toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`).join('');
  const bright = Array.from({ length: 14 }, () => `<path d="${spark(3 + r() * 4, +(r() * W).toFixed(1), +(20 + r() * 200).toFixed(1))}" fill="#ffeebc" opacity=".9"/>`).join('');
  // (A tower: its walls, a pointed roof with its eaves, a flag, and somebody still up.)
  const tower = (x, w, h, wall, roof, lit, ground) => {
    const y = ground - h;
    const rh = w * 1.35;
    const wins = Array.from({ length: Math.floor(h / 34) }, (_, i) => (r() < 0.62 ? `<path d="M${x - w * 0.1} ${y + 22 + i * 32} v-6 a${w * 0.1} ${w * 0.1} 0 0 1 ${w * 0.2} 0 v6Z" fill="${lit}"/>` : '')).join('');
    return `<path d="M${x - w / 2} ${ground + 60} L${x - w * 0.42} ${y} H${x + w * 0.42} L${x + w / 2} ${ground + 60}Z" fill="${wall}"/><path d="M${x + w * 0.14} ${ground + 60} V${y} H${x + w * 0.42} L${x + w / 2} ${ground + 60}Z" fill="#000" opacity=".16"/>${wins}<path d="M${x} ${y - rh} Q${x + w * 0.16} ${y - rh * 0.4} ${x + w * 0.66} ${y + 5} Q${x} ${y + 13} ${x - w * 0.66} ${y + 5} Q${x - w * 0.16} ${y - rh * 0.4} ${x} ${y - rh}Z" fill="${roof}"/><path d="M${x} ${y - rh} v-11 l11 4 l-11 4" fill="${roof}" stroke="${roof}" stroke-width="1.500"/>`;
  };
  const row = (n, wide, low, high, wall, roof, lit, ground, gap) => Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) / n) * W + (r() - 0.5) * 30;
    // (Low in the middle, where the words go.)
    const dip = 1 - 0.62 * Math.exp(-(((x - W / 2) / gap) ** 2));
    return tower(x, wide * (0.7 + r() * 0.6), (low + r() * (high - low)) * dip, wall, roof, lit, ground);
  }).join('');
  const isle = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 0 Q-30 34 -8 52 Q2 62 8 50 Q34 30 46 0Z" fill="#241a5e"/><path d="M-50 0 Q0 -13 50 0 Q0 13 -50 0Z" fill="#3f63a8"/>${tower(-4, 26, 34, '#3a2c84', '#6a3fc0', '#ffd76a', 0).replace(/60/g, '2')}<circle cx="24" cy="-9" r="11" fill="#7a3f9c"/><rect x="22.500" y="-6" width="3" height="8" fill="#2a1c50"/></g>`;
  add('night', W, H, 1.35, `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120b3c"/><stop offset=".45" stop-color="#33218a"/><stop offset=".72" stop-color="#7a3fb4"/><stop offset="1" stop-color="#e07a9a"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#cdbcff" stop-opacity=".75"/><stop offset="1" stop-color="#8a6cff" stop-opacity="0"/></radialGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0730" stop-opacity="0"/><stop offset="1" stop-color="#0c0730" stop-opacity=".95"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}${bright}
    <circle cx="480" cy="150" r="230" fill="url(#glow)"/><circle cx="480" cy="150" r="112" fill="#6a4fd8" opacity=".35"/><circle cx="480" cy="150" r="96" fill="#8a72ee" opacity=".3"/>
    ${isle(150, 118, 0.95)}${isle(800, 92, 1.15)}${isle(690, 178, 0.55)}
    ${row(15, 34, 60, 150, '#3a2a86', '#5a3cb4', '#ffcf6a', 330, 210)}
    ${row(12, 48, 60, 170, '#2a1d66', '#4a2a96', '#ffd76a', 380, 260)}
    <path d="M0 372 Q120 330 260 366 T520 372 T760 360 T960 374 V440 H0Z" fill="#1d1450"/>
    ${row(9, 66, 40, 130, '#19103f', '#35207a', '#ffe08a', 430, 330)}
    <path d="M0 410 Q200 384 420 408 T960 400 V440 H0Z" fill="#0f0a30"/>
    <rect y="250" width="${W}" height="190" fill="url(#dark)"/>`, 'jpg');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2);
  const b = await chromium.launch();
  let total = 0;
  for (const [name, w, h, k, body, kind] of ART) {
    if (only.length && !only.some((o) => name.startsWith(o))) continue;
    const c = await b.newContext({ deviceScaleFactor: k, viewport: { width: Math.max(w, 20), height: Math.max(h, 20) } });
    const p = await c.newPage();
    await p.setContent(`<style>@font-face{font-family:Tale;src:url(data:font/ttf;base64,${FONT})}body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
    await p.evaluate(() => document.fonts.ready.then(() => document.fonts.load('40px Tale')));
    const png = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
    const file = path.join(OUT, `${name}.${kind}`);
    await (kind === 'jpg' ? sharp(png).flatten({ background: '#000' }).jpeg({ quality: 72, mozjpeg: true }) : sharp(png).png({ palette: true, quality: 92, effort: 10 })).toFile(file);
    total += fs.statSync(file).size;
    await c.close();
  }
  await b.close();
  console.log(ART.length, 'pictures,', Math.round(total / 1024), 'KB');
})();
