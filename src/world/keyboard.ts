/* Keyboard and mouse on the web: WASD to move, drag or arrow keys to look, J or click to attack, Space to jump,
   Shift to dash, wheel to zoom. Returns a function that removes the listeners. */
import { Platform } from 'react-native';
import { clampCamera, Input } from './input';

export function attachKeyboard(input: Input): () => void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return () => {};
  const held = new Set<string>();
  let turning: ReturnType<typeof setInterval> | null = null;
  const apply = () => {
    input.moveX = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    input.moveY = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
    input.attack = held.has('KeyJ') || held.has('Mouse');
  };
  const down = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
    held.add(e.code);
    if (e.code === 'Space') input.jump = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.dash = true;
    apply();
  };
  const up = (e: KeyboardEvent) => {
    held.delete(e.code);
    apply();
  };
  // Arrow keys turn the camera smoothly.
  turning = setInterval(() => {
    input.camYaw += ((held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0)) * 0.04;
    input.camPitch += ((held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0)) * 0.02;
    clampCamera(input);
  }, 16);
  let dragging = false;
  let moved = 0;
  const mdown = (e: MouseEvent) => {
    if ((e.target as HTMLElement | null)?.closest?.('[role="button"],input')) return;
    dragging = true;
    moved = 0;
  };
  const mmove = (e: MouseEvent) => {
    if (!dragging) return;
    moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    input.camYaw -= e.movementX * 0.006;
    input.camPitch += e.movementY * 0.004;
    clampCamera(input);
  };
  const mup = () => {
    // A click (not a drag) is an attack.
    if (dragging && moved < 6) {
      held.add('Mouse');
      apply();
      setTimeout(() => {
        held.delete('Mouse');
        apply();
      }, 120);
    }
    dragging = false;
  };
  const wheel = (e: WheelEvent) => {
    input.camDistance += e.deltaY * 0.01;
    clampCamera(input);
  };
  const blur = () => {
    held.clear();
    apply();
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('mousedown', mdown);
  window.addEventListener('mousemove', mmove);
  window.addEventListener('mouseup', mup);
  window.addEventListener('wheel', wheel, { passive: true });
  window.addEventListener('blur', blur);
  return () => {
    if (turning) clearInterval(turning);
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('mousedown', mdown);
    window.removeEventListener('mousemove', mmove);
    window.removeEventListener('mouseup', mup);
    window.removeEventListener('wheel', wheel);
    window.removeEventListener('blur', blur);
  };
}
