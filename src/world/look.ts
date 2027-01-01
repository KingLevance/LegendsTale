/* The look of the light, written into every material's shader at once: three's shared shader text is changed before
   anything is compiled, so none of it costs a pass over the screen (a phone has none to spare), and no material has to
   ask for it.
   - Haze is mixed in before the picture is graded and not after, so far ground and the sky's horizon come out exactly
     one colour whatever the grade does; and it glows warm toward the sun, as the sky does.
   - The sun's light is dappled by cloud shadows drifting over the land.
   - Where the sun doesn't get to, less of the sky does either: what casts the shadow stands between. Only what lies
     flat goes dark for it: a wall or a face turned from the sun can still be read.
   - A grade: more contrast, richer colour, shadows leaning cool and the lit side warm.
   What changes from place to place and moment to moment (where the clouds have got to, how deep their shade is, the
   colour of the glow) comes in as two "lights" that light nothing: see Lighting. */
import * as THREE from 'three';

/** The warm glow of the haze toward the sun: how strong, and how tight round the sun's bearing. (The sky has the same.) */
export const HAZE_GLOW = 0.3;
export const HAZE_FOCUS = 4;
/** Cloud shadows: how big (the pattern's turns per unit of ground). */
const CLOUD_SCALE = 0.085;
/** What's left of the sky's light, and of the light thrown back, on ground that's in shadow: the blue lasts best. */
export const SHADED: [number, number, number] = [0.5, 0.56, 0.7];
/** The grade of each place (see Palette.grade): how much S-curve, how much richer the colour, and the tints the shadows
    and the lit side take. The grade is picked by the exposure (see gradeExposure): one shader serves every map. */
interface Grade {
  contrast: number;
  saturation: number;
  shade: [number, number, number];
  lit: [number, number, number];
}
const GRADES: Grade[] = [
  // 0: Magacia, a golden afternoon.
  { contrast: 0.3, saturation: 1.12, shade: [0.94, 0.98, 1.09], lit: [1.025, 1.005, 0.97] },
  // 1: the plains, fresh and green, the shade a clean sky blue.
  { contrast: 0.28, saturation: 1.17, shade: [0.93, 0.99, 1.1], lit: [1.02, 1.015, 0.96] },
  // 2: the desert, bleached and hot: the lit side burns amber, the shade goes dusty violet.
  { contrast: 0.36, saturation: 1.08, shade: [0.98, 0.94, 1.06], lit: [1.07, 1.0, 0.89] },
  // 3: the snow, cold and clear: deep blue shade, the light a faint rose.
  { contrast: 0.26, saturation: 1.04, shade: [0.88, 0.96, 1.16], lit: [1.035, 1.0, 0.99] },
  // 4: the ruins at dusk: violet shade, the light ember red.
  { contrast: 0.38, saturation: 1.15, shade: [0.94, 0.88, 1.14], lit: [1.09, 0.97, 0.88] },
];
/** The exposure carries the grade's number in steps this big (the exposure itself is always well under it). */
const GRADE_STEP = 16;
/** And over that, in steps this big, how far the colour's gone out of everything but what's red (0 to `DRAINS`). */
const DRAIN_STEP = 128;
const DRAINS = 15;
/** The renderer's exposure that asks for this exposure in this place's grade, the world drained by `drain` (0..1). */
export function gradeExposure(exposure: number, grade: number, drain = 0): number {
  return exposure + GRADE_STEP * Math.max(0, Math.min(GRADES.length - 1, Math.round(grade))) + DRAIN_STEP * Math.round(DRAINS * Math.max(0, Math.min(1, drain)));
}

const f = (n: number) => n.toFixed(3);

const list = (pick: (g: Grade) => string, type: string) => `${type}[${GRADES.length}]( ${GRADES.map(pick).join(', ')} )`;
const v3 = (v: [number, number, number]) => `vec3( ${v.map(f).join(', ')} )`;

