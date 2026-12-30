/* The spells, in the inventory. On the left, the ones you're carrying, as they come round on the buttons: three to a row,
   since that's how many are up at a time. On the right, every one you know, on a card: what it does in your hands, what it
   costs, and a button to carry it or put it away. Touch one to read about it. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ELEMENT_COLOR, SPELLS, spellWords, STAFFS } from '../engine/content';
import { type BattleStats, resonanceNote, resonanceOf, spellLock } from '../engine/game';
import { opensAt } from '../engine/opens';
import { inFormOf, inOrder, rarityOf, type SpellOrder, tagOf } from '../engine/rarity';
import { MAGIC } from '../engine/schools';
import type { Action, GameState, Hero, SpellId } from '../engine/types';
import { Glow } from '../ui/Glow';
import { Icon, Signed } from '../ui/Icon';
import { SPELL_ICON } from '../ui/icons';
import { Choice, page } from '../ui/kit';
import { Press, Scroll } from '../ui/Press';
import { fonts, INK, onPaper, paper, radius, type } from '../ui/theme';
import { Blank, Card } from './Card';
import { type Filter, passes } from './Filters';

const ORDERS: SpellOrder[] = ['school', 'rarity', 'damage'];
/** How many are on the buttons at once. */
const UP = 3;

/** Where to learn it. */
export function whoTeaches(hero: GameState['hero'], id: SpellId): string {
  const s = SPELLS[id];
  if (s.secret) return 'Nobody teaches this one. You’ll have to win it.';
  const school = MAGIC[s.element];
  const lock = spellLock(hero, id);
  return `${school.teacher} teaches it, at ${school.hall.replace(/^The/, 'the')}: ${s.price ? `${s.price} gold` : 'free'}${lock ? `, once you’ve reached ${lock}` : ''}.`;
}

