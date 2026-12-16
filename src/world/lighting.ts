/* Light for each place: a gradient sky with the sun in it, a warm key light that casts the shadows, cool light from the
   sky that colours those shadows, a soft fill from the other side, and a few small lights that spells carry with them
   (a fireball lights the ground it flies over; a blast lights up everything round it for a moment). */
import * as THREE from 'three';
import { Palette, RIM_LIGHT } from './art';

/** How many spell lights can shine at once. Fixed, so materials never need rebuilding as spells come and go. */
const SPELL_LIGHTS = 3;
const SUN_DISTANCE = 90;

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

const skyFragment = `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSun;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  // Deep overhead, pale and warm at the horizon, a little hazier below it.
  vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55));
  col = mix(col, uHorizon * 0.92, clamp(-h * 4.0, 0.0, 1.0));
  // The sun: a soft disc, a halo round it, and a warm glow along the horizon on its side of the sky.
  float s = max(dot(d, uSunDir), 0.0);
  col += uSun * (smoothstep(0.9975, 0.9988, s) * 1.6 + pow(s, 64.0) * 0.45 + pow(s, 6.0) * 0.16 * (1.0 - clamp(h * 2.0, 0.0, 1.0)));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Lighting {
  readonly sun: THREE.DirectionalLight;
  readonly sky: THREE.Mesh;
  readonly exposure: number;
  private sunDir: THREE.Vector3;
  private spells: THREE.PointLight[] = [];
  private flashes: Flash[] = [];
  private picks: Glow[] = [];

  constructor(scene: THREE.Scene, pal: Palette) {
    const [az, el] = pal.sunAt.map((d) => (d * Math.PI) / 180);
    this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.exposure = pal.exposure;

    scene.background = new THREE.Color(pal.horizon);
    scene.fog = new THREE.Fog(pal.horizon, pal.fog[0], pal.fog[1]);
    RIM_LIGHT.value.set(pal.rim).multiplyScalar(0.5);

    this.sun = new THREE.DirectionalLight(pal.sun, pal.sunPower);
    this.sun.castShadow = true;
    // A sharp shadow with a soft edge (no blocky stair-steps), and no speckles on curved surfaces.
    this.sun.shadow.mapSize.set(2048, 2048);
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
    scene.add(this.sun, this.sun.target, fill, ambient);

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
          uTop: { value: new THREE.Color(pal.skyTop) },
          uHorizon: { value: new THREE.Color(pal.horizon) },
          uSunDir: { value: this.sunDir },
          uSun: { value: new THREE.Color(pal.sun) },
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

  render(renderer: THREE.WebGLRenderer) {
    renderer.toneMappingExposure = this.exposure;
  }

  dispose() {
    this.sky.geometry.dispose();
    (this.sky.material as THREE.Material).dispose();
  }
}
