/* The hard-edged pictures of effects, worked out by the shader rather than read from a picture: magic circles, rings,
   crescents, stars, and pillars of lightning. The pictures they were (see fxAtlas.ts) are 128 or 256 pixels across, and a
   circle fifty metres wide drawn with one is a blur. These are sharp at any size, however near the camera comes: a line's
   edge is always a pixel soft, and a line thinner than a pixel is drawn a pixel wide and fainter instead.
   Each kind keeps the shape and the reach of the picture it stands for, so a scene needn't know. The circles have more to
   them than they had: a rim, a ring of ticks, a band of runes, a star in its own ring of small circles, and a hub, turning
   against each other. (See fxkit.ts, which draws its cards with it.) */
import { NOISE } from './noise';

/** What's drawn like this, and its number in the shader. */
export const DRAWN = {
  sigil: 0,
  circle: 1,
  heptagram: 2,
  compass: 3,
  ring: 4,
  thickRing: 5,
  crescent: 6,
  twirl: 7,
  swirl: 8,
  star: 9,
  burst: 10,
  glint: 11,
  cross: 12,
  trace: 13,
  lattice: 14,
  column: 15,
  bolt: 15,
  lance: 16,
} as const;
export type Drawn = keyof typeof DRAWN;
export const isDrawn = (tile: string): tile is Drawn => tile in DRAWN;

/** A magic circle's own star and runes: a number for a colour, so the same spell always has the same circle, and two of
    different colours laid one over the other aren't the same. (0 is a tile's own.) */
export function styleOf(color: string): number {
  let h = 7;
  for (let i = 0; i < color.length; i++) h = (h * 31 + color.charCodeAt(i)) % 9973;
  return 1 + (h % 40);
}

/** `drawn(kind, p, t, style, long)`: how much light there is at `p` (-1 to 1 across the card, up is up), `t` seconds in;
    `long` is how many times taller than wide the card is. */
