/* Whatever lives on a map has a body to be seen in. */
import { expect, it, jest } from '@jest/globals';
import { CONTRACTS } from '../../engine/content';
import { makeBattlefield, makeHub } from '../arena';

const { readFileSync } = jest.requireActual<{ readFileSync(p: string): { readUInt32LE(n: number): number; toString(e: string, a: number, b: number): string } }>('node:fs');

it('every animal there is on any map is in the file of them', () => {
  const file = readFileSync('assets/models/m_animals.glb');
  const { nodes } = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) as { nodes: { name?: string }[] };
  const has = new Set(nodes.map((n) => n.name));
  expect(has).toContain('catnap');
  const seen = new Set([makeHub(), ...CONTRACTS.map((c) => makeBattlefield(c, 5))].flatMap((a) => Object.keys(a.place?.life ?? {})));
  seen.delete('fish');
  expect(seen.size).toBeGreaterThan(6);
  for (const k of seen) expect(has).toContain(k);
});
