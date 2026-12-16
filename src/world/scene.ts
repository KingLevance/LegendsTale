/* Everything drawn. It reads the simulation each frame and never changes it: the ground and props are built once, the
   figures, missiles and effects are moved to match the sim. */
import * as THREE from 'three';
import { ELEMENT_COLOR } from '../engine/content';
import { buildHubProps, buildObstacles, figureGeometry, glow, monsterRig, PALETTES, part, Rig, soldierRig, toon, wizardRig } from './art';
import type { Input } from './input';
import type { Effect, Sim, Unit } from './sim';

/** What the scene needs to know that the sim doesn't: colours. */
export interface Look {
  robe: string;
  /** Staff tip colour. */
  orb: string;
  /** Banner colours of your side and theirs. */
  teams: [string, string];
}

const SHOT_COLOR: Record<string, string> = { ...ELEMENT_COLOR, arrow: '#f4ead2', spit: '#9be35a' };
const MAX_SHOTS = 80;
const MAX_EFFECTS = 28;
const MAX_PICKUPS = 40;
const NEUTRAL = new THREE.Color('#f2f2f2');

interface UnitView {
  rig: Rig;
  bar: THREE.Group;
  fill: THREE.Mesh;
  base: THREE.Color;
}

interface BannerView {
  cloth: THREE.Mesh;
  ring: THREE.Mesh;
  mat: THREE.MeshToonMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

export class WorldScene {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private sun: THREE.DirectionalLight;
  private geo = figureGeometry();
  private hero: Rig;
  private ward: THREE.Mesh;
  private units = new Map<number, UnitView>();
  private shots: THREE.Mesh[] = [];
  private shotMats = new Map<string, THREE.MeshBasicMaterial>();
  private effects: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private pickups: THREE.Mesh[] = [];
  private pickupMats = { gold: toon('#ffd24a', { emissive: '#c98a00', emissiveIntensity: 0.5 }), mana: glow('#6fb6ff'), health: glow('#ff6b8a') };
  private banners: BannerView[] = [];
  private aimRing: THREE.Mesh;
  private spin: THREE.Object3D[] = [];
  private keepers: Rig[] = [];
  private teamColors: [THREE.Color, THREE.Color];
  private fx = {
    sphere: new THREE.SphereGeometry(1, 14, 10),
    ring: new THREE.TorusGeometry(1, 0.06, 6, 32).rotateX(Math.PI / 2),
    beam: new THREE.CylinderGeometry(0.09, 0.09, 1, 5).rotateX(Math.PI / 2),
    shot: new THREE.SphereGeometry(1, 10, 8),
    arrow: new THREE.BoxGeometry(0.5, 0.5, 5),
    coin: new THREE.CylinderGeometry(0.32, 0.32, 0.09, 12).rotateX(Math.PI / 2),
    mote: new THREE.OctahedronGeometry(0.34, 0),
    bar: new THREE.PlaneGeometry(1, 0.13),
  };
  private barBack = glow('#1c1c28', 0.7);
  private barMats = [glow('#5fe07a'), glow('#ff5a4a')];
  private clock = 0;
  private camDistance = 9;
  private tmp = new THREE.Vector3();

  constructor(sim: Sim, look: Look, width: number, height: number) {
    const arena = sim.arena;
    const pal = PALETTES[arena.biome];
    this.teamColors = [new THREE.Color(look.teams[0]), new THREE.Color(look.teams[1])];
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 400);
    this.scene.background = new THREE.Color(pal.sky);
    this.scene.fog = new THREE.Fog(pal.sky, pal.fog[0], pal.fog[1]);

    this.sun = new THREE.DirectionalLight(pal.sun, pal.sunPower);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -34;
    sc.right = sc.top = 34;
    sc.far = 140;
    this.scene.add(this.sun, this.sun.target, new THREE.HemisphereLight('#ffffff', pal.groundA, pal.ambient));