const GRADE = /* glsl */ `
vec3 CustomToneMapping( vec3 color ) {
	const float lsContrast[ ${GRADES.length} ] = ${list((g) => f(g.contrast), 'float')};
	const float lsSaturation[ ${GRADES.length} ] = ${list((g) => f(g.saturation), 'float')};
	const vec3 lsShade[ ${GRADES.length} ] = ${list((g) => v3(g.shade), 'vec3')};
	const vec3 lsLit[ ${GRADES.length} ] = ${list((g) => v3(g.lit), 'vec3')};
	// (The exposure carries which grade: see gradeExposure.)
	float lsD = floor( toneMappingExposure / ${f(DRAIN_STEP)} );
	float lsAsked = toneMappingExposure - ${f(DRAIN_STEP)} * lsD;
	float lsK = clamp( floor( lsAsked / ${f(GRADE_STEP)} ), 0.0, ${f(GRADES.length - 1)} );
	int k = int( lsK );
	float lsExposure = lsAsked - ${f(GRADE_STEP)} * lsK;
	color = NeutralToneMapping( color * ( lsExposure / max( toneMappingExposure, 1e-4 ) ) );
	// (An S-curve on the square root: near enough how bright a thing looks.)
	vec3 g = sqrt( max( color, 0.0 ) );
	g = mix( g, g * g * ( 3.0 - 2.0 * g ), lsContrast[ k ] );
	color = g * g;
	float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
	color = mix( vec3( l ), color, lsSaturation[ k ] );
	color *= mix( lsShade[ k ], lsLit[ k ], smoothstep( 0.02, 0.4, l ) );
	if ( lsD > 0.5 ) {
		// (Red as blood is: far more of it than of anything else, and no more green than blue. Not bricks, nor skin.)
		float most = max( color.g, color.b ) + 1.5 * max( color.g - color.b, 0.0 );
		float red = smoothstep( 0.74, 0.9, ( color.r - most ) / ( color.r + 0.012 ) );
		float grey = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
		color = mix( color, mix( vec3( grey ) * vec3( 0.95, 0.98, 1.05 ), color, red ), lsD / ${f(DRAINS)} );
	}
	return clamp( color, 0.0, 1.0 );
}`;

const CLOUDS = /* glsl */ `
#if NUM_DIR_LIGHTS > 3
// How much of the sun gets through the clouds to this spot (its place worked back from where it is on the screen).
float lsCloud( vec3 viewPos ) {
	vec3 w = ( viewPos - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );
	vec2 p = w.xz * ${f(CLOUD_SCALE)} + directionalLights[ 2 ].color.xy;
	float n = sin( p.x + 1.6 * sin( p.y * 0.63 ) ) * sin( p.y * 1.21 + 1.4 * sin( p.x * 0.71 ) ) + 0.35 * sin( p.x * 2.3 + p.y * 1.7 );
	return 1.0 - directionalLights[ 2 ].color.z * smoothstep( -0.05, 0.8, n );
}
#endif
`;

const SHADE = /* glsl */ `
#if NUM_DIR_LIGHTS > 3
// How much of the sky's light is left where this much of the sun gets to.
vec3 lsUnder( float sun, vec3 normal ) {
	return mix( vec3( 1.0 ), ${v3(SHADED)}, ( 1.0 - sun ) * clamp( dot( normal, viewMatrix[ 1 ].xyz ), 0.0, 1.0 ) );
}
#endif
// Shadows are only worked out so far from where you are: they thin away before that, and don't stop at a line.
float lsReach( float shadow, vec4 at ) {
	vec2 off = abs( at.xy / at.w - 0.5 );
	return mix( shadow, 1.0, smoothstep( 0.36, 0.49, max( off.x, off.y ) ) );
}
`;

/** A shadow's edge: three's own is five looks scattered about, another way for every dot on the screen, and that shows as a
    weave all along it. This is nine, each put where it takes in four of the map's squares in just the shares that come to a
    soft, even edge five squares wide (the way of it is Ignacio Castaño's, from The Witness). No dearer: there are no sines. */
