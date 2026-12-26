/* Windborne: the wind comes in from all round, winds itself up your back, and opens. (How you fly on it is wings.ts; the
   wings themselves are galewings.ts, and the scene keeps them on you.) */
import { SPELLS } from '../engine/content';
import { beats, card, defineAct, light, on, prop, rnd, seg, sound, sparks, st } from './cutaway';
import { casting, floor } from './spells';
import { FADING, GALE, GALE_CORE } from './wings';

const LASTS = SPELLS.windborne.flies!;

defineAct('windborne', LASTS + 0.4, () => {
  const { p, t } = st;
  if (on(0)) {
    st.kit.wings(LASTS);
    casting(1.1);
    sound('cast_wind', p.x, p.z, 60, 1);
    floor('puffRing', p.x, p.z, 2.2, 0.7, { grow: 3, alpha: 0.5, color: '#dff5ec' });
    floor('ripples', p.x, p.z, 9, 0.5, { grow: 0.1, alpha: 0.8, hot: 0.7 });
    light(p.x, p.y + 1.6, p.z, 5, 14, 0.7, GALE);
  }
  beats(0, 0.4, 12, (i) => {
    const a = rnd(i, 1) * Math.PI * 2;
    const r = 2.4 + rnd(i, 2) * 1.6;
    card({ tile: 'lance', x: p.x + Math.sin(a) * r, y: p.y + 0.4 + rnd(i, 3) * 1.8, z: p.z + Math.cos(a) * r, size: 0.24, tall: 6, life: 0.24, face: 'stand', alpha: 0.7, hot: 0.8, vy: 6, color: GALE });
  });
  if (on(0.16)) {
    sound('cast_whoosh', p.x, p.z, 60, 0.9);
    card({ tile: 'flare', x: p.x, y: p.y + 1.4, z: p.z, size: 3.4, grow: 1.5, life: 0.25, hot: 0.9, color: GALE_CORE });
    sparks(p.x, p.y + 1.4, p.z, 26, 8, { life: 0.6, size: 0.2, color: '#ffffff', fadeTo: GALE, drag: 3 });
  }
  if (t < 0.7) prop(0, 'circle', p.x, st.kit.ground(p.x, p.z) + 0.08, p.z, 1.6, 0.7 * (1 - seg(0.3, 0.7)), GALE);
  // Going: a breath of it with every second left.
  beats(LASTS - FADING, LASTS - 0.5, FADING, () => {
    if (p.winged) sound('cast_whoosh', p.x, p.z, 40, 0.25);
  });
});
