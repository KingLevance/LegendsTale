/* Keyboard and mouse on the web: WASD to move, hold the mouse (or J) to fire the staff while dragging to look, hold the right button (or K) to wind up a heavy
   blow and let go to strike it, 1/2/3
   (or Q/E/R) for spells, G (or V) for your special move once it's charged, Shift to blink, Space to jump, F to talk, arrow keys to look, wheel to zoom. Click a foe (or
   press T or Tab) to lock on to it; X lets go. Returns a function that removes the listeners. */
import { Platform } from 'react-native';
import { clampCamera } from './input';
import type { WorldRuntime } from './runtime';

const SPELL_KEYS: Record<string, 0 | 1 | 2> = { Digit1: 0, Digit2: 1, Digit3: 2, KeyQ: 0, KeyE: 1, KeyR: 2 };

export function attachKeyboard(runtime: WorldRuntime): () => void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return () => {};
  const input = runtime.input;
  const held = new Set<string>();
  const apply = () => {
    input.moveX = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    input.moveY = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
    input.cast = held.has('KeyJ') || held.has('Mouse');
    input.heavy = held.has('KeyK') || held.has('Mouse2');
    input.spellHeld.fill(false);
    for (const k in SPELL_KEYS) if (held.has(k)) input.spellHeld[SPELL_KEYS[k]] = true;
  };
  const typing = (e: Event) => (e.target as HTMLElement | null)?.tagName === 'INPUT';
  const down = (e: KeyboardEvent) => {
    if (typing(e)) return;
    held.add(e.code);
    if (e.code === 'Space' && !e.repeat) input.jump = input.jumpHeld = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.blink = true;
    if (e.code === 'KeyF') input.interact = true;
    if ((e.code === 'KeyG' || e.code === 'KeyV') && !e.repeat) input.special = true;
    if ((e.code === 'KeyT' || e.code === 'Tab') && !e.repeat) {
      e.preventDefault();
      runtime.cycleLock();
    }
    if (e.code === 'KeyX') runtime.unlock();
    if (e.code in SPELL_KEYS && !e.repeat) input.spells[SPELL_KEYS[e.code]] = true;
    // Z and C turn the spell wheel back and on.
    if (e.code === 'KeyZ' && !e.repeat) input.spin -= 1;
    if (e.code === 'KeyC' && !e.repeat) input.spin += 1;
    apply();
  };
  const up = (e: KeyboardEvent) => {
    held.delete(e.code);
    if (e.code === 'Space') input.jumpHeld = false;
    apply();
  };
  // Arrow keys turn the camera smoothly.
  const turning = setInterval(() => {
    input.camYaw += ((held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0)) * 0.04;
    input.camPitch += ((held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0)) * 0.02;
    if (held.has('ArrowLeft') || held.has('ArrowRight')) input.lookAge = 0;
    clampCamera(input);
  }, 16);
  let dragging = false;
  // Where and when the mouse went down: a click that hardly moves is a pick.
  let press = { x: 0, y: 0, at: 0 };
  // Phones fake a mouse click after each tap; the touch controls have already dealt with the tap itself.
  let touched = 0;
  const touch = () => (touched = Date.now());
  const mdown = (e: MouseEvent) => {
    if (Date.now() - touched < 800) return;
    // Clicks on buttons and panels are theirs, not the world's.
    if ((e.target as HTMLElement | null)?.closest?.('[role="button"],input,[data-panel]')) return;
    dragging = true;
    press = { x: e.clientX, y: e.clientY, at: Date.now() };
    if (e.button === 0) held.add('Mouse');
    if (e.button === 2) held.add('Mouse2');
    apply();
  };
  const mmove = (e: MouseEvent) => {
    if (!dragging) return;
    input.camYaw -= e.movementX * 0.006;
    input.camPitch += e.movementY * 0.004;
    input.lookAge = 0;
    clampCamera(input);
  };
  const mup = (e: MouseEvent) => {
    // A click on a foe locks on to it; a click on nothing keeps the lock (the same click also fires the staff).
    if (dragging && Date.now() - press.at < 350 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8) runtime.tap(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
    dragging = false;
    held.delete('Mouse');
    held.delete('Mouse2');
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
  window.addEventListener('touchstart', touch, { passive: true });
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
    window.removeEventListener('touchstart', touch);
    window.removeEventListener('contextmenu', menu);
  };
}
