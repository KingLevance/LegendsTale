/* What two hands in front of a lamp make on a paper screen (shadowplay.ts), and when: first a bird, then snakes. The scene goes by
   this, and so does the screen itself (props36.ts), so what's bitten is where the biting is. Places are on the screen: across from
   its middle, and up from its foot, in shares of how tall it is. */
import { easeIn, easeOut, lerp, sm } from './cutaway';

type Four = { set(x: number, y: number, z: number, w: number): unknown };
export const SNAKES = 8;
export const WINGS = 2;

/** The show, by the scene's clock. */
export const SP = {
  out: 0.35, // the lights
  lamp: 0.75, // and one, behind them all
  drop: 0.9, // the paper, let down in front of it
  jig: 1.3, // they're fetched along to their places on it, still on their strings
  hands: 2.65, // the hands that had the strings let go of them; and come up
  bird: 3.0,
  gone: 4.35,
  one: 4.95, // a snake; and somebody's not there any more
  two: 5.6,
  all: 6.05, // eight
  bites: 6.6,
  look: 7.4, // and one's left
  sink: 7.85,
  great: 8.15, // something comes up behind all of it
  open: 8.75,
  shut: 9.12, // and that's the lamp
  blow: 9.42, // through the paper
  end: 11.7,
};
/** Where each of them stands on the screen (the first of them's in the middle). */
export const SLOT = [0, 0.36, -0.36, 0.66, -0.66, 0.2, -0.2, 0.92, -0.92, 0.75, -0.75, 0.28];
/** Which snake has each, and when. */
const HAS = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 2, 3, 4];
const WHEN = [SP.one, SP.two, SP.bites, SP.bites + 0.12, SP.bites + 0.26, SP.bites + 0.36, SP.bites + 0.2, SP.bites + 0.44];
const MARK = [1, 2, 3, 4, 5, 6, 7, 8]; // (whose place each goes for)
export const eaten = (i: number) => (i ? WHEN[HAS[i % 12]] : SP.shut);

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** How tall the screen is, how far off it's watched from, and how far in front of it they stand; and what that makes of a share of it, there. */
export const TALL = 12.5;
export const SEEN = 14.6;
export const FORE = 1.3;
export const WIDE = TALL * ((SEEN - FORE) / SEEN);
/** Where in the row (or rows) the curtain call left them each of them is, across. (moves13.ts puts them there.) */
export function calledAt(i: number, n: number) {
  const cols = Math.min(4, n);
  const row = Math.floor(i / cols);
  return { row, side: ((i % cols) - (Math.min(cols, n - row * cols) - 1) / 2) * 2.5 };
}
/** And from there to their place on the screen, by the string: over in a hop, and a kick or two when they're there. */
export function puppetAt(i: number, n: number, t: number) {
  const at = SP.jig + 0.06 * (i % 4);
  const k = seg(t, at, at + 0.62);
  const jig = seg(t, SP.jig + 0.8, SP.jig + 0.9) * (1 - seg(t, SP.hands - 0.22, SP.hands - 0.12));
  return { x: lerp(-calledAt(i, n).side / WIDE, SLOT[i % 12], sm(k)), y: 0.085 * Math.sin(Math.PI * k) + 0.035 * jig * Math.abs(Math.sin((t - SP.jig) * 9 + i * 0.7)) };
}
/** The crosses the strings come down from: across, and up; and how far up out of it they've gone, when they're let go. */
export const CROSS = { x: 0.237, y: 0.83 };
export const loosed = (t: number) => easeIn(seg(t, SP.hands - 0.08, SP.hands + 0.3));
export const PUPPETS = 12;

/** One of the eight: where its neck comes up, its head, which way that's going (radians, from flat to the right), how big, how open,
 *  and how far down what it's had has got (from 1; under 0: nothing). */
