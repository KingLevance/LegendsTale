/* What a figure's made of, told from what it's painted with. The figures' pictures are swatches (a grey for steel, a brown
   for leather, a peach for skin), so each spot can say which it is, and the light's worked out to suit: cloth is dull and a
   little downy where it's seen edge on, leather has a low shine, hair a band of light across it, skin goes warm at the edge of
   its own shade, and steel and gold have a room to mirror. Besides that: paint that's never quite one colour close to, a
   little shade at the feet and under the chin, a rim of sky, and light in the eyes.
     All of it's sums in the paint there was already (see `plastic` in art.ts): no pictures, no more to draw, and no more
   shaders than before. What only shows close to is left out further off, and on a phone that can't keep up. */
import * as THREE from 'three';

/** How much of what's only seen close to is worked out: 1, or 0 on a phone that's struggling (set by the scene). */
export const FINE = { value: 1 };
/** How far the new bodies are softened, past what's done to their shapes (see mellow.ts): in the light on them, the shine, and the lines in their
 *  paint. (0 is as sharp as they were made; at 0.6 their folds still show; this is as far as it goes before the cloth's flat.) */
const MELLOW = '1.1';

type Rect = readonly [number, number, number, number];
type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };

/** What a figure's paint has to be told of whoever's wearing it. */
export interface Seat {
  /** Its middle and its feet as it stands at rest, and how many metres there are to one of its own units (0: not measured). */
  stand: { value: THREE.Vector3 };
  /** One of its eyes, at rest: how far to the side, how high, and half as wide and as tall as it is (0: none found). */
  eyes: { value: THREE.Vector4 };
  /** The first swatch of its head's picture, the skin (its hair's the next along, and its eyes the one after that). */
  cell: { value: THREE.Vector4 };
  /** A swatch that's armour for all that it isn't grey. */
  plate: { value: THREE.Vector4 };
  /** And up to three that are cloth or fur, for all that they're grey or yellow. */
  soft: { value: THREE.Vector4[] };
  /** Skin, whatever colour it's painted: where that's known. */
  flesh: { value: THREE.Vector4 };
  /** How much bluer than a figure's its steel is painted (the weapons pack's is). */
  arms: { value: number };
}
export const seatOf = (name: string): Seat => ({
  stand: { value: new THREE.Vector3() },
  eyes: { value: new THREE.Vector4() },
  cell: { value: new THREE.Vector4(0, 0, 0.125, 0.25) },
  plate: { value: new THREE.Vector4(...(PLATE[name] ?? NONE)) },
  soft: { value: [0, 1, 2].map((i) => new THREE.Vector4(...(SOFT[name]?.[i] ?? NONE))) },
  flesh: { value: new THREE.Vector4(...(FLESH[name] ?? NONE)) },
  arms: { value: name === 'weapons' ? 0.27 : 0 },
});

/** Armour painted some other colour than steel, by the name of the model's own paint. */
const NONE: Rect = [-1, -1, -1, -1];
/** Bodies whose skin's all in one place in the picture. (By its colour alone, an old face was too grey for skin, and was lit as cloth.) */
const FLESH: Record<string, Rect> = { mannequin: [0, 0, 0.5, 0.6666] };
const PLATE: Record<string, Rect> = { BlackKnight: [0, 0, 0.125, 0.25], witch: [0.295, 0.215, 0.305, 0.225], orc: [0.5, 0.042, 1, 0.3334] };
/** Glass that came with no paint of its own, only a stripe of everybody else's: where in the picture it's put instead (and it's `PLATE`). */
const GLASS: Record<string, readonly [number, number]> = { witch: [0.3, 0.22] };
/** And what's in a steel's grey or a gold's yellow that's neither: hems, cuffs and mantles, pelts, a ninja's blacks, work gloves, a beak. */
const SOFT: Record<string, readonly Rect[]> = {
  mage_texture: [[0.5, 0, 0.61, 0.25]],
  lorekeeper: [[0.448, 0.04, 0.454, 0.125]],
  cleric: [[0.402, 0.03, 0.417, 0.21], [0.525, 0.1, 0.585, 0.195], [0.39, 0.25, 0.47, 0.5]],
  barbarian: [[0.2, 0.31, 0.23, 0.49], [0.815, 0.02, 0.87, 0.12]],
  ninja: [[0.51, 0, 0.6, 0.22], [0.71, 0.57, 0.73, 0.66]],
  engineer: [[0.9, 0.54, 0.98, 0.71], [0.14, 0.56, 0.2, 0.65]],
  avian_swordsman: [[0.38, 0.02, 0.49, 0.23]],
  caveman: [[0.65, 0.05, 0.73, 0.12], [0.53, 0, 0.58, 0.14]],
  marksman: [[0.5, 0.29, 0.545, 0.44], [0.825, 0.11, 0.86, 0.14]],
  hoarder: [[0.165, 0.03, 0.225, 0.155]],
  druid: [[0, 0.12, 0.055, 0.25]],
  tiefling: [[0.82, 0.1, 0.925, 0.21]],
  witch: [[0.64, 0.05, 0.86, 0.74]],
  skeleton: [[0.19, 0.66, 0.235, 0.73]],
  // (A beard, and the plaits of it. His paint has the same name as everybody's on the new bodies, so this is by whose it is.)
  suitStormSkald: [[0.787, 0.6667, 0.938, 0.768], [0.5, 0.766, 0.5635, 0.868]],
};

