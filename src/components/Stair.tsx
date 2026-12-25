/* What there is to be won on the King's Stair, as it's shown: on the guild board, between one step and the next, on the
   pay slip, and all hundred of them, ten at a time (see stairgifts.ts). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ROUNDS, STEPS } from '../engine/climb';
import { STAFFS } from '../engine/content';
import { forgedBy, giftAfter, giftAt, type GainId, type GiftKind, giftWords, isBig, nextAndBig, owedGifts, type PerkId, reached, type StairGift, TITLES, TOP, whoOn } from '../engine/stairgifts';
import type { Hero, OutfitId, SpellId, StaffId, WeaponKind } from '../engine/types';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON, WEAPON_ICON } from '../ui/icons';
import { Press, Shown, useTurn } from '../ui/Press';
import { colors, radius, spacing } from '../ui/theme';
import { TurnMark } from './Filters';

/** The Stair's own colour, as a form from it is edged in the wardrobe. */
const STAIR_TINT = '#c79bff';

const GAIN_ICON: Record<GainId, string> = { heart: 'mend', might: 'heavy', mana: 'drop', spring: 'vacuumblades', ease: 'chronolock', fury: 'special', guard: 'ward', quick: 'blink', feet: 'shoe' };
const PERK_ICON: Record<PerkId, string> = { head: 'jump', again: 'dice', wide: 'bag', life: 'phoenix', rest: 'bed', key: 'key' };
function iconOf(g: StairGift): string {
  if (g.kind === 'form') return OUTFIT_ICON(g.id as OutfitId);
  if (g.kind === 'staff') return WEAPON_ICON[STAFFS[g.id as StaffId].kind];
  if (g.kind === 'scroll') return SPELL_ICON(g.id as SpellId);
  if (g.kind === 'forge') return g.id === 'all' ? 'hammer' : WEAPON_ICON[STAFFS[forgedBy(g)[0]].kind];
  if (g.kind === 'gain') return GAIN_ICON[g.id as GainId];
  if (g.kind === 'perk') return PERK_ICON[g.id as PerkId];
  return g.kind === 'purse' ? 'purse' : g.kind === 'mark' ? 'kingsmark' : g.kind;
}
/** A weapon's badge, with a small crown on it once it's been kingforged. */
export function WeaponIcon({ kind, icon = WEAPON_ICON[kind!], size, forged }: { kind?: WeaponKind; icon?: string; size: number; forged?: boolean }) {
  return (
    <View>
      <Icon name={icon} size={size} />
      {forged && (
        <View style={{ position: 'absolute', right: -size * 0.1, top: -size * 0.12 }}>
          <Icon name="kingsmark" size={Math.round(size * 0.46)} />
        </View>
      )}
    </View>
  );
}
const Badge = ({ g, size }: { g: StairGift; size: number }) => <WeaponIcon icon={iconOf(g)} size={size} forged={g.kind === 'forge'} />;

const gold = (n: number) => `${n.toLocaleString('en-US')} gold`;
/** What it is, or that they've got it and what they'll have in its place. */
const about = (g: StairGift, won = false) => (!g.instead ? giftWords(g).line : won ? `You had this already, so you got ${gold(g.instead)}.` : `You’ve got this already, so it’ll be ${gold(g.instead)}.`);
const nameOf = (g: StairGift) => (g.instead ? gold(g.instead) : giftWords(g).name);