export function snakeAt(j: number, t: number) {
  const at = WHEN[j];
  const x = SLOT[MARK[j]];
  // (Each comes at its own from the outside; the two in the middle over their shoulders.)
  const s = x > 0 ? -1 : 1;
  const base = x - s * 0.34;
  const came = j < 2 ? at - 0.62 : SP.all + 0.05 * j;
  const up = easeOut(seg(t, came, came + 0.38));
  const down = sm(seg(t, SP.sink - 0.1 + 0.03 * j, SP.sink + 0.3 + 0.03 * j));
  const sway = 0.02 * Math.sin(t * 3.1 + j * 1.9);
  const hover = { x: base + s * 0.02 + sway, y: 0.56 + 0.07 * Math.sin(j * 2.4) };
  const strike = easeIn(seg(t, at - 0.13, at));
  const lift = sm(seg(t, at + 0.04, at + 0.36));
  const look = sm(seg(t, SP.look, SP.look + 0.25));
  const hit = { x: x - s * 0.085, y: 0.13 };
  const rear = 0.06 * Math.sin(Math.PI * seg(t, at - 0.34, at - 0.1));
  let hx = lerp(lerp(hover.x - s * rear, hit.x, strike), hover.x, lift);
  let hy = lerp(lerp(hover.y + rear, hit.y, strike), hover.y + 0.05, lift) + 0.012 * Math.sin(t * 40) * seg(t, at, at + 0.05) * (1 - lift);
  hy = lerp(lerp(-0.42, hy, up), -0.42, down);
  hx = lerp(hx, hx * 0.86, look);
  // (Down at them; up, to swallow; and across, at whoever's left.)
  const dip = lerp(lerp(-0.35, -1.05, strike), 0.75, lift);
  const calm = sm(seg(t, at + 0.75, at + 1));
  const pitch = lerp(lerp(dip, -0.2, calm), -0.5, look);
  const open = Math.max(0.12 + 0.05 * Math.sin(t * 2.7 + j), 0.95 * seg(t, at - 0.34, at - 0.12)) * (1 - seg(t, at - 0.02, at + 0.02)) + 0.14 * seg(t, at + 0.9, at + 1.1);
  const gulp = t > at + 0.3 && t < at + 0.95 ? 1 - seg(t, at + 0.3, at + 0.95) : -1;
  return { base, x: hx, y: hy, way: s > 0 ? pitch : Math.PI - pitch, size: 0.29, open, gulp, on: up > 0 && down < 1 };
}
/** The last of them. */
export function greatSnake(t: number) {
  const up = sm(seg(t, SP.great, SP.open - 0.1));
  const over = easeIn(seg(t, SP.open + 0.06, SP.shut));
  return { base: -1.15, x: lerp(-0.86, -0.42, over), y: lerp(lerp(-0.5, 0.72, up), 0.44, over), way: lerp(0.1, -0.32, up) + 0.1 * over, size: lerp(0.95, 1.9, over), open: 0.1 + 1.05 * sm(seg(t, SP.open - 0.22, SP.open + 0.1)) * (1 - seg(t, SP.shut - 0.05, SP.shut + 0.02)), gulp: -1, on: t > SP.great && t < SP.blow };
}
/** All there are of them now, for the screen. */
export function snakesAt(t: number, s1: Four[], s2: Four[]) {
  for (let j = 0; j < SNAKES; j++) {
    const q = t > SP.great ? (j ? null : greatSnake(t)) : snakeAt(j, t);
    s1[j].set(q?.base ?? 0, q?.x ?? 0, q?.y ?? 0, q?.on ? q.size : 0);
    s2[j].set(q?.way ?? 0, q?.open ?? 0, q?.gulp ?? -1, 0);
  }
}
/** And of the bird: where it is, how big, its wings. How much of it's there. */
export function birdAt(t: number) {
  const k = seg(t, SP.bird, SP.gone);
  const up = easeOut(seg(t, SP.hands, SP.hands + 0.3));
  // (Up; over them, low; and off.)
  return { x: lerp(-0.62, 1.55, k < 0.5 ? 0.42 * sm(k * 2) : 0.42 + 0.58 * easeIn((k - 0.5) * 2)), y: lerp(-0.4, 0.52, up) - 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.7)) + 0.25 * k, size: 0.42, flap: Math.sin((t - SP.bird) * 11) * seg(t, SP.bird - 0.15, SP.bird) };
}
export function wingsAt(t: number, w: Four[]) {
  const b = birdAt(t);
  w[0].set(b.x, b.y, b.size, b.flap);
  // (Before it's a bird it's only two hands, shaken loose.)
  w[1].set(seg(t, SP.bird - 0.25, SP.bird), 0.18 * Math.sin(t * 2.1), 0, 0);
  return t > SP.hands && t < SP.gone ? 1 : 0;
}

