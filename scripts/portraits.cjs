/* Takes the outfits' portraits (assets/icons/wear_*.png) in the game itself, so they're exactly what's worn: build the web
   version, serve it, and run `node scripts/portraits.cjs http://localhost:8766 <a place for the raw pictures>`. */
/* global Buffer, __dirname, __runtime, __scene, __renderer */
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const sharp = require('sharp');
const src = readFileSync(`${__dirname}/../src/engine/outfits.ts`, 'utf8');
const only = process.argv[4]?.split(',');
const ids = [...src.matchAll(/^ {2}(\w+): o\(\{ id:/gm)].map((m) => m[1]).filter((i) => !only || only.includes(i));
const color = (i) => new RegExp(`id: '${i}'.*?color: '(#\\w+)'`).exec(src)?.[1] ?? null;
const hat = (i) => new RegExp(`id: '${i}'.*?hat: '(\\w+)'`).exec(src)?.[1] ?? 'own';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 420, height: 420 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => !/play\(\)/.test(e.message) && console.log('ERR', e.message));
  await p.addInitScript(() => { globalThis.__LEGENDSTALE_TEST__ = true; globalThis.__MODE = { kind: 'hub' }; });
  await p.goto(process.argv[2]);
  await p.waitForSelector('input');
  await p.fill('input', 'Aria');
  await p.click('text=School of Embers');
  await p.click('text=Begin');
  await p.waitForFunction(() => globalThis.__runtime?.mode.kind === 'hub' && globalThis.__renderer && !document.body.innerText.includes('TIP'), null, { timeout: 60000 });
  // Only the mage, on a plain ground, from in front and a little to one side.
  await p.evaluate(() => {
    const s = __scene, g = __renderer, r = __runtime, d = g.render.bind(g);
    r.sim.player.yaw = 0;
    g.render = (sc, cam, ...a) => {
      if (cam === s.camera) {
        const me = s.hero.root;
        sc.fog = null;
        for (const o of sc.children) if (o !== me && !o.isLight && !o.target) o.visible = o.isLight || o === me;
        const { x, y, z } = me.position;
        cam.fov = 26; cam.near = 0.1; cam.updateProjectionMatrix();
        // (As high as their face is: a golem's is a good way up.)
        const h = me.getObjectByName('head'), up = h ? Math.max(0, h.matrixWorld.elements[13] - y - 1.4) : 0;
        cam.position.set(x + 1.5, y + 1.95 + up, z + 3.9 + up); cam.lookAt(x, y + 1.62 + up, z); cam.updateMatrixWorld();
      }
      d(sc, cam, ...a);
    };
    for (const e of document.querySelectorAll('*')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.closest('#root')) e.style.visibility = 'hidden';
  });
  for (const id of ids) {
    await p.evaluate(([outfit, robe, headwear]) => {
      const r = __runtime;
      r.setLook({ ...r.look, robe, weapon: 'wand', appearance: { ...r.look.appearance, outfit, headwear, weapon: false, hat: true, cape: true } });
    }, [id, color(id), hat(id)]);
    await p.waitForTimeout(+(process.env.WAIT ?? 2200));
    await p.screenshot({ path: `${process.argv[3]}/${id}.png` });
    // Set in a round badge like the rest.
    const S = 128;
    const ring = Buffer.from(`<svg width="${S}" height="${S}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#a5681f"/></linearGradient></defs><circle cx="64" cy="64" r="59" fill="none" stroke="#1a1230" stroke-width="8"/><circle cx="64" cy="64" r="58" fill="none" stroke="url(#g)" stroke-width="5"/></svg>`);
    const mask = Buffer.from(`<svg width="${S}" height="${S}"><circle cx="64" cy="64" r="61" fill="#fff"/></svg>`);
    const face = await sharp(`${process.argv[3]}/${id}.png`).extract({ left: 40, top: 40, width: 340, height: 340 }).resize(S, S).composite([{ input: ring }, { input: mask, blend: 'dest-in' }]).png({ palette: true, colours: 128 }).toBuffer();
    await sharp(face).toFile(`${__dirname}/../assets/icons/wear_${id}.png`);
  }
  await b.close();
})();
