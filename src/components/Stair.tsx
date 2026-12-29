/* What there is to be won on the King's Stair, as it's shown: on the guild board, between one step and the next, on the
   pay slip, and all hundred of them, ten at a time (see stairgifts.ts). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ROUNDS, STEPS } from '../engine/climb';
import { OUTFITS, SPELLS, STAFFS } from '../engine/content';
import { gearRarity, rarityOf } from '../engine/rarity';
import { forgedBy, giftAfter, giftAt, type GainId, type GiftKind, giftWords, isBig, nextAndBig, owedGifts, type PerkId, reached, type StairGift, TITLES, TOP, whoOn } from '../engine/stairgifts';
import type { Hero, OutfitId, SpellId, StaffId } from '../engine/types';
import { formArt, SPELL_ICON, weaponArt } from '../ui/icons';
import { Enter, page as leaf, Rays, Tabs } from '../ui/kit';
import { Shown } from '../ui/Press';
import { fonts, paper, radius, spacing, type } from '../ui/theme';
import { Card } from './Card';

const GAIN_ICON: Record<GainId, string> = { heart: 'mend', might: 'heavy', mana: 'drop', spring: 'vacuumblades', ease: 'chronolock', fury: 'special', guard: 'ward', quick: 'blink', feet: 'shoe' };
const PERK_ICON: Record<PerkId, string> = { head: 'jump', again: 'dice', wide: 'bag', life: 'phoenix', rest: 'bed', key: 'key' };
/** What's on the card for one: the thing itself, if it's a thing; or else its badge, in a plain frame. */
function cardOf(g: StairGift): Omit<Parameters<typeof Card>[0], 'size'> {
  if (g.kind === 'form') return { ...formArt(OUTFITS[g.id as OutfitId]), rarity: gearRarity(OUTFITS[g.id as OutfitId]) };
  if (g.kind === 'scroll') return { art: SPELL_ICON(g.id as SpellId), badge: true, element: SPELLS[g.id as SpellId].element, rarity: rarityOf(SPELLS[g.id as SpellId]) };
  const staff = g.kind === 'staff' ? STAFFS[g.id as StaffId] : g.kind === 'forge' && g.id !== 'all' ? STAFFS[forgedBy(g)[0]] : null;
  if (staff) return { ...weaponArt(staff), rarity: gearRarity(staff), crown: g.kind === 'forge' };
  const art = g.kind === 'forge' ? 'hammer' : g.kind === 'gain' ? GAIN_ICON[g.id as GainId] : g.kind === 'perk' ? PERK_ICON[g.id as PerkId] : g.kind === 'purse' ? 'purse' : g.kind === 'mark' ? 'kingsmark' : g.kind;
  return { art, badge: true, crown: g.kind === 'forge' };
}
const Prize = ({ g, size }: { g: StairGift; size: number }) => <Card {...cardOf(g)} size={size} />;
const FEAR = cardOf({ step: TOP, kind: 'form', id: 'kingsfear' });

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
    <View style={[leaf.card, styles.gift, first && leaf.cardOn]} accessible accessibilityLabel={`${over ? `${over}. ` : ''}Step ${g.step}. ${kind}: ${name}. ${about(g)}`}>
      <View style={(!!g.instead || dim) && { opacity: 0.45 }}>
        <Prize g={g} size={54} />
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
        <Card {...FEAR} size={36} />
      </View>
      <Text style={[styles.line, { flex: 1, marginTop: 0, color: '#f3dcc4' }]}>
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
          <Card art="purse" badge size={44} />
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

/** Along the top of all of it: ten steps at a time, one time round to a page. */
export function LadderPages({ hero, page, onPick }: { hero: Hero; page: number; onPick: (page: number) => void }) {
  const far = reached(hero);
  return (
    <Tabs
      of={pagesOf(hero).map((id) => ({ id, label: id < ROUNDS.length ? `${id * 10 + 1}–${id * 10 + 10}` : '101+', says: id < ROUNDS.length ? `Steps ${id * 10 + 1} to ${id * 10 + 10}` : 'Past the top', done: id < ROUNDS.length && far >= (id + 1) * 10 }))}
      on={page}
      onPick={onPick}
    />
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
      {page < ROUNDS.length - 1 && <AtTheTop hero={hero} />}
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
    <View style={[styles.row, big && styles.big, top && styles.crown, next && leaf.cardOn, had && styles.had]} accessible accessibilityLabel={`Step ${step}, ${who}. ${kind}: ${name}. ${had ? 'Won.' : owed ? 'Waiting for you on the board.' : ''} ${about(g, had)}`}>
      <Text style={[styles.number, !big && { fontSize: 16 }, top && { color: '#ffd24a', fontSize: 19 }, had && { color: paper.good }]} numberOfLines={1}>{step}</Text>
      <View style={!had && !!g.instead && { opacity: 0.45 }}>
        <Prize g={g} size={top ? 68 : big ? 56 : 44} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, !big && { fontSize: 14 }, top && { fontSize: 19, lineHeight: 23, color: '#ffd24a' }]}>
          {name} <Text style={[styles.kind, top && { color: '#e8a24a' }]}>{kind}</Text>
        </Text>
        <Text style={[styles.line, top && { color: '#f3dcc4' }]}>{about(g, had)}</Text>
        {big && <Text style={[styles.who, top && { color: '#e8a24a' }]}>For beating {top ? 'yourself, the way he saw you' : who.startsWith('You') ? `yourself${who.slice(3).toLowerCase()}` : who.replace(/^The /, 'the ')}</Text>}
      </View>
      <Text style={[styles.mark, had ? { color: paper.good } : next ? { color: paper.gold } : null]}>{had ? '✓ Won' : owed ? 'Yours: take it at the board' : next ? 'Next' : ''}</Text>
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
          <Prize g={lead} size={54} />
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
            <Prize g={g} size={28} />
            <View style={{ flex: 1 }}>
              <Text style={styles.step}>{i ? 'NEXT BIG ONE' : 'NEXT'} · STEP {g.step}</Text>
              <Text style={[styles.name, { fontSize: 14, lineHeight: 17 }]} numberOfLines={1}>{nameOf(g)}</Text>
            </View>
          </View>
        ))}
        {children}
      </View>
    </View>
  );
}

