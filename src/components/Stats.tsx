/* A mage's numbers, and how each is written: on the You page, on a weapon or a form they're looking at, and in the shops.
   What they are is worked out in engine/game.ts (`battleStats`), and what each is made of too (`statParts`). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { OUTFITS, RANKS, STAFFS } from '../engine/content';
import { enchantOf } from '../engine/enchant';
import { type BattleStats, battleStats, type From, LEECH_MOST, type Part, rankOf, RESONANCE_NAME, type StatId, statParts } from '../engine/game';
import type { Hero, Loadout } from '../engine/types';
import { page } from '../ui/kit';
import { fonts, paper, radius, type } from '../ui/theme';

export interface Stat {
  id: StatId;
  label: string;
  /** As it's shown, and how that's written. */
  of: (s: BattleStats) => number;
  show: (n: number) => string;
  /** What a part of it's to be multiplied by, to be shown the same way. */
  k?: number;
  means: string;
  /** Only worth a line if there is any. */
  some?: true;
  /** The less of it the better. */
  less?: true;
  /** Neither a weapon nor a form does anything to it. */
  own?: true;
}
const whole = (n: number) => Math.round(n).toLocaleString('en-US');
const pct = (n: number) => `${Math.round(n)}%`;
export const STATS: Stat[] = [
  { id: 'maxHp', label: 'Health', of: (s) => s.maxHp, show: whole, means: 'How much damage you can take before you fall.' },
  { id: 'maxMana', label: 'Mana', of: (s) => s.maxMana, show: whole, means: 'What your spells are paid for with.' },
  { id: 'manaRegen', label: 'Mana back', of: (s) => s.manaRegen, show: (n) => `${n.toFixed(1)}/s`, means: 'The mana you get back every second.' },
  { id: 'power', label: 'Attack', of: (s) => s.power, show: whole, means: 'How hard your magic hits. Every spell and every weapon goes by it.' },
  { id: 'hit', label: 'Weapon hit', of: (s) => s.hit, show: whole, means: 'What a plain hit with your weapon goes by. Quick weapons hit softer.' },
  { id: 'pace', label: 'Attack speed', of: (s) => 1 / s.rate, show: (n) => `${n.toFixed(1)}/s`, means: 'How many times your weapon attacks in a second.' },
  { id: 'defense', label: 'Defense', of: (s) => s.defense, show: whole, means: 'The more you have, the less a hit hurts.' },
  { id: 'speed', label: 'Speed', of: (s) => s.speed, show: (n) => n.toFixed(1), means: 'How fast you run, in meters a second.' },
  { id: 'dashes', label: 'Dashes', of: (s) => s.dashes, show: whole, means: 'How many times you can dash in a row.', own: true },
  { id: 'dashBack', label: 'Dash back in', of: (s) => s.dashBack, show: (n) => `${n.toFixed(1)}s`, means: 'How long it takes to get a dash back.', less: true, own: true },
  { id: 'surge', label: 'Special move', of: (s) => s.surge * 100, k: 100, show: pct, means: 'How much faster your special move fills up.', some: true, own: true },
  { id: 'thrift', label: 'Spell cost', of: (s) => -s.thrift * 100, k: -100, show: pct, means: 'How much less mana your spells cost.', some: true, less: true, own: true },
  { id: 'ease', label: 'Cooldowns', of: (s) => -s.ease * 100, k: -100, show: pct, means: 'How much shorter the cooldown is on every spell.', some: true, less: true, own: true },
  { id: 'guard', label: 'Damage taken', of: (s) => -(s.guard ?? 0) * 100, k: -100, show: pct, means: 'How much less everything hurts you.', some: true, less: true, own: true },
  { id: 'leech', label: 'Life drain', of: (s) => (s.leech ?? 0) * 100, k: 100, show: pct, means: `How much of the damage you do comes back to you as health. The most is ${Math.round(LEECH_MOST * 100)}% of your health a hit.`, some: true },
  { id: 'thorns', label: 'Reflects', of: (s) => (s.thorns ?? 0) * 100, k: 100, show: pct, means: 'How much of the damage you take from a close hit is done to whoever hit you.', some: true },
];
export const STAT = Object.fromEntries(STATS.map((s) => [s.id, s])) as Record<StatId, Stat>;
const CHANGES = STATS.filter((s) => !s.own);
/** (A minus as long as a plus.) */
const minus = (t: string) => t.replace(/^-/, '−');
export const written = (s: Stat, n: number) => minus(s.show(n));
const signed = (s: Stat, n: number) => (n > 0 ? '+' : '') + written(s, n);
/** It'd change enough to be seen to; and is that any better? */
const differs = (s: Stat, a: BattleStats, b: BattleStats) => s.show(s.of(a)) !== s.show(s.of(b));
const better = (s: Stat, a: BattleStats, b: BattleStats) => s.of(b) > s.of(a) !== !!s.less;

