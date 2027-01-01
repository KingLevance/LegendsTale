/* The look of the light: that three still lets it be put in, and that shade is shade wherever you go. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { CONTRACTS } from '../../engine/content';
import { makeBattlefield, makeHub } from '../arena';
import { paletteOf } from '../palettes';
import { installLook, SHADED } from '../look';

const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** How bright the shade is on level ground, next to the sun beside it. */
function shade(p: ReturnType<typeof paletteOf>): number {
  const fill = 0.6 / Math.hypot(1, 0.6);
  const sky = lum(new THREE.Color(p.skyLight)) * p.ambient + lum(new THREE.Color(p.fill)) * p.fillPower * fill;
  const sun = lum(new THREE.Color(p.sun)) * p.sunPower * Math.sin((p.sunAt[1] * Math.PI) / 180);
  return (sky * (SHADED[0] + SHADED[1] + SHADED[2])) / 3 / (sky + sun);
}

describe('the look of the light', () => {
  it('goes into the shaders this three has', () => {
    expect(installLook()).toBe(true);
    const lights = THREE.ShaderChunk.lights_fragment_begin;
    expect(lights).toContain('lsSun = ( directLight.visible && receiveShadow ) ? lsReach( getShadow(');
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).toContain('lsLook( lsO2.x, lsO2.y )');
    // (The one left is for lamps that cast shadows, and there are none.)
    expect(THREE.ShaderChunk.shadowmap_pars_fragment.match(/interleavedGradientNoise\( gl_FragCoord/g)).toHaveLength(1);
    expect(lights).toContain('irradiance *= lsUnder( lsSun, geometryNormal );');
  });

  it('has shade you can see, and see into, in every place', () => {
    const places = [makeHub(), ...CONTRACTS.map((c) => makeBattlefield(c, 1))];
    for (const a of places) {
      const k = shade(paletteOf(a));
      expect({ at: a.contract, k: k < 0.36 }).toEqual({ at: a.contract, k: true });
      expect({ at: a.contract, k: k > 0.07 }).toEqual({ at: a.contract, k: true });
    }
  });
});
