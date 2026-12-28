/* When the blows of a boss's great spell land, by its script's own clock, and when the last of it does: so you can be seen to move
   just before each of them (see foecut.ts). Worked out by playing them through: `BEATS=1 npx jest slipstream` writes this again. */
export const SLIPS: Record<string, { hits: number[]; fin: number }> = {
  sunfall: { hits: [1.66, 1.83, 1.98, 2.21], fin: 2.21 },
  tidewyrm: { hits: [5.76, 7.3, 7.69, 8.08, 8.45, 8.84, 9.23, 10.36, 10.96], fin: 10.96 },
  thunderfang: { hits: [0.51, 1.81, 1.87, 1.92, 1.96, 2.02, 2.07, 2.11, 2.16, 2.22, 2.26, 2.31, 2.37, 2.4, 2.46, 3.03, 3.15, 3.3, 3.45, 3.58, 3.7, 3.81, 3.96, 4.11, 4.22, 4.31, 6.97, 8.86, 10.41], fin: 10.41 },
  hundredpalms: { hits: [1.76, 2.42, 2.79, 3.43, 3.83, 4.13, 4.44, 4.6, 4.75, 4.88, 5.08, 5.15, 5.23, 5.32, 5.5, 5.61, 7.88, 7.94, 7.98, 8.01, 8.07, 8.1, 8.16, 8.2, 8.23, 8.29, 8.32, 8.38, 8.42, 8.45, 8.51, 8.54, 9.2, 10.65], fin: 10.65 },
  gravemoon: { hits: [1.33, 13.51, 15.21, 17.87], fin: 17.87 },
  stillwind: { hits: [6.31, 6.66, 8.21], fin: 8.21 },
  blackpyre: { hits: [3.76, 5, 7.21, 7.3, 7.55, 7.8, 8.05, 8.32, 9.97], fin: 9.97 },
  heavenpiercer: { hits: [1.61, 6.07, 6.77], fin: 6.77 },
};
