/* The third book. One spell of it is still staged like the first two books' (see spells.ts and spells2.ts, whose
   phrases it borrows): cast in the thick of the fight, nothing stops, and the camera is yours.

   - Crescent Gale: one clean cut of wind that wraps round its mark, and round again. It's quick and cheap, cast every
     few seconds, so it never stops the world.

   The rest of the book are great spells, each a cutaway scene of this game's own making: Rend Reality and Heavenbreak
   (moves4.ts), Tidewyrm (tidewyrm.ts), Black Pyre (blackpyre.ts), Gravemoon, Skyfang Drake and Abyss Orbs (spellcuts4.ts), Pyre
   Beast and Hundredfold Palms (spellcuts5.ts, palms.ts), Skyfall Spiral, Twin Thunderfangs and Genesis (spellcuts6.ts). */
import { card, defineAct, ground, on, rnd, shake, sound, sparks, st } from './cutaway';
import { felt, kick, mark } from './spells';

const TAU = Math.PI * 2;
const pw = () => st.c.pow ?? 0;
/** The spell's heart keeps to whoever it was cast at until `until`. */
function follow(until: number) {
  const u = mark();
  if (u && st.t < until) {
    st.c.ax = u.x;
    st.c.az = u.z;
  }
  st.c.ay = ground(st.c.ax, st.c.az);
}

// ---------------------------------------------------------------------------------------------------------------------
// Crescent Gale (wind).

defineAct('galecrescent', 2.0, () => {
  const c = st.c;
  follow(0.15);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 4;
  if (on(0)) {
    kick(1);
    sound('swing', st.p.x, st.p.z, 60, 1);
  }
  // Timed to its reference: a glint on the mark, a crescent wrapped round at 0.45 s, dust; the second, with a star
  // glint, at 0.95 s; dust and sparks, and it's gone by 1.7 s.
  if (on(0.05)) card({ tile: 'glint', x, y: y + 1.2, z, size: 1.2, grow: 1.3, life: 0.3, face: 'camera', hot: 1, color: c.core });
  for (let i = 0; i < 2; i++) {
    const t0 = 0.45 + i * 0.5;
    if (!on(t0)) continue;
    const rot = rnd(i, c.key) * TAU;
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.5, 0.6, true);
    for (const u of st.kit.foes(x, z, r)) st.kit.stun(u, 0.3);
    card({ tile: 'crescent', x, y: y + 1, z, size: r * 1.6, grow: 1.25, life: 0.34, face: 'ground', rot, spin: 16, hot: 1, hold: 0.35 });
    card({ tile: 'crescent', x, y: y + 1.3, z, size: r * 1.25, grow: 1.35, life: 0.3, face: 'ground', rot: rot + 2.4, spin: 20, hot: 1, color: c.core });
    card({ tile: 'twirl', x, y: y + 1.1, z, size: r * 1.5, grow: 1.3, life: 0.3, rot, spin: -10, hot: 0.9 });
    card({ tile: 'crescent', x, y: y + 1.1, z, size: r * 1.4, stretch: 1.5, grow: 1.2, life: 0.22, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: i ? -0.5 : 0.5, hot: 1, hold: 0.3 });
    card({ tile: 'puffRing', x, y: y + 0.15, z, size: r * 0.6, grow: 3, life: 0.6, face: 'ground', smoke: true, color: '#b9c4b0', alpha: 0.6 });
    sparks(x, y + 1, z, 16, 9, { life: 0.6, size: 0.24, color: c.core, fadeTo: c.color, drag: 3 }, true);
    if (i) card({ tile: 'star', x, y: y + 1.3, z, size: r * 0.9, grow: 1.4, life: 0.25, face: 'camera', hot: 1, color: '#ffffff' });
    shake(0.25 * felt(x, z));
    sound(i ? 'swing_heavy' : 'swing', x, z, 60, 0.9);
    sound('hit_spell', x, z, 60, 0.6);
  }
});
