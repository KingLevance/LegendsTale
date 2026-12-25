/* What there is to be won on the King's Stair, as it's shown: on the guild board, between one step and the next, on the
   pay slip, and the whole of it from bottom to top (see stairgifts.ts). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STAFFS } from '../engine/content';
import { giftAfter, giftAt, giftWords, LADDER, nextGifts, owedGifts, reached, type StairGift, whoOn } from '../engine/stairgifts';
import type { Hero, OutfitId, SpellId, StaffId } from '../engine/types';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON, WEAPON_ICON } from '../ui/icons';
import { colors, radius, spacing } from '../ui/theme';

/** The Stair's own colour, as a form from it is edged in the wardrobe. */
const STAIR_TINT = '#c79bff';

const iconOf = (g: StairGift) => (g.kind === 'form' ? OUTFIT_ICON(g.id as OutfitId) : g.kind === 'staff' ? WEAPON_ICON[STAFFS[g.id as StaffId].kind] : g.kind === 'scroll' ? SPELL_ICON(g.id as SpellId) : g.kind === 'purse' ? 'purse' : 'kingsmark');
const gold = (n: number) => `${n.toLocaleString('en-US')} gold`;
/** What it is, or that they've got it and what they'll have in its place. */
const about = (g: StairGift, won = false) => (!g.instead ? giftWords(g).line : won ? `You had this already, so you got ${gold(g.instead)}.` : `You’ve got this already, so it’ll be ${gold(g.instead)}.`);

/** One of them, on a card. */
function Gift({ g, big, first }: { g: StairGift; big?: boolean; first?: boolean }) {
  const { name, kind } = giftWords(g);
  return (
    <View style={[styles.gift, first && styles.giftNext, big && { flex: undefined, width: '100%' }]} accessible accessibilityLabel={`Step ${g.step}. ${kind}: ${name}. ${about(g)}`}>
      <View style={!!g.instead && { opacity: 0.45 }}>
        <Icon name={iconOf(g)} size={40} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.step}>STEP {g.step} · {kind.toUpperCase()}</Text>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.line}>{about(g)}</Text>
      </View>
    </View>
  );
}

/** On the guild board, under the Stair: what's next, and anything they're owed for steps they'd won before. (`children`:
    the way to the rest of it.) */
export function GiftStrip({ hero, take, children }: { hero: Hero; take: React.ReactNode; children: React.ReactNode }) {
  const owed = owedGifts(hero);
  return (
    <View style={styles.strip}>
      {owed.length > 0 ? (
        <View style={styles.bar}>
          <Icon name="purse" size={34} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{owed.length === 1 ? 'There’s something here for you already' : `There are ${owed.length} things here for you already`}</Text>
            <Text style={styles.line}>For steps you’ve won: {owed.map((n) => giftAt(hero, n)!).map((g) => (g.instead ? gold(g.instead) : giftWords(g).name)).join(', ')}.</Text>
          </View>
          {take}
        </View>
      ) : null}
      <View style={styles.bar}>
        <Text style={[styles.over, { flex: 1 }]}>WHAT YOU COULD WIN NEXT</Text>
        {children}
      </View>
      <View style={styles.cards}>
        {nextGifts(hero, 2, Math.max(reached(hero), ...owed)).map((g, i) => (
          <Gift key={g.step} g={g} first={!i} />
        ))}
      </View>
    </View>
  );
}

/** The whole of it, bottom to top: what's been had, what's next, and as far past the end of the table as anybody's likely
    to want to read. */
export function Ladder({ hero }: { hero: Hero }) {
  const top = Math.max(...Object.keys(LADDER).map(Number));
  const best = reached(hero);
  const steps: number[] = [];
  // (Of what's past the table: the last few they've had, and the next few they haven't.)
  for (let s = giftAfter(0); steps.length < 40 && s <= Math.max(top + 20, best + 20); s = giftAfter(s)) if (s <= top || s > best - 15) steps.push(s);
  const next = nextGifts(hero, 1)[0]?.step;
  return (
    <>
      {steps.map((step) => {
        const g = giftAt(hero, step)!;
        const { name, kind } = giftWords(g);
        const had = !!hero.gifts?.[step];
        const owed = !had && step <= (hero.stair ?? 0);
        return (
          <View key={step} style={[styles.row, step === next && styles.giftNext, had && styles.had]} accessible accessibilityLabel={`Step ${step}, ${whoOn(step)}. ${kind}: ${name}. ${had ? 'Won.' : owed ? 'Waiting for you on the board.' : ''} ${about(g, had)}`}>
            <Text style={[styles.number, had && { color: colors.good }]}>{step}</Text>
            <View style={!had && !!g.instead && { opacity: 0.45 }}>
              <Icon name={iconOf(g)} size={38} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {name} <Text style={styles.kind}>{kind}</Text>
              </Text>
              <Text style={styles.line}>{about(g, had)}</Text>
              <Text style={styles.who}>For beating {step % 10 === 0 ? whoOn(step).replace(/^You/, 'yourself') : whoOn(step).replace(/^The /, 'the ')}</Text>
            </View>
            <Text style={[styles.mark, had ? { color: colors.good } : step === next ? { color: colors.trim } : null]}>{had ? '✓ Won' : owed ? 'Yours: take it at the board' : step === next ? 'Next' : ''}</Text>
          </View>
        );
      })}
      <Text style={styles.foot}>After that there’s something every five steps, for as long as you can keep it up. Nobody’s found the top yet.</Text>
    </>
  );
}

