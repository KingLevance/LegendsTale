import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { CUTS } from '../cuts';
import { bodyOf, DOES, type Drill, drilled, learn, lent, limbsOf, rowAt, thinned } from '../drill';
import { GAITS } from '../gait';
import { goOn, handOn, keepUp, midway, type Ranker, ranker, takeOn } from '../ranks';
import type { Unit } from '../sim';
import { COVERS, puppet } from './puppet';

/** A man of a sort: a tube of skin on three bones, every triangle with corners of its own, as the models come, and a cape hung on him
    that isn't skin at all. */
function man(hung = 0.9) {
  const geo = new THREE.CylinderGeometry(0.3, 0.3, 1.8, 20, 20).toNonIndexed();
  const n = geo.attributes.position.count;
  const [si, sw] = [new Uint16Array(n * 4), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) {
    const up = (geo.attributes.position.getY(i) + 0.9) / 0.9;
    const k = Math.min(1, Math.floor(up));
    si.set([k, k + 1, 0, 0], i * 4);
    sw.set([1 - (up - k), up - k, 0, 0], i * 4);
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const bones = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
  bones[0].position.y = -0.9;
  bones[1].position.y = 0.9;
  bones[2].position.y = hung;
  bones.forEach((b, i) => (b.name = `bone${i}`));
  bones[0].add(bones[1]);
  bones[1].add(bones[2]);
  const skin = new THREE.SkinnedMesh(geo, new THREE.MeshPhongMaterial({ map: new THREE.Texture() }));
  skin.position.set(0, 0.9, 0);
  skin.add(bones[0]);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.05), new THREE.MeshPhongMaterial({ color: '#4060ff' }));
  cape.position.set(0, -0.3, -0.35);
  bones[2].add(cape);
  const root = new THREE.Group();
  root.add(skin);
  root.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton(bones));
  return { root, bones, skin, cape };
}
const taught = (m = man(), hang = true) => {
  if (!hang) m.cape.removeFromParent();
  const ch = puppet(m);
  const body = bodyOf(ch, new THREE.MeshPhongMaterial());
  return { ...m, ch, body, drill: learn(ch, body, { guard: 'Unarmed_Idle', blows: [[{ clip: 'Chop', at: 0.5 }], ['foe.back'], ['foe.leap']] }) };
};
/** Where the phone puts a corner, for somebody at a row: the sum in `drilled`, done here. */
function placed(d: Drill, geo: THREE.BufferGeometry, i: number, row: number, what: 'position' | 'normal' = 'position') {
  const [p, w] = [geo.attributes[what], what === 'position' ? 1 : 0];
  const out = [0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const much = geo.attributes.aMuch.array[i * 4 + k] / 255;
    const o = (row * d.bones + geo.attributes.aWho.array[i * 4 + k]) * 12;
    for (let r = 0; r < 3; r++) out[r] += much * (d.rows[o + r * 4] * p.getX(i) + d.rows[o + r * 4 + 1] * p.getY(i) + d.rows[o + r * 4 + 2] * p.getZ(i) + d.rows[o + r * 4 + 3] * w);
  }
  return new THREE.Vector3(...out);
}

