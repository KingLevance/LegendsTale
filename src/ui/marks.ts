/* A short diary of things the app's interface just did (a panel went up, the controls were taken away, the phone
   buzzed, the 3D view was opened or resized). When the screen stands still, the stall log (GameCanvas) reads back what
   happened just before, so a freeze names its own cause. */
const marks: { at: number; what: string }[] = [];
const clock = (): number => (globalThis as { performance?: { now?: () => number } }).performance?.now?.() ?? Date.now();

export function mark(what: string) {
  marks.push({ at: clock(), what });
  if (marks.length > 40) marks.shift();
}

/** What was marked between two moments (on the same clock as performance.now), oldest first, without repeats. */
export function marksBetween(from: number, to: number): string[] {
  const out: string[] = [];
  for (const m of marks) if (m.at >= from && m.at <= to && !out.includes(m.what)) out.push(m.what);
  return out;
}
