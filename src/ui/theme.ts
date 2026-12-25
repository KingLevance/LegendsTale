/* LegendsTale's look on the glass: a storybook, made by whoever made the badges. Night-blue enamel with a gold rim over the
   world, books bound in the same blue with parchment pages for whatever you stop to read, and a thick dark line round all of
   it. Everything's put together from the parts in kit.tsx: change a colour or a face here and it changes everywhere. */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** The line round everything. */
export const INK = '#1a0f12';

/** On the night (enamel, leather, or over the world itself). */
export const colors = {
  bg: '#130c38',
  surface: '#2b2070',
  surfaceAlt: '#3a2d8c',
  border: '#6654c4',
  trim: '#ffcf4a',
  text: '#fff9e8',
  muted: '#cdc4f2',
  accent: '#7fdcff',
  danger: '#ff6a5a',
  hp: '#ff4d5e',
  mana: '#3f9bff',
  xp: '#56d8ff',
  gold: '#ffd24a',
  good: '#6fee7d',
};

/** On parchment. */
export const paper = {
  page: '#f6e8c4',
  card: '#fff8e4',
  cardOn: '#ffeeb0',
  edge: '#c79c52',
  line: '#a8772c',
  text: '#3b2312',
  soft: '#6d4c2a',
  head: '#5b2494',
  link: '#1b5c9e',
  good: '#1d7a33',
  bad: '#b3231a',
  gold: '#96560a',
};

/** Sansita for what's announced (names, titles, numbers, buttons), Nunito for what's read. Each weight's a family of its own
    here, so never set a fontWeight or fontStyle beside one: there's nothing for it to pick from. */
export const fonts = { title: 'Sansita-Black', slant: 'Sansita-BlackItalic', body: 'Nunito-Bold', heavy: 'Nunito-Black' };

export const type = {
  title: { fontFamily: fonts.title, fontSize: 21, lineHeight: 25 },
  name: { fontFamily: fonts.title, fontSize: 15.5, lineHeight: 19 },
  body: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17.5 },
  small: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 15 },
  /** Little capitals over something. */
  over: { fontFamily: fonts.heavy, fontSize: 10.5, lineHeight: 14, letterSpacing: 1.3 },
} satisfies Record<string, TextStyle>;

/** For words with nothing behind them but the world. */
export const shade: TextStyle = { textShadowColor: 'rgba(12,4,16,0.95)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1.5 } };

/** Colour from top to bottom (each may say where it falls: '#fff 40%'). Plain `flat` where that can't be drawn. */
export const grad = (flat: string, ...stops: string[]) => ({ backgroundColor: flat, [Platform.OS === 'web' ? 'backgroundImage' : 'experimental_backgroundImage']: `linear-gradient(to bottom, ${stops.join(', ')})` }) as ViewStyle;

/** The badges' own gold. */
export const GOLD = grad('#ffc02a', '#fff0a0', '#ffc02a 45%', '#b8620a');

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 11, lg: 17 };

/** The same colour to another lightness, a little stronger: [hue, how much, how light], and back. */
const shades = new Map<string, string>();
function toned(hex: string, light: number, least: number): string {
  const key = `${hex}${light}`;
  const had = shades.get(key);
  if (had) return had;
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo;
  const h = !d ? 0.72 : ((hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) / 6;
  const s = !d ? 0.12 : Math.max(least, d / (1 - Math.abs(hi + lo - 1) || 1));
  // (Yellows and greens look lighter than they are.)
  const l = light * (h > 0.15 && h < 0.5 ? 0.86 : 1);
  const out = `hsl(${Math.round(h * 360)}, ${Math.round(Math.min(1, s) * 100)}%, ${Math.round(l * 100)}%)`;
  shades.set(key, out);
  return out;
}
/** A colour meant for the dark (an element's, a speaker's), as ink on parchment... */
export const onPaper = (hex: string) => toned(hex, 0.33, 0.6);
/** ...and as enamel, for pale words to go on. */
export const deep = (hex: string) => toned(hex, 0.4, 0.5);
export const deeper = (hex: string) => toned(hex, 0.28, 0.5);
