/* What every screen's made of (the colours and faces are in theme.ts, the pictures in assets/ui: scripts/make-ui.cjs).
   Over the world, while it's moving: night enamel, small (`Plate`, `Bar`, `Pill`, `Say`). Once it's stopped for you to read:
   a book bound in leather (`Book`, with its `Tabs` and `Card`s) or a sheet of parchment (`Sheet`, `Speech`, `Letter`).
   Whatever can be pressed is a `Button`, or a `Press` of its own with a dark line round it. */
import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, type ImageSourcePropType, type ImageStyle, Platform, type StyleProp, StyleSheet, Text, type TextStyle, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lineSize, wholeSize } from './whole';
import { usePadKind } from '../pad/usePad';
import { Icon } from './Icon';
import { PadMark } from './PadMark';
import { Press, useTurn } from './Press';
import { colors, deep, deeper, fonts, GOLD, grad, INK, paper, radius, shade, spacing, type } from './theme';

const NATIVE = Platform.OS !== 'web';

const ART = {
  logo: require('../../assets/ui/logo.png'),
  paper: require('../../assets/ui/paper.jpg'),
  leather: require('../../assets/ui/leather.jpg'),
  night: require('../../assets/ui/night.jpg'),
  corner: require('../../assets/ui/corner.png'),
  gate: require('../../assets/ui/gate.png'),
  rays: require('../../assets/ui/rays.png'),
  coin: require('../../assets/ui/coin.png'),
  fame: require('../../assets/ui/fame.png'),
  gem: require('../../assets/ui/gem.png'),
  heart: require('../../assets/ui/heart.png'),
  level: require('../../assets/ui/level.png'),
  spark: require('../../assets/ui/spark.png'),
  next: require('../../assets/ui/next.png'),
  seal_S: require('../../assets/ui/seal_S.png'),
  seal_A: require('../../assets/ui/seal_A.png'),
  seal_B: require('../../assets/ui/seal_B.png'),
  seal_C: require('../../assets/ui/seal_C.png'),
  seal_D: require('../../assets/ui/seal_D.png'),
  ribbon_ruby: require('../../assets/ui/ribbon_ruby.png'),
  ribbon_royal: require('../../assets/ui/ribbon_royal.png'),
  ribbon_slate: require('../../assets/ui/ribbon_slate.png'),
  ribbon_leaf: require('../../assets/ui/ribbon_leaf.png'),
  ribbon_sky: require('../../assets/ui/ribbon_sky.png'),
} satisfies Record<string, ImageSourcePropType>;

/** One of the pictures. */
export const Art = ({ of, w, h = w, style }: { of: keyof typeof ART; w: number; h?: number; style?: StyleProp<ImageStyle> }) => <Image source={ART[of]} style={[{ width: w, height: h }, style]} accessible={false} />;
/** ...or one stretched over the whole of what it's in. (In a frame of its own, held by its edges: on a phone a picture told
    to be '100%' of a padded box is only as big as what's inside the padding. A browser gives it the lot, so it looks right
    there either way.) */
export const Backing = ({ of }: { of: 'paper' | 'leather' | 'night' }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <Image source={ART[of]} resizeMode={of === 'night' ? 'cover' : 'stretch'} style={styles.whole} accessible={false} />
  </View>
);

/** Comes in: up a little and into place (or, `drop`, stamped down from above it). Nothing's drawn by JavaScript after it
    starts. */
