import { describe, expect, it, jest } from '@jest/globals';

type File = { readUInt32LE(n: number): number; length: number; toString(e: string, a: number, b: number): string };
const { readdirSync, readFileSync } = jest.requireActual<{ readdirSync(d: string): string[]; readFileSync(f: string): File }>('node:fs');

/** How much there is to one: its triangles, its joints, and the size of its file. */
function weight(file: string) {
  const b = readFileSync(file);
  const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
  const tris = j.meshes.reduce((n: number, m: { primitives: { indices: number }[] }) => n + m.primitives.reduce((k, p) => k + j.accessors[p.indices].count / 3, 0), 0);
  return { tris, joints: j.skins[0].joints.length as number, kb: b.length / 1024, parts: j.meshes.map((m: { name: string }) => m.name) as string[] };
}

describe('Soldiers on the new bodies', () => {
  // (Each is drawn up to ten times over whole, and dozens more stamped out: what an outfit's made of would be four times too much.)
  it.each(readdirSync('assets/models').filter((f) => /^s_.*\.glb$/.test(f)))('%s is no more to draw than the ones they stand for', (f) => {
    const w = weight(`assets/models/${f}`);
    expect(w.tris).toBeLessThan(5400);
    expect(w.joints).toBeLessThan(33);
    expect(w.kb).toBeLessThan(260);
    // (What hangs on him is told by these: see skirts.ts and under.ts.)
    for (const part of ['Body', 'Head', 'LegLeft', 'LegRight', 'ArmLeft', 'ArmRight']) expect(w.parts).toContain(`Soldier_${part}`);
  });
});
