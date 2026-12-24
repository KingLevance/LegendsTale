/* What a picture of smoke, flame or a blast is given as it's drawn, so it isn't a blur when it's blown up. The pictures (see
   fxAtlas.ts) are 128 or 256 pixels across, and a cloud of smoke may be drawn forty metres wide. Each keeps its own shape;
   past the size its pixels would show, the shader adds what they can't hold: smoke that curls and rolls, flame with licks
   running up it, a blast ragged and flying apart, sparks with an edge. Two frames of a flipbook are blended, too, rather
   than one cut to the next. (Hard-edged things aren't pictures at all: see sigil.ts.)
   The grain of it is worked out once, as a small picture that joins at its edges, and looked up. A small card, whose pixels
   are no bigger than the screen's, is drawn as it was. */
import * as THREE from 'three';

const SMOKE = 1;
const FLAME = 2;
const BLAST = 3;
const SPARK = 4;
const FEEL: Record<string, number> = {
  smoke: SMOKE,
  puff: SMOKE,
  puffRing: SMOKE,
  wisp: SMOKE,
  fire: FLAME,
  flame: FLAME,
  jet: FLAME,
  spike: FLAME,
  blast: BLAST,
  boom: BLAST,
  ragged: BLAST,
  crackle: BLAST,
  impact: BLAST,
  hit: SPARK,
};
/** Which of these a picture is (0: none, and it's drawn as it is). */
export const feelOf = (what: string) => FEEL[what] ?? 0;

/** How big the picture of the grain is, and how many of its coarsest grains there are across it. */
const N = 128;
const GRAINS = 16;
let made: THREE.DataTexture | null = null;
/** The grain: how much there is (red: two sizes of it), and which way it rolls (green, blue). */
export function grain(): THREE.DataTexture {
  if (made) return made;
  // Smooth noise `cells` across, joining at its edges.
  const layer = (cells: number, salt: number) => {
    const at = new Float32Array(cells * cells);
    for (let i = 0; i < at.length; i++) {
      const s = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
      at[i] = s - Math.floor(s);
    }
    return (x: number, y: number) => {
      const u = (x / N) * cells;
      const v = (y / N) * cells;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const f = (u - i) * (u - i) * (3 - 2 * (u - i));
      const g = (v - j) * (v - j) * (3 - 2 * (v - j));
      const a = j * cells;
      const b = ((j + 1) % cells) * cells;
      const k = (i + 1) % cells;
      return (at[a + i] * (1 - f) + at[a + k] * f) * (1 - g) + (at[b + i] * (1 - f) + at[b + k] * f) * g;
    };
  };
  const big = layer(GRAINS, 1);
  const small = layer(GRAINS * 2, 2);
  const across = layer(12, 3);
  const up = layer(12, 4);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0, o = 0; y < N; y++)
    for (let x = 0; x < N; x++, o += 4) {
      data[o] = 255 * (0.62 * big(x, y) + 0.38 * small(x, y));
      data[o + 1] = 255 * across(x, y);
      data[o + 2] = 255 * up(x, y);
      data[o + 3] = 255;
    }
  made = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}

/** `billow(map, size, rect, next, how, uv)`: how much light (or smoke) there is at `uv` (0 to 1, up is up) of the tile at
    `rect` of a sheet `size` pixels big. `next`: where the frame after it is. `how`: its feel, how many seconds in, a number
    of its own, and how far on toward the next frame. */
export const BILLOW = `
uniform sampler2D uGrain;
float billow(sampler2D map, vec2 size, vec4 rect, vec2 next, vec4 how, vec2 uv) {
  vec2 px = size * rect.zw;
  // How many of the screen's pixels one of the picture's is spread over.
  vec2 dx = dFdx(uv) * px, dy = dFdy(uv) * px;
  float big = 1.0 / max(sqrt(max(dot(dx, dx), dot(dy, dy))), 1e-3);
  vec2 at = vec2(uv.x, 1.0 - uv.y) * rect.zw;
  float c = texture2D(map, rect.xy + at).r;
  bool two = how.w > 0.0;
  if (two) c = mix(c, texture2D(map, next + at).r, how.w);
  float edge = fwidth(c);
  float fine = how.x > 0.5 ? smoothstep(1.3, 3.2, big) : 0.0;
  // (Much of a card is empty: nothing's looked up there.)
  if (fine <= 0.0 || c < 0.004) return c;
  if (how.x > 3.5) return mix(c, max(c * 0.75, smoothstep(0.4 - edge, 0.4 + edge, c)), fine);
  // Six of the picture's pixels to the coarsest grain of this: it begins where the picture leaves off.
  vec2 g = uv * px / 6.0;
  float t = how.y;
  vec2 go = vec2(0.13, -0.3) * t;
  if (how.x > 2.5) g = (g - px / 12.0) / (1.0 + 0.5 * min(t, 2.0));
  else if (how.x > 1.5) go = vec2(0.0, -3.4) * t;
  g += vec2(37.0, 53.0) * how.z;
  // Each grain rolls a little out of the way of the ones round it, so they don't lie in rows.
  vec2 roll = textureLod(uGrain, (g + go * 0.7) / 16.0, 0.0).gb - 0.5;
  // (The finer is turned from the coarser, so their squares never line up; and isn't there if it'd be smaller than a pixel.)
  vec2 l = g + roll * 0.5 + go, m = mat2(1.14, 3.95, -3.95, 1.14) * l + go * 2.5;
  float d = textureLod(uGrain, l / 16.0, 0.0).r * 0.71 + mix(0.5, textureLod(uGrain, m / 16.0, 0.0).r, smoothstep(1.3, 3.0, big)) * 0.29 - 0.5;
  vec2 q = clamp(uv + roll * 2.5 * fine / px, 0.5 / px, 1.0 - 0.5 / px);
  at = vec2(q.x, 1.0 - q.y) * rect.zw;
  // (Blown up, so it's always the full-sized picture that's wanted.)
  float s = textureLod(map, rect.xy + at, 0.0).r;
  if (two) s = mix(s, textureLod(map, next + at, 0.0).r, how.w);
  float e;
  if (how.x < 1.5) e = s * (1.0 + 1.15 * d) + d * 0.28 * smoothstep(0.02, 0.25, s);
  else {
    e = s + d * 0.8 * smoothstep(0.02, 0.3, s);
    e = mix(e, smoothstep(0.08, 0.92, e), 0.4);
  }
  return mix(c, clamp(e, 0.0, 1.0), fine);
}`;
