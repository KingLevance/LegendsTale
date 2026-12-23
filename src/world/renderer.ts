/* Make a three.js renderer draw into an expo-gl context on phones and on the web. (Carried over from Godwars, where
   it is proven on iOS, Android and browsers.) */
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';
import { installLook } from './look';

export function createRenderer(gl: ExpoWebGLRenderingContext): THREE.WebGLRenderer {
  const w = gl.drawingBufferWidth;
  const h = gl.drawingBufferHeight;
  const realCanvas = (gl as unknown as { canvas?: HTMLCanvasElement }).canvas;
  const native = !(realCanvas && typeof realCanvas.addEventListener === 'function');
  const canvas = native
    ? ({ width: w, height: h, style: {}, clientHeight: h, addEventListener: () => {}, removeEventListener: () => {} } as unknown as HTMLCanvasElement)
    : realCanvas!;

  const g = globalThis as { WebGLRenderingContext?: unknown };
  if (native) {
    if (typeof (gl as unknown as { texStorage2D?: unknown }).texStorage2D !== 'function') {
      throw new Error('This device does not support WebGL 2 (OpenGL ES 3), which the 3D world needs.');
    }
    // expo-gl only implements the pixelStorei flags OpenGL ES knows; skip the rest so texture uploads don't flood the log.
    const pixelStorei = gl.pixelStorei.bind(gl) as (pname: number, param: number) => void;
    const supported = new Set<number>([gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_ALIGNMENT]);
    (gl as unknown as { pixelStorei: (pname: number, param: number) => void }).pixelStorei = (pname, param) => {
      if (supported.has(pname)) pixelStorei(pname, param);
    };
    // Nor does it know the last two things bufferSubData is told, which stretch of the array to send: it sends all of
    // it, every time (and none at all if that runs off the end). So it's handed the stretch itself.
    const bufferSubData = gl.bufferSubData.bind(gl) as (target: number, to: number, data: Float32Array) => void;
    (gl as unknown as { bufferSubData: (target: number, to: number, data: Float32Array, from?: number, n?: number) => void }).bufferSubData = (target, to, data, from, n) =>
      bufferSubData(target, to, n ? data.subarray(from, from! + n) : data);
  }

  // three.js rejects a context that is `instanceof WebGLRenderingContext`; expo-gl's WebGL 2 context inherits from it,
  // so hide the WebGL 1 constructor while the renderer is created.
  const saved = g.WebGLRenderingContext;
  if (native) g.WebGLRenderingContext = undefined;
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    // Neutral keeps the bright cartoon colours true where ACES would wash them out; and over it, our own grade (see
    // look.ts), if this three takes it.
    renderer.toneMapping = installLook() ? THREE.CustomToneMapping : THREE.NeutralToneMapping;
    // (Asking the graphics chip whether each shader compiled holds the game still until it answers: left to development.)
    renderer.debug.checkShaderErrors = typeof __DEV__ !== 'undefined' && __DEV__;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    return renderer;
  } finally {
    if (native) g.WebGLRenderingContext = saved;
  }
}
