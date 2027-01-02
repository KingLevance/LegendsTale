import { expect, test } from '@jest/globals';
import * as THREE from 'three';
import { CLEARING, clearing } from '../clearing';

test('the gap finds its place in the paint, and its dots are there once', () => {
  for (const dots of [false, true]) {
    const { vertexShader, fragmentShader } = THREE.ShaderLib.phong;
    const shader = { uniforms: {} as Record<string, { value: unknown }>, vertexShader, fragmentShader };
    clearing(shader, { value: 1 }, dots);
    expect(shader.fragmentShader).toContain('> lsDots( gl_FragCoord.xy ) ) discard;');
    expect(shader.fragmentShader.split('float lsDots(').length).toBe(dots ? 1 : 2);
    expect(shader.fragmentShader).not.toContain('$');
    expect(shader.uniforms.uFeet).toBe(CLEARING.uFeet);
  }
});