    this.scene.add(this.buildGround(sim));
    if (arena.kind === 'hub') {
      const props = buildHubProps(arena.obstacles);
      this.spin = props.spin;
      this.scene.add(props.group, buildObstacles(arena.obstacles, arena.heightAt, arena.biome));
      // A keeper stands at each station, facing the plaza.
      arena.stations.forEach((s, i) => {
        const rig = wizardRig(this.geo, s.color, '#ffe27a', ['#ffd9b5', '#c98d5e', '#f1c08f', '#8d5a3b'][i % 4]);
        rig.root.position.set(s.x * 1.08, 0, s.z * 1.08);
        rig.root.rotation.y = Math.atan2(-s.x, -s.z);
        this.keepers.push(rig);
        this.scene.add(rig.root);
      });
    } else {
      this.scene.add(buildObstacles(arena.obstacles, arena.heightAt, arena.biome));
      for (const pt of sim.battle?.points ?? []) this.banners.push(this.buildBanner(pt.x, arena.heightAt(pt.x, pt.z), pt.z));
    }

    this.hero = wizardRig(this.geo, look.robe, look.orb);
    this.ward = part(this.fx.sphere, glow('#ffe27a', 0.25));
    this.ward.scale.setScalar(1.5);
    this.ward.position.y = 1;
    this.hero.root.add(this.ward);
    this.scene.add(this.hero.root);

    this.aimRing = part(new THREE.TorusGeometry(1, 0.07, 6, 28).rotateX(Math.PI / 2), glow('#ffffff', 0.9));
    this.scene.add(this.aimRing);

