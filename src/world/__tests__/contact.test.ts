/* The shade on the ground round the foot of what stands there (contact.ts): where it lies, and that it goes when the thing does. */
import { describe, expect, it, jest } from '@jest/globals';
import type { Obstacle } from '../arena';
import { Contact, type Foot, plainShade, readShade, roundFoot } from '../contact';

const { readFileSync } = jest.requireActual<{ readFileSync(p: string): { readUInt32LE(n: number): number; toString(e: string, a: number, b: number): string } }>('node:fs');
const thing = (x: number, z: number, more: Partial<Obstacle> = {}): Obstacle => ({ kind: 'rock', x, z, r: 2, h: 3, rot: 0, s: 1, ...more });
const field = (feet: Foot[]) => {
  const c = new Contact(20, 30);
  c.stand(feet);
  return c;
};
/** What's sent to the graphics chip is only asked for again when it has changed. */
const sent = (c: Contact) => c.tex.version;

describe('the shade on the ground', () => {
  it('is deepest under a thing, softens away from it, and stops', () => {
    const c = field([roundFoot(thing(3, -4))]);
    const at = [0, 2, 2.6, 3.4, 6].map((d) => c.at(3 + d, -4));
    expect(at[0]).toBeGreaterThan(0.8);
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeLessThan(at[i - 1]);
    expect(at[4]).toBe(0);
    expect(c.at(-15, 20)).toBe(0);
    expect(c.at(999, 0)).toBe(0);
  });

  it('turns with the thing', () => {
    // (A wall eight metres long and one thick: turned a quarter about, it lies along z.)
    const wall = (rot: number) => field([{ shade: plainShade(4, 0.5, 2), x: 0, z: 0, rot, k: 1 }]);
    expect(wall(0).at(3.5, 0)).toBeGreaterThan(0.6);
    expect(wall(0).at(0, 3.5)).toBeLessThan(0.05);
    expect(wall(Math.PI / 2).at(0, 3.5)).toBeGreaterThan(0.6);
    expect(wall(Math.PI / 2).at(3.5, 0)).toBeLessThan(0.05);
    // (The same way round as three.js turns the model itself: +x goes to where -z was.)
    const end = field([{ shade: { box: [2, -1, 4, 1], n: 2, a: new Uint8Array(4).fill(255) }, x: 0, z: 0, rot: Math.PI / 2, k: 1 }]);
    expect(end.at(0, -3)).toBeGreaterThan(0.9);
    expect(end.at(0, 3)).toBe(0);
  });

  it('goes when the thing comes down, leaves that of its ruin and of its neighbours, and comes back if it stands again', () => {
    const house = thing(0, 0);
    const by = thing(4.5, 0);
    const c = field([roundFoot(house), { ...roundFoot(house), shade: plainShade(1, 1, 0.5), wreck: true }, roundFoot(by)]);
    const all = [house, by];
    const before = [c.at(-2.2, 0), c.at(0, 0), c.at(4.5, 0)];
    let v = sent(c);
    expect(c.update(all)).toBeNull();
    expect(sent(c)).toBe(v);
    house.broken = true;
    const where = c.update(all)!;
    expect(where.x0).toBeLessThan(-2);
    expect(where.x1).toBeGreaterThan(2);
    expect(sent(c)).toBeGreaterThan(v);
    expect(c.at(-2.2, 0)).toBeLessThan(before[0] * 0.3);
    expect(c.at(0, 0)).toBeGreaterThan(0.5);
    expect(c.at(4.5, 0)).toBeCloseTo(before[2], 1);
    v = sent(c);
    expect(c.update(all)).toBeNull();
    expect(sent(c)).toBe(v);
    house.broken = false;
    c.update(all);
    expect([c.at(-2.2, 0), c.at(0, 0), c.at(4.5, 0)]).toEqual(before);
  });

  it('comes with a stone called up out of the ground, and goes when it sinks back', () => {
    const c = field([]);
    const all = [thing(5, 5, { raised: true })];
    c.update(all);
    expect(c.at(5, 5)).toBeGreaterThan(0.5);
    all.pop();
    expect(c.update(all)).not.toBeNull();
    expect(c.at(5, 5)).toBe(0);
  });

  it('goes with whatever small things a blast has cleared, and no others', () => {
    const lying = (x: number): Foot => ({ shade: plainShade(0.6, 0.6, 1), x, z: 0, rot: 0, k: 1 });
    const c = field([lying(0), lying(9), roundFoot(thing(0, 8))]);
    c.dig(0, 0, 3);
    expect(c.at(0, 0)).toBe(0);
    expect(c.at(9, 0)).toBeGreaterThan(0.4);
    expect(c.at(0, 8)).toBeGreaterThan(0.8);
  });
});

describe('the models', () => {
  it('each bring a picture of their own shade, dark in the middle and nothing at its rim', () => {
    const b = readFileSync('assets/models/p_places.glb');
    const { nodes } = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as { nodes: { name: string; mesh?: number; extras?: { shade?: { box: number[]; n: number; a: string } } }[] };
    const without = nodes.filter((n) => n.mesh !== undefined && !n.extras?.shade).map((n) => n.name);
    // (Leaves are shaded with their trunks, and the sails are up in the air.)
    expect(without.filter((n) => !n.endsWith('.leaf') && n !== 'sails')).toEqual([]);
    for (const { name, extras } of nodes) {
      if (!extras?.shade) continue;
      const s = readShade(extras.shade);
      expect(s.a.length).toBe(s.n * s.n);
      expect(Math.max(...s.a.subarray(0, s.n))).toBeLessThan(60);
      expect([name, Math.max(...s.a) > 40]).toEqual([name, true]);
    }
  });
});