describe('a drill', () => {
  it('has every corner of him, and of what hangs on him, where the figure it was learnt from had it', () => {
    const { ch, body, drill, skin, cape } = taught();
    const [a, b] = body.shapes.map((s) => s.geo);
    // (Each corner once.)
    expect(a.attributes.position.count).toBeLessThan(skin.geometry.attributes.position.count / 2);
    expect(a.index!.count).toBe(skin.geometry.attributes.position.count);
    for (const clip of ['Walking_A', 'Running_A']) {
      const m = drill.moves.get(clip)!;
      // (Away from where its end's been eased into its beginning.)
      for (const n of [6, 10, 14]) {
        ch.root.position.set(0, 0, 0);
        ch.take(clip, m.from + n / m.n);
        ch.update(0);
        ch.root.updateMatrixWorld(true);
        const was = new THREE.Vector3();
        for (const i of [0, 40, 101, 200]) {
          skin.getVertexPosition(i, was).applyMatrix4(skin.matrixWorld);
          expect(placed(drill, a, a.index!.getX(i), m.at + n).distanceTo(was)).toBeLessThan(0.004);
        }
        for (const i of [0, 7, 20]) {
          was.fromBufferAttribute(cape.geometry.attributes.position, cape.geometry.index!.getX(i)).applyMatrix4(cape.matrixWorld);
          expect(placed(drill, b, b.index!.getX(i), m.at + n).distanceTo(was)).toBeLessThan(0.004);
        }
      }
    }
  });

  it('is lent to another man on the same bones, and is what he’d have learnt himself', () => {
    const [first, second, other] = [taught(), taught(man(0.95), false), taught(man(1.4), false)];
    const got = lent(first.drill, first.body, second.body)!;
    expect(got.count).toBe(second.drill.count);
    let most = 0;
    for (let i = 0; i < got.rows.length; i++) most = Math.max(most, Math.abs(got.rows[i] - second.drill.rows[i]));
    expect(most).toBeLessThan(1e-4);
    // (Not to one who's made differently, nor to one with something on him that the first hasn't.)
    expect(lent(first.drill, first.body, other.body)).toBeNull();
    expect(lent(second.drill, second.body, first.body)).toBeNull();
  });

  it('comes round without a jump, and its rows are where they say', () => {
    const { drill, body } = taught();
    const geo = body.shapes[0].geo;
    for (const [name, m] of drill.moves) {
      expect(m.at + m.n).toBeLessThanOrEqual(drill.count);
      for (let i = m.at; i < m.at + m.n; i++) expect(Number.isFinite(drill.rows[i * drill.bones * 12])).toBe(true);
      if (m.when) for (let i = 1; i < m.n; i++) expect(m.when[i]).toBeGreaterThan(m.when[i - 1]);
      if (!m.loop || name === 'Idle' || name[0] === '#') continue;
      const far = (i: number, j: number) => placed(drill, geo, 0, m.at + i).distanceTo(placed(drill, geo, 0, m.at + j));
      let most = 0;
      for (let i = 1; i < m.n; i++) most = Math.max(most, far(i - 1, i));
      expect(far(m.n - 1, 0)).toBeLessThan(most * 1.5 + 1e-4);
    }
  });

  it('is the same with most of his detail left out, and nothing of one limb tied to another', () => {
    const { body, drill } = taught();
    const geo = body.shapes[0].geo;
    const less = thinned(geo, limbsOf(body), 0.35);
    expect(less.index!.count).toBeLessThan(geo.index!.count / 2);
    for (let i = 0; i < less.index!.count; i++) expect(less.index!.getX(i)).toBeLessThan(less.attributes.position.count);
    for (let i = 0; i < less.attributes.position.count; i++) {
      expect([0, 1, 2, 3].reduce((s, k) => s + less.attributes.aMuch.array[i * 4 + k], 0)).toBe(255);
      expect(placed(drill, less, i, 70).length()).toBeLessThan(4);
    }
  });

  it('is drawn with a paint of its own, whatever’s already been done to it, that the plain one isn’t mistaken for', () => {
    const mat = new THREE.MeshPhongMaterial();
    let had = false;
    mat.onBeforeCompile = () => void (had = true);
    mat.customProgramCacheKey = () => 'coat';
    const picture = new THREE.DataTexture(new Float32Array(4), 1, 1);
    drilled(mat, picture);
    const shader = { uniforms: {} as Record<string, { value: unknown }>, vertexShader: THREE.ShaderLib.phong.vertexShader, fragmentShader: '' };
    mat.onBeforeCompile(shader as never, null as never);
    expect(had).toBe(true);
    expect(shader.uniforms.uDrill.value).toBe(picture);
    for (const gone of ['#include <begin_vertex>', '#include <beginnormal_vertex>']) expect(shader.vertexShader).not.toContain(gone);
    expect(mat.customProgramCacheKey()).toBe('coat-drilled');
  });
});

