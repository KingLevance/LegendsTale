/* How the water Tidewyrm leaves on the field (floodwater.ts) is drawn: clear over a shallow bed and dark where it's deep,
   lit as the ground is; and what everybody does to it. Whoever wades has froth round the legs and a wake spreading out
   behind, whoever stands in it a ring or two; whoever lands in it sends up a crown of spray and a wave out from there; and
   whoever's lying in it floats. */
import * as THREE from 'three';
import type { Arena } from './arena';
import { type Flood, FLOOD_REACH, floodAt, gone, overGround } from './floodwater';
import { NOISE, NOISE_SLOPE } from './noise';
import type { Sim, Unit } from './sim';
import type { Particles } from './vfx';

/** How many are seen to be wading at a time (the nearest), and how many rings from landings. */
const WADERS = 8;
const DROPS = 6;
/** How long a landing's ring runs. */
const RUNS = 1.3;
/** Nobody's further off than this from what you're looking at, to be bothered with. */
const NEAR = 26;

const [PALE, FOAM] = ['#dff6fb', '#ffffff'];

export class FloodView {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.BufferGeometry();
  private own = {
    uClock: { value: 0 },
    uDown: { value: 0 },
    uRound: { value: 0 },
    uWade: { value: Array.from({ length: WADERS }, () => new THREE.Vector4()) },
    uWay: { value: Array.from({ length: WADERS }, () => new THREE.Vector2()) },
    uDrop: { value: Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, 9, 0)) },
    uShoal: { value: new THREE.Color('#5fb4cf') },
    uDeep: { value: new THREE.Color('#115a82') },
  };
  private of?: Flood;
  /** The ground's been dug since it was laid. */
  private stale = false;
  private nextDrop = 0;
  /** Who was off the ground, a frame ago; and where whoever's nearest was, to say how fast they're going. */
  private aloft = new WeakSet<object>();
  private was = new WeakMap<object, { x: number; z: number; pace: number }>();
  private stepped = 0;

  constructor() {
    const m = new THREE.MeshPhongMaterial({ color: '#ffffff', specular: '#9fb6bd', shininess: 150, transparent: true, depthWrite: false });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.own);
      shader.vertexShader = `attribute float aBed;
uniform float uDown, uClock;
varying vec3 vAt;
varying float vDeep;
` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vDeep = position.y - uDown - aBed;
transformed.y += 0.025 * sin(uClock * 1.3 + position.x * 0.5 + position.z * 0.37) * smoothstep(0.1, 0.4, vDeep) - uDown;
vAt = transformed;`);
      shader.fragmentShader = `uniform float uClock, uRound;
