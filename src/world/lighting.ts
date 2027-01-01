/* Light for each place: a gradient sky with the sun in it, a warm key light that casts the shadows, cool light from the
   sky that colours those shadows, a soft fill from the other side, and a few small lights that spells carry with them
   (a fireball lights the ground it flies over; a blast lights up everything round it for a moment). */
import * as THREE from 'three';
import { RIM_LIGHT } from './art';
import { gradeExposure, HAZE_FOCUS, HAZE_GLOW, installLook } from './look';
import type { Palette } from './palettes';

/** How many spell lights can shine at once. Fixed, so materials never need rebuilding as spells come and go. */
const SPELL_LIGHTS = 3;
const SUN_DISTANCE = 90;
const TINT = new THREE.Color();

/** A light to place this frame: where, what colour, how strong, and how far it reaches. */
export interface Glow {
  x: number;
  y: number;
  z: number;
  color: THREE.ColorRepresentation;
  power: number;
  reach: number;
}

interface Flash extends Glow {
  age: number;
  life: number;
}

const skyVertex = `
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  vec4 p = projectionMatrix * viewMatrix * vec4((modelMatrix * vec4(position, 1.0)).xyz, 1.0);
  gl_Position = p.xyww; // always at the very back
}`;

const skyFragment = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSun;
uniform float uGlow;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  // Deep overhead, pale and warm at the horizon, a little hazier below it.
  vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55));
  col = mix(col, uHorizon * 0.92, clamp(-h * 4.0, 0.0, 1.0));
  // The sun: a soft disc, a halo round it, and a warm glow along the horizon on its side of the sky.
  float s = max(dot(d, uSunDir), 0.0);
  // (That glow is the haze's too: see look.ts. The far ground and the sky behind it are one colour.)
  col += uSun * (smoothstep(0.9975, 0.9988, s) * 1.6 + pow(s, 64.0) * 0.45 + pow(s, ${HAZE_FOCUS.toFixed(1)}) * uGlow * (1.0 - clamp(h * 2.0, 0.0, 1.0)));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Lighting {
  readonly sun: THREE.DirectionalLight;
  readonly sky: THREE.Mesh;
  readonly exposure: number;
  private readonly grade: number;
  /** How strongly the haze glows toward the sun. */
  private readonly glow: number;
  private sunDir: THREE.Vector3;
  private spells: THREE.PointLight[] = [];
  private flashes: Flash[] = [];
  private picks: Glow[] = [];
  /** The day as it is, for the dark of a special move to fall over and lift from. */
  private base: { lights: [THREE.Light, number][]; horizon: THREE.Color; top: THREE.Color; sun: THREE.Color; fog: THREE.Fog; bg: THREE.Color };
  private dimmed = 0;
  /** How dark it's gone (0: as the day is). */
  get dark() {
    return this.dimmed;
  }
  /** Two "lights" that light nothing: every lit material's shader reads numbers off them (see look.ts). The first
      carries where the clouds have drifted to and how deep their shade is; the second, the colour the haze glows
      toward the sun. */
  private cloud = new THREE.DirectionalLight('#000000', 1);
  private haze = new THREE.DirectionalLight('#000000', 1);
  private drift = 0;
  private shade: number;
  private looked = installLook();
  /** Where the haze starts and where it's thickest, at ground level. */
  private reachOf: [number, number];

  constructor(scene: THREE.Scene, pal: Palette) {
    const [az, el] = pal.sunAt.map((d) => (d * Math.PI) / 180);
    this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.exposure = pal.exposure;
    this.grade = pal.grade;
    this.glow = pal.glow ?? HAZE_GLOW;

    // A misty battlefield: the haze comes in close, and the sky fades into the same mist at the horizon.
    const horizon = pal.mist?.color ?? pal.horizon;
    const top = pal.mist ? new THREE.Color(pal.skyTop).lerp(new THREE.Color(pal.mist.color), 0.3) : new THREE.Color(pal.skyTop);
    const [near, far] = pal.mist ? [pal.mist.near * 1.25, pal.mist.far * 1.35] : pal.fog;
    this.reachOf = [near, far];
    scene.background = new THREE.Color(horizon);
    scene.fog = new THREE.Fog(horizon, near, far);
    this.hazeTo(scene.fog as THREE.Fog, scene.background as THREE.Color);
    this.shade = pal.clouds;
    RIM_LIGHT.value.set(pal.rim).multiplyScalar(0.5);

    this.sun = new THREE.DirectionalLight(pal.sun, pal.sunPower);
    this.sun.castShadow = true;
    // A sharp shadow with a soft edge (no blocky stair-steps), and no speckles on curved surfaces.
    // (A quarter of the size it was: the soft edge hides the difference, and it's drawn every other frame.)
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.radius = 3;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -32;
    sc.right = sc.top = 32;
    sc.near = 10;
    sc.far = SUN_DISTANCE + 60;
    const fill = new THREE.DirectionalLight(pal.fill, pal.fillPower);
    fill.position.set(-this.sunDir.x, 0.6, -this.sunDir.z);
    const ambient = new THREE.HemisphereLight(pal.skyLight, pal.groundLight, pal.ambient);
    // (In this order: the shaders know the sun as the first of these, the fill as the second, then the two that carry
    // numbers. Only the sun casts shadows, and three puts those that do first.)
    scene.add(this.sun, this.sun.target, fill, ambient);
    if (this.looked) scene.add(this.cloud, this.haze);
    this.haze.color.set(pal.sun).multiplyScalar(this.glow);
    this.cloud.color.setRGB(0, 0, this.shade);
    const bg = scene.background as THREE.Color;

    for (let i = 0; i < SPELL_LIGHTS; i++) {
      const l = new THREE.PointLight('#ffffff', 0, 10, 2);
      this.spells.push(l);
      scene.add(l);
    }

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 16),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: {
          uTop: { value: top.clone() },
          uHorizon: { value: new THREE.Color(horizon) },
          uSunDir: { value: this.sunDir },
          uSun: { value: new THREE.Color(pal.sun) },
          uGlow: { value: this.glow },
        },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    );
    this.sky.scale.setScalar(300);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);
    this.base = {
      lights: [
        [this.sun, this.sun.intensity],
        [fill, fill.intensity],
        [ambient, ambient.intensity],
      ],
      horizon: new THREE.Color(horizon),
      top,
      sun: new THREE.Color(pal.sun),
      fog: scene.fog as THREE.Fog,
      bg,
    };
  }

  /** The light going out of the world (0..1), the sky and the haze turning toward `tint`: only magic still shines. */
  /** (`hot`: the sun's come nearer than it ought to, 0..1: see weatherview.ts.) */
  dim(k: number, tint: THREE.ColorRepresentation, drained = 0, hot = 0) {
    this.drained = drained;
    if (k < 0.001 && this.dimmed < 0.001 && hot < 0.001) return;
    this.dimmed = Math.max(k, hot);
    const b = this.base;
    const [sun, fill, amb] = b.lights;
    // (Deep enough at 0.8 or so that the light of the move itself is most of what there is.)
    sun[0].intensity = sun[1] * Math.max(0.03, 1 - 1.15 * k) * (1 + 0.35 * hot);
    fill[0].intensity = fill[1] * Math.max(0.15, 1 - 1.05 * k);
    amb[0].intensity = amb[1] * Math.max(0.1, 1 - 1.1 * k);
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms;
    (u.uHorizon.value as THREE.Color).copy(b.horizon).lerp(TINT.set(tint), k);
    (u.uTop.value as THREE.Color).copy(b.top).lerp(TINT, k);
    if (hot > 0) {
      (u.uHorizon.value as THREE.Color).lerp(TINT.set('#ffc27a'), 0.62 * hot * (1 - k));
      (u.uTop.value as THREE.Color).lerp(TINT.set('#d99a55'), 0.5 * hot * (1 - k));
    }
    (u.uSun.value as THREE.Color).copy(b.sun).multiplyScalar((1 - k) * (1 + 0.7 * hot));
    this.hazeTo(b.fog, u.uHorizon.value as THREE.Color);
    b.bg.copy(u.uHorizon.value as THREE.Color);
    this.haze.color.copy(u.uSun.value as THREE.Color).multiplyScalar(this.glow);
  }

  /** The haze's colour. With our look in, haze is mixed into the picture before it's graded, in the same light the sky
      is worked in: three hands a fog's colour to the shaders made ready for the screen, so it's given one that comes
      out of that as the plain number. */
  private hazeTo(fog: THREE.Fog, c: THREE.Color) {
    if (this.looked) fog.color.setRGB(c.r, c.g, c.b, THREE.SRGBColorSpace);
    else fog.color.copy(c);
  }

  /** The haze thins a little the higher the camera is off the ground (so falling in, the field below comes up out of the
      mist), but never so far that the shores show: from any height the island seems to go on into the mist. Returns how
      far anything can be seen. */
  reach(height: number, boost = 0): number {
    const fog = this.base.fog;
    const lift = Math.max(0, height - 8);
    fog.near = this.reachOf[0] + Math.min(10, lift * 0.3) + boost * 0.4;
    fog.far = this.reachOf[1] + Math.min(22, lift * 0.45) + boost;
    return fog.far;
  }

  /** A burst of light that fades over `life` seconds. */
  flash(x: number, y: number, z: number, color: THREE.ColorRepresentation, power: number, reach: number, life: number) {
    if (this.flashes.length > 12) this.flashes.shift();
    this.flashes.push({ x, y, z, color, power, reach, age: 0, life });
  }

  /** Each frame: the sun and sky follow the camera's subject; the brightest glows near the camera get the spell lights. */
  update(dt: number, focus: THREE.Vector3, eye: THREE.Vector3, glows: Glow[]) {
    this.sun.position.copy(focus).addScaledVector(this.sunDir, SUN_DISTANCE);
    this.sun.target.position.copy(focus);
    this.sky.position.copy(eye);
    // The clouds drift on, a walking pace, always the same way.
    this.drift += dt;
    this.cloud.color.setRGB(this.drift * 0.21, this.drift * 0.12, this.shade);

    for (const f of this.flashes) f.age += dt;
    this.flashes = this.flashes.filter((f) => f.age < f.life);
    const picks = this.picks;
    picks.length = 0;
    for (const f of this.flashes) {
      const k = 1 - f.age / f.life;
      picks.push({ ...f, power: f.power * k * k });
    }
    picks.push(...glows);
    // What matters most is bright and close to where you're looking.
    const score = (g: Glow) => g.power / (1 + ((g.x - focus.x) ** 2 + (g.z - focus.z) ** 2) / 300);
    picks.sort((a, b) => score(b) - score(a));
    this.spells.forEach((l, i) => {
      const g = picks[i];
      if (!g || g.power <= 0.01) {
        l.intensity = 0;
        return;
      }
      l.position.set(g.x, g.y, g.z);
      l.color.set(g.color);
      l.intensity = g.power;
      l.distance = g.reach;
    });
  }

  /** How far the colour's gone out of all but what's red (see look.ts). */
  private drained = 0;

  render(renderer: THREE.WebGLRenderer) {
    renderer.toneMappingExposure = this.looked ? gradeExposure(this.exposure, this.grade, this.drained) : this.exposure;
  }

  dispose() {
    this.sky.geometry.dispose();
    (this.sky.material as THREE.Material).dispose();
  }
}
