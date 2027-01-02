/* Seeing yourself through whoever's in front of you. Anybody or anything stood between the lens and you opens in a round
   gap, by way of dots, just where you'd be behind it; and whoever's all but against the lens goes the same way, all of them.
   Worked out for each dot of the picture from how far off it is, so it's the same for one of ten soldiers as for the hundredth,
   and for a lamp post as for either, and there's nothing to be kept for any of them. */
import * as THREE from 'three';

/** Where you are as the lens has it (your feet, and the top of your head), and how far the gap's open (0..1). */
export const CLEARING = { uFeet: { value: new THREE.Vector3() }, uCrown: { value: new THREE.Vector3() }, uGap: { value: 0 } };

/** Four by four dots, each gone at its own share. */
export const DOTS = /* glsl */ `
float lsDots( vec2 p ) {
  vec2 q = floor( mod( p, 4.0 ) );
  return fract( dot( q, vec2( 0.25, 0.5 ) ) + floor( q.y * 0.5 ) * 0.125 + mod( q.x + q.y, 2.0 ) * 0.3125 ) * 0.94 + 0.03;
}`;

/** How much is left of whoever's against the lens: enough to know there's somebody there. (Nothing is, just over you: the
    edge of the gap tells you as much, and what was left spotted your clothes.) */
const LEFT = 0.14;

type Shader = { uniforms: Record<string, { value: unknown }>; fragmentShader: string };
/** Open it up where you're behind it. `own`: 0 for what you're wearing yourself. `dots`: it has the dots already. `house`: what
    isn't to go for being near to the lens. */
export function clearing(shader: Shader, own: { value: number }, dots = false, house = false) {
  Object.assign(shader.uniforms, CLEARING, { uOwn: own });
  const near = `gone = max( gone, ${(1 - LEFT).toFixed(2)} * ( 1.0 - smoothstep( 1.1, 2.1, off ) ) * smoothstep( 1.0, 2.0, deep - off ) );`;
  shader.fragmentShader = `uniform vec3 uFeet, uCrown;\nuniform float uGap, uOwn;\n${dots ? '' : DOTS}\n` + shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',
    `#include <clipping_planes_fragment>
// (Nothing further off than you is asked anything at all, and that's most of the picture.)
if ( uGap * uOwn > 0.01 && vViewPosition.z < 0.3 - min( uFeet.z, uCrown.z ) ) {
  vec3 at = - vViewPosition;
  float off = max( 0.05, - at.z );
  vec3 you = uCrown - uFeet;
  float up = clamp( dot( at - uFeet, you ) / dot( you, you ), 0.0, 1.0 );
  // (Right up against you, it stays: somebody you've by the collar, or who's you over again.)
  float apart = smoothstep( 0.45, 0.9, length( at - uFeet - you * up ) );
  // (Where it is over you in the picture, and how far outside of you, in metres where you are.)
  vec2 a = uFeet.xy / max( 0.05, - uFeet.z ), b = uCrown.xy / max( 0.05, - uCrown.z ), q = at.xy / off;
  float t = clamp( dot( q - a, b - a ) / max( 0.00001, dot( b - a, b - a ) ), 0.0, 1.0 );
  float deep = - mix( uFeet.z, uCrown.z, t );
  float gone = ( 1.0 - smoothstep( 0.42, 0.95, distance( q, mix( a, b, t ) ) * deep ) ) * smoothstep( 0.3, 0.9, deep - off ) * apart;
  ${house ? '' : near}
  if ( gone * uGap * uOwn > lsDots( gl_FragCoord.xy ) ) discard;
}`,
  );
}

/** ...and what's made of nothing but light, which isn't painted like the rest of them: a staff's crystal. (The Arbiter, stood up against
    the lens, was gone but for hers.) */
export function clearingLight<M extends THREE.MeshBasicMaterial>(m: M): M {
  const own = { value: 1 };
  m.userData.opens = own;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vViewPosition;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vViewPosition = - mvPosition.xyz;');
    shader.fragmentShader = 'varying vec3 vViewPosition;\n' + shader.fragmentShader;
    clearing(shader, own);
  };
  // (A name of its own, for when it's softened as well: see post.ts. All that's softened goes by the one.)
  m.customProgramCacheKey = () => 'ls-clearing-light';
  return m;
}

/** You, and all you're wearing and holding: none of it opens up. (A hammer's handle did, at the top of a swing, and the ends of
    a pair of wings.) */
export function solid(o: THREE.Object3D) {
  o.traverse((c) => {
    const opens = ((c as THREE.Mesh).material as THREE.Material | undefined)?.userData?.opens as { value: number } | undefined;
    if (opens) opens.value = 0;
  });
}