export const DRAW = `
${NOISE}
const float PI = 3.14159265;
const float TAU = 6.2831853;
// Where this is, and how far that moves from one pixel to the next, across the screen and down it.
vec2 q, qx, qy;
vec2 p0, px0, py0;
// The next layer, turned this far.
void turned(float a) {
  float c = cos(a), s = sin(a);
  mat2 m = mat2(c, -s, s, c);
  q = m * p0;
  qx = m * px0;
  qy = m * py0;
}
// How wide a pixel is, measured this way. (A circle on the ground is squashed: its pixels are wider one way than the other.)
float pix(vec2 way) { return length(vec2(dot(qx, way), dot(qy, way))) + 1e-5; }
// A line \`w\` to either side, seen \`d\` from its middle; and one edge, lit past it.
float ink(float d, float w, float e) {
  float v = max(w, 0.65 * e);
  return (1.0 - smoothstep(v - 0.6 * e, v + 0.6 * e, abs(d))) * pow(w / v, 0.75);
}
float past(float d, float e) { return smoothstep(-0.7 * e, 0.7 * e, d); }
float hoop(float r, float at, float w) { return ink(r - at, w, pix(q / max(r, 1e-4))); }
float bar(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
}
// A star of \`n\` points, each joined to the \`k\`th along: only the lines that cross this slice of it.
float points(float n, float k, float at, float w) {
  float s = TAU / n, a = atan(q.y, q.x), base = floor(a / s + 0.5) * s, side = a < base ? -1.0 : 1.0, on = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= k) break;
    float b = base + side * s * (k * 0.5 - float(i));
    vec2 m = vec2(cos(b), sin(b));
    on = max(on, ink(dot(q, m) - at * cos(PI * k / n), w, pix(m)));
  }
  return on;
}
// A rune: a stave with arms off it. How near its nearest stroke; it stands from -1 to 1.
float rune(vec2 p, float s) {
  float a = hash(vec2(s, 1.7)), b = hash(vec2(s, 5.3)), c = hash(vec2(s, 9.1));
  if (c < 0.4) {
    float y = 0.85 - 0.8 * a;
    p.x = abs(p.x);
    float d = min(bar(p, vec2(0.0, -0.85), vec2(0.0, 0.85)), bar(p, vec2(0.0, y), vec2(0.5, y + (b < 0.5 ? 0.45 : -0.5))));
    return a > 0.6 ? min(d, bar(p, vec2(0.5, y - 0.5), vec2(0.0, -0.75))) : d;
  }
  float y = 0.85 - 0.5 * a;
  float d = min(bar(p, vec2(-0.4, -0.85), vec2(-0.4, 0.85)), bar(p, vec2(-0.4, y), vec2(0.45, y - 0.55)));
  if (b < 0.35) return min(d, bar(p, vec2(0.45, y - 0.55), vec2(-0.4, y - 1.05)));
  if (b < 0.7) return min(d, bar(p, vec2(-0.4, y - 0.75), vec2(0.45, y - 1.3)));
  return min(d, bar(p, vec2(0.45, y - 0.55), vec2(0.45, -0.85)));
}
// A magic circle, its rim at 0.92.
float seal(float n, float k, float s, float t) {
  float r = length(p0);
  if (r > 1.0) return 0.0;
  turned(0.0);
  float rim = max(hoop(r, 0.92, 0.011), hoop(r, 0.885, 0.0035) * 0.8);
  float c = max(rim, hoop(r, 0.715, 0.0055));
  if (r > 0.82 && r < 0.9) {
    // The ticks: every sixth a long one.
    turned(t * 0.07);
    float w = TAU / 72.0, i = atan(q.y, q.x) / w, m = floor(i + 0.5), big = step(mod(m, 6.0), 0.5);
    vec2 way = vec2(-q.y, q.x) / r;
    float e = pix(q / r);
    c = max(c, ink((i - m) * w * r, 0.0026 + 0.002 * big, pix(way)) * past(r - 0.852 + 0.022 * big, e) * past(0.885 - r, e));
  } else if (r > 0.715 && r < 0.83) {
    // The runes.
    turned(-t * 0.11);
    float m = 30.0, w = TAU / m, i = atan(q.y, q.x) / w, id = floor(i);
    const float HIGH = 0.036;
    vec2 g = vec2((0.5 - fract(i)) * w * r, r - 0.773) / HIGH;
    vec2 way = vec2(-q.y, q.x) / r;
    float e = 0.5 * (pix(way) + pix(q / r)) / HIGH;
    c = max(c, ink(rune(g, id + s * 31.0), 0.13, e) * 0.95);
  }
  // The star, and the small circles at its points (nothing else is seen through them).
  turned(t * 0.16 + PI * 0.5);
  if (r < 0.82) {
    float w = TAU / n, b = floor(atan(q.y, q.x) / w + 0.5) * w;
    vec2 to = q - 0.715 * vec2(cos(b), sin(b));
    float l = length(to), e = pix(to / max(l, 1e-4));
    float hole = past(l - 0.082, e);
    if (r < 0.74) c = max(c, points(n, k, 0.715, 0.005));
    c *= hole;
    c = max(c, max(ink(l - 0.082, 0.006, e), max(ink(l - 0.052, 0.003, e) * 0.7, 1.0 - past(l - 0.02, e))));
  }
  // The hub: a broken ring, and a small star turning the other way.
  if (r < 0.42) {
    turned(-t * 0.3);
    float a = atan(q.y, q.x) / TAU * 24.0;
    c = max(c, hoop(r, 0.33, 0.006) * step(0.35, fract(a)) * 0.8);
    c = max(c, max(hoop(r, 0.15, 0.005), hoop(r, 0.045, 0.006)));
    if (r < 0.16) c = max(c, points(n < 6.5 ? 6.0 : 8.0, 2.0, 0.15, 0.0035) * 0.8);
  }
  // A gleam going round it, and its light on the air about the lines.
  float gleam = 0.5 + 0.5 * cos(atan(p0.y, p0.x) - t * 1.3);
  float haze = 0.3 * exp(-abs(r - 0.905) * 24.0) + 0.16 * exp(-abs(r - 0.73) * 16.0) + 0.1 * exp(-r * r * 9.0) + 0.035;
  return c * (0.82 + 0.3 * gleam * gleam * gleam) + haze * (0.7 + 0.5 * gleam) * (1.0 - smoothstep(0.92, 1.0, r));
}
// A star's ray along x: how bright, \`long\` out to its end and \`w\` to either side at its root.
float ray(vec2 p, float reach, float w) {
  float k = clamp(1.0 - abs(p.x) / reach, 0.0, 1.0);
  float wide = w * k + 0.004;
  float v = max(wide, 0.8 * pix(vec2(0.0, 1.0)));
  float d = p.y / v;
  return exp(-d * d * 1.6) * k * (wide / v);
}
float drawn(float kind, vec2 p, float t, float style, float tall) {
  p0 = p;
  px0 = dFdx(p);
  py0 = dFdy(p);
  turned(0.0);
  float r = length(p), e = pix(p / max(r, 1e-4));
  if (kind < 2.5) {
    float n = kind < 0.5 ? 5.0 : kind < 1.5 ? 8.0 : 7.0, k = kind < 0.5 ? 2.0 : 3.0;
    if (style > 0.5) {
      float s = mod(style, 5.0);
      n = s < 1.0 ? 5.0 : s < 2.0 ? 6.0 : s < 3.0 ? 7.0 : s < 4.0 ? 8.0 : 9.0;
      k = s < 2.0 ? 2.0 : s < 4.0 ? 3.0 : 4.0;
    }
    // (Short of white-hot, so the lines keep the spell's own colour.)
    return min(0.8, seal(n, k, style + kind, t));
  }
  if (kind < 3.5) {
    // A compass: a ring lit from its edge in, four long points across it and four short.
    float c = r < 0.57 ? smoothstep(0.38, 0.6, r) * 0.7 * past(0.57 - r, e) : 0.25 * exp(-(r - 0.57) * 26.0);
    c = max(c, max(hoop(r, 0.57, 0.012), hoop(r, 0.64, 0.004) * 0.7));
    float a = atan(p.y, p.x) / TAU * 48.0;
    vec2 way = vec2(-p.y, p.x) / max(r, 1e-4);
    c = max(c, ink((a - floor(a + 0.5)) * TAU / 48.0 * r, 0.004, pix(way)) * past(r - 0.605, e) * past(0.64 - r, e) * 0.8);
    vec2 g = abs(p);
    if (g.y > g.x) g = g.yx;
    vec2 m = vec2(0.196, 0.981), h = vec2(0.33, 0.944);
    c = max(c, past(0.062 - dot(vec2(abs(g.x - 0.57), g.y), m), pix(m)));
    vec2 f = vec2(g.x + g.y, g.x - g.y) * 0.7071;
    return max(c, past(0.038 - dot(vec2(abs(f.x - 0.57), abs(f.y)), h), pix(h)) * 0.9);
  }
  if (kind < 4.5) {
    // A ring: sharp within, soft without.
    float o = r - 0.533;
    return past(o, e) * max(0.0, 1.0 - 1.15 * o / 0.19 * (0.55 + 0.45 * o / 0.19)) + 0.3 * exp(-o * o * 9000.0);
  }
  if (kind < 5.5) {
    float o = r - 0.675;
    float c = o > 0.0 ? max(0.0, 1.0 - 0.5 * o / 0.21 - 0.55 * o * o / 0.044) : 0.0;
    c = c * past(o, e) + 0.56 * past(r - 0.592, e) * past(-o, e) + 0.3 * smoothstep(0.52, 0.592, r) * past(0.592 - r, e);
    return max(c, max(hoop(r, 0.592, 0.004) * 0.85, hoop(r, 0.675, 0.004)));
  }
  if (kind < 6.5) {
    // A crescent, standing, bowed to the right: sharp along its outer edge, trailing off behind it, thin at the horns.
    float o = 1.5 - length(p + vec2(1.245, 0.0)), y = clamp(1.0 - p.y * p.y / 0.7, 0.0, 1.0);
    float w = 0.17 * y + 0.002;
    float c = past(o, pix(vec2(1.0, 0.0))) * (1.0 - smoothstep(0.35 * w, w, o));
    return (c + 0.18 * exp(-abs(o) * 22.0) * y) * smoothstep(0.0, 0.55, y);
  }
  if (kind < 8.5) {
    // A twirl and a swirl: a stroke round, bright at its head and trailing away behind, with finer strokes in it.
    float a = atan(p.y, p.x), big = kind < 7.5 ? 1.0 : 0.0;
    float u = mod((big > 0.5 ? 2.1 : 1.35) - a, TAU) / (big > 0.5 ? 4.6 : 2.5);
    if (u > 1.0 || r > 1.0) return 0.0;
    float head = smoothstep(0.0, big > 0.5 ? 0.03 : 0.16, u), tail = 1.0 - u;
    float hair = noise(vec2(r * 46.0, u * 2.0 + style), 4096.0) * 0.65 + noise(vec2(r * 110.0, u * 3.0 + 7.0), 4096.0) * 0.35;
    if (big > 0.5) {
      float o = r - 0.84, in_ = 0.26 * tail * tail + 0.05;
      float c = o > 0.0 ? 1.0 - smoothstep(0.02, 0.1, o) : exp(o / in_ * 1.4);
      return min(1.0, c * tail * head * (0.8 + 0.4 * hair));
    }
    float o = (r - 0.8) / 0.075, o2 = (r - 0.62) / 0.05, o3 = (r - 0.7) / 0.04;
    float c = exp(-o * o) * (0.5 + 0.9 * hair) + 0.2 * exp(-o2 * o2) * hair * 1.6 + 0.35 * exp(-o3 * o3) * smoothstep(0.35, 0.6, u) * hair * 1.6;
    return min(1.0, c * 1.7 * tail * tail) * head;
  }
  if (kind < 9.5) {
    vec2 d = vec2(p.x + p.y, p.y - p.x) * 0.7071;
    float c = max(ray(p, 0.86, 0.075), ray(p.yx, 0.86, 0.075)) * 1.5 + max(ray(d, 0.62, 0.026), ray(d.yx, 0.62, 0.026)) * 0.5;
    return min(1.0, c + exp(-r * r * 110.0));
  }
  if (kind < 10.5) {
    vec2 d = vec2(p.x + p.y, p.y - p.x) * 0.7071;
    float c = max(ray(d, 0.95, 0.03), ray(d.yx, 0.95, 0.03)) * 1.35 + max(ray(p, 0.66, 0.012), ray(p.yx, 0.66, 0.012)) * 0.45;
    float o = (r - 0.245) / 0.028;
    return min(1.0, c + 0.26 * exp(-o * o) + 0.12 * exp(-r * r * 26.0) + 1.1 * exp(-r * r * 130.0));
  }
  if (kind < 11.5) {
    float c = max(ray(p, 0.97, 0.042), ray(p.yx, 0.97, 0.042)) * 1.3;
    return min(1.0, c + 1.35 * exp(-r * r * 26.0));
  }
  if (kind < 12.5) {
    vec2 d = vec2(p.x + p.y, p.y - p.x) * 0.7071;
    float c = max(ray(d, 0.88, 0.02), ray(d.yx, 0.88, 0.02)) * 1.5 + max(ray(p, 0.5, 0.01), ray(p.yx, 0.5, 0.01)) * 0.2;
    return min(1.0, c + 0.24 * hoop(r, 0.25, 0.008) + 0.08 * exp(-r * r * 20.0) + 1.3 * exp(-r * r * 110.0));
  }
  if (kind < 13.5) {
    // A trace: a needle of light, standing.
    float y = p.y - 0.32, up = y > 0.0 ? exp(-y * y * 11.0) : exp(-y * y * 2.6);
    up *= 1.0 - smoothstep(0.75, 1.0, abs(p.y));
    float v = max(0.03, 0.8 * pix(vec2(1.0, 0.0))), d = p.x / v;
    return up * (0.72 * exp(-d * d) + 0.3 * exp(-abs(p.x) * 8.0) * (1.0 - smoothstep(0.7, 1.0, abs(p.x))));
  }
  if (kind < 14.5) {
    // Nine panes of light, on their corner.
    vec2 g = vec2(p.x + p.y, p.y - p.x) * 0.7071 / 0.44;
    vec2 f = abs(g - floor(g + 0.5));
    float ee = 0.5 * (pix(vec2(0.7071)) + pix(vec2(0.7071, -0.7071))) / 0.44;
    float d = max(f.x, f.y), in_ = step(max(abs(g.x), abs(g.y)), 1.5);
    return in_ * (past(0.4 - d, ee) * (0.82 + 0.18 * smoothstep(0.2, 0.4, d)) + 0.12 * (1.0 - past(0.4 - d, ee)));
  }
  if (kind > 15.5) {
    // A lance of light, standing: white at its heart, soft at its sides, thin at its ends. (Its picture lay on its side, and
    // a card much taller than wide, which is how it's always used, smeared it into a block.)
    float k = 1.0 - abs(p.y), v = max(0.17 * k * k + 0.01, 0.8 * pix(vec2(1.0, 0.0))), d = p.x / v;
    return min(1.0, exp(-d * d) * 1.25 + 0.4 * k * exp(-abs(p.x) * 5.0)) * smoothstep(0.0, 0.5, k) * (1.0 - smoothstep(0.6, 1.0, abs(p.x)));
  }
  // A pillar of lightning, standing: the taller it is, the longer its bends, so a tall one streams up rather than crackles.
  float y = p.y * pow(max(tall, 1.0), 0.45), s = style * 7.0 + 3.0, on = 0.0;
  float bend = 0.26 * (noise(vec2(y * 1.3 + s, 1.0), 4096.0) - 0.5) + 0.13 * (noise(vec2(y * 4.1 + s, 5.0), 4096.0) - 0.5) + 0.06 * (noise(vec2(y * 11.0 + s, 9.0), 4096.0) - 0.5);
  float d = p.x - bend, e1 = fwidth(d), fat = 0.5 + 0.9 * noise(vec2(y * 2.3 + s, 13.0), 4096.0);
  on = ink(d, 0.035 * fat, e1) + 0.42 * exp(-abs(d) * 13.0) * fat;
  for (int i = 0; i < 2; i++) {
    float f = float(i) * 19.0 + s, off = 0.7 * (noise(vec2(y * 1.9 + f, 21.0), 4096.0) - 0.5) + 0.22 * (noise(vec2(y * 7.0 + f, 27.0), 4096.0) - 0.5);
    float b = p.x - bend * 0.7 - off;
    on = max(on, ink(b, 0.009, fwidth(b)) * smoothstep(0.42, 0.7, noise(vec2(y * 1.1 + f, 33.0), 4096.0)) * 0.85);
  }
  return min(1.0, on) * (1.0 - smoothstep(0.55, 0.95, abs(p.x)));
}`;