/** The same for the screen's own shader: how dark their shadow is at a place on it. */
export const HANDS = `
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float melt(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
vec2 swing(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }
float birdy(vec2 p) {
  vec2 q0 = (p - uW[0].xy) / uW[0].z;
  q0 = swing(q0, uW[1].y);
  float flap = uW[0].w, made = uW[1].x, d = 9.0;
  if (abs(q0.x) > 1.1 && q0.y > 0.5) return 9.0;
  for (int s = 0; s < 2; s++) {
    vec2 q = vec2(s > 0 ? -q0.x : q0.x, q0.y);
    q.x += (1.0 - made) * -0.34;
    float lift1 = 0.12 + 0.26 * flap;
    vec2 k = vec2(0.24, 0.02 + lift1 * 0.6);
    float e = cap(q, vec2(0.04, -0.1), k, 0.1, 0.105);
    e = melt(e, cap(q, vec2(0.05, -0.1), vec2(0.42, -1.7), 0.085, 0.15), 0.05);
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      float a = mix(1.0 - 0.2 * f, 0.42 - 0.2 * f + 0.75 * flap, made);
      float l = 0.4 - 0.035 * abs(f - 1.0) * (f > 1.0 ? 1.6 : 1.0);
      vec2 r = k + 0.075 * vec2(sin(0.55 * f - 0.5) + 0.3, cos(0.9 * f - 0.1));
      vec2 m = r + l * 0.5 * vec2(cos(a), sin(a));
      vec2 t = m + l * 0.52 * vec2(cos(a - 0.22 + 0.3 * flap), sin(a - 0.22 + 0.3 * flap));
      e = melt(e, min(cap(q, r, m, 0.043, 0.037), cap(q, m, t, 0.037, 0.024)), 0.018);
    }
    // (The thumbs, hooked together, are its head.)
    e = melt(e, cap(q, vec2(0.02, -0.02), mix(vec2(-0.1, 0.1), vec2(-0.035, 0.23), made), 0.05, 0.033), 0.03);
    d = min(d, e);
  }
  return d * uW[0].z;
}
float snaky(vec2 p, vec4 a, vec4 b) {
  float s = a.w;
  if (s < 0.001) return 9.0;
  float lo = min(a.x, a.y) - s * 0.95, hi = max(a.x, a.y) + s * 0.95;
  if (p.x < lo || p.x > hi || p.y > a.z + s * 0.95) return 9.0;
  float d = 9.0;
  vec2 foot = vec2(a.x, -0.12), head = a.yz;
  vec2 way = vec2(cos(b.x), sin(b.x));
  vec2 mid = vec2(a.x - 0.22 * sign(way.x) * s * 2.0, max(0.1, head.y * 0.75));
  vec2 neck = head - way * s * 0.12;
  vec2 was = foot;
  for (int i = 1; i <= 6; i++) {
    float k = float(i) / 6.0;
    vec2 at = mix(mix(foot, mid, k), mix(mid, neck, k), k);
    float fat = b.z < 0.0 ? 0.0 : 0.13 * exp(-pow((k - 0.08 - b.z) * 6.0, 2.0));
    d = min(d, cap(p, was, at, s * (0.225 - 0.012 * float(i) + fat), s * (0.215 - 0.012 * float(i) + fat)));
    was = at;
  }
  vec2 q = swing(p - head, b.x) / s;
  q.y *= way.x < 0.0 ? -1.0 : 1.0;
  float o = b.y;
  float e = cap(q, vec2(-0.12, 0.0), vec2(0.08, 0.045), 0.15, 0.155);
  // The fingers, held together: over; the thumb: under.
  vec2 k1 = vec2(0.3, 0.13 + 0.17 * o), t1 = k1 + 0.36 * vec2(cos(0.5 * o - 0.22), sin(0.5 * o - 0.22));
  e = melt(e, min(cap(q, vec2(0.05, 0.08), k1, 0.12, 0.085), cap(q, k1, t1, 0.085, 0.045)), 0.05);
  vec2 k2 = vec2(0.26, -0.07 - 0.17 * o), t2 = k2 + 0.23 * vec2(cos(0.25 - 0.45 * o), sin(0.25 - 0.45 * o));
  e = melt(e, min(cap(q, vec2(0.03, -0.05), k2, 0.09, 0.062), cap(q, k2, t2, 0.062, 0.038)), 0.04);
  // (A finger crooked up at the back of it, for a crest.)
  e = melt(e, cap(q, vec2(0.02, 0.17), vec2(-0.1, 0.29), 0.05, 0.02), 0.04);
  if (o > 0.3) {
    vec2 f = mix(k1, t1, 0.72) - vec2(0.0, 0.04), f2 = mix(k1, t1, 0.4) - vec2(0.0, 0.05);
    e = min(e, min(cap(q, f, f - vec2(0.02, 0.15 * o), 0.026, 0.002), cap(q, f2, f2 - vec2(0.015, 0.11 * o), 0.022, 0.002)));
    vec2 g = vec2(0.42 + 0.1 * sin(uT * 23.0), -0.01 - 0.02 * o + 0.03 * sin(uT * 31.0));
    e = min(e, min(cap(q, vec2(0.05, 0.0), g, 0.018, 0.01), min(cap(q, g, g + vec2(0.09, 0.045), 0.01, 0.003), cap(q, g, g + vec2(0.09, -0.04), 0.01, 0.003))));
  }
  d = melt(d, e * s, 0.045 * s);
  // Its eye: where the light comes between two fingers.
  return max(d, (0.032 - length((q - vec2(0.17, 0.115 + 0.05 * o)) * vec2(0.8, 1.25))) * s);
}
float hands(vec2 p, float d) {
  float soft = 0.004 + 0.007 * min(1.0, d);
  float k = 0.0;
  if (uBird > 0.5) k = 1.0 - smoothstep(-soft, soft, birdy(p));
  float far = 9.0;
  for (int i = 0; i < ${SNAKES}; i++) far = min(far, snaky(p, uS1[i], uS2[i]));
  return max(k, 1.0 - smoothstep(-soft, soft, far));
}`;
