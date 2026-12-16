/* Everything drawn: sky and sun, the ground, trees, the camp, the hero and the creatures. It reads the simulation each
   frame and never changes it. The shapes are simple placeholders: swap them for GLB models as the game's art arrives. */
import * as THREE from 'three';
import type { ClassId } from '../engine/types';
import type { Input } from './input';
import { dayFraction, Enemy, Sim } from './sim';
import { CAMP, WORLD_SIZE } from './terrain';

const HERO_COLOR: Record<ClassId, string> = { warrior: '#3f6fd8', mage: '#8a4fd8', ranger: '#3f9a52' };

const SKY_DAY = new THREE.Color('#8ec5ff');
const SKY_DUSK = new THREE.Color('#f29a6b');
const SKY_NIGHT = new THREE.Color('#0d1430');

interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  arm?: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
}

function mat(color: string, extra: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
}

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, cast = true) {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}

function heroRig(classId: ClassId): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const cloth = mat(HERO_COLOR[classId]);
  const skin = mat('#f1c9a5');
  const torso = mesh(new THREE.CapsuleGeometry(0.38, 0.7, 4, 12), cloth);
  torso.position.y = 0.95;
  const head = mesh(new THREE.SphereGeometry(0.3, 16, 12), skin);
  head.position.y = 1.72;
  body.add(torso, head);
  // The sword arm swings from the shoulder.
  const arm = new THREE.Group();
  arm.position.set(0.45, 1.3, 0);
  const blade = mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), mat('#d8dde6', { metalness: 0.6, roughness: 0.3 }));
  blade.position.set(0, -0.2, 0.55);
  arm.add(blade);
  body.add(arm);
  root.add(body);
  return { root, body, arm, materials: [cloth, skin] };
}

function enemyRig(e: Enemy): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const skin = mat(e.def.color);
  const blob = mesh(new THREE.SphereGeometry(0.6, 18, 14), skin);
  blob.scale.set(1, 0.85, 1.15);
  blob.position.y = 0.55;
  const eyeM = mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.09, 8, 6), eyeM, false);
    eye.position.set(0.2 * s, 0.75, 0.55);
    body.add(eye);
  }
  body.add(blob);
  body.scale.setScalar(e.def.scale);
  root.add(body);
  return { root, body, materials: [skin] };
}

export class WorldScene {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private sun = new THREE.DirectionalLight('#fff4e0', 2.2);
  private hemi = new THREE.HemisphereLight('#cfe6ff', '#4a5a2a', 1.1);
  private fireLight = new THREE.PointLight('#ff9a40', 0, 14, 1.6);
  private hero: Rig;
  private enemies = new Map<number, Rig>();
  private clock = 0;

  constructor(sim: Sim, classId: ClassId, width: number, height: number) {
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 400);
    this.scene.fog = new THREE.Fog(SKY_DAY.clone(), 60, 170);
    this.scene.background = SKY_DAY.clone();

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -30;
    sc.right = sc.top = 30;
    sc.far = 120;
    this.scene.add(this.sun, this.sun.target, this.hemi);

    this.scene.add(this.buildGround(sim), this.buildTrees(sim), this.buildCamp(sim));

