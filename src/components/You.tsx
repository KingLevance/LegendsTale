/* The first page of the inventory: you, with what you've got on, and what it all comes to. Every number's the one a fight
   goes by (see Stats.tsx): press it, and it says what it is and where it comes from. What your form does about each of the
   elements is under that, and then the smaller numbers. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { elementNote, formNote } from '../engine/affinity';
import { OUTFITS, RANKS, STAFFS } from '../engine/content';
import { enchantOf } from '../engine/enchant';
import { type BattleStats, nextRank, rankOf, RESONANCE_NAME, resonanceNote, type StatId, topLevel, xpToNext } from '../engine/game';
import { gearRarity } from '../engine/rarity';
import { goesBy, isForged, titled } from '../engine/stairgifts';
import type { Element, Hero } from '../engine/types';
import { Icon } from '../ui/Icon';
import { formArt, weaponArt } from '../ui/icons';
import { Art, Bar, Button, page } from '../ui/kit';
import { Press, Scroll } from '../ui/Press';
import { fonts, paper, radius, type } from '../ui/theme';
import { cutDef } from '../world/cutaway';
import { specialFor } from '../world/sim';
import { Card } from './Card';
import { ElementTable } from './Elements';
import { Face } from './Face';
import { KnackLine } from './KnackLine';
import { Breakdown, STAT, written } from './Stats';

const num = (n: number) => n.toLocaleString('en-US');
/** The big ones, three to a row, with gold for the last of them. */
const BIG: [StatId, string][] = [['maxHp', 'heart'], ['maxMana', 'drop'], ['power', 'heavy'], ['defense', 'ward'], ['pace', 'lightningstep']];
/** As short as they'll go, in the little there is over the number. */
const SHORT: Partial<Record<StatId, string>> = { power: 'ATK', defense: 'DEF', pace: 'ATK speed' };
/** ...and the smaller ones: fighting, casting, and getting about. (Resonance isn't one of the numbers, but it's told of among them.) */
const REST: (StatId | 'resonance')[] = ['hit', 'resonance', 'surge', 'manaRegen', 'thrift', 'ease', 'speed', 'dashes', 'dashBack', 'guard', 'leech', 'thorns'];