/** Where you are, over the first look you get at it. */
export const TowerTitle = () => (
  <View pointerEvents="none" style={styles.place}>
    <Enter delay={900}>
      <Text style={styles.placeName}>The King’s Stair</Text>
      <Text style={styles.placeAt}>In the clouds, above the King’s palace in Aurelia</Text>
    </Enter>
  </View>
);

/** The hundredth step won: the one time it's said, and the only thing on the screen. */
export function Summit({ hero, children }: { hero: Hero; children: React.ReactNode }) {
  const g = giftAt(hero, TOP)!;
  const { name, line } = giftWords(g);
  return (
    <View style={styles.summit}>
      <Text style={styles.summitOver}>STEP {TOP} · THE TOP OF THE KING’S STAIR</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <View>
          <Rays size={210} color="#ff9a2e" style={styles.haloRays} />
          <Card {...FEAR} size={126} />
        </View>
        <View style={{ flexShrink: 1, gap: 5 }}>
          <Text style={styles.summitName}>{name}</Text>
          <Text style={styles.summitLine}>He built this whole place so he could practice for you, and he never once got past the tenth step. All nine crowns are yours now.</Text>
          <Text style={[styles.wonLine, { color: '#f3dcc4' }]}>{line} It’s in your inventory.</Text>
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
    <View style={[styles.won, { flexDirection: 'column', alignItems: 'stretch', gap: 5 }]}>
      <Text style={styles.wonOver}>WON ON THE STAIR</Text>
      {shown.map((g) => (
        <View key={g.step} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Prize g={g} size={rest.length ? 36 : 44} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.wonName, { fontSize: 15, lineHeight: 18 }]}>{nameOf(g)}</Text>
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
  strip: { backgroundColor: 'rgba(125,70,200,0.12)', borderColor: '#8a55d6', borderWidth: 1.5, borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm, marginTop: -2 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  over: { ...type.over, color: '#6a2fb5' },
  cards: { flexDirection: 'row', gap: spacing.sm },
  gift: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  step: { ...type.over, fontSize: 10.5, letterSpacing: 0.7, color: paper.link },
  name: { ...type.name, color: paper.text },
  kind: { ...type.small, color: paper.link },
  line: { ...type.small, color: paper.soft, marginTop: 1 },
  who: { ...type.small, fontSize: 11, color: '#6a2fb5', marginTop: 1 },
  // (Not for paper: what's up there's in the dark.)
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: '#2a1420', borderColor: '#b8620a', borderWidth: 2, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  topName: { fontFamily: fonts.heavy, color: '#ffb52e' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderColor: 'transparent', borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  big: { backgroundColor: 'rgba(255,250,232,0.86)', borderColor: paper.edge, paddingVertical: spacing.sm },
  crown: { backgroundColor: '#2a1420', borderColor: '#ff9a2e', borderWidth: 2.5 },
  had: { backgroundColor: 'rgba(40,160,70,0.14)', borderColor: 'rgba(29,122,51,0.55)' },
  number: { fontFamily: fonts.title, color: paper.gold, fontSize: 21, width: 40, textAlign: 'center' },
  mark: { ...type.small, fontFamily: fonts.heavy, color: paper.soft, fontSize: 12, maxWidth: 90, textAlign: 'right' },
  foot: { ...type.small, color: paper.soft, textAlign: 'center', paddingVertical: 4 },
  won: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: paper.cardOn, borderColor: '#e08a00', borderWidth: 2.5, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 6 },
  wonOver: { ...type.over, color: paper.gold },
  wonName: { ...type.name, fontSize: 18, lineHeight: 22, color: paper.head },
  wonLine: { ...type.small, color: paper.text },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coming: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  place: { position: 'absolute', left: '8%', width: '44%', bottom: '24%' },
  placeName: { fontFamily: fonts.title, color: '#ffe9b0', fontSize: 38, lineHeight: 44, textShadowColor: 'rgba(20,8,40,0.9)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  placeAt: { ...type.body, color: '#ffffff', fontSize: 16, lineHeight: 21, textShadowColor: 'rgba(20,8,40,0.95)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  summit: { alignItems: 'center', gap: spacing.md, maxWidth: 640, backgroundColor: 'rgba(32,12,20,0.96)', borderColor: '#ffb52e', borderWidth: 4, borderRadius: radius.lg, paddingHorizontal: 26, paddingVertical: 14, overflow: 'hidden' },
  summitOver: { ...type.over, color: '#ffb52e', fontSize: 12, letterSpacing: 2.2 },
  summitName: { fontFamily: fonts.title, color: '#ffe9b0', fontSize: 29, lineHeight: 34 },
  summitLine: { ...type.body, fontSize: 14, lineHeight: 18.5, color: '#f3dcc4' },
  summitTitle: { fontFamily: fonts.slant, color: '#ffb52e', fontSize: 17, lineHeight: 21 },
  haloRays: { position: 'absolute', left: -42, top: -42, opacity: 0.5 },
});
