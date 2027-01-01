/* Light in the windows. Every window of the buildings in p_places.glb has a flat dark panel set back in its frame: those
   are found by where they are (the table below was worked out from the file itself), and their corners marked, and the
   shader that paints the buildings (see scenery.ts) lights them from behind: no more to draw, and no more to keep.
   Each is lit or not by itself, some a little brighter, and what's lit is a room: the lamp in it shifts behind the frame as
   you walk by. */
import { BREEZE } from './foliage';

/** [x, y, z, the way it faces, half its width, half its height], in the file's own units. */
type Pane = [number, number, number, number, number, number];
export const PANES: Record<string, Pane[]> = {
  home: [[0.259, 0.207, 0.147, 1.57, 0.037, 0.053], [0.259, 0.207, -0.053, 1.57, 0.037, 0.053], [-0.259, 0.207, 0.147, -1.57, 0.037, 0.053], [-0.259, 0.207, -0.053, -1.57, 0.037, 0.053], [0, 0.519, 0.366, 0, 0.037, 0.04]],
  house: [[-0.139, 0.417, 0.213, 0, 0.037, 0.053], [-0.139, 0.417, -0.375, 3.14, 0.037, 0.053], [-0.363, 0.417, -0.081, -1.57, 0.037, 0.053], [0.001, 0.989, 0.23, 0, 0.037, 0.04]],
  church: [[-0.493, 0.168, -0.298, -1.57, 0.037, 0.04], [-0.493, 0.168, 0.122, -1.57, 0.037, 0.04], [0.493, 0.168, 0.122, 1.57, 0.037, 0.04], [0.493, 0.168, -0.298, 1.57, 0.037, 0.04], [-0.14, 0.193, -0.521, 3.14, 0.037, 0.053], [0.14, 0.193, -0.521, 3.14, 0.037, 0.053], [0, 0.543, 0.521, 0, 0.037, 0.053], [0, 0.774, 0.521, 0, 0.037, 0.053]],
  tavern: [[-0.42, 0.408, -0.194, -1.57, 0.037, 0.044], [0.162, 0.407, 0.125, 1.57, 0.037, 0.031]],
  townhall: [[-0.677, 0.369, 0.002, -1.57, 0.037, 0.031], [-0.184, 0.775, 0.225, 0, 0.037, 0.037], [0.53, 0.781, 0.202, 1.57, 0.037, 0.051], [0.306, 0.774, 0.426, 0, 0.037, 0.044]],
  market: [[-0.163, 0.205, 0.051, 0, 0.037, 0.051]],
  windmill: [[0.276, 0.915, 0, 1.57, 0.037, 0.051], [-0.276, 0.917, 0, -1.57, 0.037, 0.053], [0, 0.915, -0.276, 3.14, 0.037, 0.051]],
  watermill: [[0.081, 0.403, 0.481, 0, 0.037, 0.053], [-0.059, 0.979, 0.533, 0, 0.037, 0.04], [-0.059, 0.979, -0.089, 3.14, 0.037, 0.04]],
  smithy: [[-0.364, 0.205, -0.427, 3.14, 0.037, 0.051], [-0.588, 0.198, -0.203, -1.57, 0.037, 0.044]],
  barracks: [[0.44, 1.066, 0.591, 0, 0.037, 0.101], [0.654, 1.059, 0.377, 1.57, 0.037, 0.094], [0.654, 0.496, 0.377, 1.57, 0.037, 0.101], [-0.654, 1.059, 0.377, -1.57, 0.037, 0.094], [-0.654, 0.489, 0.377, -1.57, 0.037, 0.094], [-0.44, 1.066, 0.591, 0, 0.037, 0.101], [-0.44, 1.059, -0.717, 3.14, 0.037, 0.094], [-0.654, 1.059, -0.503, -1.57, 0.037, 0.094], [-0.654, 0.489, -0.503, -1.57, 0.037, 0.094], [0.654, 1.059, -0.503, 1.57, 0.037, 0.094], [0.654, 0.489, -0.503, 1.57, 0.037, 0.094], [0.44, 1.059, -0.717, 3.14, 0.037, 0.094], [0, 0.722, -0.676, 3.14, 0.037, 0.094]],
  castle: [[0.355, 2.249, 0.205, 1.05, 0.037, 0.1], [-0.343, 2.884, 0.198, -1.05, 0.037, 0.103], [0.339, 2.875, -0.196, 2.09, 0.037, 0.094], [0.341, 2.875, 0.197, 1.05, 0.037, 0.094], [-0.343, 2.884, -0.198, -2.09, 0.037, 0.103], [0, 2.882, -0.394, 3.14, 0.037, 0.101], [0, 2.875, 0.393, 0, 0.037, 0.094], [-0.355, 2.249, 0.205, -1.05, 0.037, 0.1], [0.356, 2.242, -0.205, 2.09, 0.037, 0.094], [-0.355, 2.249, -0.205, -2.09, 0.037, 0.1], [0.93, 0.649, 0.382, 1.57, 0.037, 0.1], [0.795, 0.642, 0.614, 0.53, 0.037, 0.094], [-0.932, 0.642, -0.381, -1.57, 0.037, 0.094], [0.932, 1.042, -0.381, 1.57, 0.037, 0.094], [-0.932, 1.042, 0.382, -1.57, 0.037, 0.094], [0.205, 0.442, -0.951, 2.62, 0.037, 0.094], [0.205, 0.942, -0.952, 2.62, 0.037, 0.094], [-0.204, 0.442, -0.951, -2.62, 0.037, 0.094], [-0.204, 0.949, -0.951, -2.62, 0.037, 0.101], [0.269, 1.402, 0.597, 1.57, 0.037, 0.094], [-0.135, 1.409, 0.83, -0.53, 0.037, 0.101], [0.134, 1.842, -0.828, 2.62, 0.037, 0.094], [-0.134, 1.842, -0.83, -2.62, 0.037, 0.094]],
  tower: [[-0.197, 1.575, 0.338, -0.52, 0.037, 0.044], [-0.194, 1.575, 0.338, -0.52, 0.034, 0.044], [0.198, 1.575, -0.346, 2.62, 0.037, 0.044], [0.394, 1.582, -0.003, 1.57, 0.037, 0.051], [-0.394, 1.582, -0.003, -1.57, 0.037, 0.051], [-0.197, 1.582, -0.344, -2.62, 0.037, 0.051], [-0.206, 1.582, -0.342, -2.62, 0.027, 0.051], [0.197, 1.582, 0.338, 0.52, 0.037, 0.051], [0.205, 0.951, 0.351, 0.52, 0.037, 0.103], [0.205, 0.449, -0.358, 2.62, 0.037, 0.101], [0.205, 0.951, -0.358, 2.62, 0.037, 0.103], [-0.204, 0.949, 0.351, -0.52, 0.037, 0.101], [-0.213, 0.949, 0.347, -0.53, 0.027, 0.101], [-0.205, 0.451, -0.358, -2.62, 0.037, 0.103], [-0.205, 0.951, -0.358, -2.62, 0.037, 0.103], [0.409, 0.449, -0.003, 1.57, 0.037, 0.101], [0.205, 0.449, 0.351, 0.52, 0.037, 0.101], [0.202, 0.449, 0.352, 0.53, 0.034, 0.101], [-0.205, 0.449, 0.351, -0.52, 0.037, 0.101], [-0.409, 0.449, -0.003, -1.57, 0.037, 0.101]],
  towerB: [[-0.198, 1.575, 0.343, -0.52, 0.037, 0.044], [0.197, 1.575, -0.341, 2.62, 0.037, 0.044], [0.394, 1.582, 0, 1.57, 0.037, 0.051], [-0.394, 1.582, 0, -1.57, 0.037, 0.051], [-0.198, 1.582, -0.343, -2.62, 0.037, 0.051], [0.197, 1.582, 0.342, 0.52, 0.037, 0.051], [0.204, 0.949, 0.354, 0.52, 0.037, 0.101], [0.204, 0.442, -0.354, 2.62, 0.037, 0.094], [0.204, 0.942, -0.354, 2.62, 0.037, 0.094], [-0.204, 0.942, 0.354, -0.52, 0.037, 0.094], [-0.204, 0.442, -0.354, -2.62, 0.037, 0.094], [-0.204, 0.942, -0.354, -2.62, 0.037, 0.094], [0.409, 0.449, 0, 1.57, 0.037, 0.101], [0.204, 0.449, 0.354, 0.52, 0.037, 0.101], [-0.204, 0.449, 0.354, -0.52, 0.037, 0.101], [-0.409, 0.449, 0, -1.57, 0.037, 0.101]],
  towerbase: [[0.204, 0.951, 0.33, 0.52, 0.037, 0.103], [0.204, 0.449, -0.378, 2.62, 0.037, 0.101], [0.213, 0.449, -0.374, 2.62, 0.027, 0.101], [0.204, 0.942, -0.378, 2.62, 0.037, 0.094], [0.207, 0.949, -0.377, 2.62, 0.034, 0.101], [-0.204, 0.949, 0.33, -0.52, 0.037, 0.101], [-0.204, 0.442, -0.378, -2.62, 0.037, 0.094], [-0.207, 0.442, -0.377, -2.62, 0.034, 0.094], [-0.204, 0.951, -0.378, -2.62, 0.037, 0.103], [0.409, 0.449, -0.024, 1.57, 0.037, 0.101], [0.204, 0.449, 0.33, 0.52, 0.037, 0.101], [0.202, 0.449, 0.331, 0.53, 0.034, 0.101], [-0.204, 0.442, 0.33, -0.52, 0.037, 0.094], [-0.409, 0.449, -0.024, -1.57, 0.037, 0.101]],
  docks: [[-0.142, 0.145, -0.104, 1.57, 0.031, 0.063], [-0.195, 0.145, 0.012, 0, 0.031, 0.063], [-0.31, 0.145, -0.041, -1.57, 0.031, 0.063], [-0.258, 0.145, -0.156, 3.14, 0.032, 0.063]],
  merchant: [[-0.008, 0.925, -0.189, -1.76, 0.063, 0.063], [0.091, 0.925, -0.256, 2.95, 0.063, 0.063], [0.157, 0.925, -0.158, 1.38, 0.063, 0.063], [0.059, 0.925, -0.091, -0.19, 0.063, 0.063]],
};