/** How high a neck is. */
const NECK = 1.35;
/** Where a face's skin is, as a rule: first in the picture; and half as wide, in a picture that's got twice as much in it. */
const SWATCH: Rect[] = [[0, 0, 0.125, 0.25], [0, 0, 0.0625, 0.25]];
/** Eyes are looked for below this; or anywhere; or below this. (He may be wearing the head of a beast, and that has eyes too.) */
const BELOW = [1.62, Infinity, 1.5];
const measured = new WeakMap<THREE.BufferGeometry, { stand: THREE.Vector3; eyes: THREE.Vector4; cell: THREE.Vector4 }>();

/** Measure a body for its paint: once for each shape there is. `skin`: where its face is in its picture, if that's known. */
export function settle(o: THREE.Object3D, skin?: readonly Rect[]) {
  const m = o as THREE.SkinnedMesh;
  const seat = (m.material as THREE.Material | undefined)?.userData?.seat as Seat | undefined;
  if (!m.isSkinnedMesh || !seat || seat.eyes.value.z > 0 || /_(Hat|Helmet|Hood|Crown|Cape|Cloak|Quiver)$/.test(m.name)) return;
  let got = measured.get(m.geometry);
  if (!got) {
    const { uv, position } = m.geometry.attributes;
    const head = m.skeleton.bones.findIndex((b) => b.name === 'head');
    if (!uv || head < 0) return;
    const neck = new THREE.Vector3().setFromMatrixPosition(M.copy(m.skeleton.boneInverses[head]).invert());
    const e = m.bindMatrix.elements;
    // (Where a corner is, at rest: across from the middle, and up.)
    const across = (i: number) => e[0] * position.getX(i) + e[4] * position.getY(i) + e[8] * position.getZ(i) + e[12] - neck.x;
    const up = (i: number) => e[1] * position.getX(i) + e[5] * position.getY(i) + e[9] * position.getZ(i) + e[13];
    let feet = Infinity;
    for (let i = 0; i < position.count; i += 3) feet = Math.min(feet, up(i));
    const metres = NECK / Math.max(neck.y - feet, 1e-6);
    got = { stand: new THREE.Vector3(neck.x, feet, metres), eyes: new THREE.Vector4(), cell: seat.cell.value.clone() };
    const places = [...(skin ?? []), ...SWATCH];
    for (let k = 0; k < places.length * BELOW.length && !got.eyes.z; k++) {
      const [u0, v0, u1, v1] = places[Math.floor(k / BELOW.length)];
      const below = BELOW[k % BELOW.length];
      const w = u1 - u0;
      const box = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        if (u < u0 + 2 * w || u > u0 + 3 * w || v < v0 || v > v0 + 0.77 * (v1 - v0)) continue; // (the black at the end's for the rims of glasses)
        const y = (up(i) - feet) * metres;
        if (y < NECK) continue;
        const x = across(i) * metres;
        if (Math.abs(x) < 0.053 || y > below) continue; // (a nose)
        if (x > 0) {
          box[0] = Math.min(box[0], x);
          box[1] = Math.max(box[1], x);
        } else {
          box[2] = Math.min(box[2], -x);
          box[3] = Math.max(box[3], -x);
        }
        box[4] = Math.min(box[4], y);
        box[5] = Math.max(box[5], y);
      }
      const wide = box[1] - box[0];
      // (A small patch either side, the same each side. Else it's a visor, or a pair of glasses.)
      if (!(wide > 0.02 && wide < 0.09 && Math.abs(box[0] - box[2]) < 0.03 && Math.abs(box[1] - box[3]) < 0.03)) continue;
      got.eyes.set((box[0] + box[1]) / 2, (box[4] + box[5]) / 2, wide / 2, (box[5] - box[4]) / 2);
      got.cell.set(u0, v0, w, v1 - v0);
    }
    const glass = GLASS[(m.material as THREE.Material).name];
    if (glass && !m.geometry.index)
      for (let i = 0; i < uv.count; i += 3) {
        const [a, b, c] = [uv.getX(i), uv.getX(i + 1), uv.getX(i + 2)];
        if (Math.max(a, b, c) - Math.min(a, b, c) < 0.15 || (up(i) - feet) * metres < NECK) continue;
        for (let k = i; k < i + 3; k++) uv.setXY(k, ...glass);
        uv.needsUpdate = true;
      }
    measured.set(m.geometry, got);
  }
  if (seat.stand.value.z > 0 && !got.eyes.z) return; // (another part of somebody who's been measured)
  seat.stand.value.copy(got.stand);
  seat.eyes.value.copy(got.eyes);
  seat.cell.value.copy(got.cell);
}
const M = new THREE.Matrix4();

