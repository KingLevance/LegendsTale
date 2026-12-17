/* The 3D view: an expo-gl surface that three.js draws into, with a frame loop driven by requestAnimationFrame. */
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../ui/theme';
import { CHARACTER_MODELS } from './characters';
import { preloadModels } from './models';
import { createRenderer } from './renderer';
import type { WorldRuntime } from './runtime';
import { Look, WorldScene } from './scene';

/** `backdrop`: a world shown behind a menu, so no "Summoning…" while it loads, and tests aren't handed it; `shift` slides
    the picture sideways to make room for the menu; `onReady` is called once the first frame is drawn. */
function GameCanvasInner({ runtime, look, backdrop = false, shift = 0, onReady }: { runtime: WorldRuntime; look: Look; backdrop?: boolean; shift?: number; onReady?: () => void }) {
  const raf = useRef<number | null>(null);
  const sceneRef = useRef<WorldScene | null>(null);
  const alive = useRef(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      sceneRef.current?.dispose();
    };
  }, []);

  const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
    // The characters load first (quickly after the first time); if they take too long, the simple figures stand in.
    await Promise.race([preloadModels(CHARACTER_MODELS), new Promise((r) => setTimeout(r, 20000))]);
    if (!alive.current) return;
    setLoading(false);
    try {
      const renderer = createRenderer(gl);
      const ws = new WorldScene(runtime.sim, runtime.look ?? look, gl.drawingBufferWidth, gl.drawingBufferHeight);
      sceneRef.current = ws;
      let lookVersion = runtime.lookVersion;
      let shifted = runtime.shift ?? shift;
      if (shifted) ws.setShift(shifted);
      let w = gl.drawingBufferWidth;
      let h = gl.drawingBufferHeight;
      const project = (x: number, y: number, z: number) => ws.project(x, y, z);
      runtime.setProjector(project, w / h);
      let last = Date.now();
      // Automated browser tests can reach the running game.
      const hook = globalThis as { __LEGENDSTALE_TEST__?: boolean; __runtime?: WorldRuntime; __backdrop?: WorldRuntime; __scene?: WorldScene };
      if (hook.__LEGENDSTALE_TEST__) {
        if (backdrop) hook.__backdrop = runtime;
        else {
          hook.__runtime = runtime;
          hook.__scene = ws;
        }
      }
      let first = true;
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
            runtime.setProjector(project, w / h);
          }
          // A new look for the hero, or a new framing (the wardrobe), as the runtime asks.
          if (runtime.lookVersion !== lookVersion) {
            lookVersion = runtime.lookVersion;
            if (runtime.look) ws.setLook(runtime.look);
          }
          const want = runtime.shift ?? shift;
          if (want !== shifted) {
            shifted = want;
            ws.setShift(want);
          }
          ws.update(runtime.sim, runtime.input, runtime.aim, runtime.paused && !runtime.posing ? 0 : dt);
          ws.render(renderer);
          gl.endFrameEXP();
          if (first) {
            first = false;
            onReady?.();
          }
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
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} msaaSamples={4} />
      {loading && !error && !backdrop && (
        <View style={styles.error} pointerEvents="none">
          <Text style={styles.errorTitle}>Summoning…</Text>
        </View>
      )}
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