/** Mark the corners of a building's windows: in `color`, where in the window each is (0 to 1 across and up) and a number that's the
    window's own; and -1 in the second of `foot`, which nothing else is. Returns how many corners it found. */
export function glaze(name: string, pos: { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }, nor: { getX(i: number): number; getZ(i: number): number }, color: Float32Array, foot: Float32Array): number {
  let found = 0;
  PANES[name]?.forEach(([x, y, z, way, w, h], n) => {
    const [s, c] = [Math.sin(way), Math.cos(way)];
    for (let i = 0; i < pos.count; i++) {
      const [dx, dy, dz] = [pos.getX(i) - x, pos.getY(i) - y, pos.getZ(i) - z];
      if (Math.abs(dy) > h + 0.003 || Math.abs(dx * s + dz * c) > 0.004 || nor.getX(i) * s + nor.getZ(i) * c < 0.96) continue;
      const across = dx * c - dz * s;
      if (Math.abs(across) > w + 0.003) continue;
      color.set([0.5 + across / (2 * w), 0.5 + dy / (2 * h), (n * 0.618 + name.length * 0.37) % 1], i * 3);
      foot[i * 2 + 1] = -1;
      found++;
    }
  });
  return found;
}

interface Shader {
  uniforms: Record<string, { value: unknown }>;
  vertexShader: string;
  fragmentShader: string;
}
/** `uLit`: what share of the windows have somebody in. */
export function lampLight(shader: Shader, lit: { value: number }) {
  shader.uniforms.uLit = lit;
  shader.uniforms.uBreeze = BREEZE;
  shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
// (A window's corners say where in it they are, and not what colour. No two buildings have the same ones lit.)
if (aFoot.y < -0.5) {
  vColor.rgb = color.rgb;
  #ifdef USE_INSTANCING
  vColor.b += fract(sin(instanceMatrix[3].x * 12.9898 + instanceMatrix[3].z * 78.233) * 437.5453);
  #endif
}`);
  // (A wall the sun only just catches: the soft edge of a shadow's drawn out so far along it that all there is to see is the
  // grain it's made of. It has an even half light, and no shadows.)
  shader.vertexShader = 'varying float vSquare;\n' + shader.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
vSquare = smoothstep(0.24, 0.42, -dot(shadowWorldNormal, normalize(vec3(directionalShadowMatrix[0][0].z, directionalShadowMatrix[0][1].z, directionalShadowMatrix[0][2].z))));
#endif`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
varying float vSquare;
#define getShadow( map, size, strength, bias, radius, at ) mix( 0.5, getShadow( map, size, strength, bias, radius, at ), vSquare )`);
  shader.fragmentShader = 'uniform float uLit, uBreeze;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `if (vFoot.y < -0.5) {
  float own = fract(vColor.z * 7.31);
  vec3 to = normalize(vViewPosition);
  vec3 out3 = normalize(vNormal);
  vec3 over = normalize(cross(viewMatrix[1].xyz, out3));
  float on = fract(vColor.z) < uLit ? 1.0 : 0.0;
  // (Where the lamp is, seen through the frame: it's further in than the window.)
  vec2 in2 = vColor.xy - vec2(dot(to, over), dot(to, viewMatrix[1].xyz)) / max(dot(to, out3), 0.25) * 0.3;
  vec2 from = (in2 - vec2(0.35 + 0.3 * own, 0.42)) * vec2(1.0, 0.8);
  float near = exp(-dot(from, from) * 5.0);
  float waver = 0.94 + 0.06 * sin(uBreeze * (2.0 + 3.0 * own) + own * 40.0) * sin(uBreeze * 1.3 + own * 17.0);
  vec3 lamp = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.72, 0.3), near);
  float slant = pow(1.0 - clamp(dot(to, out3), 0.0, 1.0), 3.0);
  // (Nobody in: dark glass, with some of the sky on it.)
  vec3 glass = vec3(0.035, 0.05, 0.09) + uRim * (0.25 + slant);
  outgoingLight = mix(glass, lamp * (0.8 + 0.8 * near) * (0.85 + 0.3 * own) * waver, on);
}
#include <opaque_fragment>`);
}
