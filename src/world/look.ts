/* The look of the light, written into every material's shader at once: three's shared shader text is changed before
   anything is compiled, so none of it costs a pass over the screen (a phone has none to spare), and no material has to
   ask for it.
   - Haze is mixed in before the picture is graded and not after, so far ground and the sky's horizon come out exactly
     one colour whatever the grade does; and it glows warm toward the sun, as the sky does.
   - The sun's light is dappled by cloud shadows drifting over the land.
   - A grade: more contrast, richer colour, shadows leaning cool and the lit side warm.
   What changes from place to place and moment to moment (where the clouds have got to, how deep their shade is, the
   colour of the glow) comes in as two "lights" that light nothing: see Lighting. */
import * as THREE from 'three';

/** The warm glow of the haze toward the sun: how strong, and how tight round the sun's bearing. (The sky has the same.) */
export const HAZE_GLOW = 0.3;
export const HAZE_FOCUS = 4;
/** Cloud shadows: how big (the pattern's turns per unit of ground). */
const CLOUD_SCALE = 0.085;
/** The grade: how much S-curve, and how much richer the colour. */
const CONTRAST = 0.3;
const SATURATION = 1.12;

const f = (n: number) => n.toFixed(3);

const GRADE = /* glsl */ `
vec3 CustomToneMapping( vec3 color ) {
	color = NeutralToneMapping( color );
	// (An S-curve on the square root: near enough how bright a thing looks.)
	vec3 g = sqrt( max( color, 0.0 ) );
	g = mix( g, g * g * ( 3.0 - 2.0 * g ), ${f(CONTRAST)} );
	color = g * g;
	float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
	color = mix( vec3( l ), color, ${f(SATURATION)} );
	color *= mix( vec3( 0.94, 0.98, 1.09 ), vec3( 1.025, 1.005, 0.97 ), smoothstep( 0.02, 0.4, l ) );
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

const SUNLIGHT = /* glsl */ `
		#if NUM_DIR_LIGHTS < 4 || UNROLLED_LOOP_INDEX < 2
		#if NUM_DIR_LIGHTS > 3 && UNROLLED_LOOP_INDEX == 0
		directLight.color *= lsCloud( geometryPosition );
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
  const lit = ['lights_phong_pars_fragment', 'lights_lambert_pars_fragment', 'lights_physical_pars_fragment', 'lights_toon_pars_fragment'];
  if (!chunk.tonemapping_pars_fragment.includes(plain) || callAt < 0 || !chunk.fog_fragment.includes('fogFactor') || lit.some((n) => !chunk[n])) return false;
  chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(plain, GRADE);
  chunk.lights_pars_begin += CLOUDS;
  chunk.lights_fragment_begin = chunk.lights_fragment_begin.slice(0, callAt) + SUNLIGHT + chunk.lights_fragment_begin.slice(callAt + direct.length);
  // (Only what is lit knows where the sun is: those shaders say so, for the haze.)
  for (const n of lit) chunk[n] = '#define LS_LIT\n' + chunk[n];
  chunk.tonemapping_fragment = HAZE_THEN_TONE;
  chunk.fog_fragment = '';
  installed = true;
  return true;
}