const SORTS: Record<GiftKind, [string, string]> = {
  form: ['form', 'forms'], staff: ['weapon', 'weapons'], forge: ['weapon kingforged', 'weapons kingforged'], scroll: ['spell', 'spells'], gain: ['lasting gain', 'lasting gains'], perk: ['bit of help for the climb', 'bits of help for the climb'], trail: ['trail', 'trails'], title: ['title', 'titles'], purse: ['purse', 'purses'], mark: ['King’s Mark', 'King’s Marks'],
};
/** A whole lot of them at once, in a sentence: the best by name, and the rest by the handful. */
export function tally(hero: Hero, steps: number[]): string {
  const all = steps.map((n) => giftAt(hero, n)!);
  if (all.length <= 4) return `${all.map(nameOf).join(', ')}.`;
  const count = (Object.keys(SORTS) as GiftKind[]).flatMap((k) => {
    const of = all.filter((g) => g.kind === k && !g.instead);
    const n = k === 'forge' ? of.reduce((s, g) => s + (forgedBy(g).length || 1), 0) : of.length;
    return n ? [`${n} ${SORTS[k][n > 1 ? 1 : 0]}`] : [];
  });
  const money = all.reduce((s, g) => s + (g.instead ?? 0), 0);
  if (money) count.push(`${gold(money)} for what you’d got`);
  return `${count.slice(0, -1).join(', ')} and ${count[count.length - 1]}.`;
}
/** The best few of them, the big ones first. */
const best = (hero: Hero, steps: number[], n: number) => [...steps].sort((a, b) => Number(isBig(b)) - Number(isBig(a)) || b - a).slice(0, n).map((s) => giftAt(hero, s)!);

/** One of them, on a card. (`over`: what's said above it.) */
function Gift({ g, first, over, dim }: { g: StairGift; first?: boolean; over?: string; dim?: boolean }) {
  const { name, kind } = giftWords(g);
  return (
    <View style={[styles.gift, first && styles.giftNext]} accessible accessibilityLabel={`${over ? `${over}. ` : ''}Step ${g.step}. ${kind}: ${name}. ${about(g)}`}>
      <View style={(!!g.instead || dim) && { opacity: 0.45 }}>
        <Badge g={g} size={40} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.step}>{over ? `${over.toUpperCase()} · ` : ''}STEP {g.step} · {kind.toUpperCase()}</Text>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.line}>{about(g)}</Text>
      </View>
    </View>
  );
}

/** What's at the very top: there to be seen from the first day, and not quite made out. */
export function AtTheTop({ hero }: { hero: Hero }) {
  if (hero.gifts?.[TOP]) return null;
  const { name } = giftWords(giftAt(hero, TOP)!);
  return (
    <View style={styles.top} accessible accessibilityLabel={`At the top, step ${TOP}: ${name}. The best thing on the Stair.`}>
      <View style={{ opacity: 0.5 }}>
        <Icon name={OUTFIT_ICON('kingsfear')} size={26} />
      </View>
      <Text style={[styles.line, { flex: 1, marginTop: 0 }]}>
        <Text style={styles.topName}>Step {TOP}: {name}.</Text> The best form there is, and the last thing between here and the roof.
      </Text>
    </View>
  );
}

/** On the guild board, under the Stair: what's next, the next big one, and anything they're owed for steps they'd won before.
    (`children`: the way to the rest of it.) */
export function GiftStrip({ hero, take, children }: { hero: Hero; take: React.ReactNode; children: React.ReactNode }) {
  const owed = owedGifts(hero);
  const [next, big] = nextAndBig(hero, Math.max(reached(hero), ...owed));
  return (
    <View style={styles.strip}>
      {owed.length > 0 ? (
        <View style={styles.bar}>
          <Icon name="purse" size={34} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{owed.length === 1 ? 'There’s something here for you already' : `There are ${owed.length} things here for you already`}</Text>
            <Text style={styles.line}>For steps you’ve won: {tally(hero, owed)}</Text>
          </View>
          {take}
        </View>
      ) : null}
      <View style={styles.bar}>
        <Text style={[styles.over, { flex: 1 }]}>WHAT YOU COULD WIN</Text>
        {children}
      </View>
      <View style={styles.cards}>
        <Gift g={next} first over="Next" />
        <Gift g={big} over={big.step === TOP ? 'The top' : 'Next big one'} />
      </View>
      {big.step !== TOP && <AtTheTop hero={hero} />}
    </View>
  );
}

const TENS = ROUNDS.map((_, i) => i);
const pagesOf = (hero: Hero) => (reached(hero) >= TOP ? [...TENS, ROUNDS.length] : TENS);
/** The ten steps they're on. */
export const pageFor = (hero: Hero) => Math.min(pagesOf(hero).length - 1, Math.floor(reached(hero) / STEPS.length));

