import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';
import { STEPS } from '../../engine/climb';
import { OUTFITS } from '../../engine/content';
import type { OutfitId } from '../../engine/types';
import type { Character } from '../characters';
import { Dashes, SCRIPTED } from '../dashes';
import type { Lighting } from '../lighting';
import { aloft, bear, CARRIES, DASHES, dashPose, type DashId, floats, gripped, lower, MANNERS, type Now } from '../manners';
import { blank, type Three } from '../stance';
import type { Particles } from '../vfx';

// (Three's addons are modules of the new kind, which Jest can't read without a flag: any one of the parts will do for the whole
// here, where nothing's looked at.)
jest.mock('three/addons/utils/BufferGeometryUtils.js', () => ({ mergeGeometries: (g: unknown[]) => g[0], mergeVertices: (g: unknown) => g }), { virtual: true });
jest.mock('three/addons/geometries/RoundedBoxGeometry.js', () => ({ RoundedBoxGeometry: class {} }), { virtual: true });

const FORMS = Object.keys(OUTFITS) as OutfitId[];
const now = (over: Partial<Now> = {}): Now => ({ t: 1.3, f: 1, df: 0, moving: 0, still: 0, arms: 1, trunk: 1, right: false, left: true, both: false, ...over });
const long = (v: Three) => Math.hypot(...v);
const numbers = (s: object) => Object.values(s).flat() as number[];

describe('how each form moves', () => {
  it('keeps the Cold Warden off the ground, one knee up as it goes', () => {
    const m = MANNERS.coldwarden;
    expect(floats(m)).toBe(true);
    const [goes, stays] = [{ moving: 1 }, { still: 1 }].map((part) => bear(blank(), m, now(part)));
    for (const s of [goes, stays]) {
      expect(s.drop).toBeLessThan(-0.25);
      expect([s.walk, s.hang]).toEqual([0, 1]);
    }
    expect(goes.lf[1] - goes.rf[1]).toBeGreaterThan(0.45);
    expect(goes.drop).toBeLessThan(stays.drop);
    expect(FORMS.filter((f) => floats(MANNERS[f]))).toEqual(expect.arrayContaining(['coldwarden', 'pixie']));
    expect(FORMS.filter((f) => floats(MANNERS[f]))).toHaveLength(2);
    // (And so does the one on the King's Stair, who's a good deal bigger.)
    expect(STEPS.filter((s) => s.floats).map((s) => s.name)).toEqual(['The Cold Warden']);
    const big = bear(blank(), lower(m, 0.45), now({ moving: 1 }));
    expect(big.drop).toBeGreaterThan(goes.drop);
    expect(big.drop).toBeLessThan(-0.25);
    expect(big.lf).toEqual(goes.lf);
  });

  it('has a row for every form there is, and no others', () => {
    expect(Object.keys(MANNERS).sort()).toEqual([...FORMS].sort());
  });

  it('gives each form a dash nobody else has, and leaves the plain mage the usual one', () => {
    expect(MANNERS.wizard).toEqual({ dash: 'poof' });
    const dashes = FORMS.map((f) => MANNERS[f].dash);
    expect(new Set(dashes).size).toBe(dashes.length);
    expect([...dashes].sort()).toEqual(Object.keys(DASHES).sort());
  });

  it('has a way of drawing every dash, and no more than three shapes left behind', () => {
    expect(['poof', ...SCRIPTED].sort()).toEqual(Object.keys(DASHES).sort());
    for (const d of Object.values(DASHES)) expect(d.ghosts ?? 0).toBeLessThanOrEqual(3);
  });

  it('is nothing at all when none of it is asked for', () => {
    for (const f of FORMS) expect(bear(blank(), MANNERS[f], now())).toEqual(blank());
  });

  it('keeps to numbers, and hands within reach, at every part of the stride and standing', () => {
    for (const f of FORMS)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        for (const part of [{ moving: 1 }, { still: 1 }, { moving: 0.5, still: 0.4 }]) {
          const s = bear(blank(), MANNERS[f], now({ t: i * 0.7, f: Math.cos(a), df: -Math.sin(a), right: true, ...part }));
          expect(numbers(s).every(Number.isFinite)).toBe(true);
          expect(Math.max(long(s.r), long(s.l))).toBeLessThan(1.12);
        }
      }
  });

  it('lets an empty hand hang, stood about, unless it’s on something', () => {
    for (const f of FORMS) {
      const i = MANNERS[f].idle;
      if (!i) continue;
      const s = bear(blank({ rs: 1, ls: 1 }), MANNERS[f], now({ still: 1 }));
      // (Left to hang, or straight down at his side. Or on his hip, his belt, his chest, his face or his back: and it says which.)
      const hangs = s.ls === 1 || (long(s.l) > 0.95 && s.l[1] < -0.95);
      expect([f, hangs]).toEqual([f, !i.on]);
      // (On him, it's to be brought in till it is.)
      expect([f, s.rests]).toEqual([f, i.on === 'hip' || i.on === 'waist' || i.on === 'chest' ? 1 : 0]);
    }
  });

  it('swings each empty hand against the leg on its own side', () => {
    for (const f of FORMS) {
      if (!MANNERS[f].run?.arm) continue;
      const fore = bear(blank(), MANNERS[f], now({ moving: 1, f: 1 })).l[2];
      const back = bear(blank(), MANNERS[f], now({ moving: 1, f: -1 })).l[2];
      expect(back).toBeGreaterThan(fore);
    }
  });

  it('leaves both arms be when they have one thing between them, or are casting', () => {
    for (const f of FORMS)
      for (const busy of [{ both: true, left: false }, { arms: 0 }]) {
        const s = bear(blank(), MANNERS[f], now({ moving: 1, ...busy }));
        expect([s.r, s.l]).toEqual([blank().r, blank().l]);
      }
  });

  it('puts the arms out for balance off the ground, low going up and higher coming down, never straight out', () => {
    const [up, down] = [1, 0].map((k) => aloft(blank(), 1, k, true, true, [0, 0, 1]));
    expect(down.l[1]).toBeGreaterThan(up.l[1]);
    for (const s of [up, down]) {
      expect(s.r).toEqual([-s.l[0], s.l[1], s.l[2]]);
      expect(long(s.l)).toBeLessThan(0.9);
      expect(s.l[1]).toBeLessThan(-0.1);
      expect(s.rt).toEqual([0, 0, 1]);
    }
    // (What's in the hand comes round to it no sooner than the arm; and an arm that's busy is left be.)
    expect(long(aloft(blank({ rs: 1, ls: 1 }), 0.1, 1, true, true, [0, 0, 1]).rt)).toBeCloseTo(0.1, 6);
    expect(aloft(blank(), 1, 1, false, true).r).toEqual(blank().r);
  });

  it('works a grip back from where the blade is to point', () => {
    // (68 degrees round from the fist to the thumb is how the hilts are set in the hand.)
    const g = gripped([0, 0, 0], [0, 3, 4], [-1, 0, 0]);
    expect(g.fist.reduce((n, v, i) => n + v * g.thumb[i], 0)).toBeCloseTo(0, 2);
    const blade = [0, 1, 2].map((i) => 0.927 * g.thumb[i] + 0.375 * g.fist[i]);
    [0, 0.6, 0.8].forEach((v, i) => expect(blade[i]).toBeCloseTo(v, 2));
    for (const c of Object.values(CARRIES)) for (const k of Object.values(c)) if (k?.hold?.r) expect(long(k.hold.r.at)).toBeLessThan(1);
  });
});

