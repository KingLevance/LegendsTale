/* Whose soldier is whose, at a glance. */
import type { Team, Unit } from './sim';

/** How much of their own colour goes out of those only looking on: a blue shield on a grey man still says he's yours. */
export const FADED = 0.82;
/** What's to be done to the colours on somebody from army `side`, in coat `coat` (see `plastic` in art.ts). */
export const fadeOf = (side: number, coat: number) => (coat === 2 ? FADED : coat === side ? 0 : -1);

/** Whose army a fighter's from, and so what he looks like (on your strings or not). */
export const sideOf = (u: Unit): Team => (u.strung ? 1 : (u.side ?? u.team));
/** What colour he's in: 0 yours, 1 theirs, 2 neither. It says what he is to you, whichever army he came with, or in the
    middle of both of them there'd be no telling who to hit: red for whoever's fighting you, blue for whoever's fighting
    beside you, and grey for those only looking on. (An army standing where it's been put, or on its way off, is in its own.) */
export const coatOf = (u: Unit): 0 | 1 | 2 => (u.watching ? 2 : u.strung || u.team === 1 ? 1 : u.post || u.going ? sideOf(u) : 0);

/** Which of the four faces his kind has is his (see `faced` in characters.ts). */
export const faceOf = (uid: number) => Math.floor((((uid * 0.618) % 1) + 1) % 1 * 4);