export function Enter({ children, delay = 0, drop = false, from = 14, style }: { children: React.ReactNode; delay?: number; drop?: boolean; from?: number; style?: StyleProp<ViewStyle> }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const go = Animated.timing(k, { toValue: 1, duration: drop ? 300 : 260, delay, easing: drop ? Easing.out(Easing.back(2)) : Easing.out(Easing.back(1.3)), useNativeDriver: NATIVE });
    go.start();
    return () => go.stop();
  }, [k, delay, drop]);
  const [moves] = useState(() => ({ opacity: k.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: drop ? [{ scale: k.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }, { rotate: k.interpolate({ inputRange: [0, 1], outputRange: ['-24deg', '-6deg'] }) }] : [{ translateY: k.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }, { scale: k.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }));
  return <Animated.View style={[style, moves]}>{children}</Animated.View>;
}

const counted = (n: number) => Math.round(n).toLocaleString('en-US');
/** A number that runs up to what it is. (Redrawn by itself, for under a second: for a screen that's come up to be looked at.) */
export function CountUp({ to, delay = 0, before = '', style }: { to: number; delay?: number; before?: string; style?: StyleProp<TextStyle> }) {
  const [k, setK] = useState(0);
  useEffect(() => {
    const from = Date.now() + delay;
    const t = setInterval(() => {
      const n = Math.max(0, Math.min(1, (Date.now() - from) / 850));
      setK(1 - (1 - n) ** 3);
      if (n === 1) clearInterval(t);
    }, 40);
    return () => clearInterval(t);
  }, [delay]);
  return (
    <Text style={[{ fontVariant: ['tabular-nums'] }, style]} accessibilityLabel={before + counted(to)}>
      {before}
      {counted(to * k)}
    </Text>
  );
}

/** Light turning slowly behind something worth it. */
export function Rays({ size, color = '#ffd76a', style }: { size: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(k, { toValue: 1, duration: 36000, easing: Easing.linear, useNativeDriver: NATIVE }));
    loop.start();
    return () => loop.stop();
  }, [k]);
  return (
    <Animated.View pointerEvents="none" style={[{ width: size, height: size }, style, { transform: [{ rotate: k.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
      <Image source={ART.rays} style={{ width: size, height: size, tintColor: color }} accessible={false} />
    </Animated.View>
  );
}

/** Words with a dark line all round them, for a title with the world behind it. (It's drawn nine times over: for a few words
    that hardly ever change, not for a number that counts.) */
export const Outlined = memo(function Outlined({ children, style, ink = INK, line = 2, lines = 1 }: { children: string; style?: StyleProp<TextStyle>; ink?: string; line?: number; lines?: number }) {
  const fit = { numberOfLines: lines, adjustsFontSizeToFit: lines === 1, minimumFontScale: 0.6 };
  return (
    <View accessible accessibilityLabel={children} style={{ paddingHorizontal: line, paddingBottom: line + 1, paddingTop: line, maxWidth: '100%' }}>
      {[[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1.4], [0, 1.6], [1, 1.4]].map(([x, y], i) => (
        <Text key={i} {...fit} aria-hidden style={[styles.big, style, { position: 'absolute', left: line + x * line, right: line - x * line, top: line + y * line, color: ink }]}>
          {children}
        </Text>
      ))}
      <Text {...fit} style={[styles.big, style]}>{children}</Text>
    </View>
  );
});

// ---------------------------------------------------------------------------------------------------------------------
// Over the world.

/** A plate of night enamel with a gold rim. (`tint`: another colour of enamel.) */
export function Plate({ children, style, inner, tint }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle>; tint?: string }) {
  return (
    <View style={[styles.plate, GOLD, style]}>
      <View style={[styles.plateIn, tint ? grad(deep(tint), deep(tint), deeper(tint)) : NIGHT, inner]}>
        <View pointerEvents="none" style={styles.shine} />
        {children}
      </View>
    </View>
  );
}
const NIGHT = grad('#2a1f6e', '#43349e', '#2a1f6e 55%', '#1e1552');

/** Something small to be told while there's a fight on. */
export const Pill = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[styles.pill, style]}>{children}</View>;

const FILLS = {
  hp: grad('#f0304a', '#ff8f8a', '#ff4d5e 48%', '#d8142f 52%', '#b00a24'),
  mana: grad('#2f86f0', '#8fd2ff', '#3f9bff 48%', '#1c6fe0 52%', '#1450b8'),
  surge: grad('#9a5cff', '#d9b8ff', '#a86bff 48%', '#8440ee 52%', '#6426c8'),
  ready: grad('#ffc02a', '#fff6b8', '#ffd84a 48%', '#ffb31a 52%', '#e88a00'),
  gold: grad('#dc860e', '#ffce5a', '#ea9a1c 48%', '#d27c0a 52%', '#a85a06'),
  xp: grad('#28b8f0', '#a8f2ff', '#4fd2ff 48%', '#1ea4e8 52%', '#0f78c0'),
};
/** How much of something there is. It eases to where it's going, and `lag` leaves what's just been lost showing pale for a
    moment. (Drawn by the phone's own thread: only a change starts it off.) `color`: any other than those there are. */
export const Bar = memo(function Bar({ value, max, of, color, height = 12, label, lag = false, flip = false }: { value: number; max: number; of?: keyof typeof FILLS; color?: string; height?: number; label?: string; lag?: boolean; flip?: boolean }) {
  const k = Math.max(0, Math.min(1, value / (max || 1)));
  const [wide, setWide] = useState(0);
  const [at] = useState(() => new Animated.Value(k));
  const [was] = useState(() => new Animated.Value(k));
  const last = useRef(k);
  useEffect(() => {
    const step = k - last.current;
    last.current = k;
    if (!step) return;
    if (Math.abs(step) < 0.025) at.setValue(k);
    else Animated.timing(at, { toValue: k, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
    if (!lag) return;
    if (step > 0) was.setValue(k);
    else Animated.timing(was, { toValue: k, duration: 420, delay: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }).start();
  }, [k, at, was, lag]);
  const slide = (v: Animated.Value, back = 0) => ({ transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-wide - back, -back] }) }] });
  // (Both round at the end, and the pale one a hair behind: or its corners stick out past the other's.)
  const end = { borderTopRightRadius: height / 2, borderBottomRightRadius: height / 2 };
  // (As big as goes in, to the end of it: some of the special moves have long names.)
  const size = Math.min(12, height - 4.5) * Math.min(1, label && wide ? (wide - 12) / (label.length * Math.min(12, height - 4.5) * 0.59) : 1);
  return (
    <View style={[styles.bar, { height, borderRadius: height / 2 }, flip && styles.flip]}>
      <View style={[styles.track, { borderRadius: height / 2 }]} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
        {wide > 0 && lag && <Animated.View style={[styles.fill, styles.lost, end, slide(was, 1)]} />}
        {wide > 0 && <Animated.View style={[styles.fill, end, of ? FILLS[of] : { backgroundColor: color }, slide(at)]}>{!of && <View style={styles.gloss} />}</Animated.View>}
        {label ? (
          <Text numberOfLines={1} style={[styles.barText, of === 'ready' && styles.barDark, { fontSize: size, lineHeight: height - 4 }]}>
            {label}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

/** A name on its own colour: whoever's talking. */
export const NamePlate = ({ name, color, style }: { name: string; color: string; style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.nameplate, GOLD, style]}>
    <View style={[styles.nameplateIn, grad(deep(color), deep(color), deeper(color))]}>
      <Text style={styles.nameplateText} numberOfLines={1}>
        {name}
      </Text>
    </View>
  </View>
);

/** What somebody says while there's a fight on. */
export function Say({ who, color, children, onPress, label, style }: { who?: string | null; color: string; children: string; onPress?: () => void; label: string; style?: StyleProp<ViewStyle> }) {
  const said = (
    <>
      <View style={[styles.sayIn, !!who && { paddingTop: 11 }]}>
        <Text style={styles.sayText}>{children}</Text>
      </View>
      {who ? <NamePlate name={who} color={color} style={styles.sayWho} /> : null}
    </>
  );
  // (With nothing to press, your thumbs go straight through it.)
  if (!onPress)
    return (
      <View pointerEvents="none" style={[styles.say, style]} accessible accessibilityLabel={label} accessibilityLiveRegion="polite">
        {said}
      </View>
    );
  return (
    <Press onPress={onPress} style={[styles.say, style]} accessibilityRole="button" accessibilityLabel={label}>
      {said}
    </Press>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Pressed.

const FACES = {
  primary: { face: grad('#ffc02a', '#ffe886', '#ffd046 48%', '#ffb31c 52%', '#ffa512'), lip: '#b8620a', text: '#4a2200' },
  plain: { face: grad('#6a55d8', '#8f7cf4', '#7763e6 48%', '#6450d2 52%', '#5a46c4'), lip: '#33237e', text: '#ffffff' },
  on: { face: grad('#2fb84c', '#7be886', '#46cc5c 48%', '#2fb549 52%', '#27a340'), lip: '#0d5a22', text: '#ffffff' },
  danger: { face: grad('#e8343c', '#ff8a7c', '#f5505a 48%', '#e03038 52%', '#cc2430'), lip: '#6e0a18', text: '#ffffff' },
};
export type ButtonKind = keyof typeof FACES;
/** The button. It stands up off the page, and goes down under the thumb. (`size`: how tall, near enough: its reach is always
    44 or more.) */
export function Button({ label, says = label, onPress, kind = 'plain', disabled, size = 34, first, back, wide, icon }: { label: string; says?: string; onPress?: () => void; kind?: ButtonKind; disabled?: boolean; size?: number; first?: boolean; back?: boolean; wide?: boolean; icon?: string }) {
  const f = FACES[kind];
  const dead = disabled || !onPress;
  const text = Math.max(13.5, size * 0.42);
  return (
    <Press first={first} back={back} onPress={dead ? undefined : onPress} hitSlop={Math.max(3, (44 - size) / 2)} ring={12} style={[styles.btn, wide && { alignSelf: 'stretch' }, disabled && styles.btnOff]} accessibilityRole="button" accessibilityLabel={says} accessibilityState={{ disabled: !!disabled }}>
      {({ pressed }: { pressed: boolean }) => (
        <View style={[styles.btnLip, { backgroundColor: f.lip }]}>
          <View style={[styles.btnFace, f.face, { minHeight: size - 7, paddingHorizontal: size * 0.4 }, pressed && styles.btnDown]}>
            {icon ? <Icon name={icon} size={size * 0.62} /> : null}
            <Text style={[styles.btnText, { color: f.text, fontSize: text, lineHeight: text * 1.25 }, kind !== 'primary' && styles.btnShade]}>{label}</Text>
          </View>
        </View>
      )}
    </Press>
  );
}

/** Out of here. */
export const Shut = ({ onPress }: { onPress: () => void }) => (
  <Press onPress={onPress} hitSlop={6} ring={20} style={styles.shut} accessibilityRole="button" accessibilityLabel="Close">
    {({ pressed }: { pressed: boolean }) => (
      <View style={[styles.shutIn, FACES.danger.face, pressed && { opacity: 0.8 }]}>
        <View style={[styles.cross, { transform: [{ rotate: '45deg' }] }]} />
        <View style={[styles.cross, { transform: [{ rotate: '-45deg' }] }]} />
      </View>
    )}
  </Press>
);

/** One of a handful of things to choose between, small: on, or not. */
export function Choice({ label, says = label, on, onPress, grow }: { label: string; says?: string; on: boolean; onPress: () => void; grow?: boolean }) {
  return (
    <Press onPress={onPress} hitSlop={7} style={[styles.choice, on && styles.choiceOn, grow && { flex: 1 }]} accessibilityRole="button" accessibilityLabel={says} accessibilityState={{ selected: on }}>
      <Text style={[styles.choiceText, on && { color: '#ffffff' }]} numberOfLines={1}>
        {label}
      </Text>
    </Press>
  );
}

/** The controller's button for turning these, while there's one in hand. */
export function TurnMark({ of }: { of: 'l1' | 'r1' | 'l2' | 'r2' }) {
  const kind = usePadKind();
  return kind && <PadMark of={of} kind={kind} />;
}

/** The pages of a book, standing up out of the top of it. (L1 and R1 go along them.) */
export function Tabs<T extends string | number>({ of, on, onPick }: { of: { id: T; label: string; says?: string; done?: boolean }[]; on: T; onPick: (id: T) => void }) {
  useTurn('pages', of.map((t) => t.id), on, onPick);
  return (
    <View style={styles.tabs}>
      <TurnMark of="l1" />
      {of.map((t) => (
        <Press key={t.id} first={t.id === on} onPress={() => onPick(t.id)} hitSlop={{ top: 8, bottom: 4 }} style={[styles.tab, of.length > 4 && styles.tabSome, of.length === 6 && styles.tabSix, of.length > 6 && styles.tabMany, t.done && styles.tabDone, t.id === on && styles.tabOn]} accessibilityRole="button" accessibilityLabel={t.says ?? t.label} accessibilityState={{ selected: t.id === on }}>
          <Text style={[styles.tabText, of.length === 6 && { fontSize: 13 }, t.id === on && { color: paper.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {t.label}
          </Text>
        </Press>
      ))}
      <TurnMark of="r1" />
    </View>
  );
}

/** ...or down the edge of it, with a badge on each: where a phone on its side has more room to spare. (For the Book's
    `side`. As tall as there's room for.) */
export function SideTabs<T extends string | number>({ of, on, onPick }: { of: { id: T; label: string; icon: string }[]; on: T; onPick: (id: T) => void }) {
  useTurn('pages', of.map((t) => t.id), on, onPick);
  // (With the controller's marks at either end there's no room on a phone for the badges too.)
  const pad = usePadKind();
  // (On a phone there are too many for the badge to stand over its name: it goes beside it.)
  const short = useWindowDimensions().height < 460;
  const tight = short && !!pad;
  return (
    <View style={[styles.sides, short && !tight && styles.sidesLong]}>
      <TurnMark of="l1" />
      {of.map((t) => (
        <Press key={t.id} first={t.id === on} onPress={() => onPick(t.id)} hitSlop={{ right: 8 }} style={[styles.side, short && !tight && styles.sideLong, t.id === on && styles.sideOn]} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{ selected: t.id === on }}>
          {!tight && <Icon name={t.icon} size={short ? 20 : 23} />}
          <Text allowFontScaling={false} style={[styles.sideText, t.id === on && { color: paper.text }]} numberOfLines={1}>{t.label}</Text>
        </Press>
      ))}
      <TurnMark of="r1" />
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Read.

const TURNS = [{ left: -5, top: -5 }, { right: -5, top: -5, transform: [{ rotate: '90deg' }] }, { right: -5, bottom: -5, transform: [{ rotate: '180deg' }] }, { left: -5, bottom: -5, transform: [{ rotate: '270deg' }] }];
/** A book lying open: its cover, a badge and a title at the head of it, and the page. (`head`: whatever else goes along the
    top; `tabs` stand on the page, and are enough of a head by themselves; `side` goes down the edge of it.) */
export function Book({ title, icon, subtitle, head, tabs, side, onClose, style, children }: { side?: React.ReactNode; title?: string; icon?: string; subtitle?: React.ReactNode; head?: React.ReactNode; tabs?: React.ReactNode; onClose?: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    <Enter style={[styles.book, GOLD, style]}>
      <View style={styles.cover}>
        <Backing of="leather" />
        {title ? (
          <View style={styles.head}>
            {icon ? <Icon name={icon} size={42} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.headTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {title}
              </Text>
              {subtitle ? <Text style={styles.headSub}>{subtitle}</Text> : null}
            </View>
            {head}
            {onClose && <Shut onPress={onClose} />}
          </View>
        ) : null}
        {tabs}
        <View style={styles.open}>
          <View style={styles.page}>
            <Backing of="paper" />
            {children}
          </View>
          {side}
        </View>
      </View>
      {TURNS.map((t, i) => (
        <Art key={i} of="corner" w={26} style={[styles.corner, t as ImageStyle]} />
      ))}
    </Enter>
  );
}
/** Everything behind a window, dimmed. (`data-panel` tells the web's mouse controls that clicks in here aren't for the world.) */
export function Scrim({ children, style, clear }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; clear?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.scrim, clear && { backgroundColor: 'transparent' }, { paddingTop: insets.top + 10, paddingBottom: Math.max(10, insets.bottom), paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }, style]} {...{ dataSet: { panel: '1' } }}>
      {children}
    </View>
  );
}

/** A sheet of parchment, with a gold edge. */
export function Sheet({ children, style, inner, plain }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle>; plain?: boolean }) {
  return (
    <View style={[styles.sheet, plain ? styles.sheetPlain : GOLD, style]}>
      <View style={[styles.sheetIn, inner]}>
        <Backing of="paper" />
        {children}
      </View>
    </View>
  );
}

/** A name, with none of its words broken in two (see whole.ts). */
export function Name({ children, size, lines, style }: { children: string; size: number; lines?: number; style?: StyleProp<TextStyle> }) {
  const [width, setWidth] = useState(0);
  const at = wholeSize(children, size, width);
  return (
    <Text onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={[style, { fontSize: at, lineHeight: Math.round(at * 1.22) }]} numberOfLines={lines}>
      {children}
    </Text>
  );
}

/** A few words or a number on one line, as big as there's room for and never cut short. (Not `adjustsFontSizeToFit`: a browser hasn't got it.) */
export function Fit({ children, size, style }: { children: string; size: number; style?: StyleProp<TextStyle> }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      <Text style={[style, { fontSize: lineSize(children, size, width) }]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

/** A title on a ribbon. */
export function Ribbon({ children, of = 'royal', size = 22, style }: { children: string; of?: 'ruby' | 'royal' | 'slate' | 'leaf' | 'sky'; size?: number; style?: StyleProp<ViewStyle> }) {
  const tall = Math.round(size * 1.6);
  const end = { w: (tall * 34) / 34.5, h: (tall * 44) / 34.5 };
  return (
    <View style={[styles.ribbon, style]}>
      <Art of={`ribbon_${of}`} w={end.w} h={end.h} style={{ marginRight: -1 }} />
      <View style={[styles.band, { height: tall }, BANDS[of]]}>
        <Text style={[styles.bandText, { fontSize: size, lineHeight: size * 1.25 }]} numberOfLines={1}>
          {children}
        </Text>
      </View>
      <Art of={`ribbon_${of}`} w={end.w} h={end.h} style={{ marginLeft: -1, transform: [{ scaleX: -1 }] }} />
    </View>
  );
}
export const BANDS = { ruby: grad('#e23a34', '#ff5a4a', '#c8161e'), royal: grad('#7040e4', '#8d5cff', '#5423c8'), slate: grad('#696e90', '#8388a8', '#4f5478'), leaf: grad('#30b454', '#4ed46a', '#149245'), sky: grad('#348ef0', '#4fb4ff', '#1a68dc') };

/** A line across the page, with a diamond in the middle of it. */
export const Rule = ({ style }: { style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.rule, style]}>
    <View style={styles.ruleLine} />
    <View style={styles.ruleGem} />
    <View style={styles.ruleLine} />
  </View>
);

/** How much of something, with its picture. */
export const Amount = ({ of, children, size = 20, style, text }: { of: 'coin' | 'fame' | 'gem' | 'heart'; children: React.ReactNode; size?: number; style?: StyleProp<ViewStyle>; text?: StyleProp<TextStyle> }) => (
  <View style={[styles.amount, style]}>
    <Art of={of} w={size} />
    <Text style={[styles.amountText, { fontSize: size * 0.78, lineHeight: size }, text]}>{children}</Text>
  </View>
);

/** Whatever's to be pressed to go on, bobbing. */
function Next({ children }: { children: string }) {
  const kind = usePadKind();
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(k, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }), Animated.timing(k, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE })]));
    loop.start();
    return () => loop.stop();
  }, [k]);
  return (
    <View style={styles.next}>
      <Text style={styles.nextText}>{children}</Text>
      {kind ? <PadMark of="cross" kind={kind} /> : null}
      <Animated.View style={{ transform: [{ translateY: k.interpolate({ inputRange: [0, 1], outputRange: [-1.5, 2.5] }) }] }}>
        <Art of="next" w={18} h={15} />
      </Animated.View>
    </View>
  );
}