/** Where on the figure this is, at rest, in metres (`vRest`); and how shut in, by the ground and under the chin (`vShut`: how
    far off the ground, and how open). A hat or a sword isn't measured: it's only what it is. */
const WHERE = /* glsl */ `#include <project_vertex>
#ifdef USE_SKINNING
{
	vRest = uStand.z > 0.0 ? ( skinVertex.xyz - vec3( uStand.xy, 0.0 ) ) * uStand.z : position;
	float chin = clamp( min( ( vRest.y - 1.06 ) * 3.3, ( 1.44 - vRest.y ) * 12.5 ), 0.0, 1.0 ) * clamp( ( 0.1 - dot( vRest.xz, vRest.xz ) ) * 13.0, 0.0, 1.0 );
	vShut = uStand.z > 0.0 ? vec2( vRest.y, 1.0 - 0.45 * chin ) : vec2( 9.0, 1.0 );
}
#elif defined( USE_INSTANCING )
	vRest = position;
	vShut = vec2( position.y, 1.0 );
#else
	vRest = position * length( modelMatrix[ 0 ].xyz );
	vShut = vec2( 9.0, 1.0 );
#endif`;

/** What's round a polished thing, and how steel and gold show it: a figure's armour, and (see `shiny` in art.ts) arms. */
export const ROOM = /* glsl */ `
// (A quick smoothstep, for what's hardly ever part way.)
#define sfRamp( a, b, x ) clamp( ( ( x ) - ( a ) ) * ( 1.0 / ( ( b ) - ( a ) ) ), 0.0, 1.0 )
#if NUM_HEMI_LIGHTS > 0
	#define sfSky hemisphereLights[ 0 ].skyColor
	#define sfGround hemisphereLights[ 0 ].groundColor
	#define sfUp hemisphereLights[ 0 ].direction
#else
	#define sfSky vec3( 0.5 )
	#define sfGround vec3( 0.3 )
	#define sfUp vec3( 0.0, 1.0, 0.0 )
#endif
#if NUM_DIR_LIGHTS > 0
	#define sfSun directionalLights[ 0 ].color
	#define sfSunAt directionalLights[ 0 ].direction
#else
	#define sfSun vec3( 0.0 )
	#define sfSunAt vec3( 0.0, 1.0, 0.0 )
#endif
// The room a polished thing's in: the ground, a dark skyline, the sky, and one big soft window over the left shoulder of whoever's looking.
vec3 sfRoom( vec3 r ) {
	float u = dot( r, sfUp );
	vec3 ground = mix( sfGround, sfSky * 0.7, 0.6 );
	vec3 c = mix( ground * 0.3, sfSky * 0.22, sfRamp( -0.12, 0.02, u ) );
	c = mix( c, sfSky * 0.95, sfRamp( 0.1, 0.75, u ) );
	c += ground * 0.5 * max( 1.0 - abs( u + 0.45 ) * 2.0, 0.0 );
	return c + ( sfSky * 0.7 + sfSun * 0.22 ) * smoothstep( 0.62, 0.86, dot( r, vec3( -0.45, 0.62, 0.64 ) ) );
}
// What of that is seen in it: c is its own colour, and edge how far it's turned away.
vec3 sfMirror( vec3 c, vec3 r, float edge, float gold, float dark ) {
	vec3 room = sfRoom( r );
	float k = dot( room, vec3( 0.3, 0.45, 0.25 ) );
	// (Dark armour keeps its own colour: only how bright the room is shows in it, not what colour.)
	if ( gold > 0.5 ) return ( mix( vec3( 0.26, 0.075, 0.004 ), vec3( 1.0, 0.56, 0.1 ), clamp( k * 1.5, 0.0, 1.0 ) ) * ( 0.25 + k * 1.25 ) + vec3( 0.55, 0.45, 0.22 ) * sfRamp( 0.62, 1.05, k ) ) * ( 0.62 + 0.5 * edge * edge );
	vec3 steel = mix( 0.95 * sqrt( c ) * room, 0.45 * c / sqrt( max( c.r, max( c.g, max( c.b, 0.001 ) ) ) ) * k, dark );
	return steel * ( 0.62 + 0.5 * edge * edge );
}
// A blade's cheek is dead flat, and would show one spot of the room from end to end: it's shown as if it were hammered, so the sky, the
// skyline and the ground run along it. (p: where it is, to the eye.)
vec3 sfHammered( vec3 r, vec3 p ) {
	return normalize( r + vec3( 0.35, 0.6, 0.35 ) * sin( vec3( 3.1, 4.4, 3.7 ) * p.yxy + vec3( 0.0, 1.0 + 2.6 * p.y, 2.0 ) ) );
}
// (A yellow with next to no blue in it.)
float sfYellow( vec3 c ) {
	float rg = c.r / max( c.g, 0.001 );
	return sfRamp( 0.24, 0.32, 1.0 / max( rg, 0.001 ) ) * ( 1.0 - sfRamp( 0.2, 0.34, c.b / max( c.g, 0.001 ) ) ) * sfRamp( 0.3, 0.45, c.r ) * step( 1.111, rg );
}
`;