uniform vec3 uShoal, uDeep;
uniform vec4 uWade[${WADERS}], uDrop[${DROPS}];
uniform vec2 uWay[${WADERS}];
varying vec3 vAt;
varying float vDeep;
${NOISE}${NOISE_SLOPE}
vec2 lsLean;
float lsFroth;
` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{
  if (vDeep <= 0.0 || (uRound > 0.0 && length(vAt.xz) > uRound)) discard;
  vec2 p = vAt.xz + 3000.0;
  float off = length(vViewPosition);
  vec3 sa = noiseSlope(p * 0.7 + vec2(uClock * 0.3, uClock * 0.14), 1e5), sb = noiseSlope(p * 1.7 - vec2(uClock * 0.26, -uClock * 0.36), 1e5);
  vec3 sc = noiseSlope(p * 4.1 + vec2(-uClock * 0.7, uClock * 0.55), 1e5);
  lsLean = sa.yz * 0.07 + sb.yz * 0.08 * (1.0 - smoothstep(25.0, 80.0, off)) + sc.yz * 0.06 * (1.0 - smoothstep(10.0, 38.0, off));
  float ripple = sa.x * 0.55 + sb.x * 0.45;
  // Its edge, which washes to and fro.
  float wash = vDeep + 0.03 * sin(uClock * 1.1 + sa.x * 8.0);
  float edge = (1.0 - smoothstep(0.015, 0.075, wash)) * 0.8 + 0.4 * smoothstep(0.02, 0.0, abs(wash - 0.13 - 0.04 * sb.x));
  float froth = edge * smoothstep(0.3, 0.62, sb.x + 0.18);
  // Those who are in it.
  for (int i = 0; i < ${WADERS}; i++) {
    vec4 w = uWade[i];
    if (w.z <= 0.0) continue;
    vec2 q = vAt.xz - w.xy;
    float d = length(q);
    if (d > w.z + 5.5) continue;
    vec2 way = uWay[i];
    float d1 = max(0.0, d - w.z);
    float rings = exp(-d1 * 1.25) * (0.3 + 0.7 * w.w);
    lsLean += q / max(d, 0.05) * cos(d1 * 8.5 - uClock * 7.0) * rings * 0.34;
    froth = max(froth, (1.0 - smoothstep(0.02, 0.24 + 0.2 * w.w, d1 + 0.16 * (sc.x - 0.5))) * (0.3 + 0.7 * w.w));
    // (Out to either side behind, and broken water between.)
    float back = -dot(q, way), side = abs(q.x * way.y - q.y * way.x);
    float arm = (side - w.z * 0.8 - back * 0.36) / (0.09 + 0.07 * max(0.0, back));
    float wake = exp(-arm * arm) * smoothstep(-0.1, 0.5, back) * exp(-max(0.0, back) * 0.5) * w.w;
    lsLean += vec2(way.y, -way.x) * sign(q.x * way.y - q.y * way.x) * wake * 0.5;
    float churn = step(side, w.z + back * 0.33) * smoothstep(0.0, 0.4, back) * exp(-max(0.0, back) * 0.75) * smoothstep(0.42, 0.7, sc.x * 0.6 + sb.x * 0.4) * w.w;
    froth = max(froth, max(wake * smoothstep(0.25, 0.6, sc.x + 0.12), churn));
  }
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 w = uDrop[i];
    if (w.z >= ${RUNS.toFixed(1)}) continue;
    vec2 q = vAt.xz - w.xy;
    float d = length(q), at = (d - 0.3 - w.z * (2.6 + 2.0 * w.w)) / (0.16 + 0.25 * w.z);
    float ring = exp(-at * at) * (1.0 - w.z / ${RUNS.toFixed(1)});
    lsLean -= q / max(d, 0.05) * at * ring * 0.6;
    froth = max(froth, ring * smoothstep(0.3, 0.65, sc.x * 0.5 + sb.x * 0.5 + 0.2 * w.w));
  }
  lsFroth = clamp(froth, 0.0, 1.0) * smoothstep(0.0, 0.04, vDeep);
  vec3 c = mix(uShoal, uDeep, smoothstep(0.1, 0.95, vDeep));
  c *= 0.82 + 0.36 * ripple;
  c += uShoal * 0.5 * smoothstep(0.64, 0.75, ripple);
  // (Light drawn into threads by the ripples, running over the bed.)
  float net = (1.0 - smoothstep(0.0, 0.07, abs(sb.x - 0.5))) * (1.0 - smoothstep(0.0, 0.2, abs(sa.x - 0.55))) * (1.0 - smoothstep(12.0, 40.0, off));
  c += vec3(0.5, 0.75, 0.72) * net * 0.55;
  diffuseColor.rgb = mix(c, vec3(0.88, 0.97, 1.0), lsFroth);
  diffuseColor.a = mix(mix(0.42, 0.88, smoothstep(0.05, 0.75, vDeep)) * smoothstep(0.0, 0.05, vDeep), 0.94, lsFroth);
}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(lsLean.x, 0.0, lsLean.y, 0.0)).xyz);')
        .replace('#include <opaque_fragment>', `{
  // (Along it, it's the sky that's seen in it, and not the bed.)
  float along = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6) * (1.0 - lsFroth);
