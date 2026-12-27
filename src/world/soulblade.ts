/* The Demon Sword eats souls (sim.ts keeps the count on the player, as `souls`). Every blow of it that lands feeds it;
   so do the souls Rend Reality and Heavenbreak take with it in hand. Its wings burn them, and so does each slice it hurls.
   With none left, whoever's on the wing feeds it themselves. */

/** The Demon Sword with souls in it (taken in Rend Reality): how many swings each soul is good for (one whole combo). Each
    swing hurls a slice (see hurlSlice in sim.ts) until they're spent. */
export const SLICES_PER_SOUL = 3;

/** As much as it holds, and what's in it when a battle starts (and when you come back from a fall). */
export const SOULS_MOST = 100;
export const SOULS_START = 40;
/** What a blow is worth to it, if it lands (however many it lands on). */
const SOULS_SWING = 4;
const SOULS_OF: Record<string, number> = { 'heavy.sword': 12, 'air.sword': 6, 'dash.sword': 6 };
/** What each one caught by Rend Reality, or by its own ending to Heavenbreak, is worth. */
export const SOULS_TAKEN = 20;
/** What a slice costs. */
export const SOULS_SLICE = 3;
/** What the wings burn in a second; and, with none to burn, the share of your health they take instead. They won't take the
    last of you: at `WINGS_LEAVE` they fold, and stay folded until it's fed (or you're mended). */
export const WINGS_BURN = 10;
export const WINGS_BLEED = 0.06;
export const WINGS_LEAVE = 0.05;
/** What opening them costs, as a time on them. */
export const WINGS_OPEN = 0.4;

export interface Fed {
  souls: number;
  slices: number;
  hp: number;
}
export const feedBlade = (p: Fed, souls: number) => {
  p.souls = Math.min(SOULS_MOST, p.souls + souls);
};
/** A blow of it has landed (`what`: its script; none for a plain swing). (One that hurls a slice costs it, and doesn't feed it.) */
export function bladeFed(p: Fed, what?: string) {
  const worth = what === undefined ? SOULS_SWING : (SOULS_OF[what] ?? 0);
  if (worth) feedBlade(p, worth);
}
/** Take from it. The slices are souls too: none left, none to hurl. */
export function burn(p: Fed, souls: number) {
  p.souls = Math.max(0, p.souls - souls);
  if (p.souls === 0) p.slices = 0;
}
/** Whether there's anything to hold you up: souls in it, or enough of you. */
export const canFly = (p: Fed, maxHp: number) => p.souls > 0 || p.hp > maxHp * WINGS_LEAVE;
/** A moment on its wings. Says whether it's you they're burning. */
export function burnWings(p: Fed, maxHp: number, dt: number): boolean {
  if (p.souls > 0) {
    burn(p, WINGS_BURN * dt);
    return false;
  }
  p.hp = Math.max(Math.min(p.hp, maxHp * WINGS_LEAVE), p.hp - maxHp * WINGS_BLEED * dt);
  return true;
}
