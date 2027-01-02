/* Whoever's waiting on the way up in The Long Way Down: everybody the King was ever scared of, cut out of the same stone as
   his tower, and awake. (The figures are the Stair's own: scripts/pack-echoes.mjs. What each does about those who come up is
   here; where and when is in stairway.ts.) */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { modelNow } from './models';
import { isTrying } from './newlook';
import { NOISE } from './noise';
import { Poser } from './poser';
import type { Look } from './props2';
import { type Beat, flow, type Stance } from './stance';
import { WAITING, type Waiting } from './stairway';

type S = Partial<Stance>;
/** What each has in hand is their own way up: `rt` points it. */
const KIN: Record<Waiting, Beat[]> = (() => {
  // The champion, and his axe: up behind him, down, and through them.
  const leant: S = { drop: 0.12, lean: 0.12, twist: 0.2, r: [-0.5, -0.55, 0.45], rt: [-0.1, 1, 0.25], l: [0.42, -0.72, 0.2], rf: [-0.42, 0, 0.1], lf: [0.42, 0, -0.1], nod: 0.1 };
  const wound: S = { drop: 0.34, hip: -0.35, lean: 0.05, twist: -1.15, tip: 0.1, r: [-0.75, 0.35, -0.35], rt: [-0.35, 0.75, -0.75], l: [-0.1, 0.05, 0.7], rf: [-0.6, 0, -0.25], lf: [0.5, 0, 0.35], look: 0.9 };
  const hit: S = { drop: 0.42, hip: 0.1, lean: 0.42, twist: 0.35, r: [0.05, -0.62, 0.75], rt: [0.1, -0.5, 1], l: [0.35, -0.5, 0.5], rf: [-0.6, 0, -0.3], lf: [0.5, 0, 0.45] };
  const through: S = { drop: 0.08, hip: 0.5, lean: -0.32, twist: 0.95, r: [0.35, 0.75, 0.5], rt: [0.5, 0.9, -0.25], l: [0.7, 0.1, 0.25], rf: [-0.45, 0, -0.35], lf: [0.45, 0, 0.35], nod: -0.45 };
  const seen: S = { drop: 0.06, hip: 0.3, lean: -0.12, twist: 0.4, r: [-0.45, -0.25, 0.4], rt: [-0.7, 0.75, -0.3], l: [0.5, -0.5, -0.1], rf: [-0.45, 0, -0.2], lf: [0.42, 0, 0.25], nod: -0.5 };
  // The captain: one step and one stroke.
  const guard: S = { drop: 0.2, lean: 0.1, twist: -0.25, r: [-0.4, -0.35, 0.5], rt: [0.1, 0.9, 0.5], l: [0.35, -0.15, 0.6], rf: [-0.4, 0, -0.35], lf: [0.38, 0, 0.3] };
  const drawn: S = { drop: 0.4, hip: -0.3, lean: 0.25, twist: -1.0, r: [-0.7, 0.05, -0.45], rt: [-0.9, 0.3, -0.6], l: [0.2, -0.05, 0.8], rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.4], look: 0.7 };
  const cut: S = { drop: 0.46, hip: 0.2, lean: 0.35, twist: 0.4, r: [-0.05, 0.05, 0.98], rt: [0.35, 0.1, 1], l: [0.6, -0.3, -0.2], rf: [-0.5, 0, -0.55], lf: [0.45, 0, 0.55] };
  const cutOut: S = { drop: 0.4, hip: 0.4, lean: 0.2, twist: 1.05, r: [0.7, 0.35, 0.45], rt: [1, 0.45, -0.1], l: [0.6, -0.4, -0.3], rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.5] };
  const flicked: S = { drop: 0.12, lean: 0.02, twist: 0.15, r: [-0.6, -0.65, 0.25], rt: [-0.6, -0.75, 0.35], l: [0.35, -0.6, 0.3], rf: [-0.36, 0, -0.2], lf: [0.36, 0, 0.2], nod: -0.25 };
  // The Bramble: arms wide, and the wall reaches for them; he slings.
  const still: S = { drop: 0.1, lean: 0.15, r: [-0.5, -0.75, 0.15], l: [0.5, -0.75, 0.15], rf: [-0.42, 0, 0], lf: [0.42, 0, 0], nod: 0.25 };
  const calls: S = { drop: 0.3, lean: -0.1, twist: -0.3, r: [-0.75, 0.3, 0.45], l: [0.6, 0.4, 0.55], rf: [-0.55, 0, -0.2], lf: [0.5, 0, 0.3], nod: -0.15 };
  const hauls: S = { drop: 0.5, hip: -0.3, lean: 0.4, twist: -0.8, r: [-0.6, -0.3, -0.1], l: [-0.1, -0.2, 0.75], rf: [-0.6, 0, -0.3], lf: [0.55, 0, 0.35], look: 0.5 };
  const slings: S = { drop: 0.1, hip: 0.35, lean: -0.3, twist: 0.7, r: [0.05, 0.85, 0.55], l: [0.7, 0.75, 0.2], rf: [-0.45, 0, -0.35], lf: [0.45, 0, 0.3], nod: -0.5 };
  // The Warden: a breath between his hands, and then the fist.
  const breath: S = { drop: 0.22, lean: 0.3, r: [-0.25, 0.1, 0.8], l: [0.3, 0.15, 0.8], rf: [-0.45, 0, -0.2], lf: [0.45, 0, 0.3], nod: 0.05 };
  const back: S = { drop: 0.4, hip: -0.35, lean: 0, twist: -1.05, r: [-0.7, 0.12, -0.35], l: [0.15, 0.1, 0.85], rf: [-0.6, 0, -0.35], lf: [0.5, 0, 0.4], look: 0.8 };
  const fist: S = { drop: 0.42, hip: 0.25, lean: 0.4, twist: 0.65, r: [0.1, 0.4, 0.98], l: [0.55, -0.35, -0.15], rf: [-0.55, 0, -0.6], lf: [0.5, 0, 0.55], nod: -0.2 };
  // The Scholar's reading.
  const reads: S = { drop: 0.02, lean: 0.12, r: [-0.42, -0.7, 0.3], rt: [-0.15, 1, 0.1], l: [0.12, -0.32, 0.66], lp: 0, rf: [-0.24, 0, 0], lf: [0.24, 0, 0.12], nod: 0.5, look: 0.12 };
  const flick: S = { ...reads, r: [-0.05, -0.2, 0.72], rt: [-0.15, 1, 0.35] };
  const waves: S = { ...reads, r: [-0.72, 0.15, 0.35], rt: [-0.5, 0.95, 0.2] };
  // What ate Karrow: catches them, puts them down, and picks them up again.
  const waits: S = { drop: 0.4, lean: 0.5, r: [-0.7, -0.7, 0.35], l: [0.7, -0.7, 0.35], rf: [-0.6, 0, 0], lf: [0.6, 0, 0.1], nod: -0.45 };
  const opens: S = { drop: 0.3, lean: 0.1, r: [-0.85, 0.35, 0.55], l: [0.85, 0.35, 0.55], rf: [-0.6, 0, -0.25], lf: [0.6, 0, 0.2], nod: -0.3 };
  const caught: S = { drop: 0.4, lean: 0.15, r: [-0.28, 0.1, 0.85], l: [0.28, 0.1, 0.85], rf: [-0.6, 0, -0.3], lf: [0.6, 0, 0.3] };
  const heaves: S = { drop: 0.2, lean: -0.3, r: [-0.25, 0.85, 0.35], l: [0.25, 0.85, 0.35], rf: [-0.6, 0, -0.3], lf: [0.6, 0, 0.3], nod: -0.4 };
  const slams: S = { drop: 0.72, lean: 0.95, r: [-0.25, -0.5, 0.8], l: [0.25, -0.5, 0.8], rf: [-0.65, 0, -0.3], lf: [0.65, 0, 0.3], nod: -0.4 };
  const hurls: S = { drop: 0.05, lean: -0.42, r: [-0.3, 0.95, 0.15], l: [0.3, 0.95, 0.15], rf: [-0.55, 0, -0.3], lf: [0.55, 0, 0.25], nod: -0.6 };
  return {
    champion: [[-1.4, leant], [-0.8, leant], [-0.32, wound], [-0.12, wound], [0, hit], [0.1, through], [0.75, through], [1.25, seen]],
    captain: [[-1.2, guard], [-0.55, guard], [-0.24, drawn], [-0.09, drawn], [0, cut], [0.09, cutOut], [0.55, cutOut], [1, flicked]],
    bramble: [[-1.3, still], [-0.75, still], [-0.35, calls], [0, calls], [0.24, hauls], [0.34, hauls], [0.46, slings], [1, slings], [1.5, still]],
    warden: [[-1.2, still], [-0.7, still], [-0.35, breath], [0.02, breath], [0.17, back], [0.22, back], [0.3, fist], [0.8, fist], [1.4, still]],
    scholar: [[-1, reads], [-0.12, reads], [0, flick], [0.12, waves], [0.4, waves], [0.8, reads]],
    maw: [[-1.4, waits], [-0.8, waits], [-0.4, opens], [-0.03, opens], [0.05, caught], [0.17, heaves], [0.24, heaves], [0.34, slams], [0.5, slams], [0.66, hurls], [1.2, hurls], [1.8, waits]],
  };
})();
/** In at the door, both hands on the wall, to see who's going by. */
const LOOKS: S = { drop: 0.42, lean: 0.85, r: [-0.62, 0.35, 0.6], rt: [-0.6, 0.8, -0.2], l: [0.62, 0.35, 0.6], rf: [-0.42, 0, -0.35], lf: [0.42, 0, 0.2], nod: 0.3 };

