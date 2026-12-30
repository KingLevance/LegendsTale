/** How wide a letter of a title comes out, as a share of its size (a shade over: some words are all broad ones). */
const LETTER = 0.61;
/** The size to write a name at for its longest word to fit across `width` in one piece: `size`, or as much less as it takes.
    (Left to itself, a word that's too long is broken wherever it runs out of room: "Thundercla-p".) */
export function wholeSize(name: string, size: number, width: number): number {
  const longest = Math.max(1, ...name.split(/[\s-]+/).map((w) => w.length));
  return width > 0 ? Math.min(size, Math.max(10, Math.floor((width / (longest * LETTER)) * 4) / 4)) : size;
}

/** ...and for all of it to fit on one line of `width`. (By what's in it: a figure's twice as broad as a comma.) */
export function lineSize(text: string, size: number, width: number): number {
  const wide = [...text].reduce((n, c) => n + (/[.,'’ :]/.test(c) ? 0.34 : /[0-9A-Z%+−]/.test(c) ? 0.66 : 0.58), 0);
  return width > 0 ? Math.min(size, Math.max(9, Math.floor((width / wide) * 4) / 4)) : size;
}