    for (let i = 0; i < MAX_SHOTS; i++) {
      const m = part(this.fx.shot, glow('#ffffff'));
      m.visible = false;
      this.shots.push(m);
      this.scene.add(m);
    }
    for (let i = 0; i < MAX_EFFECTS; i++) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const mesh = part(this.fx.sphere, mat);
      mesh.visible = false;
      this.effects.push({ mesh, mat });
      this.scene.add(mesh);
    }
    for (let i = 0; i < MAX_PICKUPS; i++) {
      const m = part(this.fx.coin, this.pickupMats.gold);
      m.visible = false;
      this.pickups.push(m);
      this.scene.add(m);
    }
  }

  private buildGround(sim: Sim) {
    const arena = sim.arena;
    const pal = PALETTES[arena.biome];
    const a = new THREE.Color(pal.groundA);
    const b = new THREE.Color(pal.groundB);
    const c = new THREE.Color();
    let geo: THREE.BufferGeometry;
    if (arena.round) {
      // The plaza: rings of pale stone, with a darker rim where the houses stand.
      geo = new THREE.CircleGeometry(arena.halfX + 14, 64, 0, Math.PI * 2);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const d = Math.hypot(pos.getX(i), pos.getZ(i));
        c.copy(d > arena.halfX - 4 ? b : a);
        colors.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    } else {
      const sx = 60;
      const sz = 110;
      geo = new THREE.PlaneGeometry(arena.halfX * 2 + 60, arena.halfZ * 2 + 60, sx, sz);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, arena.heightAt(x, z));
        // Broad soft patches of the second ground colour.
        const t = 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.06 + x * 0.03);
        c.copy(a).lerp(b, t);
        colors.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
    }
    const ground = new THREE.Mesh(geo, toon('#ffffff', { vertexColors: true }));
    ground.receiveShadow = true;
    const group = new THREE.Group();
    group.add(ground);
    if (arena.round) {
      // Coloured rings set into the plaza floor.
      [8, 15.5, 23].forEach((r, i) => {
        const ring = part(new THREE.RingGeometry(r, r + 0.7, 64).rotateX(-Math.PI / 2), toon(['#e9c46a', '#c79bff', '#7ec8ff'][i]), 0, 0.02, 0);
        ring.receiveShadow = true;
        group.add(ring);
      });
    }
    return group;
  }

  private buildBanner(x: number, y: number, z: number): BannerView {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mat = toon('#f2f2f2', { side: THREE.DoubleSide });
    const ringMat = glow('#f2f2f2', 0.8);
    const cloth = part(new THREE.PlaneGeometry(2.4, 1.5), mat, 1.3, 5.6, 0, true);
    const ring = part(new THREE.RingGeometry(6.6, 7, 48).rotateX(-Math.PI / 2), ringMat, 0, 0.12, 0);
    g.add(part(new THREE.CylinderGeometry(0.12, 0.16, 7, 8), toon('#8a5a34'), 0, 3.5, 0, true), part(new THREE.SphereGeometry(0.25, 8, 6), toon('#ffd24a'), 0, 7.1, 0), cloth, ring);
    g.add(part(new THREE.CylinderGeometry(1.3, 1.5, 0.4, 12), toon('#cfc8ba'), 0, 0.2, 0, true));
    this.scene.add(g);
    return { cloth, ring, mat, ringMat };
  }

  private viewOf(u: Unit): UnitView {
    let v = this.units.get(u.uid);
    if (v) return v;
    const monster = u.def.kind === 'fiend' || u.def.kind === 'spitter' || u.def.kind === 'boss';
    const rig = monster ? monsterRig(this.geo, u.def.kind) : soldierRig(this.geo, u.def.kind, '#' + this.teamColors[u.team].getHexString(), u.uid);
    rig.root.scale.setScalar(u.def.scale);
    const bar = new THREE.Group();
    const fill = part(this.fx.bar, this.barMats[u.team]);
    fill.position.z = 0.01;
    bar.add(part(this.fx.bar, this.barBack), fill);
    bar.scale.setScalar(u.def.kind === 'boss' ? 3 : 1.1);
    this.scene.add(rig.root, bar);
    v = { rig, bar, fill, base: rig.tint.color.clone() };
    this.units.set(u.uid, v);
    return v;
  }

  private shotMat(element: string) {
    let m = this.shotMats.get(element);
    if (!m) {
      m = glow(SHOT_COLOR[element] ?? '#ffffff');
      this.shotMats.set(element, m);
    }
    return m;
  }

  private drawEffect(slot: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }, e: Effect) {
    const { mesh, mat } = slot;
    const t = e.age / e.life;
    mat.color.set(SHOT_COLOR[e.element] ?? '#ffffff');
    mat.opacity = 0.75 * (1 - t);
    mesh.rotation.set(0, 0, 0);
    if (e.kind === 'zap') {
      // A beam from one point to the other, flickering.
      mesh.geometry = this.fx.beam;
      const dx = e.x2 - e.x;
      const dy = e.y2 - e.y;
      const dz = e.z2 - e.z;
      mesh.position.set(e.x + dx / 2, e.y + dy / 2, e.z + dz / 2);
      mesh.lookAt(e.x2, e.y2, e.z2);
      const w = 1 + Math.sin(this.clock * 90) * 0.6;
      mesh.scale.set(w, w, Math.hypot(dx, dy, dz));
      mat.opacity = 1 - t * 0.6;
    } else if (e.kind === 'nova' || e.kind === 'heal') {
      mesh.geometry = this.fx.ring;
      mesh.position.set(e.x, e.y, e.z);
      const r = e.radius * (0.15 + 0.85 * t);
      mesh.scale.set(r, 1 + (e.kind === 'heal' ? 8 * t : 2), r);
    } else {
      mesh.geometry = this.fx.sphere;
      mesh.position.set(e.x, e.y, e.z);
      mesh.scale.setScalar(e.radius * (0.3 + 0.7 * t));
    }
  }

  update(sim: Sim, input: Input, aim: Unit | null, dt: number) {
    this.clock += dt;
    const p = sim.player;
    const cam = this.camera;

    this.sun.position.set(p.x + 30, p.y + 55, p.z + 22);
    this.sun.target.position.set(p.x, p.y, p.z);
    for (const o of this.spin) o.rotation.z += dt * 0.8;
    this.keepers.forEach((k, i) => (k.body.position.y = Math.sin(this.clock * 2 + i) * 0.04));

    // --- Third-person camera, a little over the right shoulder so you can see what you're aiming at.
    const sy = Math.sin(input.camYaw);
    const cy = Math.cos(input.camYaw);
    // Pull the camera in (smoothly) rather than let a tree or a house come between it and you.
    const want = this.clearDistance(sim, sy * Math.cos(input.camPitch), cy * Math.cos(input.camPitch), input.camDistance);
    this.camDistance += (want - this.camDistance) * Math.min(1, (want < this.camDistance ? 14 : 4) * Math.max(dt, 0.016));
    const d = this.camDistance;
    const side = Math.min(1.4, d * 0.14);
    const cx = p.x + sy * Math.cos(input.camPitch) * d + cy * side;
    const cz = p.z + cy * Math.cos(input.camPitch) * d - sy * side;
    const camY = Math.max(p.y + 1.7 + Math.sin(input.camPitch) * d, sim.arena.heightAt(cx, cz) + 0.8);
    cam.position.set(cx, camY, cz);
    cam.lookAt(p.x + cy * side - sy * 6, p.y + 1.7, p.z - sy * side - cy * 6);

    // --- You.
    const h = this.hero;
    h.root.visible = true;
    h.root.position.set(p.x, p.y, p.z);
    h.root.rotation.y = p.yaw;
    const down = p.down > 0;
    const run = Math.min(1, p.speed / 6);
    h.body.rotation.x = down ? -Math.PI / 2 : run * 0.14;
    h.body.position.y = down ? 0.45 : Math.abs(Math.sin(this.clock * 11)) * 0.12 * run;
    // Casting thrusts the staff forward.
    h.arm.rotation.x = p.casting > 0 ? 1.25 : Math.sin(this.clock * 11) * 0.25 * run;
    if (h.orb) h.orb.scale.setScalar(p.casting > 0 ? 1.7 : 1 + Math.sin(this.clock * 4) * 0.1);
    h.tint.emissive.set(p.flash > 0 ? '#ff2020' : '#000000');
    h.tint.emissiveIntensity = p.flash > 0 ? 0.9 : 0;
    this.ward.visible = p.shield > 0 || p.safe > 0.3;

    // --- Soldiers and monsters.
    const seen = new Set<number>();
    for (const u of sim.units) {
      const v = this.viewOf(u);
      seen.add(u.uid);
      const alive = u.state !== 'dead';
      v.rig.root.visible = v.bar.visible = alive;
      if (!alive) continue;
      v.rig.root.position.set(u.x, u.y, u.z);
      v.rig.root.rotation.y = u.yaw;
      const step = u.moving ? Math.abs(Math.sin(this.clock * 10 + u.uid)) : 0;
      v.rig.body.position.y = step * 0.14;
      // A wind-up leans back with the weapon raised; the blow comes down in the recovery.
      const wind = u.state === 'windup';
      v.rig.body.rotation.x = wind ? -0.25 : u.state === 'recover' && u.timer > u.def.rate - 0.2 ? 0.35 : 0;
      v.rig.arm.rotation.x = wind ? -2.2 : u.state === 'recover' && u.timer > u.def.rate - 0.25 ? 1.1 : u.moving ? Math.sin(this.clock * 10 + u.uid) * 0.4 : 0;
      if (u.def.kind === 'boss') v.rig.body.scale.setScalar(wind ? 1.15 : 1);
      const m = v.rig.tint;
      if (u.flash > 0) m.emissive.set('#ff3030');
      else if (wind && u.team === 1) m.emissive.set('#ff8a00');
      else if (u.slow > 0) m.emissive.set('#3aa8ff');
      else if (u.burn > 0) m.emissive.set('#ff5a10');
      else m.emissive.set('#000000');
      m.emissiveIntensity = u.flash > 0 ? 1 : 0.45;
      // Health bar over the head, facing the camera; hidden far away so the field stays readable.
      const far = Math.hypot(u.x - p.x, u.z - p.z) > 45;
      v.bar.visible = !far && (u.hp < u.maxHp || u.team === 1);
      if (v.bar.visible) {
        v.bar.position.set(u.x, u.y + u.def.scale * 2.15 + 0.3, u.z);
        v.bar.quaternion.copy(cam.quaternion);
        const f = Math.max(0.02, u.hp / u.maxHp);
        v.fill.scale.x = f;
        v.fill.position.x = -(1 - f) / 2;
      }
    }
    for (const [uid, v] of this.units) {
      if (seen.has(uid)) continue;
      this.scene.remove(v.rig.root, v.bar);
      this.units.delete(uid);
    }

    // --- The ring under whatever you're aiming at.
    this.aimRing.visible = !!aim;
    if (aim) {
      const s = aim.def.scale * (0.8 + Math.sin(this.clock * 8) * 0.06);
      this.aimRing.position.set(aim.x, aim.y + 0.12, aim.z);
      this.aimRing.scale.set(s, 1, s);
    }

    // --- Missiles.
    this.shots.forEach((mesh, i) => {
      const s = sim.projectiles[i];
      mesh.visible = !!s;
      if (!s) return;
      mesh.material = this.shotMat(s.element);
      mesh.position.set(s.x, s.y, s.z);
      if (s.element === 'arrow') {
        mesh.geometry = this.fx.arrow;
        mesh.scale.setScalar(s.size);
        mesh.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz);
      } else {
        mesh.geometry = this.fx.shot;
        mesh.scale.setScalar(s.size * (1 + Math.sin(this.clock * 30 + s.id) * 0.15));
      }
    });

    // --- Bursts, rings and lightning.
    this.effects.forEach((slot, i) => {
      const e = sim.effects[i];
      slot.mesh.visible = !!e;
      if (e) this.drawEffect(slot, e);
    });

    // --- Coins and motes left on the field.
    this.pickups.forEach((mesh, i) => {
      const k = sim.pickups[i];
      mesh.visible = !!k && (k.life > 4 || Math.sin(this.clock * 14) > 0); // blink before vanishing
      if (!k) return;
      mesh.geometry = k.kind === 'gold' ? this.fx.coin : this.fx.mote;
      mesh.material = this.pickupMats[k.kind];
      mesh.position.set(k.x, k.y + 0.7 + Math.sin(this.clock * 3 + k.id) * 0.15, k.z);
      mesh.rotation.y = this.clock * 3 + k.id;
    });

    // --- Banners take the colour of whoever holds them, and rise as they're taken.
    const pts = sim.battle?.points ?? [];
    this.banners.forEach((b, i) => {
      const pt = pts[i];
      if (!pt) return;
      const side = pt.progress >= 0 ? this.teamColors[0] : this.teamColors[1];
      b.mat.color.copy(NEUTRAL).lerp(side, Math.abs(pt.progress));
      b.ringMat.color.copy(b.mat.color);
      b.cloth.position.y = 3.2 + 2.6 * Math.abs(pt.progress);
      b.cloth.rotation.y = Math.sin(this.clock * 2 + i) * 0.25;
    });
  }

  /** How far back the camera can sit along its line from the hero before something tall gets in the way. */
  private clearDistance(sim: Sim, dx: number, dz: number, max: number): number {
    const p = sim.player;
    let best = max;
    for (const o of sim.arena.obstacles) {
      if (o.h < 2.5) continue; // low cover doesn't block the view
      const ox = o.x - p.x;
      const oz = o.z - p.z;
      const r = (o.kind === 'tree' ? 1.5 * o.s : o.r) + 0.7;
      const along = ox * dx + oz * dz;
      if (along <= 0 || along - r > best) continue;
      if (Math.abs(ox * dz - oz * dx) < r) best = Math.min(best, Math.max(2.2, along - r));
    }
    return best;
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.render(this.scene, this.camera);
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** Where a point in the world lands on screen (0..1 each way), or null if it's behind the camera. */
  project(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = this.tmp.set(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  }

  dispose() {
    const mats = new Set<THREE.Material>();
    const geos = new Set<THREE.BufferGeometry>();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) mats.add(x);
    });
    Object.values(this.geo).forEach((g) => geos.add(g));
    Object.values(this.fx).forEach((g) => geos.add(g));
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }
}
