import { describe, expect, it } from '@jest/globals';
import { PET_AGES, PET_KINDS } from '../../engine/pets';
import { ACTS, atRest, petPose, strideOf, type ActId, type PetMoves, type PetPose } from '../petway';

const still: PetMoves = { clock: 0, phase: 0, speed: 0, turning: 0, aloft: 0, look: 0, nod: 0, act: null, t: 0 };
const flat = (p: PetPose) => Object.values(p).flat() as number[];

describe('how the pets move', () => {
  it('is always somewhere a body can be, whatever it is doing', () => {
    let most = 0;
    for (const kind of PET_KINDS)
      for (const age of PET_AGES)
        for (const act of [null, ...(Object.keys(ACTS) as ActId[])])
          for (const speed of [0, 1.2, 5])
            for (let t = 0; t < 3; t += 0.23) {
              const p = petPose(kind, age, { ...still, clock: t * 3, phase: t, speed, turning: 2, look: 3, act, t }, atRest());
              for (const n of flat(p)) most = Math.max(most, Number.isFinite(n) ? Math.abs(n) : Infinity);
            }
    expect(most).toBeLessThan(7);
  });

  it('starts and ends anything that ends from where it stood', () => {
    for (const kind of PET_KINDS)
      for (const act of Object.keys(ACTS) as ActId[]) {
        const end = ACTS[act];
        if (!Number.isFinite(end)) continue;
        const rest = flat(petPose(kind, 'adult', { ...still, clock: 1 }, atRest()));
        for (const t of [0, end]) {
          const p = flat(petPose(kind, 'adult', { ...still, clock: 1, act, t }, atRest()));
          // (A whole turn over is where it began.)
          const off = Math.max(...p.map((n, i) => Math.abs(Math.sin((n - rest[i]) / 2))));
          expect([kind, act, t, off < 0.1 ? 0 : off]).toEqual([kind, act, t, 0]);
        }
      }
  });

  it('keeps a foot that is down where it was put', () => {
    for (const kind of ['emberbear', 'umbercat', 'dawnfawn', 'slatepangolin'] as const) {
      const stride = strideOf(kind, 1);
      const at = (phase: number) => petPose(kind, 'adult', { ...still, phase, speed: 1 }, atRest());
      let held = 0;
      for (let u = 0; u < 1; u += 0.02) {
        const [a, b] = [at(u), at(u + 0.02)];
        if (a.hl[1] > 0.001 || b.hl[1] > 0.001) continue;
        held++;
        expect(Math.abs(b.hl[2] - a.hl[2] + 0.02 * stride)).toBeLessThan(0.006);
      }
      expect(held).toBeGreaterThan(15);
    }
  });
});
