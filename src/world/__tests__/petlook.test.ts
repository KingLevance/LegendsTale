import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { ELEMENT_COLOR } from '../../engine/content';
import { PET_ELEMENT, PET_KINDS, PET_SIZE } from '../../engine/pets';
import { unpack } from '../unpack';

describe('the pets', () => {
  it('has one for each element, and one only', () => {
    expect(new Set(PET_KINDS.map((k) => PET_ELEMENT[k]))).toEqual(new Set(Object.keys(ELEMENT_COLOR)));
    expect(PET_KINDS.length).toBe(Object.keys(ELEMENT_COLOR).length);
  });
  it('gets bigger as it grows', () => {
    for (const k of PET_KINDS) {
      const [baby, teen, adult] = PET_SIZE[k];
      expect(baby).toBeLessThan(teen);
      expect(teen).toBeLessThan(adult);
    }
  });
  it('keeps a packed model whole, however long it is', () => {
    // Points as big as its numbers go, on a model five long.
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Int16Array([32767, 0, 0, -32767, 0, 0, 0, 32767, 0]), 3, true));
    unpack(geo).applyMatrix4(new THREE.Matrix4().makeScale(2.5, 2.5, 2.5)).computeBoundingBox();
    expect(geo.boundingBox!.max.x).toBeCloseTo(2.5, 3);
    expect(geo.boundingBox!.min.x).toBeCloseTo(-2.5, 3);
  });
});