    this.hero = heroRig(classId);
    this.scene.add(this.hero.root);
    for (const e of sim.enemies) {
      const rig = enemyRig(e);
      this.enemies.set(e.uid, rig);
      this.scene.add(rig.root);
    }
  }

  private buildGround(sim: Sim) {
    const seg = 128;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const low = new THREE.Color('#5d9b3c');
    const high = new THREE.Color('#9a8f5a');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const h = sim.terrain.heightAt(pos.getX(i), pos.getZ(i));
      pos.setY(i, h);
      c.copy(low).lerp(high, Math.min(1, Math.max(0, (h + 2) / 14)));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    ground.receiveShadow = true;
    return ground;
  }

  private buildTrees(sim: Sim) {
    const group = new THREE.Group();
    const trees = sim.terrain.trees;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2, 6), mat('#6b4a2f'), trees.length);
    const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 3.6, 8), mat('#2f6b34'), trees.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    trees.forEach((t, i) => {
      const y = sim.terrain.heightAt(t.x, t.z);
      const s = t.r * 1.4;
      m.compose(new THREE.Vector3(t.x, y + 1 * s, t.z), q, new THREE.Vector3(s, s, s));
      trunk.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(t.x, y + 3.6 * s, t.z), q, new THREE.Vector3(s, s, s));
      crown.setMatrixAt(i, m);
    });
    for (const im of [trunk, crown]) {
      im.castShadow = true;
      im.receiveShadow = true;
      group.add(im);
    }
    return group;
  }

  private buildCamp(sim: Sim) {
    const g = new THREE.Group();
    g.position.set(CAMP.x, sim.terrain.heightAt(CAMP.x, CAMP.z), CAMP.z);
    const log = mat('#5a3b22');
    for (let i = 0; i < 4; i++) {
      const l = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), log);
      l.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 4);
      l.rotation.order = 'YXZ';
      l.rotation.y = (i * Math.PI) / 2;
      l.position.y = 0.12;
      g.add(l);
    }
    const flame = mesh(new THREE.ConeGeometry(0.35, 0.9, 8), mat('#ffb347', { emissive: '#ff7a1a', emissiveIntensity: 2 }), false);
    flame.position.y = 0.55;
    flame.name = 'flame';
    this.fireLight.position.y = 1.2;
    g.add(flame, this.fireLight);
    return g;
  }

  update(sim: Sim, input: Input, dt: number) {
    this.clock += dt;
    const p = sim.player;

    // --- Sun, sky and the campfire through the day.
    const f = dayFraction(sim);
    const sunAngle = (f - 0.25) * Math.PI * 2; // up at 0.25, overhead at 0.5, down at 0.75
    const up = Math.sin(sunAngle);
    const daylight = Math.min(1, Math.max(0, up * 3 + 0.2));
    this.sun.position.set(p.x + Math.cos(sunAngle) * 50, p.y + Math.max(8, up * 60), p.z + 25);
    this.sun.target.position.set(p.x, p.y, p.z);
    this.sun.intensity = 2.2 * daylight;
    this.hemi.intensity = 0.25 + 0.85 * daylight;
    const sky = (this.scene.background as THREE.Color).copy(SKY_NIGHT).lerp(SKY_DAY, daylight);
    if (daylight > 0 && daylight < 0.8) sky.lerp(SKY_DUSK, (1 - Math.abs(daylight - 0.4) / 0.4) * 0.45);
    (this.scene.fog as THREE.Fog).color.copy(sky);
    this.fireLight.intensity = (1 - daylight) * 6 + 1.5 + Math.sin(this.clock * 13) * 0.4;

    // --- The hero: bob while running, swing the sword when attacking.
    const h = this.hero;
    h.root.position.set(p.x, p.y, p.z);
    h.root.rotation.y = p.yaw;
    const run = Math.min(1, p.speed / 6);
    h.body.position.y = Math.abs(Math.sin(this.clock * 11)) * 0.12 * run;
    h.body.rotation.x = run * 0.12;
    if (h.arm) {
      const swing = p.attack > 0 ? 1 - p.attack / 0.38 : 0;
      h.arm.rotation.x = swing > 0 ? -1.6 + swing * 2.6 : -0.3;
      h.arm.rotation.y = swing > 0 ? 0.9 - swing * 1.8 : 0;
    }

    // --- Creatures: hidden when dead, puffed up in a wind-up, red when hit.
    for (const e of sim.enemies) {
      const rig = this.enemies.get(e.uid)!;
      rig.root.visible = e.state !== 'dead';
      if (!rig.root.visible) continue;
      rig.root.position.set(e.x, e.y, e.z);
      rig.root.rotation.y = e.yaw;
      const wind = e.state === 'windup' ? 1 + 0.25 * Math.min(1, (0.65 - e.timer) / 0.65) : 1;
      const hop = e.state === 'chase' ? Math.abs(Math.sin(this.clock * 9 + e.uid)) * 0.25 : 0;
      rig.body.scale.set(e.def.scale * wind, e.def.scale / Math.sqrt(wind), e.def.scale * wind);
      rig.body.position.y = hop;
      rig.body.rotation.x = e.state === 'windup' ? -0.35 : e.state === 'recover' ? 0.25 : 0;
      const m = rig.materials[0];
      m.emissive.set(e.flash > 0 ? '#ff2020' : e.state === 'windup' ? '#ff8a00' : '#000000');
      m.emissiveIntensity = e.flash > 0 ? 1.2 : e.state === 'windup' ? 0.5 : 0;
    }

    // --- Third-person camera orbiting the hero, kept above the ground.
    const d = input.camDistance;
    const cx = p.x + Math.sin(input.camYaw) * Math.cos(input.camPitch) * d;
    const cz = p.z + Math.cos(input.camYaw) * Math.cos(input.camPitch) * d;
    const cy = Math.max(p.y + 1.4 + Math.sin(input.camPitch) * d, sim.terrain.heightAt(cx, cz) + 0.8);
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(p.x, p.y + 1.4, p.z);
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.render(this.scene, this.camera);
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((x) => x.dispose());
    });
  }
}
