/* Shine on what's polished: metal, ice, water. Nothing's mirrored in it and nothing's looked up: a bright thing shows a painter's
   idea of what's round it, the sky's colour above and the ground's below with a pale line where they meet, both read off
   the light that's on it already; and the sun's highlight is drawn in tight. Only the few paints that are any of those
   ask for it (see `plastic` in art.ts, scenery.ts and terrain.ts). What figures wear has a room of its own: see surface.ts. */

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
