/* Keyboard and mouse on the web: WASD to move, hold the mouse (or J) to fire the staff while dragging to look, 1/2/3
   (or Q/E/R) for spells, Shift to blink, Space to jump, F to talk, arrow keys to look, wheel to zoom. Returns a
   function that removes the listeners. */
import { Platform } from 'react-native';
import { clampCamera, Input } from './input';

const SPELL_KEYS: Record<string, 0 | 1 | 2> = { Digit1: 0, Digit2: 1, Digit3: 2, KeyQ: 0, KeyE: 1, KeyR: 2 };

export function attachKeyboard(input: Input): () => void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return () => {};
  const held = new Set<string>();
  const apply = () => {
    input.moveX = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    input.moveY = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
    input.cast = held.has('KeyJ') || held.has('Mouse');
  };
  const typing = (e: Event) => (e.target as HTMLElement | null)?.tagName === 'INPUT';
  const down = (e: KeyboardEvent) => {
    if (typing(e)) return;
    held.add(e.code);
    if (e.code === 'Space') input.jump = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.blink = true;
    if (e.code === 'KeyF') input.interact = true;
    if (e.code in SPELL_KEYS && !e.repeat) input.spells[SPELL_KEYS[e.code]] = true;
    apply();
  };
  const up = (e: KeyboardEvent) => {
    held.delete(e.code);
    apply();
  };
  // Arrow keys turn the camera smoothly.
  const turning = setInterval(() => {
    input.camYaw += ((held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0)) * 0.04;
    input.camPitch += ((held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0)) * 0.02;
    clampCamera(input);
  }, 16);
  let dragging = false;
  const mdown = (e: MouseEvent) => {
    // Clicks on buttons and panels are theirs, not the world's.
    if ((e.target as HTMLElement | null)?.closest?.('[role="button"],input,[data-panel]')) return;
    dragging = true;
    if (e.button === 0) held.add('Mouse');
    apply();
  };
  const mmove = (e: MouseEvent) => {
    if (!dragging) return;
    input.camYaw -= e.movementX * 0.006;
    input.camPitch += e.movementY * 0.004;
    clampCamera(input);
  };
  const mup = () => {
    dragging = false;
    held.delete('Mouse');
    apply();
  };
  const wheel = (e: WheelEvent) => {
    if ((e.target as HTMLElement | null)?.closest?.('[data-panel]')) return;
    input.camDistance += e.deltaY * 0.01;
    clampCamera(input);
  };
  const blur = () => {
    held.clear();
    dragging = false;
    apply();
  };
  const menu = (e: Event) => e.preventDefault();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('mousedown', mdown);
  window.addEventListener('mousemove', mmove);
  window.addEventListener('mouseup', mup);
  window.addEventListener('wheel', wheel, { passive: true });
  window.addEventListener('blur', blur);
  window.addEventListener('contextmenu', menu);
  return () => {
    clearInterval(turning);
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('mousedown', mdown);
    window.removeEventListener('mousemove', mmove);
    window.removeEventListener('mouseup', mup);
    window.removeEventListener('wheel', wheel);
    window.removeEventListener('blur', blur);
    window.removeEventListener('contextmenu', menu);
  };
}
