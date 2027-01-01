import { describe, expect, it, jest } from '@jest/globals';

type File = { readUInt32LE(n: number): number; toString(e: string, a: number, b: number): string };
const { readdirSync, readFileSync } = jest.requireActual<{ readdirSync(d: string): string[]; readFileSync(f: string): File }>('node:fs');

/** How many triangles each of a model's pieces has, from the top of its file. */
function pieces(file: string): Record<string, number> {
  const b = readFileSync(file);
  const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
  return Object.fromEntries(j.meshes.map((m: { name: string; primitives: { indices: number }[] }) => [m.name, m.primitives.reduce((n, p) => n + j.accessors[p.indices].count / 3, 0)]));
}

describe('The clothes for the new bodies', () => {
  const made = readdirSync('assets/models').filter((f) => /^o_.*\.glb$/.test(f));
  // (Three suits of armour came with everything spent on the plate, and seventeen triangles left for the face under the helmet.)
  it.each(made)('%s has a whole face in it, and a body', (f) => {
    const has = pieces(`assets/models/${f}`);
    expect(has.Mannequin_Head).toBeGreaterThan(1200);
    expect(has.Mannequin_Body).toBeGreaterThan(5000);
  });
});