const TOOLS = /* glsl */ `${ROOM}
varying vec3 vRest;
varying vec2 vShut;
uniform vec4 uEyes, uCell, uPlate, uFlesh, uSoft[ 3 ];
uniform float uFine, uArms;
// (Whether it's in that corner of the picture.)
float sfIn( vec2 p, vec4 r ) {
	vec2 a = step( r.xy, p ) * step( p, r.zw );
	return a.x * a.y;
}
// Soft blotches a hand or two across, 0 to 1, no two alike that are near enough to tell.
float sfBlotch( vec3 p ) {
	return 0.5 + 0.5 * sin( p.x * 13.0 + 1.7 * sin( p.y * 7.0 + p.z * 5.0 ) ) * sin( p.z * 12.0 + p.y * 8.0 - p.x * 4.0 );
}
void main() {`;

/** The light on it (in place of three's own sums for this kind of paint): it comes a little way round the side, and gives out
    all at once rather than by degrees; at that edge its colour's at its richest. */
const LIT = /* glsl */ `#include <lights_phong_pars_fragment>
float sfSteel, sfGold, sfMetal, sfSkin, sfHide, sfHair, sfCloth, sfOpen;
vec3 sfBrink, sfGrain, sfOwn;
void sfDirect( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	// (A lamp too far off to matter, as most of them are.)
	if ( max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) < 0.002 ) return;
	float nl = dot( geometryNormal, directLight.direction );
	float about = 0.18 + 0.2 * sfSkin - 0.1 * sfMetal;
	#ifdef SF_MADE
	// (Theirs comes further round: there's more of them to fold than there is of anybody else, and every fold was an edge.)
	about += 0.16 * ( 1.0 - sfMetal ) + 0.6 * SF_MELLOW * ( 1.0 - 0.6 * sfMetal );
	#endif
	float d = clamp( ( nl + about ) / ( 1.0 + about ), 0.0, 1.0 );
	float soft = smoothstep( 0.02, 0.62, d );
	#ifdef SF_MADE
	soft = mix( soft, smoothstep( -0.25, 1.05, d ), SF_MELLOW );
	#endif
	reflectedLight.directDiffuse += directLight.color * mix( d, soft, 0.6 ) * mix( 0.55, 1.0, sfOpen ) * RECIPROCAL_PI * material.diffuseColor * mix( vec3( 1.0 ), sfBrink, 4.0 * soft * ( 1.0 - soft ) );
	vec3 h = normalize( directLight.direction + geometryViewDir );
	float nh = clamp( dot( geometryNormal, h ), 0.0, 1.0 );
	float shine = 0.0;
	if ( sfHair > 0.5 ) {
		// (Hair: across it, where its strands are square on to the light.)
		float along = dot( sfGrain, h ), a = 1.0 - along * along;
		a *= a; a *= a; a *= a; a *= a; a *= a;
		shine = a * 3.2 * smoothstep( 0.1, 0.6, nh );
	} else if ( nh > 0.55 ) shine = pow( nh, material.specularShininess ) * ( material.specularShininess * 0.5 + 1.0 );
	reflectedLight.directSpecular += directLight.color * clamp( nl * 2.0, 0.0, 1.0 ) * RECIPROCAL_PI * 0.25 * material.specularColor * shine * sfOpen;
}
#undef RE_Direct
#define RE_Direct sfDirect
`;

