// Genesis's golden rain: where and when each of it lands, for the script (spellcuts7.ts) and the picture (props11.ts) alike.

const chance = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** How many meteors there are in a rain, how long each is falling, and where the `i`th lands (of a field 1 across from
    its middle) and when (0..1 of the rain). */
export const RAIN = 190;
export const FALLS = 0.75;
export const meteorAt = (i: number) => {
  const a = chance(i, 1) * Math.PI * 2;
  const r = Math.sqrt(chance(i, 2));
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, when: (i + 0.5) / RAIN };
};