export function SpellPage({ hero, stats, only, small, big, lesson, onCarry, dispatch }: {
  hero: Hero;
  stats: BattleStats;
  only: Filter;
  small?: boolean;
  /** The whole screen's theirs: bigger, and two to a row. */
  big?: 'tight' | 'loose';
  /** Being shown how: this one's at the top (and `glow`, its button's the one to press), and there's nothing else to press. */
  lesson?: { id: SpellId; glow: boolean };
  onCarry: (id: SpellId) => void;
  dispatch: (a: Action) => void;
}) {
  const [by, setBy] = useState<SpellOrder>('school');
  /** The one they're reading about; and one they've picked off the buttons, which goes to the top. */
  const [read, setRead] = useState<SpellId | null>(null);
  const [picked, setPicked] = useState<{ id: SpellId; among: Filter } | null>(null);
  const top = picked?.among === only ? picked.id : null;
  const [asked, setAsked] = useState<SpellId | null>(null);
  const { loadout } = hero;
  const weapon = STAFFS[loadout.staff].element;
  const carried = loadout.spells.filter((id): id is SpellId => !!id);
  const known = inOrder(Object.values(SPELLS).filter((s) => hero.spells.includes(s.id) && !s.archived && passes(only, carried.includes(s.id), s.element)), by);
  const first = lesson?.id ?? top;
  const spells = first ? [SPELLS[first], ...known.filter((s) => s.id !== first)] : known;
  const untold = only === 'all' && !lesson ? Object.values(SPELLS).filter((s) => !s.archived && !hero.spells.includes(s.id)).sort((a, b) => opensAt(a) - opensAt(b)) : [];
  const all = only === 'all';
  const rows = Array.from({ length: Math.max(1, Math.ceil(carried.length / UP)) }, (_, i) => carried.slice(i * UP, i * UP + UP));
  const size = big === 'loose' ? 54 : big ? 44 : small ? 32 : 40;
  const pickOff = (id: SpellId) => {
    setPicked({ id, among: only });
    setRead(id);
  };
  return (
    <View style={styles.page}>
      <Scroll style={{ flexGrow: 0, width: size * UP + 28 }} contentContainerStyle={styles.left}>
        <Text style={page.name}>Carrying {carried.length}</Text>
        {rows.map((row, r) => (
          <View key={r} style={styles.turn}>
            {row.map((id) => (
              <Press key={id} onPress={() => pickOff(id)} hitSlop={3} style={[styles.up, { width: size, height: size, borderRadius: size / 2 }, read === id && top === id && styles.upOn]} accessibilityRole="button" accessibilityLabel={`On your buttons: ${SPELLS[id].name}`} accessibilityState={{ selected: read === id }}>
                <Icon name={SPELL_ICON(id)} size={size} />
              </Press>
            ))}
            {Array.from({ length: UP - row.length }, (_, i) => <View key={i} style={[styles.empty, { width: size, height: size, borderRadius: size / 2 }]} />)}
          </View>
        ))}
        {!lesson && <Text style={styles.hint}>{carried.length > UP ? 'A row at a time is on your buttons. Swipe round them for the next.' : 'These are on your buttons.'}</Text>}
      </Scroll>
      <Scroll key={`${only}${top}`} style={{ flex: 1 }} contentContainerStyle={[styles.right, big && styles.two]}>
        {!lesson && (
          <View style={[styles.head, big && styles.across]}>
            <Choice label="All on" says={`Equip ${all ? 'all' : 'these'} (${known.length})`} on={false} onPress={() => dispatch({ type: 'carryAll', on: true, of: known.map((s) => s.id) })} />
            <Choice label="All off" says={`Unequip ${all ? 'all' : 'these'}`} on={false} onPress={() => dispatch({ type: 'carryAll', on: false, of: known.map((s) => s.id) })} />
            <View style={{ flex: 1 }} />
            <Choice label={`By ${by}`} says={`Sorted by ${by}`} on={false} onPress={() => setBy(ORDERS[(ORDERS.indexOf(by) + 1) % ORDERS.length])} />
          </View>
        )}
        {!spells.length && <Text style={page.soft}>Nothing here. Try another of the buttons above.</Text>}
        {spells.map((s) => {
          const slot = carried.indexOf(s.id);
          const on = slot >= 0;
          const tag = tagOf(s.id, stats.power, stats.form);
          const open = read === s.id;
          return (
            <Press key={s.id} onPress={() => setRead(open ? null : s.id)} style={[page.card, styles.spell, big && styles.half, on && styles.spellOn]} accessibilityRole="button" accessibilityLabel={`${s.name}, ${tag.rarity.name}, ${s.element}: ${tag.amount} ${tag.of}, ${tag.cost}`} accessibilityState={{ expanded: open }}>
              <View style={styles.top}>
                <Card art={SPELL_ICON(s.id)} element={s.element} rarity={tag.rarity} size={big === 'loose' ? 58 : 46} badge />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, big && { fontSize: 17, lineHeight: 21 }]}>{s.name}</Text>
                  <Text style={[styles.does, big && { fontSize: 15, lineHeight: 19 }]}>{tag.amount} <Text style={styles.of}>{tag.of}</Text></Text>
                  <Text style={[styles.cost, big && { fontSize: 13.5, lineHeight: 17 }]}>{s.element === weapon ? <Text style={{ color: onPaper(ELEMENT_COLOR[s.element]) }}>✦ </Text> : null}{tag.cost}</Text>
                </View>
                <View>
                  {lesson?.glow && s.id === lesson.id && <Glow round={18} out={2} />}
                  <Press onPress={() => onCarry(s.id)} hitSlop={6} style={[styles.slot, on && { backgroundColor: ELEMENT_COLOR[s.element], borderColor: INK }]} accessibilityRole="button" accessibilityLabel={`${on ? 'Put away' : 'Carry'} ${s.name}`}>
                    <Text style={[styles.slotText, on && { color: INK }]}>{on ? `${slot + 1}` : '+'}</Text>
                  </Press>
                </View>
              </View>
              {open && (
                <View style={{ gap: 2 }}>
                  <Text style={page.link}>{'★'.repeat(tag.rarity.stars)} {rarityOf(s).name} · {spellWords(s, stats.power * inFormOf(s, stats.form)).school}{tag.reach ? ` · ${tag.reach}` : ''}</Text>
                  <Text style={page.body}>{s.description}</Text>
                </View>
              )}
            </Press>
          );
        })}
        {!lesson && (
          <View style={[{ gap: 6 }, big && styles.across]}>
            <Text style={page.soft}>Tap a spell to read about it. Its + is to carry it, and a number’s its place on your buttons: press that to put it away. A ✦ means it matches your weapon.</Text>
            <Text style={[page.soft, resonanceOf(hero) > 0 && { color: onPaper(ELEMENT_COLOR[weapon]), fontFamily: fonts.heavy }]}>{resonanceNote(hero)}</Text>
          </View>
        )}
        {untold.length > 0 && (
          <View style={[{ gap: 6 }, big && styles.across]}>
            <Text style={styles.section}>Not learned yet</Text>
            {asked && !hero.spells.includes(asked) ? <Signed name="lock" style={page.soft}>{whoTeaches(hero, asked)}</Signed> : <Text style={page.soft}>Press one to find out where to learn it.</Text>}
            <View style={styles.untold}>
              {untold.map((s) => (
                <Press key={s.id} onPress={() => setAsked(s.id)} accessibilityRole="button" accessibilityLabel="Not learned yet" accessibilityState={{ selected: asked === s.id }}>
                  <Blank size={48} picked={asked === s.id} />
                </Press>
              ))}
            </View>
          </View>
        )}
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, flexDirection: 'row' },
  left: { gap: 5, padding: 7, paddingRight: 0, paddingBottom: 14 },
  right: { gap: 6, padding: 7, paddingBottom: 14 },
  two: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 },
  across: { width: '100%' },
  // (The last of an odd number keeps to its own side.)
  half: { width: '48.8%', paddingHorizontal: 9, paddingVertical: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  turn: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: 'rgba(91,55,196,0.14)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: radius.md, padding: 4 },
  up: { alignItems: 'center', justifyContent: 'center' },
  upOn: { backgroundColor: '#fff3b0', transform: [{ scale: 1.12 }] },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#c2a06a' },
  hint: { ...type.small, color: paper.soft, fontSize: 12 },
  spell: { gap: 4, paddingHorizontal: 7, paddingVertical: 5 },
  spellOn: { backgroundColor: paper.cardOn, borderColor: '#e08a00' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  name: { ...type.name, fontSize: 14.5, lineHeight: 17, color: paper.text },
  does: { fontFamily: fonts.heavy, fontSize: 13, lineHeight: 16.5, color: paper.head },
  of: { fontFamily: fonts.body, fontSize: 12, color: paper.text },
  cost: { ...type.small, fontSize: 12, color: paper.link },
  slot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: paper.line, backgroundColor: paper.card },
  slotText: { fontFamily: fonts.title, color: paper.text, fontSize: 16, lineHeight: 20 },
  section: { ...type.name, color: paper.head, marginTop: 6 },
  untold: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