function Big({ icon, label, short = label, value, on, roomy, onPress }: { short?: string; roomy?: boolean; icon: string; label: string; value: string; on?: boolean; onPress?: () => void }) {
  const inside = (
    <>
      {icon === 'heart' || icon === 'coin' ? <Art of={icon} w={roomy ? 28 : 24} /> : <Icon name={icon} size={roomy ? 28 : 25} />}
      <View style={{ flex: 1 }}>
        <Text style={[styles.bigName, roomy && { fontSize: short.length > 7 ? 11.5 : 13, lineHeight: 16 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{short}</Text>
        <Text style={[styles.bigValue, roomy && { fontSize: value.length > 6 ? 14.5 : 20.5, lineHeight: 25 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text>
      </View>
    </>
  );
  if (!onPress) return <View style={[styles.box, roomy && styles.boxBig, { borderColor: 'transparent' }]} accessible accessibilityLabel={`${label}: ${value}`}>{inside}</View>;
  return (
    <Press onPress={onPress} hitSlop={2} style={[styles.box, roomy && styles.boxBig, on && styles.boxOn]} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} accessibilityState={{ expanded: !!on }}>
      {inside}
    </Press>
  );
}

export function YouPage({ hero, stats, small, big: roomy, onShow, onWheel }: { hero: Hero; /** There isn't room for everything. */ small?: boolean; /** There's the whole screen for it, and this many of the smaller numbers to a row. */ big?: 2 | 3; stats: BattleStats; onShow: (t: 'weapon' | 'outfit') => void; /** The wheel, turned to this one. */ onWheel: (e: Element | null) => void }) {
  const [about, setAbout] = useState<StatId | 'resonance' | null>(null);
  const [element, setElement] = useState<Element | null>(null);
  const { loadout } = hero;
  const staff = STAFFS[loadout.staff];
  const form = OUTFITS[loadout.outfit];
  const top = topLevel(hero);
  const next = nextRank(hero);
  const some = REST.filter((id) => id === 'resonance' || !STAT[id].some || STAT[id].of(stats));
  const ask = (id: StatId | 'resonance') => () => setAbout(about === id ? null : id);
  const big = (id: StatId, icon: string) => <Big key={id} roomy={!!roomy} icon={icon} label={STAT[id].label} short={SHORT[id]} value={written(STAT[id], STAT[id].of(stats))} on={about === id} onPress={ask(id)} />;
  const why = (
    <View style={styles.why}>
      <Text style={[styles.note, { flex: 1 }]} accessibilityLiveRegion="polite">{element ? elementNote(element, stats.form) : stats.form ? `This is what your ${stats.form} form does to each kind of magic. Filled is good for you, and outlined is bad.` : formNote()}</Text>
      <Button label="What beats what" size={32} onPress={() => onWheel(element)} />
    </View>
  );
  const first = (
    <>
      <View style={styles.who}>
        <Face hero={hero} size={roomy === 3 ? 60 : 52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.level, roomy && { fontSize: roomy === 2 ? 20 : 24, lineHeight: 27 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Level {hero.level} <Text style={styles.rank}>{RANKS[rankOf(hero)].name}</Text></Text>
          <Bar of="xp" value={top ? 1 : hero.xp} max={top ? 1 : xpToNext(hero.level)} height={17} label={top ? 'Highest level' : `${num(hero.xp)} / ${num(xpToNext(hero.level))}`} />
          <Text style={styles.xp} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{top ? 'Experience: all there is' : `${roomy === 2 ? 'XP' : 'Experience'} to level ${hero.level + 1}`}{next && !small && roomy !== 2 ? ` · ${next.name} at level ${next.level}` : ''}</Text>
        </View>
        <Press onPress={() => onShow('weapon')} accessibilityRole="button" accessibilityLabel={`Your weapon: ${staff.name}`}><Card {...weaponArt(staff)} rarity={gearRarity(staff)} crown={isForged(hero, staff.id)} size={roomy === 3 ? 58 : 50} /></Press>
        <Press onPress={() => onShow('outfit')} accessibilityRole="button" accessibilityLabel={`Your form: ${form.name}`}><Card {...formArt(form)} rarity={gearRarity(form)} enchanted={enchantOf(hero, form.id)} size={roomy === 3 ? 58 : 50} /></Press>
      </View>
      <View style={styles.boxes}>{BIG.slice(0, 3).map(([id, icon]) => big(id, icon))}</View>
      <View style={styles.boxes}>
        {BIG.slice(3).map(([id, icon]) => big(id, icon))}
        <Big roomy={!!roomy} icon="coin" label="Gold" value={num(hero.gold)} />
      </View>
      {about && BIG.some(([id]) => id === about) && <Breakdown hero={hero} stats={stats} id={about as StatId} plain />}
      <View style={[page.card, styles.magic]}>
        <ElementTable form={stats.form} essence={hero.essence} on={element} onPick={(e) => setElement(e === element ? null : e)} />
        {!roomy && why}
      </View>
    </>
  );
  /** What the one they've pressed is, right under the row it's in. */
  const row = roomy ?? 3;
  const asked = about ? some.indexOf(about) : -1;
  const under = asked < 0 ? -1 : Math.min(some.length - 1, asked - (asked % row) + row - 1);
  const second = (
    <>
      <View style={styles.small}>
        {some.map((id, i) => {
          const [label, value] = id === 'resonance' ? ['Resonance', stats.resonance ? RESONANCE_NAME[stats.resonance].slice(10) : 'None'] : [STAT[id].label, written(STAT[id], STAT[id].of(stats))];
          return (
            <React.Fragment key={id}>
            <Press onPress={ask(id)} hitSlop={3} style={[styles.line, roomy === 2 && { flexBasis: '45%' }, about === id && styles.boxOn]} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} accessibilityState={{ expanded: about === id }}>
              <Text style={styles.lineName}>{label}</Text>
              <Text style={styles.lineValue}>{value}</Text>
            </Press>
            {i === under && <View style={{ flexBasis: '100%' }}>{about === 'resonance' ? <Text style={styles.note}>{resonanceNote(hero)}</Text> : <Breakdown hero={hero} stats={stats} id={about as StatId} />}</View>}
            </React.Fragment>
          );
        })}
      </View>
      {roomy && why}
      <Text style={styles.group}>What you’ve got on</Text>
      <Text style={styles.note}><Text style={styles.strong}>{staff.name}.</Text> Special move: {cutDef(specialFor(loadout))?.name}</Text>
      <Text style={styles.note}><Text style={styles.strong}>{form.name}.</Text> {form.good}{stats.flies ? '. It can fly' : ''}</Text>
      <KnackLine of={form.id} />
      {goesBy(hero) && <Text style={styles.note}>People call you {titled(hero)}.</Text>}
      {hero.kept && !hero.kept.own && <Text style={styles.note}>You’re testing at full strength, so these are the numbers of a mage at level {stats.level}.</Text>}
    </>
  );
  // (Over the whole screen, the two halves of it are side by side, and nearly all of it's there without having to look for it.)
  if (roomy)
    // (`flexGrow` and `flexBasis`: a list on an iPhone has a `flexGrow` of its own, that `flex` alone doesn't change.)
    return (
      <View style={styles.halves}>
        <Scroll style={{ flexGrow: roomy === 2 ? 1.25 : 1.45, flexShrink: 1, flexBasis: 0 }} contentContainerStyle={[styles.roll, { gap: 9, paddingRight: 5 }]}>{first}</Scroll>
        <Scroll style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }} contentContainerStyle={[styles.roll, { paddingLeft: 5 }]}>{second}</Scroll>
      </View>
    );
  return (
    <Scroll contentContainerStyle={styles.roll}>
      {first}
      {second}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  roll: { padding: 8, paddingBottom: 14, gap: 6 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  level: { ...type.title, fontSize: 19, lineHeight: 21, color: paper.head },
  rank: { ...type.name, fontSize: 14, color: paper.gold },
  xp: { ...type.small, color: paper.soft, fontSize: 12, lineHeight: 14 },
  boxes: { flexDirection: 'row', gap: 6 },
  box: { flex: 1, minHeight: 41, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,250,232,0.86)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: radius.md, paddingHorizontal: 5, paddingVertical: 2 },
  boxBig: { minHeight: 50, gap: 6, paddingHorizontal: 6 },
  halves: { flex: 1, flexDirection: 'row' },
  boxOn: { backgroundColor: paper.cardOn, borderColor: '#e08a00' },
  bigName: { fontFamily: fonts.heavy, fontSize: 11.5, lineHeight: 14, color: paper.soft },
  bigValue: { fontFamily: fonts.title, fontSize: 18, lineHeight: 21, color: paper.text },
  magic: { paddingHorizontal: 7, paddingVertical: 5, gap: 4 },
  why: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: { ...type.small, fontSize: 12.5, lineHeight: 16.5, color: paper.text },
  strong: { fontFamily: fonts.heavy, color: paper.head },
  group: { ...type.name, color: paper.head, marginTop: 4 },
  small: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  line: { flexBasis: '30%', flexGrow: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, backgroundColor: 'rgba(255,250,232,0.86)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: radius.sm, paddingHorizontal: 8 },
  lineName: { ...type.small, fontSize: 12.5, color: paper.soft },
  lineValue: { fontFamily: fonts.title, fontSize: 15, lineHeight: 19, color: paper.text },
});