/** What's just been won, by step: what was on this one; and with the `first` step of a climb, any they were owed from before. */
export const gotHere = (hero: Hero, at: number, first: boolean): number[] => (hero.newGifts ?? []).filter((n) => first || n === at);

/** Between one step and the next: what this one had on it (`got`), if it had anything, and what's coming. */
export function StepGift({ hero, at, got, children }: { hero: Hero; at: number; got: number[]; children?: React.ReactNode }) {
  const won = got.includes(at) ? giftAt(hero, at) : null;
  const rest = got.filter((n) => n !== at).map((n) => giftAt(hero, n)!);
  const next = nextGifts(hero, 1)[0];
  const words = won && giftWords(won);
  return (
    <View style={{ width: '100%', gap: 6 }}>
      {got.length > 0 && (
        <View style={styles.won} accessible accessibilityLabel={`${words ? `You’ve won ${words.name}. ${about(won!, true)}` : ''}${rest.length ? ` And from steps you’d won before: ${rest.map((g) => giftWords(g).name).join(', ')}.` : ''}`}>
          <Icon name={iconOf(won ?? rest[0])} size={54} />
          <View style={{ flex: 1 }}>
            <Text style={styles.wonOver}>{won ? `YOURS, FOR STEP ${at}` : 'YOURS, FROM BEFORE'}</Text>
            {words && (
              <>
                <Text style={styles.wonName}>{won!.instead ? gold(won!.instead) : words.name}</Text>
                <Text style={styles.wonLine}>{won!.instead ? `You’d already got ${words.name}, so here’s the money.` : words.line} {!won!.instead && (won!.kind === 'form' || won!.kind === 'staff') ? 'It’s in your inventory.' : ''}</Text>
              </>
            )}
            {rest.length > 0 && <Text style={styles.wonLine}>{won ? 'And from steps you’d won before: ' : 'For steps you’d won before: '}{rest.map((g) => (g.instead ? gold(g.instead) : giftWords(g).name)).join(', ')}.</Text>}
          </View>
        </View>
      )}
      <View style={styles.next}>
        <Icon name={iconOf(next)} size={26} />
        <Text style={[styles.line, { flex: 1, marginTop: 0 }]}>
          Next reward, step {next.step}: <Text style={{ color: colors.text, fontWeight: '800' }}>{next.instead ? gold(next.instead) : giftWords(next).name}</Text>
          {next.instead ? '' : `. ${giftWords(next).line}`}
        </Text>
        {children}
      </View>
    </View>
  );
}

/** On the pay slip: everything there was on the way up, or what they were on the way to. */
export function WonGifts({ hero, gifts }: { hero: Hero; gifts: number[] }) {
  // (More than four at once would only be someone who'd been up a long way before there was anything to win.)
  const shown = gifts.slice(-4).map((n) => giftAt(hero, n)!);
  return (
    <View style={[styles.won, { width: 290, flexDirection: 'column', alignItems: 'stretch', gap: 5 }]}>
      <Text style={styles.wonOver}>WON ON THE STAIR</Text>
      {shown.map((g) => (
        <View key={g.step} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={iconOf(g)} size={34} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.wonName, { fontSize: 14.5 }]}>{g.instead ? gold(g.instead) : giftWords(g).name}</Text>
            <Text style={styles.wonLine}>Step {g.step} · {g.instead ? `you’d already got ${giftWords(g).name}` : giftWords(g).kind.toLowerCase()}</Text>
          </View>
        </View>
      ))}
      {gifts.length > shown.length && <Text style={styles.wonLine}>And {gifts.length - shown.length} more, from further down.</Text>}
    </View>
  );
}
/** ...and the one after, in a line. */
export function nextGiftLine(hero: Hero): string {
  const g = nextGifts(hero, 1)[0];
  return `Next reward, step ${g.step}: ${g.instead ? gold(g.instead) : giftWords(g).name}`;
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
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  had: { backgroundColor: 'rgba(95,224,122,0.08)', borderColor: 'rgba(95,224,122,0.4)' },
  number: { color: colors.trim, fontSize: 20, fontWeight: '900', width: 38, textAlign: 'center' },
  mark: { color: colors.muted, fontSize: 12, fontWeight: '800', maxWidth: 90, textAlign: 'right' },
  foot: { color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 4 },
  won: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: '#3a2a5c', borderColor: colors.trim, borderWidth: 2, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 7 },
  wonOver: { color: colors.trim, fontSize: 10.5, fontWeight: '900', letterSpacing: 1.6 },
  wonName: { color: colors.text, fontSize: 18, fontWeight: '900' },
  wonLine: { color: '#d9d0f2', fontSize: 11.5, lineHeight: 15 },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
