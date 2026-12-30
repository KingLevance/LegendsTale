/* The Quests page of the book: a card to everything there is to do, with whoever it's about on it. Touch one, and it's told in
   full, with what can be done about it. (What's on the cards is worked out in engine/questcards.ts.) */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STAFFS } from '../engine/content';
import { type QuestCard, questCards, type Sort } from '../engine/questcards';
import { gearRarity } from '../engine/rarity';
import type { Action, Hero } from '../engine/types';
import { Icon } from '../ui/Icon';
import { weaponArt } from '../ui/icons';
import { Art, BANDS, Choice, Name, page } from '../ui/kit';
import { Press, Scroll } from '../ui/Press';
import { fonts, INK, paper, radius, shade, type } from '../ui/theme';
import { type Accept, QuestAbout } from './Board';
import { Card } from './Card';

const KIND: Record<Sort, { label: string; band: keyof typeof BANDS }> = { story: { label: 'Story', band: 'royal' }, on: { label: 'Side', band: 'sky' }, new: { label: 'New', band: 'leaf' }, done: { label: 'Done', band: 'slate' } };

function One({ c, cols, onPress }: { c: QuestCard; cols: number; onPress: () => void }) {
  /** Two of them to a page that's down one side of a phone. */
  const tight = cols < 3;
  return (
    <View style={{ width: `${100 / cols}%`, padding: 4 }}>
      <Press onPress={onPress} style={[styles.card, c.following && styles.on]} accessibilityRole="button" accessibilityLabel={`${c.title}. ${c.verb} ${c.who}, ${c.place}${c.following ? '. You’re following this' : ''}`}>
        <View style={[styles.band, BANDS[KIND[c.sort].band]]}>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{c.following && c.xp ? '◆ ' : ''}{c.title}</Text>
        </View>
        <View style={styles.what}>
          <Icon name={c.face} size={tight ? 50 : 58} />
          <View style={{ flex: 1 }}>
            <Text style={styles.verb} numberOfLines={1}>{c.verb}</Text>
            <Name size={tight ? 13 : 14} lines={2} style={styles.who}>{c.who}</Name>
            <Text style={styles.place} numberOfLines={1}>{c.place}</Text>
            {c.within && <Text style={[styles.place, { color: paper.soft }]} numberOfLines={1}>{c.within}</Text>}
          </View>
        </View>
        {/* (What it pays needs the whole of this: if there's that, the mark for following it is up by its name.) */}
        <View style={styles.pays}>
          {c.lock ? <Icon name="lock" size={15} /> : c.sort === 'done' ? <Text style={[styles.mark, { color: paper.good }]}>✓ Done</Text> : c.following && !c.xp ? <Text style={styles.mark}>◆ Following</Text> : null}
          <View style={{ flex: 1 }} />
          {/* (Not an `Amount`: its number's made to be read on something dark.) */}
          {c.pay ? <Art of="coin" w={16} /> : null}
          {c.pay ? <Text style={[styles.n, { marginLeft: -4 }]}>{c.pay.toLocaleString('en-US')}</Text> : null}
          {c.xp ? <Text style={[styles.n, { color: paper.link }]}>{c.xp.toLocaleString('en-US')} XP</Text> : null}
          {c.staff ? <Card {...weaponArt(STAFFS[c.staff])} rarity={gearRarity(STAFFS[c.staff])} size={26} /> : c.pet ? <Icon name={c.sort === 'done' ? `pet_${c.pet}_baby` : 'pets'} size={26} /> : null}
        </View>
      </Press>
    </View>
  );
}

/** (`cols`: how many of them there's room for side by side. `onWay`: they'd like to be shown the way to somebody.) */
export function QuestPage({ hero, cols, dispatch, onAccept, onWay }: { hero: Hero; cols: number; dispatch: (a: Action) => void; onAccept?: Accept; onWay: () => void }) {
  const [only, setOnly] = useState<Sort | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const all = questCards(hero);
  if (open && all.some((c) => c.id === open)) return <QuestAbout hero={hero} id={open} dispatch={dispatch} onAccept={onAccept} onWay={onWay} back={() => setOpen(null)} />;
  const sorts = (Object.keys(KIND) as Sort[]).map((id) => ({ id, n: all.filter((c) => c.sort === id).length })).filter((s) => s.n);
  const at = sorts.some((s) => s.id === only) ? only : 'all';
  return (
    <>
      <View style={styles.sorts}>
        <Choice label={`All ${all.length}`} on={at === 'all'} onPress={() => setOnly('all')} />
        {sorts.map((s) => <Choice key={s.id} label={`${KIND[s.id].label} ${s.n}`} on={at === s.id} onPress={() => setOnly(s.id)} />)}
      </View>
      <Scroll key={at} style={{ flex: 1 }} contentContainerStyle={styles.cards}>
        {all.filter((c) => at === 'all' || c.sort === at).map((c) => (
          <One key={c.id} c={c} cols={cols} onPress={() => setOpen(c.id)} />
        ))}
        {!all.length && <Text style={[page.body, { padding: 10 }]}>Nobody’s got anything to ask you just now. There’s always work on the Contract Board.</Text>}
      </Scroll>
    </>
  );
}

const styles = StyleSheet.create({
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 4 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 4, paddingBottom: 12 },
  card: { borderRadius: radius.md, borderWidth: 2, borderColor: INK, backgroundColor: paper.card, overflow: 'hidden' },
  on: { borderColor: '#e08a00', backgroundColor: paper.cardOn },
  band: { paddingHorizontal: 8, paddingVertical: 2.5, borderBottomWidth: 2, borderColor: INK },
  title: { ...shade, fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: '#ffffff', textAlign: 'center' },
  what: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 6, paddingTop: 5, paddingBottom: 3, height: 82 },
  verb: { ...type.small, fontFamily: fonts.heavy, fontSize: 11.5, lineHeight: 14, color: paper.gold },
  who: { ...type.name, fontSize: 14, lineHeight: 16.5, color: paper.text },
  place: { ...type.small, fontSize: 11.5, lineHeight: 14, color: paper.link },
  pays: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 31, paddingHorizontal: 8, borderTopWidth: 1.5, borderColor: paper.edge },
  mark: { ...type.small, fontFamily: fonts.heavy, fontSize: 11.5, lineHeight: 14, color: paper.gold },
  n: { fontFamily: fonts.title, fontSize: 13, lineHeight: 16, color: paper.gold },
});
