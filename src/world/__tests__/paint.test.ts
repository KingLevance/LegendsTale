import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';

// (A module Jest can't read as it comes: how the parts are joined isn't what's being looked at here.)
jest.mock('three/addons/utils/BufferGeometryUtils.js', () => ({ mergeGeometries: (list: unknown[]) => list[0] }), { virtual: true });

import { Guide } from '../guideview';
import { CloudDeck } from '../mist';

/** Paints three.js would draw twice, back and then front, by changing them: which has it work out their shader again
    twice a frame, for as long as they're on the screen. */
function twice(root: THREE.Object3D): THREE.Material[] {
  const out = new Set<THREE.Material>();
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass) out.add(m);
  });
  return [...out];
}

describe('what is on the screen all the time', () => {
  it('is drawn once: the arrow that shows the way', () => {
    const guide = new Guide();
    expect(guide.group.children.length).toBeGreaterThan(0);
    expect(twice(guide.group)).toEqual([]);
  });

  it('is drawn once: the clouds you drop in through', () => {
    const deck = new CloudDeck('#ffffff');
    expect(deck.group.children.length).toBeGreaterThan(0);
    expect(twice(deck.group)).toEqual([]);
  });
});
