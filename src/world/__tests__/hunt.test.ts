/* What the quests hunt: each turns up, does what it does, and can be put down. */
import { describe, expect, it } from '@jest/globals';
import { HUNTS } from '../../engine/content';
import { newGame } from '../../engine/game';
import type { Hero } from '../../engine/types';
import { strikeHunt } from '../hunt';
import { GEAR, play } from './botPlay';

const hero = (tier: number) => ({ ...newGame(1, 'Bot', 'fire').hero, ...GEAR[Math.min(4, tier)], licensed: true }) as Hero;

describe('the hunted', () => {
  it.each(HUNTS.map((h) => [h.id, h] as const))('%s: comes in, has its say, and goes down', (id, c) => {
    const said: string[] = [];
    const did = new Set<string>();
    const guards = new Set<number>();
    let shielded = 0;
    let came = 0;
    let after = 0;
    const r = play(id, hero(c.tier), 7, null, (sim, t) => {
      const h = sim.battle!.hunt!;
      if (h.line && said[said.length - 1] !== h.line) said.push(h.line);
      if (h.move !== 'none') did.add(h.move);
      if (!h.who) return;
      // (Nobody's left to fight once it's down, shields or no.)
      if (h.over) after = Math.max(after, sim.units.filter((u) => u.team === 1 && u.state !== 'dead').length);
      came ||= t;
      for (const g of h.guards) guards.add(g.uid);
      if (h.guards.some((g) => g.state !== 'dead')) {
        shielded++;
        expect(strikeHunt(h, h.who, 100, true)).toBe(0);
      }
    });
    if (process.env.BOT_REPORT) console.log(JSON.stringify({ id, ...r, came: Math.round(came), did: [...did], guards: guards.size, shielded: Math.round(shielded / 30) }));
    expect(r.result).toBe('victory');
    for (const line of [...c.hunt!.hello.slice(0, 1), c.hunt!.end[0]]) expect(said).toContain(line);
    expect(did.size).toBeGreaterThan(0);
    expect(after).toBe(0);
    if (c.hunt!.guards) expect(guards.size).toBeGreaterThanOrEqual(3);
  });
});