/** What it's made of, and its paint. */
const STUFF = /* glsl */ `
vec3 sfRaw = vec3( 1.0 );
#ifdef USE_MAP
	sfRaw = sampledDiffuseColor.rgb;
#endif
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	sfRaw *= vColor.rgb;
#endif
// (As painted, before it was dyed. Steel's a cool grey there, and nothing else is; gold a yellow with next to no blue in it; skin a
// pale peach; leather a red brown.)
{
	vec3 c = sfRaw;
	float rg = c.r / max( c.g, 0.001 ), bg = c.b / max( c.g, 0.001 ), rb = c.r / max( c.b, 0.001 );
	sfSteel = sfRamp( 0.6, 0.68, rb + uArms ) * ( 1.0 - sfRamp( 0.86, 0.93, rb ) ) * step( c.r, c.g ) * sfRamp( 0.03, 0.06, c.g ) * sfRamp( 0.92, 0.99, bg );
	sfGold = sfYellow( c );
	sfSkin = sfRamp( 0.76, 0.82, c.r ) * sfRamp( 1.42, 1.55, rg ) * ( 1.0 - sfRamp( 2.5, 2.8, rg ) ) * sfRamp( 0.45, 0.52, bg ) * ( 1.0 - sfRamp( 0.9, 1.0, bg ) );
	sfHide = ( 1.0 - sfRamp( 0.6, 0.7, c.r ) ) * sfRamp( 2.1, 2.4, rg ) * ( 1.0 - sfRamp( 4.8, 5.6, rg ) ) * sfRamp( 0.36, 0.44, bg ) * ( 1.0 - sfRamp( 0.9, 1.0, bg ) );
	sfHair = 0.0;
}
float sfArm = step( 0.01, uArms ), sfDark = 0.0, sfPale = 0.0, sfBlond = 0.0, sfFar = smoothstep( 3.5, 7.0, vViewPosition.z );
bool sfEye = false;
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	// (A piece that's coloured by its corners, not by the picture, is a sword or a shield; and what of it isn't metal is polished wood, or paint on it.)
	sfArm = max( sfArm, 1.0 - step( 0.999, min( vColor.r, min( vColor.g, vColor.b ) ) ) );
	sfHide = max( sfHide, 0.8 * sfArm );
#endif
#ifdef USE_MAP
{
	vec2 at = ( vMapUv - uCell.xy ) / uCell.zw;
	bool head = uEyes.z > 0.0 && at.y >= 0.0 && at.y <= 1.0;
	sfHair = head && at.x >= 1.0 && at.x <= 2.0 ? 1.0 : 0.0;
	sfDark = sfIn( vMapUv, uPlate );
	// (Paler than steel's ever painted, it's white cloth, or fur, or feathers, or bone.)
	// (And that, or a soft yellow thing, is lifted: a clean white or a clear yellow, as it's meant to be, and not a grey or a brown. But
	// a sword's steel however pale.)
	float white = smoothstep( 0.475, 0.53, sfRaw.g );
	white *= 1.0 - sfArm;
	sfPale = max( sfSteel, 1.0 - smoothstep( 0.2, 0.34, 1.0 - min( sfRaw.r, min( sfRaw.g, sfRaw.b ) ) / max( max( sfRaw.r, max( sfRaw.g, sfRaw.b ) ), 0.01 ) ) ) * white;
	sfSteel *= 1.0 - white;
	// (Most of anybody's cloth, and none of this is asked of that.)
	if ( sfSteel + sfGold + sfHide + sfSkin + sfPale + sfDark > 0.0 ) {
		float hard = 1.0 - max( sfIn( vMapUv, uSoft[ 0 ] ), max( sfIn( vMapUv, uSoft[ 1 ] ), sfIn( vMapUv, uSoft[ 2 ] ) ) );
		sfPale = max( sfPale, sfSteel * max( ( 1.0 - hard ) * smoothstep( 0.12, 0.3, sfRaw.g ), sfHair ) );
		sfBlond = sfGold * max( 1.0 - hard, sfHair );
		sfSteel *= hard;
		sfGold *= hard;
		// (What's been dyed was only ever cloth, whatever it was painted to look like; but skin's skin in any colour.)
		vec3 was = sfRaw + 0.002, now = diffuseColor.rgb + 0.002, off = cross( was, now );
		float dyed = sfRamp( 0.018, 0.05, dot( off, off ) / ( dot( was, was ) * dot( now, now ) ) );
		sfSteel = max( sfSteel * ( 1.0 - dyed ), sfDark );
		sfGold *= 1.0 - dyed;
		sfHide *= 1.0 - dyed;
		sfPale *= 1.0 - dyed;
		sfBlond *= 1.0 - dyed;
		if ( at.x > 1.0 || at.y > 1.0 ) sfSkin *= 1.0 - dyed;
	}
	float flesh = sfIn( vMapUv, uFlesh );
	sfSkin = max( sfSkin, flesh );
	flesh = 1.0 - flesh;
	sfSteel *= flesh;
	sfGold *= flesh;
	sfHide *= flesh;
	sfPale *= flesh;
	sfBlond *= flesh;
	if ( head && at.x > 2.0 && at.x < 3.0 && sfRaw.g < 0.15 ) {
		vec2 p = ( vec2( abs( vRest.x ), vRest.y ) - uEyes.xy ) / uEyes.zw;
		if ( abs( p.x ) < 1.15 && abs( p.y ) < 1.15 ) {
			// Brown, deep down, and the window in them: on the same side of both.
			sfEye = true;
			p.x *= sign( vRest.x );
			diffuseColor.rgb = mix( vec3( 0.012, 0.010, 0.016 ), vec3( 0.16, 0.085, 0.05 ), smoothstep( 0.35, -0.95, p.y ) );
			totalEmissiveRadiance += vec3( 1.0, 0.98, 0.95 ) * clamp( 0.1 + dot( sfSky, vec3( 0.32 ) ), 0.14, 1.0 ) * ( 0.95 * smoothstep( 0.36, 0.24, length( ( p - vec2( 0.3, 0.42 ) ) * vec2( 1.0, 0.9 ) ) ) + 0.35 * smoothstep( 0.22, 0.12, length( p + vec2( 0.34, 0.42 ) ) ) );
		}
	}
}
#endif
sfSteel *= 1.0 - sfHair;
sfGold *= 1.0 - sfHair;
sfSkin *= 1.0 - sfHair;
sfHide *= 1.0 - sfHair;
sfMetal = max( sfSteel, sfGold );
sfHide *= 1.0 - sfMetal;
sfCloth = sfEye ? 0.0 : clamp( 1.0 - sfMetal - sfSkin - sfHide - sfHair, 0.0, 1.0 );
#ifdef SF_LOCKS
	// (A head of hair's lit as the one round thing, whichever side of a lock it is that's seen: turned about for its back, every sliver of
	// one came out as bright as an edge.)
	normal *= faceDirection;
#endif
vec3 sfN = normalize( normal ), sfV = normalize( vViewPosition );
#ifdef SF_LOCKS
float sfEdge = 1.0 - abs( dot( sfN, sfV ) );
#else
float sfEdge = 1.0 - clamp( dot( sfN, sfV ), 0.0, 1.0 );
#endif
sfOpen = mix( 0.6, 1.0, smoothstep( -0.05, 0.95, vShut.x ) ) * vShut.y;
#ifdef SF_MADE
sfOpen = mix( sfOpen, 1.0, 0.4 * SF_MELLOW );
#endif
if ( sfHair > 0.5 ) sfGrain = normalize( sfUp - sfN * dot( sfUp, sfN ) + 0.0001 );
if ( ! sfEye ) {
	vec3 c = diffuseColor.rgb;
	if ( sfPale + sfBlond > 0.0 ) c = mix( c, mix( c, sqrt( c ), 0.7 + 0.3 * sfPale ) * mix( vec3( 1.0, 1.12, 1.0 ), vec3( 0.97, 1.0, 1.04 ), sfPale ), max( sfPale, sfBlond ) );
	// (Its shape, for when the light's flat, or behind it, or it's too far off for anything finer: brighter towards the light over your left
	// shoulder and up at the head, deeper round the other side and at the feet.)
	float form = 0.5 + 0.5 * dot( sfN, vec3( -0.5, 0.62, 0.6 ) );
	#ifdef SF_MADE
	form = mix( form, 0.68, 0.75 * SF_MELLOW );
	#endif
	c *= mix( 1.0, mix( 0.62, 1.16, form ) * mix( 0.8, 1.08, smoothstep( 0.0, 1.5, vShut.x ) ), mix( 0.55, 1.0, sfFar ) * ( 1.0 - 0.6 * sfSkin ) );
	float nigh = uFine * ( 1.0 - sfRamp( 7.0, 11.0, vViewPosition.z ) );
	if ( nigh > 0.01 ) c *= mix( vec3( 1.0 ), mix( vec3( 0.72, 0.72, 0.93 ), vec3( 1.18, 1.13, 1.0 ), sfBlotch( vRest ) ), nigh * ( 1.0 - 0.75 * sfSkin - 0.7 * sfMetal - 0.6 * sfHair ) * ( 1.0 - 0.7 * sfPale ) );
	// (Nothing's so dark that its shape's lost in it.)
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, 0.95 ) * mix( 1.0, clamp( 0.05 / max( l, 0.004 ), 1.0, 2.6 ), 0.75 );
	diffuseColor.rgb = c + ( 0.004 + 0.008 * ( 1.0 - smoothstep( 0.0, 0.03, l ) ) ) * vec3( 0.8, 0.9, 1.2 );
}
// The wash of its side's colour, which is how they're told apart, is round its edges and not laid flat over all of it. (Struck, or
// frozen, or burning, it's all of it.)
#ifdef SF_OWN
	// (Skin and hides of a color of their own: even half washed red they were all one brown. What he has on of his side's tells which he is, and
	// a little of it round his edges.)
	totalEmissiveRadiance -= emissive * ( 1.0 - smoothstep( 0.13, 0.2, max( emissive.r, max( emissive.g, emissive.b ) ) ) ) * ( mix( 0.5, 2.6, sfEdge * sfEdge ) * ( 1.0 - 0.3 * sfSkin ) - 0.8 * sfEdge * sfEdge );
	// (And his back's not black, when it's that that's in the shade.)
	totalEmissiveRadiance += diffuseColor.rgb * 0.13;
#endif
totalEmissiveRadiance += emissive * ( mix( mix( 0.5, 2.6, sfEdge * sfEdge ) * ( 1.0 - 0.3 * sfSkin ), 1.0, smoothstep( 0.13, 0.2, max( emissive.r, max( emissive.g, emissive.b ) ) ) ) - 1.0 );
#include <lights_phong_fragment>
{
	vec3 c = material.diffuseColor;
	sfOwn = c / max( max( c.r, max( c.g, c.b ) ), 0.03 );
	sfBrink = mix( mix( vec3( 1.0 ), mix( vec3( 1.0 ), sfOwn, 0.35 ) * 1.18, 0.8 ), vec3( 1.1, 0.88, 0.8 ), sfSkin );
	material.specularColor = vec3( 0.012 ) * sfCloth + vec3( 0.07, 0.058, 0.05 ) * sfSkin + ( 0.05 + 0.22 * c ) * sfHide + ( 0.05 + 0.9 * c ) * sfHair + mix( vec3( 0.9 - 0.72 * sfDark ), vec3( 1.0, 0.78, 0.42 ), sfGold ) * sfMetal;
	material.specularShininess = 9.0 + 5.0 * sfSkin + 14.0 * sfHide + 46.0 * sfMetal;
	material.diffuseColor = c * ( 1.0 - mix( 0.58, 0.7, sfArm ) * sfMetal );
	#ifdef SF_MADE
	material.specularColor *= 1.0 - SF_MELLOW * mix( 0.75, 0.6, sfMetal );
	material.specularShininess *= 1.0 - 0.55 * SF_MELLOW;
	// (So much more light gets round them that they'd be paler for it: and the color of their skin and hair was chosen.)
	material.diffuseColor = mix( material.diffuseColor, 0.8 * c, 0.7 * SF_MELLOW * sfMetal ) * ( 1.0 - SF_MELLOW * ( 0.12 + 0.2 * sfSkin + 0.16 * sfHair ) );
	#endif
}`;

