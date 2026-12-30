/* Takes the portraits of the people in the city and of whoever's hunted (assets/icons/head_*.png), in the game itself, for the
   cards on the Quests page: build the web version, serve it, and run
   `node scripts/heads.cjs http://localhost:8766 <a save, as JSON> <a place for the raw pictures> hub:venn,hob school-fire:teacher pets:tuck battle-pit:boss`.
   (Hob's only about once the first of the wind school's errands about a pet is done: a save with `quests: { 'pet-wind': 1 }`.) */
/* global Buffer, __dirname, __runtime, __scene, __renderer */
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const sharp = require('sharp');
const [, , url, save, raw, ...jobs] = process.argv;
const S = 128;
const ring = Buffer.from(`<svg width="${S}" height="${S}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#a5681f"/></linearGradient></defs><circle cx="64" cy="64" r="59" fill="none" stroke="#1d1238" stroke-width="10"/><circle cx="64" cy="64" r="59" fill="none" stroke="url(#g)" stroke-width="6"/></svg>`);
/** Who's at which of the stations. */
const AT = { orla: 'staffs', bim: 'robes', venn: 'contracts' };
const mask = Buffer.from(`<svg width="${S}" height="${S}"><circle cx="64" cy="64" r="61" fill="#fff"/></svg>`);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const job of jobs) {
    const [where, who] = job.split(':');
    const [kind, what] = where.split('-');
    const mode = kind === 'battle' ? { kind, contract: what, seed: 3 } : kind === 'school' ? { kind, school: what } : { kind, asking: true };
    const p = await (await b.newContext({ viewport: { width: 420, height: 420 }, deviceScaleFactor: 1 })).newPage();
    p.on('pageerror', (e) => !/play\(\)/.test(e.message) && console.log('ERR', job, e.message.slice(0, 200)));
    try {
      await p.addInitScript(([m, v]) => { globalThis.__LEGENDSTALE_TEST__ = true; globalThis.__MODE = m; localStorage.setItem('legendstale.save', v); }, [mode, readFileSync(save, 'utf8')]);
      await p.goto(url);
      await p.waitForSelector('text=Continue');
      await p.waitForTimeout(2500);
      await p.click('text=Continue', { force: true });
      await p.waitForFunction(() => globalThis.__runtime && globalThis.__renderer && !/TIP|Raising|Readying/.test(document.body.innerText), null, { timeout: 40000 });
      if (kind === 'battle')
        await p.waitForFunction(() => {
          const { sim } = __runtime, { hunt } = sim.battle, me = sim.player;
          me.hp = 1e6;
          if (hunt.who) return __scene.units.get(hunt.who.uid);
          me.travel = null;
          sim.units = sim.units.filter((u) => u.team === 0);
          Object.assign(me, { x: hunt.lair.x + 9, z: hunt.lair.z + 9 });
          return false;
        }, null, { timeout: 40000, polling: 400 });
      // (Past the light it comes in on.)
      await p.evaluate((n) => { for (let i = 0; i < n; i++) { __runtime.sim.player.hp = 1e6; __runtime.frame(1 / 30); } }, kind === 'battle' ? 260 : 0);
      await p.waitForTimeout(2500);
      for (const name of who.split(',')) {
        await p.evaluate(([one, at]) => {
          const s = __scene, g = __renderer;
          const root = () => (at ? s.units.get(__runtime.sim.battle.hunt.who.uid)?.body.root : s.keepers.find((k) => k.station === one)?.body.root);
          g.plain ??= g.render.bind(g);
          g.render = (sc, cam, ...a) => {
            const it = cam === s.camera && root();
            if (it) {
              sc.fog = null;
              sc.background = (s.blank ??= sc.children.find((o) => o.isLight).color.clone().set(at ? '#a83a34' : '#3f63b8'));
              if (at) __runtime.sim.battle.hunt.who.flash = 0;
              for (const o of sc.children) if (o !== it && !o.isLight) o.visible = false;
              it.visible = true;
              // (Without the glow its side has in a fight.)
              if (at) it.traverse((o) => [o.material].flat().forEach((m) => m?.emissive && (m.emissive.set('#000000'), (m.opacity = 1), (m.transparent = false))));
              const m = it.getObjectByName('head')?.matrixWorld.elements, yaw = it.rotation.y, k = it.scale.x || 1;
              const [x, y, z] = m ? [m[12], m[13], m[14]] : [it.position.x, it.position.y + 1.4 * k, it.position.z];
              const way = yaw + 0.36, far = 4.5 * k;
              cam.fov = 26; cam.near = 0.1; cam.updateProjectionMatrix();
              cam.position.set(x + Math.sin(way) * far, y + (at ? -0.2 : 0.55) * k, z + Math.cos(way) * far); cam.lookAt(x, y + 0.2 * k, z); cam.updateMatrixWorld();
            }
            g.plain(sc, cam, ...a);
          };
          for (const e of document.querySelectorAll('*')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.closest('#root')) e.style.visibility = 'hidden';
        }, [AT[name] ?? name, kind === 'battle']);
        // (Whoever's hunted won't stand still for it, nor put their shield down: the fight's stopped, and they're stood there.)
        if (kind === 'battle')
          await p.evaluate(() => {
            const s = __scene, it = s.units.get(__runtime.sim.battle.hunt.who.uid).body;
            __runtime.frame = () => {};
            s.update = () => {};
            it.ch.release();
            // (And by daylight, whatever the hour and the spells going off.)
            const sc = it.root.parent;
            for (const l of sc.children) {
              if (!l.isLight) continue;
              l.color.set('#ffffff');
              if (l.isPointLight || l.isSpotLight) l.intensity = 0;
              else l.intensity = l.isDirectionalLight ? 1.7 : 1.5;
            }
            for (let k = 0; k < 150; k++) {
              it.ch.locomote(0, false);
              it.ch.update(1 / 30);
            }
            // (Some of them stoop: back up straight, and chin up.)
            for (const n of ['spine', 'chest', 'head']) {
              const o = it.root.getObjectByName(n);
              if (!o) continue;
              it.root.updateMatrixWorld(true);
              const as = o.quaternion.clone();
              it.root.getWorldQuaternion(as);
              o.quaternion.copy(o.parent.getWorldQuaternion(o.quaternion.clone()).invert().multiply(as));
            }
          });
        await p.waitForTimeout(900);
        const id = kind === 'battle' ? what : kind === 'school' ? what : name;
        await sharp(await p.screenshot()).resize(S, S).composite([{ input: ring }, { input: mask, blend: 'dest-in' }]).png({ palette: true, colours: 128 }).toFile(`${raw}/head_${id}.png`);
        console.log('ok', id, kind === 'battle' || (await p.evaluate((n) => __scene.keepers.some((k) => k.station === n && k.body), AT[name] ?? name)) ? '' : 'BUT NOT THERE');
      }
    } catch (e) {
      console.log('NO', job, e.message.slice(0, 160));
    }
    await p.close();
  }
  await b.close();
})();