const SOFT = /* glsl */ `
				vec2 lsAt = shadowCoord.xy * shadowMapSize;
				vec2 lsBase = floor( lsAt + 0.5 );
				vec2 lsS = lsAt + 0.5 - lsBase;
				lsBase = ( lsBase - 0.5 ) / shadowMapSize;
				vec2 lsW0 = 4.0 - 3.0 * lsS, lsW2 = 1.0 + 3.0 * lsS;
				vec2 lsO0 = ( ( 3.0 - 2.0 * lsS ) / lsW0 - 2.0 ) / shadowMapSize;
				vec2 lsO1 = ( 3.0 + lsS ) / 7.0 / shadowMapSize;
				vec2 lsO2 = ( lsS / lsW2 + 2.0 ) / shadowMapSize;
				#define lsLook( x, y ) texture( shadowMap, vec3( lsBase + vec2( x, y ), shadowCoord.z ) )
				shadow = (
					lsW0.y * ( lsW0.x * lsLook( lsO0.x, lsO0.y ) + 7.0 * lsLook( lsO1.x, lsO0.y ) + lsW2.x * lsLook( lsO2.x, lsO0.y ) ) +
					7.0 * ( lsW0.x * lsLook( lsO0.x, lsO1.y ) + 7.0 * lsLook( lsO1.x, lsO1.y ) + lsW2.x * lsLook( lsO2.x, lsO1.y ) ) +
					lsW2.y * ( lsW0.x * lsLook( lsO0.x, lsO2.y ) + 7.0 * lsLook( lsO1.x, lsO2.y ) + lsW2.x * lsLook( lsO2.x, lsO2.y ) )
				) / 144.0;`;

const SUNLIGHT = /* glsl */ `
		#if NUM_DIR_LIGHTS < 4 || UNROLLED_LOOP_INDEX < 2
		#if NUM_DIR_LIGHTS > 3 && UNROLLED_LOOP_INDEX == 0
		directLight.color *= lsCloud( geometryPosition );
		#endif
		#if NUM_DIR_LIGHTS > 3 && UNROLLED_LOOP_INDEX == 1
		directLight.color *= lsUnder( lsSun, geometryNormal );
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#endif
`;

const HAZE_THEN_TONE = /* glsl */ `
#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	vec3 lsHaze = fogColor;
	#if defined( LS_LIT ) && NUM_DIR_LIGHTS > 3
		lsHaze += directionalLights[ 3 ].color * pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), ${f(HAZE_FOCUS)} );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, lsHaze, fogFactor );
#endif
#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif
`;

let installed = false;

/** Change three's shader text (once, before the first material is compiled). Returns false, changing nothing, if this
    three isn't laid out as the one this was written for: the game then looks as it did before. */
export function installLook(): boolean {
  if (installed) return true;
  const chunk = THREE.ShaderChunk as Record<string, string>;
  const plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  const direct = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const sunAt = chunk.lights_fragment_begin.indexOf('NUM_DIR_LIGHTS > 0');
  const callAt = sunAt < 0 ? -1 : chunk.lights_fragment_begin.indexOf(direct, sunAt);
  const shadow = /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? )(getShadow\( directionalShadowMap\[ i \].*) : 1\.0;/;
  const sky = '#ifdef USE_LIGHT_PROBES_GRID';
  const lit = ['lights_phong_pars_fragment', 'lights_lambert_pars_fragment', 'lights_physical_pars_fragment', 'lights_toon_pars_fragment'];
  if (!chunk.tonemapping_pars_fragment.includes(plain) || callAt < 0 || !shadow.test(chunk.lights_fragment_begin) || !chunk.lights_fragment_begin.includes(sky) || !chunk.fog_fragment.includes('fogFactor') || lit.some((n) => !chunk[n])) return false;
  chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(plain, GRADE);
  chunk.lights_pars_begin += CLOUDS + SHADE;
  chunk.lights_fragment_begin = chunk.lights_fragment_begin.slice(0, callAt) + SUNLIGHT + chunk.lights_fragment_begin.slice(callAt + direct.length);
  chunk.lights_fragment_begin = 'float lsSun = 1.0;\n' + chunk.lights_fragment_begin
    .replace(shadow, (_, when: string, get: string) => `lsSun = ${when}lsReach( ${get}, vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= lsSun;`)
    .replace(sky, () => `#if NUM_DIR_LIGHTS > 3\n\t\tirradiance *= lsUnder( lsSun, geometryNormal );\n\t#endif\n\t${sky}`);
  const edge = chunk.shadowmap_pars_fragment;
  const [from, to] = [edge.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), edge.indexOf(') * 0.2;')];
  if (from > 0 && to > from) chunk.shadowmap_pars_fragment = edge.slice(0, from) + SOFT + edge.slice(to + ') * 0.2;'.length);
  // (Only what is lit knows where the sun is: those shaders say so, for the haze.)
  for (const n of lit) chunk[n] = '#define LS_LIT\n' + chunk[n];
  chunk.tonemapping_fragment = HAZE_THEN_TONE;
  chunk.fog_fragment = '';
  installed = true;
  return true;
}
