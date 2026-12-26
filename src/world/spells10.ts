/* Mercenary, Medic, Dowser and Quartermaster: rings draw in to you over the ground from as far as it reaches, a small circle
   goes with you for as long as it lasts, and there's a chink of light as each thing gets to you. (What comes, and how, is
   gather.ts; the trails behind them are the scene's.) */
import { SPELLS } from '../engine/content';
import type { SpellId } from '../engine/types';
import { beats, card, type Cut, defineAct, ground, light, on, prop, seg, sm, sound, sparks, st } from './cutaway';
import type { Gather } from './gather';
import { casting, floor } from './spells';

/** The colour of each thing that comes. */
const OF: Record<string, string> = { gold: '#ffd24a', health: '#ff7a9a', mana: '#6fb6ff', scroll: '#fff3c4' };
const mine = new WeakMap<Cut, { g: Gather; seen: number }>();

const gatherer = (id: SpellId) => {
  const d = SPELLS[id].gathers!;
  const colors = d.of.map((k) => OF[k]);
  defineAct(id, d.sec + 0.6, () => {
    const { c, p, t } = st;
    if (on(0)) {
      mine.set(c, { g: st.kit.gather(d), seen: 0 });
      casting(0.8, 'compass');
      card({ tile: 'flare', x: p.x, y: p.y + 1.3, z: p.z, size: 3, grow: 1.3, life: 0.25, hot: 0.8, color: colors[0] });
      light(p.x, p.y + 1.4, p.z, 3.5, 12, 0.6, colors[0]);
      sound('cast_light', p.x, p.z, 40, 0.6);
    }
    // In, from as far as it reaches; and again, fainter, every so often.
    const ring = (i: number, size: number, alpha: number) => floor('ripples', p.x, p.z, size, 0.75, { grow: 0.06, alpha, hot: 0.7, color: colors[i % colors.length] });
    beats(0, 0.45, 3, (i) => ring(i, Math.min(d.reach, 26) * 2 * (1 - i * 0.22), 0.8));
    beats(2.5, d.sec - 0.5, Math.max(1, Math.round((d.sec - 3) / 2.5)), (i) => ring(i, 14, 0.4));
    const a = sm(seg(0, 0.4)) * (1 - seg(d.sec, d.sec + 0.5));
    if (a > 0) prop(0, 'circle', p.x, ground(p.x, p.z) + 0.08, p.z, 1.1, 0.5 * a, colors[Math.floor(t / 1.2) % colors.length]);

    const m = mine.get(c);
    if (!m) return;
    if (m.g.got <= m.seen) return;
    m.seen = m.g.got;
    const color = OF[m.g.last ?? 'gold'];
    card({ tile: 'glint', x: p.x, y: p.y + 1.3, z: p.z, size: 1.5, grow: 1.5, life: 0.22, hot: 1, color });
    sparks(p.x, p.y + 1.2, p.z, 7, 4, { life: 0.35, size: 0.2, color: '#ffffff', fadeTo: color, drag: 3 });
    sound('pickup', p.x, p.z, 30, 0.45);
  });
};
for (const id of ['mercenary', 'medic', 'dowser', 'quartermaster'] as const) gatherer(id);