/** Along the top of all of it: ten steps at a time, one time round to a page; and what's at the end of them. */
export function LadderPages({ hero, page, onPick }: { hero: Hero; page: number; onPick: (page: number) => void }) {
  const far = reached(hero);
  const pages = pagesOf(hero);
  useTurn('pages', pages, page, onPick);
  return (
    <>
      <View style={styles.pages}>
        <TurnMark of="l1" />
        {pages.map((i) => {
          const on = i === page;
          const done = i < ROUNDS.length && far >= (i + 1) * 10;
          return (
            <Press key={i} first={on} onPress={() => onPick(i)} style={[styles.page, done && styles.pageDone, on && styles.pageOn]} accessibilityRole="button" accessibilityLabel={i < ROUNDS.length ? `Steps ${i * 10 + 1} to ${i * 10 + 10}` : 'Past the top'} accessibilityState={{ selected: on }}>
              <Text style={[styles.pageText, on && { color: '#2a1d05' }]} numberOfLines={1}>{i < ROUNDS.length ? `${i * 10 + 1}–${i * 10 + 10}` : '101+'}</Text>
            </Press>
          );
        })}
        <TurnMark of="r1" />
      </View>
      {page < ROUNDS.length - 1 && <AtTheTop hero={hero} />}
    </>
  );
}

/** ...and the ten themselves, opening at the one that's next. (Past the hundredth, whatever's near where they've got to.) */
export function Ladder({ hero, page }: { hero: Hero; page: number }) {
  const far = reached(hero);
  const steps: number[] = [];
  if (page < ROUNDS.length) for (let s = page * 10 + 1; s <= page * 10 + 10; s++) steps.push(s);
  else for (let s = giftAfter(Math.max(TOP, Math.floor(far / 5) * 5 - 15)); steps.length < 8; s = giftAfter(s)) steps.push(s);
  const won = steps.filter((s) => hero.gifts?.[s]).length;
  const [next] = nextAndBig(hero);
  return (
    <>
      <View style={styles.bar}>
        <Text style={[styles.over, { flex: 1 }]}>{page < ROUNDS.length ? `STEPS ${page * 10 + 1} TO ${page * 10 + 10} · “${ROUNDS[page].name.toUpperCase()}”` : 'PAST THE TOP'}</Text>
        {page < ROUNDS.length && <Text style={styles.kind}>{won} of 10 won</Text>}
      </View>
      {steps.map((step) => (
        <Shown key={step} on={step === next.step}>
          <Rung hero={hero} step={step} next={step === next.step} />
        </Shown>
      ))}
      {page === ROUNDS.length && <Text style={styles.foot}>There’s something every five steps from here, for as long as you can keep it up.</Text>}
    </>
  );
}

/** One step of it. */
function Rung({ hero, step, next }: { hero: Hero; step: number; next: boolean }) {
  const g = giftAt(hero, step)!;
  const { name, kind } = giftWords(g);
  const had = !!hero.gifts?.[step];
  const owed = !had && step <= (hero.stair ?? 0);
  const big = isBig(step) && step <= TOP;
  const top = step === TOP;
  const who = whoOn(step);
  return (
    <View style={[styles.row, big && styles.big, top && styles.crown, next && styles.giftNext, had && styles.had]} accessible accessibilityLabel={`Step ${step}, ${who}. ${kind}: ${name}. ${had ? 'Won.' : owed ? 'Waiting for you on the board.' : ''} ${about(g, had)}`}>
      <Text style={[styles.number, !big && { fontSize: 16 }, had && { color: colors.good }]}>{step}</Text>
      <View style={!had && !!g.instead && { opacity: 0.45 }}>
        <Badge g={g} size={top ? 58 : big ? 42 : 30} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, !big && { fontSize: 13 }, top && { fontSize: 18, color: colors.trim }]}>
          {name} <Text style={styles.kind}>{kind}</Text>
        </Text>
        <Text style={styles.line}>{about(g, had)}</Text>
        {big && <Text style={styles.who}>For beating {top ? 'yourself, the way he saw you' : who.startsWith('You') ? `yourself${who.slice(3).toLowerCase()}` : who.replace(/^The /, 'the ')}</Text>}
      </View>
      <Text style={[styles.mark, had ? { color: colors.good } : next ? { color: colors.trim } : null]}>{had ? '✓ Won' : owed ? 'Yours: take it at the board' : next ? 'Next' : ''}</Text>
    </View>
  );
}

