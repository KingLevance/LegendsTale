/* The numbers everything fights by, all in one place.

   Everybody (you, a soldier, a boss, your pet) has a level, and a health, an attack and a defense that go with it. Every
   blow there is, whoever strikes it, is worth

       attack × what the move is worth × what gets through the other one's defense

   and what gets through is `through` below: all of it, between two of the same level who are as well turned out as each
   other; more (up to half as much again) from somebody a good deal above them, and less and less from anybody below. So
   something you've outgrown can hardly hurt you, and goes down to a blow or two; something you haven't grown into yet does
   the same to you. Nobody's strength is worked out from anybody else's, and there's no most to what a blow can do.

   Whatever makes somebody stronger (a weapon, a form, a mark, a perk) adds a share of what their level gives them, and the
   shares are added up, not multiplied: two things worth a tenth are worth a fifth.

   What a thing of some level is made of is worked out from a mage who's ready for it: `parOf`. A soldier's health is so many
   of that mage's blows, and one of his is so much of that mage's health. */

/** How much stronger each level makes anybody than they were at the first: by the hundredth, about eleven times. */
export const grow = (level: number) => 1 + 0.1 * (level - 1);
/** Anybody's, at level one, with nothing on them to speak of. */
export const BASE = { health: 150, attack: 30, defense: 30 };

export interface Par {
  health: number;
  attack: number;
  defense: number;
}
const made = new Map<number, Par>();
/** How much of what the shops, the schools and the first arc's fights have to give somebody has by this level: none of it at
    the first, about half by the twentieth, and all of it from the forty sixth on. */
export const grown = (level: number) => Math.min(1, ((level - 1) / 45) ** 0.8);
/** A mage of this level who's looked after themselves: what they'd have on by then is in it (a good staff and form by about
    the forty sixth, and what there is to be won after the King, who's of the fiftieth, by the hundredth). */
export function parOf(level: number): Par {
  let par = made.get(level);
  if (!par) {
    const g = grow(level);
    const young = grown(level);
    // (Past the hundredth there's only whoever's at the top of the King's Stair.)
    const old = Math.max(0, Math.min(1, (level - 50) / 50)) + Math.max(0, (level - 100) / 85);
    par = { health: BASE.health * g * (1 + 0.25 * young + 0.35 * old), attack: BASE.attack * g * (1 + 0.6 * young + 0.7 * old), defense: BASE.defense * g * (1 + 0.2 * young + 0.3 * old) };
    made.set(level, par);
  }
  return par;
}
/** How much of a blow gets through: from somebody of this level, to somebody with this much defense. */
export function through(level: number, defense: number): number {
  const par = parOf(level).defense;
  return (3 * par) / (2 * par + defense);
}
/** Things hit harder for their level the further on you are: from a bit over half as hard, at the very start, to a third
    harder. (It's a gentle world to be new in.) */
export const bite = (level: number) => 0.6 + 0.7 * grown(level);
