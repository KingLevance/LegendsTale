/** A player who reads as fast as anybody, and goes on when they've read it. */
import { awaits, hurryRival } from '../rival';
import { hurryHunt, lastWords } from '../hunt';
import type { Sim } from '../sim';

export function readOn(sim: Sim) {
  const talk = sim.battle?.rival;
  const hunt = sim.battle?.hunt;
  if (hunt && lastWords(hunt) && hunt.lineLeft <= 0) hurryHunt(hunt);
  if (talk && awaits(talk) && talk.lineLeft <= 0) hurryRival(talk);
}