/** What's just been won, by step: what was on this one; and with the `first` step of a climb, any they were owed from before. */
export const gotHere = (hero: Hero, at: number, first: boolean): number[] => (hero.newGifts ?? []).filter((n) => first || n === at);

/** Where it is now, for something that's theirs already. */
const whereNow = (g: StairGift) => (g.instead ? '' : g.kind === 'form' || g.kind === 'staff' || g.kind === 'forge' ? ' It’s in your inventory.' : g.kind === 'trail' || g.kind === 'title' ? ' You can change it under Look, in your inventory.' : '');

/** Between one step and the next: what this one had on it (`got`), what's coming, and the next big one. */
export function StepGift({ hero, at, got, children }: { hero: Hero; at: number; got: number[]; children?: React.ReactNode }) {
  const won = got.includes(at) ? giftAt(hero, at) : null;
  const rest = got.filter((n) => n !== at);
  const words = won && giftWords(won);
  const [next, big] = nextAndBig(hero);
  const lead = won ?? (rest.length ? best(hero, rest, 1)[0] : null);
  return (
    <View style={{ width: '100%', gap: 6 }}>
      {lead && (
        <View style={styles.won} accessible accessibilityLabel={`${words ? `You’ve won ${words.name}. ${about(won!, true)}` : ''}${rest.length ? ` And for steps you’d won before: ${tally(hero, rest)}` : ''}`}>
          <Badge g={lead} size={54} />
          <View style={{ flex: 1 }}>
            <Text style={styles.wonOver}>{won ? `YOURS, FOR STEP ${at} · ${words!.kind.toUpperCase()}` : 'YOURS, FROM BEFORE'}</Text>
            {words && (
              <>
                <Text style={styles.wonName}>{nameOf(won!)}</Text>
                <Text style={styles.wonLine}>{won!.instead ? `You’d already got ${words.name}, so here’s the money.` : words.line}{whereNow(won!)}</Text>
              </>
            )}
            {rest.length > 0 && <Text style={styles.wonLine}>{won ? 'And for steps you’d won before: ' : 'For steps you’d won before: '}{tally(hero, rest)}</Text>}
          </View>
        </View>
      )}
      <View style={styles.next}>
        {[next, big].map((g, i) => (
          <View key={g.step} style={styles.coming} accessible accessibilityLabel={`${i ? 'Next big one' : 'Next'}, step ${g.step}: ${nameOf(g)}. ${about(g)}`}>
            <Badge g={g} size={26} />
            <View style={{ flex: 1 }}>
              <Text style={styles.step}>{i ? 'NEXT BIG ONE' : 'NEXT'} · STEP {g.step}</Text>
              <Text style={[styles.name, { fontSize: 12.5 }]} numberOfLines={1}>{nameOf(g)}</Text>
            </View>
          </View>
        ))}
        {children}
      </View>
    </View>
  );
}

/** The hundredth step won: the one time it's said, and the only thing on the screen. */
export function Summit({ hero, children }: { hero: Hero; children: React.ReactNode }) {
  const g = giftAt(hero, TOP)!;
  const { name, line } = giftWords(g);
  return (
    <View style={styles.summit}>
      <Text style={styles.summitOver}>STEP {TOP} · THE TOP OF THE KING’S STAIR</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <View style={styles.halo}>
          <Icon name={OUTFIT_ICON('kingsfear')} size={118} />
        </View>
        <View style={{ flexShrink: 1, gap: 5 }}>
          <Text style={styles.summitName}>{name}</Text>
          <Text style={styles.summitLine}>He built this whole place so he could practice for you, and he never once got past the bottom. All nine crowns are yours now.</Text>
          <Text style={styles.wonLine}>{line} It’s in your inventory.</Text>
          <Text style={styles.summitTitle}>{hero.name} {TITLES.scared.after}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

/** On the pay slip: the best of what there was on the way up, and how much more. */
export function WonGifts({ hero, gifts }: { hero: Hero; gifts: number[] }) {
  const shown = best(hero, gifts, 4);
  const rest = gifts.filter((n) => !shown.some((g) => g.step === n));
  return (
    <View style={[styles.won, { width: 290, flexDirection: 'column', alignItems: 'stretch', gap: 5 }]}>
      <Text style={styles.wonOver}>WON ON THE STAIR</Text>
      {shown.map((g) => (
        <View key={g.step} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Badge g={g} size={rest.length ? 28 : 34} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.wonName, { fontSize: 14.5 }]}>{nameOf(g)}</Text>
            <Text style={styles.wonLine}>Step {g.step} · {g.instead ? `you’d already got ${giftWords(g).name}` : giftWords(g).kind.toLowerCase()}</Text>
          </View>
        </View>
      ))}
      {rest.length > 0 && <Text style={styles.wonLine}>And {tally(hero, rest)}</Text>}
    </View>
  );
}
/** ...and the one after, and the next big one, in a line. */
export function nextGiftLine(hero: Hero): string {
  const [next, big] = nextAndBig(hero);
  return `Next, step ${next.step}: ${nameOf(next)} · Next big one, step ${big.step}: ${nameOf(big)}`;
}