/** What's mirrored in it, and the light round its edges. */
const FINISH = /* glsl */ `#ifdef SF_MADE
float sfDulled = 1.0 - 0.5 * SF_MELLOW;
#else
const float sfDulled = 1.0;
#endif
if ( ! sfEye ) {
	vec3 c = diffuseColor.rgb;
	float up = dot( sfN, sfUp );
	if ( sfMetal > 0.01 ) {
		outgoingLight += sfMirror( c * ( 1.0 - 0.1 * sfArm ), sfArm > 0.5 ? sfHammered( reflect( - sfV, sfN ), vViewPosition ) : reflect( - sfV, sfN ), sfEdge, sfGold, sfDark ) * sfMetal * sfOpen * sfDulled;
	}
	if ( sfEdge > 0.4 ) {
	outgoingLight += sfCloth * sfEdge * sfEdge * ( sfEdge - 0.4 ) * 1.4 * ( 0.675 + 0.325 * up ) * ( 0.08 + 0.92 * sfOwn ) * dot( sfSky, vec3( 0.0333 ) );
	float rim = ( 1.0 + 0.8 * sfFar ) * smoothstep( mix( 0.66, 0.5, sfFar ), 0.95, sfEdge ) * clamp( 0.35 + 0.5 * up + 0.45 * dot( sfN, sfSunAt ), 0.0, 1.2 ) * smoothstep( 0.1, 0.9, vShut.x );
	#ifdef SF_MADE
	// (There's so much more of them to have an edge, and all of it so much finer, that this came out as a bright hair round every one.)
	rim *= mix( 0.25, 1.0, sfMetal );
	#endif
	outgoingLight += rim * ( sfSky * 0.16 + sfSun * 0.045 + uRim ) * mix( vec3( 1.0 ), ( 0.12 + 0.88 * sfOwn ) * mix( 0.55, 0.9, sfFar ), min( sfCloth + sfHair, 1.0 ) );
	}
	#ifdef SF_MADE
	// (Round the very edge of them, a little of the air they're stood in: so they're in it, and not cut out and laid on it. Through the color of the
	// cloth, mostly: on a dark red cape it was a lilac hem.)
	float sfPaleness = dot( c, vec3( 0.3, 0.5, 0.2 ) );
	outgoingLight = mix( outgoingLight, mix( 0.95, 0.5, sfPaleness ) * outgoingLight + 0.16 * sfSky * mix( c, vec3( 1.0 ), 0.12 + 0.6 * sfPaleness * sfPaleness ), SF_MELLOW * 0.9 * smoothstep( 0.45, 1.0, sfEdge ) * ( 1.0 - 0.5 * sfMetal - 0.75 * sfSkin - 0.5 * sfHair ) );
	#endif
}
#include <opaque_fragment>`;