/** Somebody talking to you, with the world stood still: their name, and what they say, at the foot of the screen. The whole
    screen's to press to go on. (`over`: what's shown above it; `more`: what a press does.) */
export function Speech({ who, color, text, more = 'Tap to go on', note, dim = 'rgba(12,6,34,0.28)', small, over, onPress, label }: { who: string; color: string; text: string; more?: string; note?: string | null; dim?: string; small?: boolean; over?: React.ReactNode; onPress: () => void; label?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Press onPress={onPress} ring={false} style={[styles.speech, { backgroundColor: dim, paddingBottom: Math.max(11, insets.bottom), paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }]} accessibilityRole="button" accessibilityLabel={label ?? `${who}: ${text} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      {over}
      <Enter key={who} style={styles.speechBox}>
        <Sheet inner={styles.speechIn}>
          <Text style={[styles.speechText, small && { fontSize: 14.5, lineHeight: 19 }]}>{text}</Text>
          {note ? <Text style={styles.speechNote}>{note}</Text> : null}
          <Next>{more}</Next>
        </Sheet>
        <NamePlate name={who} color={color} style={styles.speechWho} />
      </Enter>
    </Press>
  );
}

const styles = StyleSheet.create({
  whole: { width: '100%', height: '100%' },
  big: { fontFamily: fonts.title, color: colors.text, textAlign: 'center' },
  plate: { borderRadius: radius.md, borderWidth: 2, borderColor: INK, padding: 1.5 },
  plateIn: { borderRadius: radius.md - 3.5, borderWidth: 1, borderColor: INK, paddingHorizontal: spacing.sm, paddingVertical: 4, overflow: 'hidden' },
  shine: { position: 'absolute', left: 4, right: 4, top: 1, height: 1.5, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.35)' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(24,14,58,0.82)', borderWidth: 1.5, borderColor: 'rgba(255,207,74,0.75)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  bar: { backgroundColor: INK, padding: 2 },
  flip: { transform: [{ scaleX: -1 }] },
  track: { flex: 1, backgroundColor: '#43305c', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  lost: { backgroundColor: '#ffe9c0' },
  gloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.32)' },
  barText: { ...shade, position: 'absolute', left: 5, right: 5, top: 0, color: '#ffffff', textAlign: 'center', fontFamily: fonts.title, letterSpacing: 0.2, textShadowRadius: 2 },
  barDark: { color: '#4a2200', textShadowColor: 'rgba(255,250,210,0.8)', textShadowRadius: 1, textShadowOffset: { width: 0, height: 1 } },
  nameplate: { alignSelf: 'flex-start', borderRadius: 9, borderWidth: 2, borderColor: INK, padding: 1.5 },
  nameplateIn: { borderRadius: 5.5, borderWidth: 1, borderColor: INK, paddingHorizontal: 11, paddingVertical: 1 },
  nameplateText: { ...shade, fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: '#ffffff', textShadowRadius: 1 },
  // (Whoever's name it is sits up on the edge of it like a tab, clear of the words. Clear of the special move's button, at
  // the right.)
  say: { alignSelf: 'stretch', borderRadius: radius.md, marginTop: 19, marginRight: 26 },
  sayIn: { backgroundColor: 'rgba(28,18,72,0.9)', borderWidth: 2, borderColor: colors.trim, borderRadius: radius.md, paddingHorizontal: 11, paddingVertical: 5 },
  sayText: { ...type.body, color: colors.text, fontSize: 13, lineHeight: 16.5 },
  sayWho: { position: 'absolute', left: 8, top: -19.5, transformOrigin: 'left top', transform: [{ scale: 0.82 }] },
  btn: { alignSelf: 'center', borderRadius: 12, backgroundColor: INK, padding: 2 },
  btnOff: { opacity: 0.45 },
  btnLip: { borderRadius: 10 },
  btnFace: { flexDirection: 'row', gap: 6, borderRadius: 10, marginBottom: 3, alignItems: 'center', justifyContent: 'center' },
  btnDown: { marginBottom: 0, marginTop: 3 },
  btnText: { fontFamily: fonts.title, textAlign: 'center' },
  btnShade: { textShadowColor: 'rgba(20,4,30,0.75)', textShadowRadius: 1, textShadowOffset: { width: 0, height: 1.5 } },
  shut: { width: 38, height: 38, borderRadius: 19, backgroundColor: INK, padding: 2 },
  shutIn: { flex: 1, borderRadius: 17, borderWidth: 2.5, borderColor: '#ffc02a', alignItems: 'center', justifyContent: 'center' },
  cross: { position: 'absolute', width: 17, height: 4.5, borderRadius: 2, backgroundColor: '#ffffff' },
  choice: { minHeight: 30, justifyContent: 'center', alignItems: 'center', backgroundColor: paper.card, borderColor: paper.line, borderWidth: 1.5, borderRadius: 9, paddingHorizontal: 10 },
  choiceOn: { backgroundColor: '#5b37c4', borderColor: INK, borderWidth: 2, paddingHorizontal: 9.5 },
  choiceText: { fontFamily: fonts.heavy, fontSize: 12.5, lineHeight: 17, color: paper.text },
  tabs: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, paddingHorizontal: 10, marginBottom: -6, zIndex: 1 },
  tab: { flexShrink: 1, height: 34, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 13, backgroundColor: '#5a47bc', borderWidth: 2, borderBottomWidth: 0, borderColor: INK, borderTopLeftRadius: 11, borderTopRightRadius: 11 },
  tabSome: { paddingHorizontal: 7, minWidth: 58 },
  tabSix: { paddingHorizontal: 5, minWidth: 0 },
  tabMany: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
  tabDone: { backgroundColor: '#1f8a3c' },
  tabOn: { height: 38, backgroundColor: '#f1dfb4' },
  tabText: { fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: colors.text },
  sides: { width: 63, marginLeft: -2, marginRight: -4, gap: 4, alignItems: 'center', paddingVertical: 4, zIndex: 1 },
  side: { flex: 1, maxHeight: 54, alignSelf: 'stretch', marginRight: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5a47bc', borderWidth: 2, borderLeftWidth: 0, borderColor: INK, borderTopRightRadius: 11, borderBottomRightRadius: 11 },
  sidesLong: { width: 91 },
  sideLong: { flexDirection: 'row', justifyContent: 'flex-start', gap: 3, paddingLeft: 4 },
  sideOn: { backgroundColor: '#f1dfb4', marginRight: 0 },
  sideText: { fontFamily: fonts.title, fontSize: 11.5, lineHeight: 14, color: colors.text },
  open: { flex: 1, flexDirection: 'row' },
  book: { borderRadius: radius.lg + 3, borderWidth: 2, borderColor: INK, padding: 3 },
  cover: { flex: 1, borderRadius: radius.lg - 2, borderWidth: 1.5, borderColor: INK, padding: 9, paddingTop: 7, gap: 6, overflow: 'hidden', backgroundColor: colors.surface },
  corner: { position: 'absolute' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 },
  headTitle: { ...type.title, ...shade, color: colors.trim },
  headSub: { ...type.small, color: colors.muted },
  page: { flex: 1, borderRadius: 11, borderWidth: 2, borderColor: INK, overflow: 'hidden', backgroundColor: paper.page },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,6,34,0.62)' },
  sheet: { borderRadius: radius.lg, borderWidth: 2, borderColor: INK, padding: 3 },
  sheetPlain: { padding: 0, backgroundColor: paper.line },
  sheetIn: { borderRadius: radius.lg - 5, borderWidth: 1.5, borderColor: INK, backgroundColor: paper.page, overflow: 'hidden', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 6 },
  ribbon: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'center' },
  band: { borderTopWidth: 3, borderBottomWidth: 3, borderColor: INK, justifyContent: 'center', paddingHorizontal: 4 },
  bandText: { ...shade, fontFamily: fonts.title, color: '#ffffff', letterSpacing: 1.2, textAlign: 'center' },
  rule: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 1 },
  ruleLine: { flex: 1, height: 1.5, backgroundColor: paper.line, opacity: 0.65 },
  ruleGem: { width: 7, height: 7, backgroundColor: paper.line, transform: [{ rotate: '45deg' }] },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  amountText: { ...shade, fontFamily: fonts.title, color: colors.gold },
  next: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, alignSelf: 'flex-end' },
  nextText: { ...type.small, color: paper.soft, fontSize: 12 },
  speech: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center', gap: 6 },
  speechBox: { width: '100%', maxWidth: 560, paddingTop: 22 },
  speechIn: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 3 },
  speechWho: { position: 'absolute', left: 18, top: 0 },
  speechText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21.5, color: paper.text },
  speechNote: { fontFamily: fonts.heavy, fontSize: 13.5, lineHeight: 18, color: paper.gold },
});

/** What's laid out on a page. */
export const page = StyleSheet.create({
  /** What scrolls. */
  roll: { gap: spacing.sm, padding: 10, paddingBottom: 14 },
  card: { backgroundColor: 'rgba(255,250,232,0.86)', borderColor: paper.edge, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 11, paddingVertical: 8 },
  cardOn: { backgroundColor: paper.cardOn, borderColor: '#e08a00', borderWidth: 2.5, paddingHorizontal: 10, paddingVertical: 7 },
  title: { ...type.title, color: paper.head },
  name: { ...type.name, color: paper.text },
  body: { ...type.body, color: paper.text },
  soft: { ...type.small, color: paper.soft },
  link: { ...type.small, color: paper.link },
  over: { ...type.over, color: paper.gold },
});