const soldier = (more: Partial<Unit> = {}) => ({ uid: 7, x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, state: 'move', moving: false, blows: 0, swing: 0, timer: 0, flash: 0, guard: 0, brace: 0, dodge: 0, dodgeX: 0, dodgeZ: 0, cheer: 0, down: 0, air: 0, roll: 0, every: 1, def: { kind: 'soldier', scale: 1 }, ...more }) as unknown as Unit;
const DT = 1 / 60;

describe('one of the ranks', () => {
  const { drill, body } = taught();
  const chop = () => 'Chop';
  const frame = (r: Ranker, u: Unit, fresh = false, blow = chop) => {
    u.x += u.vx * DT;
    u.z += u.vz * DT;
    goOn(r, u, DT, 0, fresh);
    keepUp(r, u, drill, DT, u.def.scale, undefined, blow, fresh);
  };
  /** Where a corner of him is, as he's drawn this moment. */
  const seen = (r: Ranker, i = 3) => placed(drill, body.shapes[0].geo, i, r.row.a).lerp(placed(drill, body.shapes[0].geo, i, r.row.b), r.row.k);

  it.each([[1.1, 'Walking_A', 1], [3.4, 'Jogging', 1], [5.6, 'Running_A', 1], [7, 'Running_A', 1.6]] as const)('covers the ground at %s m/s as he goes at it (%s, a man of %s)', (v, gait, scale) => {
    const u = soldier({ vz: v, moving: true, def: { kind: 'soldier', scale } as never });
    const r = ranker(u);
    frame(r, u, true);
    const from = { z: r.z, stride: r.stride };
    for (let i = 0; i < 120; i++) frame(r, u);
    expect(r.shown.name).toBe(gait);
    // (So many strides, each as long as his legs make it, comes to how far he's gone.)
    expect((r.stride - from.stride) * COVERS(gait) * GAITS[gait].time * scale).toBeCloseTo(r.z - from.z, 1);
  });

  it('goes on between one step of his and the next, when he only takes one every so often, and doesn’t jump when it comes', () => {
    const u = soldier({ vz: 5, moving: true, every: 8 });
    const r = ranker(u);
    goOn(r, u, DT, 0, true);
    let [was, least, most] = [r.z, 9, 0];
    for (let i = 1; i < 160; i++) {
      // (And when it comes it's not quite where he was going.)
      if (i % 8 === 0) u.z += 5 * DT * 8 * (i % 16 ? 0.8 : 1.15);
      goOn(r, u, DT, (i % 8) * DT, false);
      if (i > 20) [least, most] = [Math.min(least, r.z - was), Math.max(most, r.z - was)];
      was = r.z;
    }
    expect(least).toBeGreaterThan(5 * DT * 0.5);
    expect(most).toBeLessThan(5 * DT * 1.5);
  });

  it('stands his ground in the press, and doesn’t run on the spot, though he’s jostled to and fro all the time', () => {
    const u = soldier({ moving: true });
    const r = ranker(u);
    frame(r, u, true);
    const gaits = new Set<string>();
    for (let i = 0; i < 180; i++) {
      u.vz = i % 3 ? -2.5 : 5;
      const was = r.z;
      frame(r, u);
      if (i < 30) continue;
      gaits.add(r.shown.name);
      expect(Math.abs(r.z - was)).toBeLessThan(0.03);
    }
    expect(gaits.size).toBe(1);
  });

  it.each([['Chop', 0.7], ['Chop', 0.33], ['foe.back', 0.7], ['foe.back', 0.33], ['foe.leap', 0.65]] as const)('lands his blow when it lands (%s, %s seconds off)', (name, timer) => {
    const u = soldier();
    const r = ranker(u);
    frame(r, u, true);
    Object.assign(u, { state: 'windup', timer, blows: 1 });
    const hit = drill.moves.get(name)!.hit;
    let landed = -1;
    for (let i = 0; i < 90; i++) {
      if (u.state === 'windup' && (u.timer -= DT) <= 0) u.state = 'recover';
      frame(r, u, false, () => name);
      if (landed < 0 && r.shown.name === name && r.shown.t >= hit - 1e-6) landed = (i + 1) * DT;
    }
    expect(Math.abs(landed - timer)).toBeLessThan(0.035);
    expect(r.act).toBeNull();
  });

  it('never jumps from one thing into another, whatever becomes of him', () => {
    const u = soldier();
    const r = ranker(u);
    frame(r, u, true);
    const happens: Record<number, Partial<Unit>> = { 20: { vz: 3, moving: true }, 50: { vz: 5.5 }, 70: { state: 'windup', timer: 0.5, blows: 1 }, 74: { flash: 1 }, 100: { state: 'recover', vz: -2 }, 130: { vz: 0, vx: 2 }, 150: { moving: false, vx: 0, state: 'move', cheer: 1 }, 190: { guard: 1, cheer: 0 }, 220: { state: 'dead' } };
    let was = seen(r);
    for (let i = 0; i < 300; i++) {
      Object.assign(u, happens[i] ?? {});
      frame(r, u);
      const now = seen(r);
      // (At the very quickest, his head as he hits the ground.)
      expect(now.distanceTo(was)).toBeLessThan(0.36);
      was = now;
    }
    expect(r.shown.name).toBe(DOES.spun);
  });

  it('is handed on, and back, in the same place in his stride', () => {
    const u = soldier({ vz: 5.5, moving: true });
    const r = ranker(u);
    frame(r, u, true);
    takeOn(r, u, drill, u.x, u.y, u.z, 0.3, { clip: 'Running_A', u: 0.42 }, 0);
    expect(r.yaw).toBe(0.3);
    frame(r, u);
    const at = handOn(r, drill)!;
    expect(at.clip).toBe('Running_A');
    expect(at.u).toBeCloseTo(0.42 + DT / GAITS.Running_A.time * (5.5 / COVERS('Running_A')), 2);
    const row = rowAt(drill.moves.get('Running_A')!, at.u, { a: 0, b: 0, k: 0 });
    expect(r.row).toEqual(row);
  });

  it('is handed on in the middle of a blow, with as long to go till it lands', () => {
    const u = soldier();
    const r = ranker(u);
    frame(r, u, true);
    Object.assign(u, { state: 'windup', timer: 0.7, blows: 1 });
    const c = CUTS['foe.leap'];
    for (let i = 0; i < 60; i++) {
      if ((u.timer -= DT) <= 0) u.state = 'recover';
      frame(r, u, false, () => 'foe.leap');
      if (i < 12 || i === 42) continue;
      expect(midway(r)).toBe(false);
      const { cut, clip } = handOn(r, drill, 'Unarmed_Idle')!;
      expect(clip).toBe('Unarmed_Idle');
      if (u.timer > 0) expect(cut!.wait + cut!.left).toBeCloseTo(u.timer, 1);
      if (u.timer > c.hit) expect(cut!.wait).toBeGreaterThan(0);
      if (u.timer < 0) expect(cut!.t).toBeCloseTo(c.hit - u.timer, 1);
    }
  });

  it('stands, and isn’t left with a foot in the air, when he’s trying to go and there’s somebody in the way', () => {
    const u = soldier({ moving: true, vz: 5 });
    const r = ranker(u);
    frame(r, u, true);
    for (let i = 0; i < 90; i++) {
      frame(r, u);
      // (Put back where he was.)
      u.z = 0;
    }
    expect(r.shown.name).toBe('Idle');
  });
});
