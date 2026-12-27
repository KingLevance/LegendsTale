/* Takes the pets' portraits (assets/icons/pet_*.png) in the game itself, so they're just as they are there: build the web
   version, serve it, and run `node scripts/pet-portraits.cjs http://localhost:8766`; then scripts/shrink-icons.py. */
/* global __dirname, __runtime, __scene, __renderer, __makePet */
const { chromium } = require('playwright');
const { readFileSync, writeFileSync } = require('node:fs');
const src = readFileSync(`${__dirname}/../src/engine/pets.ts`, 'utf8');
const kinds = /PET_KINDS = \[(.*?)\]/.exec(src)[1].match(/\w+/g);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 256, height: 256 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => !/play\(\)/.test(e.message) && console.log('ERR', e.message));
  await p.addInitScript(() => { globalThis.__LEGENDSTALE_TEST__ = true; globalThis.__MODE = { kind: 'hub' }; });
  await p.goto(process.argv[2]);
  await p.waitForSelector('input');
  await p.fill('input', 'Aria');
  await p.click('text=School of Embers', { force: true });
  await p.click('text=Begin', { force: true });
  await p.waitForFunction(() => globalThis.__runtime?.mode.kind === 'hub' && globalThis.__renderer && !document.body.innerText.includes('TIP'), null, { timeout: 90000 });
  await p.evaluate(() => { const r = __runtime; r.frame = () => {}; __scene.update = () => {}; __scene.render = () => {}; });
  for (const kind of kinds) for (const age of ['baby', 'teen', 'adult']) {
    const url = await p.evaluate(async ([kind, age]) => {
      const s = __scene, g = __renderer, v = await __makePet(kind, age);
      const size = v.obj.scale.x, fly = kind === 'skyray' || kind === 'windsprite';
      for (let i = 0; i < 100; i++) v.update(1 / 60, { speed: 0, turning: 0, aloft: fly ? 1 : 0 });
      if (kind === 'umbercat' || kind === 'emberbear') { v.body.act('sit'); for (let i = 0; i < 60; i++) v.update(1 / 60, { speed: 0, turning: 0 }); }
      v.obj.position.set(0, 300, 0);
      v.obj.rotation.y = kind === 'skyray' ? 0.7 : 0.55;
      const shown = s.scene.children.map((o) => [o, o.visible]);
      for (const [o] of shown) o.visible = !!o.isLight;
      s.scene.add(v.obj);
      v.obj.updateMatrixWorld(true);
      const fog = s.scene.fog, bg = s.scene.background;
      s.scene.fog = null; s.scene.background = null;
      const cam = s.camera.clone();
      cam.aspect = 1; cam.fov = 24; cam.near = 0.05; cam.updateProjectionMatrix();
      const far = ({ skyray: 2.1, emberbear: 3.7, slatepangolin: 3.9, umbercat: 3.8, windsprite: 2.8 }[kind] ?? 3) * size;
      cam.position.set(0, 300 + size * (kind === 'skyray' ? 1.5 : 0.75), far); cam.lookAt(0, 300 + size * ({ skyray: 0.05, emberbear: 0.58, umbercat: 0.56 }[kind] ?? 0.5), 0); cam.updateMatrixWorld();
      // (To a picture of its own, for what's round it to be see-through.)
      const w = 320, h = 320, px = new Uint8Array(w * h * 4);
      const to = s.post.a.clone();
      to.setSize(w, h);
      to.depthBuffer = true;
      g.setRenderTarget(to);
      g.setClearColor(0x000000, 0);
      g.clear();
      g.render(s.scene, cam);
      g.readRenderTargetPixels(to, 0, 0, w, h, px);
      g.setRenderTarget(null);
      to.dispose();
      const srgb = (n) => 255 * (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);
      for (let i = 0; i < px.length; i++) if (i % 4 < 3) px[i] = srgb(px[i] / 255);
      const c = document.createElement('canvas'); [c.width, c.height] = [w, h];
      const x = c.getContext('2d'), im = x.createImageData(w, h);
      for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      x.putImageData(im, 0, 0);
      const o = document.createElement('canvas'); o.width = o.height = 160;
      o.getContext('2d').drawImage(c, 0, 0, 160, 160);
      s.scene.remove(v.obj); v.dispose();
      for (const [q, on] of shown) q.visible = on;
      s.scene.fog = fog; s.scene.background = bg;
      return o.toDataURL('image/png');
    }, [kind, age]);
    writeFileSync(`${__dirname}/../assets/icons/pet_${kind}_${age}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
