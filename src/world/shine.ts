/* Shine on what's polished: metal, ice, water. Nothing's mirrored in it and nothing's looked up: a bright thing shows a painter's
   idea of what's round it, the sky's colour above and the ground's below with a pale line where they meet, both read off
   the light that's on it already; and the sun's highlight is drawn in tight. Only the few paints that are any of those
   ask for it (see `plastic` in art.ts, scenery.ts and terrain.ts). */

/** `lsRound(normal, to the eye)`: what's round a polished thing, as seen in it. (Goes before `main`, after the lights.) */
export const SHINE = /* glsl */ `
vec3 lsRound( vec3 n, vec3 v ) {
	#if NUM_HEMI_LIGHTS > 0
		float up = dot( reflect( - v, n ), hemisphereLights[ 0 ].direction );
		vec3 c = mix( hemisphereLights[ 0 ].groundColor * 0.22, hemisphereLights[ 0 ].skyColor * 0.8, smoothstep( -0.1, 0.55, up ) );
		float line = ( up - 0.12 ) * 5.0;
		return c + ( 0.35 + hemisphereLights[ 0 ].skyColor * 0.65 ) * exp( - line * line );
	#else
		return vec3( 0.5 );
	#endif
}`;

/** The sun's highlight on it, drawn in: `much` (GLSL, 0 to 1) of the way to this bright and this tight. */
export const glint = (much: string, bright: string, tight: number) => `
material.specularColor = mix( material.specularColor, ${bright}, ${much} );
material.specularShininess = mix( material.specularShininess, ${tight.toFixed(1)}, ${much} );`;

/** Where the figures' own pictures are of metal: steel is a cool grey there and nothing else is (cloth, bone and stone are warm), and gold
    a yellow with next to no blue in it. `c`: the colour, as painted; the answer's 0 to 1. */
export const METAL = /* glsl */ `
float lsMetal( vec3 c ) {
	float cool = c.r / max( c.b, 0.001 );
	float steel = smoothstep( 0.6, 0.68, cool ) * ( 1.0 - smoothstep( 0.86, 0.93, cool ) ) * step( c.r, c.g ) * smoothstep( 0.03, 0.06, c.g );
	float gold = smoothstep( 0.24, 0.32, c.g / max( c.r, 0.001 ) ) * ( 1.0 - smoothstep( 0.2, 0.34, c.b / max( c.g, 0.001 ) ) ) * smoothstep( 0.3, 0.45, c.r ) * step( c.g, c.r * 0.9 );
	return max( steel, gold );
}`;