interface Kin {
  obj: THREE.Object3D;
  poser: Poser;
}
/** One of them, whichever's asked for (`m`): all six share the one stone. */
export function stonekin(): Look {
  const obj = new THREE.Group();
  const own = { uLit: { value: new THREE.Color() }, uAwake: { value: 0 }, uIn: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', fog: false });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = 'attribute vec4 color;\nvarying vec2 vCut;\nvarying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCut = color.rg;\n  vRest = position;');
    s.fragmentShader = `uniform vec3 uLit;
uniform float uAwake, uIn;
varying vec2 vCut;
varying vec3 vRest;
${NOISE.replace(/\bnoise\b/g, 'kNoise').replace(/\bhash\b/g, 'kHash')}
` + s.fragmentShader.replace('#include <color_fragment>', `
  // Cut stone: pale where it's been worn, dark down in what was cut.
  float grain = kNoise(vRest.xy * 5.0 + vRest.z * 3.1 + 40.0, 4096.0);
  float carved = smoothstep(0.02, 0.6, vCut.r);
  diffuseColor.rgb = mix(vec3(0.13, 0.1, 0.17), vec3(0.72, 0.62, 0.61), carved) * (0.8 + 0.4 * grain);`).replace('#include <emissivemap_fragment>', `
  // Awake: lit in the eyes, and along every edge that's turned away.
  float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
  totalEmissiveRadiance += uLit * (rim * rim * rim * 1.15 + 0.1) * uAwake;
  totalEmissiveRadiance += (uLit * 1.25 + 0.12) * vCut.g * uAwake;
  totalEmissiveRadiance += diffuseColor.rgb * 0.06;`);
  };
  mat.customProgramCacheKey = () => 'legendstale-stonekin';
  const made: Partial<Record<Waiting, Kin | null>> = {};
  const make = (who: Waiting): Kin | null => {
    // (The two of them who are people are as they are now, if the new bodies are being tried.)
    const lately = isTrying() ? modelNow('mEchoesNew')?.scene.getObjectByName(who) : undefined;
    const from = lately ?? modelNow('mEchoes')?.scene.getObjectByName(who);
    if (!from) return null;
    const body = cloneSkinned(from);
    // (Six of them in the one file, all with bones of the same names: whatever was put after to tell them apart comes off.)
    body.traverse((o) => {
      o.name = o.name.replace(/_\d+$/, '');
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      m.material = mat;
      m.frustumCulled = false;
    });
    const root = new THREE.Group();
    root.add(body);
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    // (As tall as from its heels to the top of its head.)
    const head = body.getObjectByName('head');
    const high = head ? new THREE.Vector3().setFromMatrixPosition(head.matrixWorld).y * (lately ? 1.2 : 1.42) : box.setFromObject(root).max.y;
    body.scale.setScalar(1 / Math.max(0.1, high));
    obj.add(root);
    return { obj: root, poser: new Poser(root, body) };
  };
  return {
    obj,
    pose(pr) {
      const post = WAITING[Math.max(0, Math.round(pr.m)) % WAITING.length];
      // (Asked for all at once behind the loading screen: every one is made there.)
      const all = pr.m < 0;
      for (const p of all ? WAITING : [post]) if (!made[p.who]) made[p.who] = make(p.who); // (Again, if they weren't loaded yet the last time.)
      for (const p of WAITING) if (made[p.who]) made[p.who]!.obj.visible = all || p === post;
      const kin = made[post.who];
      if (!kin) return;
      const { obj: root, poser } = kin;
      root.position.set(pr.x, pr.y, pr.z);
      root.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      root.scale.setScalar(pr.r);
      own.uLit.value.set(post.color);
      own.uAwake.value = pr.a;
      poser.undo();
      poser.apply(pr.k > 0.5 ? flow(0, [[0, { ...LOOKS, look: 0.3 * Math.sin(pr.h * 1.3) }]]) : flow(pr.h, KIN[post.who]));
    },
  };
}