#ifdef USE_FOG
  outgoingLight = mix(outgoingLight, fogColor, along * 0.7);
#endif
  diffuseColor.a = mix(diffuseColor.a, 0.96, along * 0.8 * smoothstep(0.0, 0.1, vDeep));
}
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'legendstale-flood';
    // (Before whatever's marked on the ground, so that nothing you've to keep out of is lost under it.)
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0.01, 0.01, 0, 0], 3));
    this.geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    this.geo.setAttribute('aBed', new THREE.Float32BufferAttribute([-1, -1, -1], 1));
    this.mesh = new THREE.Mesh(this.geo, m);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -2;
    this.mesh.visible = false;
  }

  /** The ground's not as it was. */
  dug() {
    this.stale = true;
  }

  private lay(f: Flood, arena: Arena) {
    const { n, cell } = f;
    if (this.of?.n !== n) {
      this.geo.dispose();
      const [P, N] = [new Float32Array(n * n * 3), new Float32Array(n * n * 3)];
      for (let i = 0; i < n * n; i++) N[i * 3 + 1] = 1;
      this.geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      this.geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      this.geo.setAttribute('aBed', new THREE.BufferAttribute(new Float32Array(n * n), 1));
      const index: number[] = [];
      for (let j = 0; j + 1 < n; j++)
        for (let i = 0; i + 1 < n; i++) {
          if (Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) * cell > FLOOD_REACH) continue;
          const a = j * n + i;
          // (Each square cut the way the ground's are.)
          index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
      this.geo.setIndex(index);
    }
    const [P, B] = [this.geo.attributes.position as THREE.BufferAttribute, this.geo.attributes.aBed as THREE.BufferAttribute];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const [x, z] = [f.x0 + i * cell, f.z0 + j * cell];
        const g = arena.heightAt(x, z);
        P.setXYZ(j * n + i, x, overGround(f.level[j * n + i], g), z);
        B.setX(j * n + i, g);
      }
    P.needsUpdate = B.needsUpdate = true;
    this.of = f;
    this.stale = false;
  }

  /** How far whoever's lying on the ground there is lifted off it: they float (`size`: how big they are). */
  lift(sim: Sim, x: number, z: number, size: number, own: number): number {
    const deep = floodAt(sim.flood, sim.arena, x, z);
    const by = deep - 0.24 * size;
    return by > 0 ? by + 0.035 * Math.sin(this.own.uClock.value * 1.7 + own) * Math.min(1, by * 5) : 0;
  }

  /** Something's come down in it. */
  private crown(x: number, y: number, z: number, big: number, particles: Particles, sound: (id: string, x: number, z: number, reach: number, vol: number) => void) {
    this.own.uDrop.value[this.nextDrop++ % DROPS].set(x, z, 0, big);
    const n = Math.round(9 + 9 * big);
    particles.ring(x, y + 0.05, z, n, 1.6 + 1.4 * big, { vy: 2.4 + 1.8 * big, life: 0.75, size: 0.2 + 0.12 * big, grow: 0.5, color: FOAM, fadeTo: PALE, alpha: 0.9, glow: false, gravity: 10, drag: 0.6 });
    particles.burst(x, y + 0.1, z, Math.round(n * 0.7), 2 + 2 * big, { life: 0.6, size: 0.12, color: FOAM, fadeTo: PALE, alpha: 0.95, glow: false, gravity: 9, drag: 0.6 });
    sound('splash', x, z, 34, 0.35 + 0.5 * big);
  }

  update(sim: Sim, dt: number, clock: number, focus: { x: number; z: number }, particles: Particles, sound: (id: string, x: number, z: number, reach: number, vol: number) => void) {
    const { own, mesh } = this;
    const f = sim.flood;
    mesh.visible = !!f && f.deep > 0;
    if (!f) {
      this.of = undefined;
      return;
    }
    if (this.of !== f || this.stale) this.lay(f, sim.arena);
    own.uClock.value = clock;
    own.uDown.value = gone(f);
    own.uRound.value = f.ring ?? 0;
    for (const w of own.uDrop.value) w.z += dt;
    // --- Who's in it, the nearest first: you before anybody.
    const p = sim.player;
    const near: { who: object; x: number; y: number; z: number; r: number; up: boolean; far: number; big: number; you?: boolean }[] = [];
    if (!sim.cut?.hidden) near.push({ who: p, x: p.x, y: p.y, z: p.z, r: 0.3, up: !p.onGround, far: -1, big: 0.55, you: true });
    for (const u of sim.units) {
      if (u.perch || (u.state === 'dead' && u.air <= 0 && !this.aloft.has(u))) continue;
      const far = (u.x - focus.x) ** 2 + (u.z - focus.z) ** 2;
      if (far < NEAR * NEAR) near.push({ who: u, x: u.x, y: u.y, z: u.z, r: 0.28 * u.def.scale, up: airborne(u), far, big: Math.min(1.6, 0.5 * u.def.scale) });
    }
    near.sort((a, b) => a.far - b.far);
    let n = 0;
    for (const q of near) {
      const deep = floodAt(f, sim.arena, q.x, q.z);
      const was = this.was.get(q.who) ?? { x: q.x, z: q.z, pace: 0 };
      this.was.set(q.who, was);
      const [dx, dz] = [q.x - was.x, q.z - was.z];
      const went = Math.hypot(dx, dz);
      if (dt > 0) was.pace += (Math.min(12, went / dt) - was.pace) * (1 - Math.exp(-12 * dt));
      [was.x, was.z] = [q.x, q.z];
      const ground = q.y - sim.arena.heightAt(q.x, q.z);
      const up = q.up && ground > deep;
      // (Off a height, or thrown: not every hop aside.)
      if (up && ground > 0.5) this.aloft.add(q.who);
      else if (!up && this.aloft.delete(q.who) && deep > 0.1 && dt > 0) this.crown(q.x, q.y + deep, q.z, q.big, particles, sound);
      if (up || deep < 0.05 || n >= WADERS) continue;
      const k = Math.min(1, was.pace / 5);
      own.uWade.value[n].set(q.x, q.z, q.r, k);
      if (went > 1e-4) own.uWay.value[n].set(dx / went, dz / went);
      n++;
      if (dt <= 0 || k < 0.15 || sim.cut) continue;
      // --- Water kicked up as they go: more the faster, and in a sheet behind a dash.
      const dash = q.you && p.dash ? 3.4 : 1;
      const [wx, wz] = [dx / (went || 1), dz / (went || 1)];
      for (let c = dt * (q.you ? 26 : 12) * k * dash * Math.min(1, deep / 0.3); c > Math.random(); c--) {
        const s = Math.random() < 0.5 ? -1 : 1;
        particles.emit({ x: q.x - wz * s * q.r + (Math.random() - 0.5) * 0.2, y: q.y + deep + 0.03, z: q.z + wx * s * q.r + (Math.random() - 0.5) * 0.2, vx: wx * was.pace * 0.35 - wz * s * 1.3 * dash * 0.7, vy: (1 + 1.4 * k) * (0.7 + 0.3 * dash), vz: wz * was.pace * 0.35 + wx * s * 1.3 * dash * 0.7, spread: 0.5, life: 0.5, size: 0.11 + 0.1 * Math.random() * q.big, grow: 0.6, color: FOAM, fadeTo: PALE, alpha: 0.85, glow: false, gravity: 9, drag: 0.8 });
      }
      if (q.you && deep > 0.12 && (this.stepped -= went) <= 0) {
        this.stepped = p.dash ? 9 : 1.9;
        sound('wade', q.x, q.z, 26, 0.45 + 0.35 * k);
      }
    }
    for (; n < WADERS; n++) own.uWade.value[n].z = 0;
  }

  dispose() {
    this.geo.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

const airborne = (u: Unit) => u.air > 0 || u.vy > 0 || (u.leap ?? 0) > 0;