/** (`moved`: only what'd change, from this to that. Otherwise, everything that wouldn't.) */
export function Stats({ now, then, moved = false }: { now: BattleStats; then: BattleStats; moved?: boolean }) {
  const some = CHANGES.filter((s) => (!s.some || s.of(now) || s.of(then)) && moved === differs(s, now, then));
  if (!some.length) return null;
  return (
    <View style={styles.stats}>
      {some.map((s) => {
        const up = s.of(then) > s.of(now);
        return (
          <View key={s.id} style={styles.stat}>
            <Text style={styles.name}>{s.label}</Text>
            <Text style={[styles.value, moved && { color: better(s, now, then) ? paper.good : paper.bad }]}>
              {moved && <Text style={{ color: paper.soft }}>{written(s, s.of(now)).replace(/\/s$/, '')} → </Text>}
              {written(s, s.of(then))}
              {moved ? (up ? ' ▲' : ' ▼') : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** What'd change with this on instead, in a line: for a list in a shop. */
export function Moved({ hero, on }: { hero: Hero; on: Partial<Loadout> }) {
  const now = battleStats(hero);
  const then = battleStats({ ...hero, loadout: { ...hero.loadout, ...on } });
  const some = CHANGES.filter((s) => differs(s, now, then));
  if (!some.length) return null;
  return (
    <Text style={styles.line} accessibilityLabel={`Next to what you’ve got on: ${some.map((s) => `${s.label} ${signed(s, s.of(then) - s.of(now))}`).join(', ')}`}>
      {some.map((s, i) => (
        <Text key={s.id}>
          {i ? '  ' : ''}
          {s.label} <Text style={{ color: better(s, now, then) ? paper.good : paper.bad }}>{s.of(then) > s.of(now) ? '▲' : '▼'}{signed(s, s.of(then) - s.of(now))}</Text>
        </Text>
      ))}
    </Text>
  );
}

function partName(p: From, hero: Hero, stats: BattleStats): string {
  const { staff, outfit } = hero.loadout;
  switch (p) {
    case 'level': return `Level ${stats.level}`;
    case 'attack': return 'Your attack';
    case 'rank': return `Being ${/^[AEIO]/.test(RANKS[rankOf(hero)].name) ? 'an' : 'a'} ${RANKS[rankOf(hero)].name}`;
    case 'weapon': return STAFFS[staff].name;
    case 'storied': return `Finding out about the ${STAFFS[staff].name}`;
    case 'resonance': return RESONANCE_NAME[stats.resonance];
    case 'form': return OUTFITS[outfit].name + (enchantOf(hero, outfit) ? ` ${'✦'.repeat(enchantOf(hero, outfit))}` : '');
    case 'whole': return 'All of your own magic';
    case 'stair': return 'The King’s Stair';
    case 'marks': return 'The King’s Marks';
  }
}
/** What one of them's made of. */
export function Breakdown({ hero, stats, id, plain }: { hero: Hero; stats: BattleStats; id: StatId; /** It's right under it, so what it is and how much needn't be said again. */ plain?: boolean }) {
  const s = STAT[id];
  const parts: Part[] = statParts(hero)[id];
  return (
    <View style={styles.stats} accessibilityLiveRegion="polite">
      {!plain && <Text style={page.name}>{s.label}: {written(s, s.of(stats))}</Text>}
      <Text style={styles.means}>{s.means}</Text>
      {parts.map((p, i) => {
        const n = p.adds * (s.k ?? 1);
        return (
          <View key={i} style={styles.stat}>
            <Text style={styles.name}>
              {partName(p.from, hero, stats)}
              {p.by !== undefined && !s.k ? <Text style={{ color: paper.link }}>  {p.by > 0 ? '+' : '−'}{Math.abs(Math.round(p.by * 100))}%</Text> : null}
            </Text>
            <Text style={styles.value}>{i && !s.k ? signed(s, n) : written(s, n)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { backgroundColor: 'rgba(255,250,232,0.86)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: radius.md, paddingVertical: 5, paddingHorizontal: 8 },
  stat: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  name: { ...type.small, flexShrink: 1, color: paper.soft, fontSize: 12, lineHeight: 16.5 },
  value: { fontFamily: fonts.heavy, color: paper.text, fontSize: 12, lineHeight: 16.5 },
  means: { ...type.small, color: paper.text, fontSize: 12, lineHeight: 16, marginBottom: 2 },
  line: { fontFamily: fonts.heavy, color: paper.soft, fontSize: 12, lineHeight: 16.5 },
});
