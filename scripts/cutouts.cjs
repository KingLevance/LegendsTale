/* Takes the pictures on the cards in the inventory (assets/icons/cut_*.png: every form, and every weapon) in the game itself,
   with nothing behind them: build the web version, serve it, and run
   `node scripts/cutouts.cjs http://localhost:8766 <a place for the raw pictures> [some,of,them]`. */
/* global Buffer, __dirname, __runtime, __scene, __renderer, __shoot */
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const sharp = require('sharp');
const read = (f) => readFileSync(`${__dirname}/../src/engine/${f}.ts`, 'utf8');
const src = read('outfits');
const [, , url, raw, some] = process.argv;
const only = some?.split(',');
const pick = (ids) => ids.filter((i) => !only || only.includes(i));
const forms = pick([...src.matchAll(/^ {2}(\w+): o\(\{ id:/gm)].map((m) => m[1]));
const arms = pick([...read('content').matchAll(/^ {2}(\w+): \{ id: '\w+'.*?kind: '\w+'.*?element: '\w+'.*?rank: \d/gm)].map((m) => m[1]));
const color = (i) => new RegExp(`id: '${i}'.*?color: '(#\\w+)'`).exec(src)?.[1] ?? null;
/** What an arm's made of, and so what it's lit with. */
const TINT = { fire: '#ff5a1f', frost: '#38b6ff', storm: '#9a5cff', arcane: '#ffb52e', earth: '#d9772a', wind: '#2fe0a0', shadow: '#a02cff', light: '#ffd76a' };
const tint = (i) => TINT[new RegExp(`^ {2}${i}: .*?element: '(\\w+)'`, 'm').exec(read('content'))?.[1]] ?? null;
const hat = (i) => new RegExp(`id: '${i}'.*?hat: '(\\w+)'`).exec(src)?.[1] ?? 'own';
const RAW = 384;
const SIZE = 168;

async function open(b) {
  const p = await (await b.newContext({ viewport: { width: 420, height: 420 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => !/play\(\)/.test(e.message) && console.log('ERR', e.message));
  await p.addInitScript(() => { globalThis.__LEGENDSTALE_TEST__ = true; globalThis.__MODE = { kind: 'hub' }; });
  await p.goto(url);
  await p.waitForSelector('input');
  await p.fill('input', 'Aria');
  await p.click('text=School of Embers');
  await p.click('text=Begin');
  await p.waitForFunction(() => globalThis.__runtime?.mode.kind === 'hub' && globalThis.__renderer && !document.body.innerText.includes('TIP'), null, { timeout: 60000 });
  await p.evaluate((n) => {
    const s = __scene, g = __renderer, draw = g.render.bind(g);
    const lights = [];
    s.scene.traverse((o) => o.isLight && lights.push(o));
    const RT = lights.find((l) => l.shadow?.map)?.shadow.map.constructor;
    if (!RT) throw new Error('nothing to draw into');
    const rt = new RT(n, n, { type: 1015, samples: 4 });
    const V = s.camera.position.constructor;
    const cam = s.camera.clone(false);
    cam.aspect = 1;
    // Only the one thing is drawn, by a camera of its own.
    globalThis.__shoot = (kind, tint) => {
      const me = s.hero.root;
      const blade = s.hero.ch?.blade;
      if (blade) Object.assign(blade, { visible: true }).scale.y = 1;
      const book = s.book?.group;
      const what = kind === 'form' ? [me] : book ? [book] : (s.hero.ch?.arms ?? []).slice(0, 1);
      if (!what.length) return null;
      me.updateMatrixWorld(true);
      const kept = [];
      for (const o of [...what, ...lights]) o.traverse((c) => { kept.push([c, c.layers.mask]); c.layers.enable(9); });
      cam.layers.set(9);
      if (kind === 'form') {
        // (Everybody's head as big as anybody else's, and in the same place.)
        const h = me.getObjectByName('head');
        if (!h) return null;
        const big = h.matrixWorld.getMaxScaleOnAxis(), at = new V().setFromMatrixPosition(h.matrixWorld);
        // (The great big ones' are no bigger for their size, on their own bones: it's how high up it is that tells.)
        const high = Math.max(1, (at.y - me.position.y) / (1.24 * big)), a = me.rotation.y + 0.36, far = 4.5 * big * high;
        globalThis.__told = [big, at.y - me.position.y].map((q) => +q.toFixed(2));
        cam.fov = 27;
        cam.up.set(0, 1, 0);
        at.y += 0.2 * big * high;
        cam.position.set(at.x + Math.sin(a) * far, at.y + 0.22 * big * high, at.z + Math.cos(a) * far);
        cam.lookAt(at);
      } else {
        // (Seen along whichever way it's thinnest, and turned so that it goes from corner to corner.)
        const root = what[0];
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(), lo = new V(1e9, 1e9, 1e9), hi = new V(-1e9, -1e9, -1e9), v = new V();
        root.traverse((o) => {
          const at = o.isMesh && o.visible && o.material?.blending !== 2 && o.geometry?.attributes.position;
          if (!at) return;
          const m = inv.clone().multiply(o.matrixWorld);
          for (let i = 0; i < at.count; i += Math.max(1, Math.floor(at.count / 400))) { v.fromBufferAttribute(at, i).applyMatrix4(m); lo.min(v); hi.max(v); }
        });
        const mid = lo.clone().add(hi).multiplyScalar(0.5), size = hi.clone().sub(lo), axes = ['x', 'y', 'z'].sort((p, q) => size[q] - size[p]);
        const unit = (k) => { const u = new V(); u[k] = 1; return u.transformDirection(root.matrixWorld); };
        const [long, wide, thin] = axes.map(unit);
        const turn = book ? 0.25 : size[axes[1]] / size[axes[0]] > 0.75 ? 0.3 : Math.PI / 4;
        const c = mid.clone().applyMatrix4(root.matrixWorld);
        const reach = (Math.cos(turn) * size[axes[0]] + Math.sin(turn) * size[axes[1]]) * 0.54 * root.matrixWorld.getMaxScaleOnAxis();
        cam.fov = 20;
        cam.up.copy(long).multiplyScalar(Math.cos(turn)).addScaledVector(wide, Math.sin(turn));
        cam.position.copy(c).addScaledVector(thin.clone().addScaledVector(wide, 0.28).normalize(), reach / Math.tan((10 * Math.PI) / 180));
        cam.lookAt(c);
      }
      cam.near = 0.05;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      const S = s.scene, { background, fog } = S, shown = me.visible, lit = lights.map((l) => l.castShadow);
      const target = g.getRenderTarget(), cleared = g.autoClear, alpha = g.getClearAlpha(), clear = g.getClearColor(new s.resColor.constructor());
      S.background = S.fog = null;
      me.visible = true;
      lights.forEach((l) => (l.castShadow = false));
      // (Lit up with its own magic, as it is in a fight.)
      const glow = s.resMats.map((m) => [m.emissiveIntensity, m.emissive.clone()]);
      if (kind !== 'form') s.resMats.forEach((m) => ((m.emissiveIntensity = 0.3), m.emissive.set(tint)));
      g.autoClear = true;
      g.setRenderTarget(rt);
      g.setClearColor(0x000000, 0);
      draw(S, cam);
      const px = new Float32Array(n * n * 4);
      g.readRenderTargetPixels(rt, 0, 0, n, n, px);
      Object.assign(S, { background, fog });
      me.visible = shown;
      lights.forEach((l, i) => (l.castShadow = lit[i]));
      s.resMats.forEach((m, i) => ((m.emissiveIntensity = glow[i][0]), m.emissive.copy(glow[i][1])));
      g.autoClear = cleared;
      g.setRenderTarget(target);
      g.setClearColor(clear, alpha);
      for (const [o, m] of kept) o.layers.mask = m;
      const out = new Uint8Array(n * n * 4), srgb = (q) => (q <= 0.0031308 ? q * 12.92 : 1.055 * q ** (1 / 2.4) - 0.055);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const i = ((n - 1 - y) * n + x) * 4, j = (y * n + x) * 4, a = Math.min(1, px[i + 3]);
          for (let k = 0; k < 3; k++) out[j + k] = Math.round(255 * Math.min(1, srgb(Math.max(0, a > 0.003 ? px[i + k] / a : 0))));
          out[j + 3] = Math.round(a * 255);
        }
      }
      let much = 0;
      for (let i = 3; i < out.length; i += 4) much += out[i] > 128 ? 1 : 0;
      if (much < n * n * 0.035) return null; // (not there yet)
      let str = '';
      for (let i = 0; i < out.length; i += 8192) str += String.fromCharCode(...out.subarray(i, i + 8192));
      return btoa(str);
    };
  }, RAW);
  return p;
}

/** Out of the raw picture: cropped to its head and shoulders (or, a weapon, turned so its head's in the right-hand corner:
    its element's mark goes in the left), a little stronger, and with a dark line round it like everything else in the game. */
async function dress(kind, id) {
  const part = { left: 0, top: 0, width: RAW, height: RAW };
  if (kind === 'form') {
    // (The broad ones keep their heads low: closer in on those, so they come as far up the card as anybody.)
    const shown = await sharp(`${raw}/${id}.png`).extractChannel(3).raw().toBuffer();
    const first = Math.floor(shown.findIndex((q) => q > 128) / RAW);
    const top = Math.round(Math.min(RAW * 0.27, Math.max(RAW * 0.1, first - RAW * 0.07)));
    const wide = Math.round(RAW * 0.78) - top;
    Object.assign(part, { left: Math.round((RAW - wide) / 2), top, width: wide, height: wide });
  }
  const small = await sharp(`${raw}/${id}.png`).extract(part).resize(SIZE, SIZE).toBuffer();
  let flop = false;
  if (kind !== 'form') {
    const { data } = await sharp(small).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    let [l, r] = [0, 0];
    for (let y = 0; y < SIZE / 2; y++) for (let x = 0; x < SIZE; x++) if (x < SIZE / 2) l += data[y * SIZE + x]; else r += data[y * SIZE + x];
    flop = l > r * 1.15;
  }
  const art = await sharp(small).flop(flop).modulate({ brightness: 1.08, saturation: 1.22 }).png().toBuffer();
  const edge = await sharp(art).extractChannel(3).blur(2.4).linear(7, -330).raw().toBuffer();
  const line = await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#1a0f12' } }).joinChannel(edge, { raw: { width: SIZE, height: SIZE, channels: 1 } }).png().toBuffer();
  await sharp(line).composite([{ input: art }]).png({ palette: true, colours: 160 }).toFile(`${__dirname}/../assets/icons/cut_${id}.png`);
}
async function save(kind, id, b64) {
  if (!b64) return console.log('nothing of', id);
  await sharp(Buffer.from(b64, 'base64'), { raw: { width: RAW, height: RAW, channels: 4 } }).png().toFile(`${raw}/${id}.png`);
  await dress(kind, id);
}

(async () => {
  // (`again` for the address: the same raw pictures, done over.)
  if (url === 'again') return void (await Promise.all([...forms.map((id) => dress('form', id)), ...arms.map((id) => dress('arm', id))]));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const jobs = [...forms.map((id) => ['form', id]), ...arms.map((id) => ['arm', id])];
  // (Three at it at once.)
  await Promise.all([0, 1, 2].map(async () => {
    const p = await open(b);
    for (let job; (job = jobs.shift()); ) {
      const [kind, id] = job;
      await p.evaluate(([k, i, robe, headwear]) => {
        const r = __runtime, form = k === 'form';
        __scene.hero.gone = true;
        r.setLook({ ...r.look, robe: form ? robe : null, weapon: form ? 'wand' : i, appearance: { ...r.look.appearance, outfit: form ? i : 'wizard', headwear: form ? headwear : 'own', weapon: !form, hat: true, cape: true } });
      }, [kind, id, color(id), hat(id)]);
      // (Its model has to be fetched and unpacked first, and then be standing still.)
      await p.waitForFunction(() => !__scene.hero.gone && (__scene.hero.ch || __scene.book), null, { timeout: 20000 }).catch(() => console.log('never came:', id));
      await p.waitForTimeout(kind === 'form' ? 1500 : 700);
      let got = null;
      for (let n = 0; n < 5 && !(got = await p.evaluate(([k, t]) => __shoot(k, t), [kind, tint(id)])); n++) await p.waitForTimeout(1200);
      if (process.env.TELL) console.log(id, await p.evaluate(() => globalThis.__told));
      await save(kind, id, got);
    }
  }));
  await b.close();
})();