describe('the dashes', () => {
  const quiet = { emit() {}, burst() {}, ring() {} } as unknown as Particles;
  const light = { flash() {} } as unknown as Lighting;
  /** Something with bones and a skin, to leave shapes of. */
  function figure(): Character {
    const g = new THREE.BoxGeometry(0.4, 1.8, 0.3);
    const n = g.attributes.position.count;
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.25), 4));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial());
    const bone = new THREE.Bone();
    m.add(bone);
    m.bind(new THREE.Skeleton([bone]));
    const root = new THREE.Group();
    root.add(m);
    return { root } as unknown as Character;
  }

  it('each begins, goes and is cleared away again, and the figure is left as it was found', () => {
    const all = new Dashes();
    for (const f of FORMS) {
      const ch = figure();
      all.dress(f, ch);
      const id: DashId = MANNERS[f].dash;
      const at = { dt: 1 / 60, clock: 0, x: 0, y: 0, z: 0, yaw: 0, dash: null as { x: number; z: number; t: number } | null, ground: () => 0, root: ch.root };
      const step = () => all.update({ ...at, clock: (at.clock += 1 / 60) }, quiet, light);
      for (let i = 0; i < 5; i++) step();
      at.dash = { x: 0, z: 1, t: 0.24 };
      let seen = 0;
      for (let i = 0; i < 15; i++) {
        at.z += 8.5 / 15;
        const held = step();
        expect(held).toBe(id === 'poof' ? null : dashPose(id));
        expect(all.taken.hidden).toBe(!!DASHES[id].gone && id !== 'poof');
        seen = Math.max(seen, all.group.children.filter((o) => o.visible).length);
      }
      at.dash = null;
      step();
      expect(all.taken.hidden).toBe(false);
      for (let i = 0; i < 120; i++) step();
      expect(all.taken).toEqual({ hidden: false, lift: 0, tilt: 0, roll: 0, turn: 0 });
      expect(all.group.children.filter((o) => o.visible)).toEqual([]);
      // (Nothing of the one before is left hanging about when the form's changed.)
      if (id === 'poof') expect(seen).toBe(0);
      expect(all.group.children.length).toBeLessThanOrEqual(4 + 2 + 3);
    }
    all.dispose();
  });

  it('does not turn anybody round who is backing away from a foe', () => {
    const all = new Dashes();
    const ch = figure();
    all.dress('knight', ch);
    const at = { dt: 1 / 60, clock: 0, x: 0, y: 0, z: 0, yaw: 0, dash: null as { x: number; z: number; t: number } | null, ground: () => 0, root: ch.root };
    all.update(at, quiet, light);
    expect(all.update({ ...at, z: -0.5, dash: { x: 0, z: -1, t: 0.24 } }, quiet, light)).toBeNull();
    expect(all.back).toBe(true);
    expect(all.taken.tilt).toBeCloseTo(0);
    all.dispose();
  });
});
