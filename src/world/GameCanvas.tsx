/* The 3D view: an expo-gl surface that three.js draws into, with a frame loop driven by requestAnimationFrame. */
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../ui/theme';
import { createRenderer } from './renderer';
import type { WorldRuntime } from './runtime';
import { Look, WorldScene } from './scene';

function GameCanvasInner({ runtime, look }: { runtime: WorldRuntime; look: Look }) {
  const raf = useRef<number | null>(null);
  const sceneRef = useRef<WorldScene | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      sceneRef.current?.dispose();
    },
    [],
  );

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    try {
      const renderer = createRenderer(gl);
      const ws = new WorldScene(runtime.sim, look, gl.drawingBufferWidth, gl.drawingBufferHeight);
      sceneRef.current = ws;
      let w = gl.drawingBufferWidth;
      let h = gl.drawingBufferHeight;
      let last = Date.now();
      // Automated browser tests can reach the running game.
      const hook = globalThis as { __LEGENDSTALE_TEST__?: boolean; __runtime?: WorldRuntime };
      if (hook.__LEGENDSTALE_TEST__) hook.__runtime = runtime;
      const frame = () => {
        try {
          const now = Date.now();
          const dt = Math.min(0.1, (now - last) / 1000); // a long stall shouldn't teleport anyone
          last = now;
          runtime.frame(dt);
          if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h) {
            w = gl.drawingBufferWidth;
            h = gl.drawingBufferHeight;
            renderer.setSize(w, h, false);
            ws.resize(w, h);
          }
          ws.update(runtime.sim, runtime.input, runtime.aim, runtime.paused ? 0 : dt);
          ws.render(renderer);
          gl.endFrameEXP();
          raf.current = requestAnimationFrame(frame);
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
        }
      };
      raf.current = requestAnimationFrame(frame);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} msaaSamples={0} />
      {error && (
        <View style={styles.error} pointerEvents="none">
          <Text style={styles.errorTitle}>The 3D world couldn’t start</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  error: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  errorTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 8 },
  errorText: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});

/** Never re-renders from its parent: the runtime drives every frame. (Give it a new `key` for a new world.) */
export const GameCanvas = memo(GameCanvasInner, () => true);