/** Give a figure's paint all that. (`uRim` is the sky's tint for edges: see art.ts.) */
export function surface(shader: Shader, seat: Seat) {
  shader.uniforms.uArms = seat.arms;
  shader.uniforms.uStand = seat.stand;
  shader.uniforms.uEyes = seat.eyes;
  shader.uniforms.uCell = seat.cell;
  shader.uniforms.uPlate = seat.plate;
  shader.uniforms.uFlesh = seat.flesh;
  shader.uniforms.uSoft = seat.soft;
  shader.uniforms.uFine = FINE;
  shader.vertexShader = 'uniform vec3 uStand;\nvarying vec3 vRest;\nvarying vec2 vShut;\n' + shader.vertexShader.replace('#include <project_vertex>', WHERE);
  shader.fragmentShader = (`const float SF_MELLOW = ${MELLOW};\n` + shader.fragmentShader)
    .replace('void main() {', TOOLS)
    .replace('#include <lights_phong_pars_fragment>', LIT)
    .replace('#include <lights_phong_fragment>', STUFF)
    .replace('#include <lights_fragment_end>', 'irradiance *= ( 0.7 + 0.3 * sfOpen ) * mix( vec3( 1.0 ), vec3( 1.5, 1.16, 0.92 ), sfSkin );\n#ifdef SF_MADE\nirradiance *= 1.0 + 0.3 * SF_MELLOW;\n#endif\n#include <lights_fragment_end>')
    .replace('#include <opaque_fragment>', FINISH);
}