const styles = StyleSheet.create({
  strip: { backgroundColor: 'rgba(199,155,255,0.08)', borderColor: STAIR_TINT, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm, marginTop: -2 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  over: { color: STAIR_TINT, fontSize: 11, fontWeight: '900', letterSpacing: 1.4 },
  cards: { flexDirection: 'row', gap: spacing.sm },
  gift: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  giftNext: { borderColor: colors.trim },
  step: { color: colors.accent, fontSize: 10.5, fontWeight: '900', letterSpacing: 0.8 },
  name: { color: colors.text, fontSize: 14, fontWeight: '800' },
  kind: { color: colors.accent, fontSize: 11.5, fontWeight: '700' },
  line: { color: colors.muted, fontSize: 11.5, lineHeight: 15.5, marginTop: 1 },
  who: { color: '#8f88c4', fontSize: 11, marginTop: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: 'rgba(20,10,24,0.75)', borderColor: '#8a4a1a', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  topName: { color: '#e8a24a', fontWeight: '900' },
  pages: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  page: { flex: 1, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border, borderRadius: radius.sm, borderWidth: 2, borderColor: 'transparent' },
  pageDone: { backgroundColor: 'rgba(95,224,122,0.22)' },
  pageOn: { backgroundColor: colors.trim },
  pageText: { color: colors.text, fontSize: 12.5, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderColor: 'transparent', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  big: { backgroundColor: colors.surfaceAlt, borderColor: colors.border, paddingVertical: spacing.sm },
  crown: { backgroundColor: '#1c1016', borderColor: '#c8702a', borderWidth: 2 },
  had: { backgroundColor: 'rgba(95,224,122,0.08)', borderColor: 'rgba(95,224,122,0.4)' },
  number: { color: colors.trim, fontSize: 20, fontWeight: '900', width: 38, textAlign: 'center' },
  mark: { color: colors.muted, fontSize: 12, fontWeight: '800', maxWidth: 90, textAlign: 'right' },
  foot: { color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 4 },
  won: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: '#3a2a5c', borderColor: colors.trim, borderWidth: 2, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 7 },
  wonOver: { color: colors.trim, fontSize: 10.5, fontWeight: '900', letterSpacing: 1.6 },
  wonName: { color: colors.text, fontSize: 18, fontWeight: '900' },
  wonLine: { color: '#d9d0f2', fontSize: 11.5, lineHeight: 15 },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coming: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  summit: { alignItems: 'center', gap: spacing.md, maxWidth: 640, backgroundColor: 'rgba(16,7,12,0.94)', borderColor: '#ffb52e', borderWidth: 3, borderRadius: radius.lg, paddingHorizontal: 26, paddingVertical: 16 },
  summitOver: { color: '#ffb52e', fontSize: 12, fontWeight: '900', letterSpacing: 2.4 },
  summitName: { color: '#ffe9b0', fontSize: 27, fontWeight: '900' },
  summitLine: { color: '#f3dcc4', fontSize: 13.5, lineHeight: 18.5 },
  summitTitle: { color: '#ffb52e', fontSize: 15, fontWeight: '900' },
  halo: { borderRadius: 70, borderWidth: 4, borderColor: '#ff7a1e', padding: 4, backgroundColor: '#2a0f0a' },
});
