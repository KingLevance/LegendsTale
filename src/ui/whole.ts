/** How wide a letter of a title comes out, as a share of its size (a shade over: some words are all broad ones). */
const LETTER = 0.61;
/** The size to write a name at for its longest word to fit across `width` in one piece: `size`, or as much less as it takes.
    (Left to itself, a word that's too long is broken wherever it runs out of room: "Thundercla-p".) */
export function wholeSize(name: string, size: number, width: number): number {
  const longest = Math.max(1, ...name.split(/[\s-]+/).map((w) => w.length));
  return width > 0 ? Math.min(size, Math.max(10, Math.floor((width / (longest * LETTER)) * 4) / 4)) : size;
}
