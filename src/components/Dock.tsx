/* Sky fishing on the screen: Reed, the first time and as a shop, and what you're told at the end of the dock while you fish.
   (What comes up, and what's for sale, is in engine/fishing.ts; how a cast goes, in world/fishing.ts.) */
import React, { useEffect, useEffectEvent, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playSfx } from '../audio/sound';
import { BAIT_IDS, type BaitId, BAITS, type Catch, catchWords, MEET_REED, MOST, powerOf, REED_LATER, reedSays, ROD_IDS, type RodId, RODS, sellsAt, skillOf, TIN } from '../engine/fishing';
import type { TowerLine } from '../engine/tower';
import type { Action, Hero } from '../engine/types';
import { type PadKind, usePadKind } from '../pad/usePad';
import { Glow } from '../ui/Glow';
import { Icon } from '../ui/Icon';
import { SPELL_ICON } from '../ui/icons';
import { Amount, Bar, Book, Button, Enter, page, Plate, Scrim, Speech, Tabs } from '../ui/kit';
import { PadMark } from '../ui/PadMark';
import { Scroll } from '../ui/Press';
import { fonts, GOLD, grad, INK, paper, shade, type } from '../ui/theme';
import { SPEAKER } from '../world/exam';
import type { HudSnapshot } from '../world/runtime';

const ROD_ICON: Record<RodId, string> = { spare: 'rod_earth', willow: 'rod_life', copper: 'rod_arcane', heron: 'rod_frost', starline: 'rod_storm' };

/** (How many times Reed's been called on: there's more than one thing to say.) */
let called = 0;
export function ReedPanel({ hero, onView, dispatch, onDone }: { hero: Hero; onView: (c: { n: number; who: string; view: TowerLine['view'] } | null) => void; dispatch: (a: Action) => void; onDone: () => void }) {
  if (hero.fishing) return <Shop hero={hero} dispatch={dispatch} onClose={onDone} />;
  if (!hero.housed) return <Speech who={SPEAKER.reed.name} color={SPEAKER.reed.color} text={REED_LATER} onPress={onDone} />;
  return <Meeting onView={onView} dispatch={dispatch} onDone={onDone} />;
}

function Meeting({ onView, dispatch, onDone }: Omit<Parameters<typeof ReedPanel>[0], 'hero'>) {
  const [i, setI] = useState(0);
  const line = MEET_REED[i];
  const view = useEffectEvent(onView);
  useEffect(() => view({ n: i, who: MEET_REED[i].who, view: MEET_REED[i].view }), [i]);
  useEffect(() => () => view(null), []);
  return (
    <Speech
      dim="transparent"
      who={SPEAKER[line.who].name}
      color={SPEAKER[line.who].color}
      text={line.text}
      onPress={() => {
        if (i < MEET_REED.length - 1) return setI(i + 1);
        dispatch({ type: 'firstRod' });
        playSfx('equip');
        onDone();
      }}
    />
  );
}

/** So many of six. */
function Pips({ of, n, plus }: { of: 'Lure' | 'Luck'; n: number; plus?: boolean }) {
  return (
    <View style={styles.pips} accessible accessibilityLabel={`${of} ${plus ? 'plus ' : ''}${n}`}>
      <Text style={styles.pipsName}>{plus ? `+${n} ` : ''}{of}</Text>
      {Array.from({ length: plus ? n : MOST }, (_, i) => (
        <View key={i} style={[styles.pip, i < n && { backgroundColor: of === 'Lure' ? '#2f8fe8' : '#22a84a' }]} />
      ))}
    </View>
  );
}

/** Not for sale to them yet. */
const Later = ({ at }: { at: number }) => <Text style={styles.later}>At fishing{'\n'}level {at}</Text>;

type Shelf = 'rods' | 'bait';
function Shop({ hero, dispatch, onClose }: { hero: Hero; dispatch: (a: Action) => void; onClose: () => void }) {
  const [on, setOn] = useState<Shelf>('rods');
  const [says] = useState(() => reedSays(hero, called));
  useEffect(() => () => void called++, []);
  const t = hero.fishing!;
  const now = powerOf(t);
  const skill = skillOf(t);
  const buy = (a: Action) => {
    dispatch(a);
    playSfx('coin');
  };
  const pick = (a: Action) => {
    dispatch(a);
    playSfx('equip');
  };
  const bait = (id: BaitId) => t.baits?.[id] ?? 0;
  return (
    <Scrim style={{ alignItems: 'center' }}>
      <Book title="Reed’s Rods and Bait" icon="rod_earth" subtitle={`“${says}”`} onClose={onClose} style={styles.window} head={<Amount of="coin" size={24}>{hero.gold.toLocaleString('en-US')}</Amount>} tabs={<Tabs<Shelf> of={[{ id: 'rods', label: 'Rods' }, { id: 'bait', label: 'Bait' }]} on={on} onPick={setOn} />}>
        <Scroll key={on} contentContainerStyle={page.roll}>
          <View style={styles.now}>
            <View style={{ gap: 3 }}>
              <Pips of="Lure" n={now.lure} />
              <Pips of="Luck" n={now.luck} />
            </View>
            <Text style={[page.soft, { flex: 1 }]}>
              {`That’s your ${RODS[t.rod].name}${t.bait && bait(t.bait) ? ` with ${BAITS[t.bait].name}` : ', with no bait'}.\n`}
              <Text style={styles.strong}>Lure</Text> makes them bite sooner. <Text style={styles.strong}>Luck</Text> gets you better things.
            </Text>
            <View style={styles.skill}>
              <Text style={styles.strong}>Fishing level {skill.level}</Text>
              <Bar of="xp" value={skill.need ? skill.into : 1} max={skill.need || 1} height={14} label={skill.need ? `${skill.into} / ${skill.need}` : 'As good as it gets'} />
            </View>
          </View>
          {on === 'rods'
            ? ROD_IDS.map((id) => {
                const r = RODS[id];
                return (
                  <View key={id} style={[page.card, styles.row, t.rod === id && page.cardOn]}>
                    <Icon name={ROD_ICON[id]} size={46} />
                    <View style={{ flex: 1 }}>
                      <Text style={page.name}>{r.name}</Text>
                      <Text style={page.soft}>{r.line}</Text>
                    </View>
                    <View style={{ gap: 3 }}>
                      <Pips of="Lure" n={r.lure} />
                      <Pips of="Luck" n={r.luck} />
                    </View>
                    <View style={styles.act}>
                      {t.rod === id ? (
                        <Text style={styles.using}>Using it</Text>
                      ) : t.rods.includes(id) ? (
                        <Button label="Use" says={`Use the ${r.name}`} onPress={() => pick({ type: 'tackle', rod: id })} />
                      ) : skill.level < r.skill ? (
                        <Later at={r.skill} />
                      ) : (
                        <Button label={`Buy · ${r.price}g`} says={`Buy the ${r.name} for ${r.price} gold`} kind="primary" disabled={hero.gold < r.price} onPress={() => buy({ type: 'buyRod', id })} />
                      )}
                    </View>
                  </View>
                );
              })
            : BAIT_IDS.map((id) => {
                const b = BAITS[id];
                const has = bait(id);
                return (
                  <View key={id} style={[page.card, styles.row, t.bait === id && has > 0 && page.cardOn]}>
                    <Icon name={id} size={46} />
                    <View style={{ flex: 1 }}>
                      <Text style={page.name}>{b.name}{has ? ` · ${has} left` : ''}</Text>
                      <Text style={page.soft}>{b.line}</Text>
                    </View>
                    <View style={{ gap: 3 }}>
                      {b.lure ? <Pips of="Lure" n={b.lure} plus /> : null}
                      {b.luck ? <Pips of="Luck" n={b.luck} plus /> : null}
                    </View>
                    <View style={[styles.act, { width: 196 }]}>
                      {has ? t.bait === id ? <Button label="Take off" says={`Stop using ${b.name}`} onPress={() => pick({ type: 'tackle', bait: null })} /> : <Button label="Use" says={`Use ${b.name}`} onPress={() => pick({ type: 'tackle', bait: id })} /> : null}
                      {skill.level < b.skill ? <Later at={b.skill} /> : <Button label={`${TIN} for ${b.price}g`} says={`Buy ${TIN} ${b.name} for ${b.price} gold`} kind="primary" disabled={hero.gold < b.price} onPress={() => buy({ type: 'buyBait', id })} />}
                    </View>
                  </View>
                );
              })}
          {on === 'bait' ? <Text style={page.soft}>One gets eaten with every catch. If a bite gets away, you keep it.</Text> : null}
        </Scroll>
      </Book>
    </Scrim>
  );
}

const catchIcon = (c: Catch): string => (c.kind === 'snack' ? c.snack : c.kind === 'scroll' ? SPELL_ICON(c.spell) : c.kind === 'gold' ? (c.bottle ? 'bottle' : 'purse') : c.junk === 'boot' ? 'junk' : 'back');

const none = () => {};
const CALM = grad('#5a45c8', '#7a66ec', '#5a45c8 55%', '#4433a0');
const NOW = grad('#ff9a1c', '#ffc24a', '#ff9a1c 55%', '#e06a00');
const SAYS = {
  cast: ['Cast', 'Tap to throw out your line'],
  wait: ['Waiting for a bite…', 'Tap to reel in'],
  pull: ['Pull!', 'Tap now!'],
  idle: ['…', ''],
} as const;

/** What the one button does just now; and over it, what's come up or what went wrong. */
export function FishHud({ hero, fishing: f, onPress }: { hero: Hero; fishing: NonNullable<HudSnapshot['fishing']>; onPress: () => void }) {
  const pad = usePadKind();
  const t = hero.fishing;
  const bait = t?.bait && t.baits?.[t.bait] ? t.bait : null;
  const now = f.does === 'pull';
  const words = f.got ? catchWords(f.got) : null;
  const last = t?.last;
  const sells = last?.skill ? sellsAt(last.skill) : [];
  const up = [last?.level && `You’re level ${last.level}!`, last?.skill && `Fishing level ${last.skill}!${sells.length ? ` Reed will sell you the ${sells.join(' and the ')} now.` : ''}`].filter(Boolean).join(' ');
  const [name, sub] = f.coming ? ['Something’s coming…', 'Wait for the float to go under'] : f.does === 'idle' ? ['Up it comes!', ''] : SAYS[f.does];
  return (
    <View pointerEvents="box-none" style={styles.fish}>
      {words && f.got ? (
        <Enter key={`got${f.n}`}>
          <Plate inner={styles.got}>
            <Icon name={catchIcon(f.got)} size={44} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.gotName} numberOfLines={1}>{words.name}</Text>
              <Text style={styles.gotLine}>{words.line}</Text>
              {up ? <Text style={styles.gotUp}>{up}</Text> : null}
            </View>
            {last ? <Text style={styles.gotXp} numberOfLines={1}>+{last.xp} XP</Text> : null}
          </Plate>
        </Enter>
      ) : f.miss ? (
        <Enter key={`miss${f.n}`}>
          <Plate inner={styles.miss}>
            <Text style={styles.gotName}>{f.miss === 'early' ? 'Too soon!' : 'Too late!'}</Text>
            <Text style={styles.gotLine}>{f.miss === 'early' ? 'Wait till the float goes under.' : 'It got away. There’s always another.'}</Text>
          </Plate>
        </Enter>
      ) : null}
      {f.does === 'idle' && (words || f.miss) ? null : (
        // (Pressed as the finger comes down: there's a bite to be quick for. With nothing for it to do as well when it's let go,
        // the quickest of taps doesn't count.)
        <Pressable onPressIn={onPress} onPress={none} hitSlop={14} style={[styles.press, GOLD]} accessibilityRole="button" accessibilityLabel={`${name}. ${sub}`}>
          {now ? <Glow round={17} out={4} /> : null}
          <View style={[styles.pressIn, now ? NOW : CALM]}>
            {pad ? <PadMark of="cross" kind={pad as PadKind} /> : <Icon name={ROD_ICON[t?.rod ?? 'spare']} size={36} />}
            <View style={{ flexShrink: 1 }}>
              <Text style={[styles.pressText, now && { fontSize: 23, lineHeight: 27 }]} numberOfLines={1}>{name}</Text>
              {sub ? <Text style={[styles.pressSub, now && { color: '#fff' }]}>{pad ? sub.replace('Tap', 'Press') : sub}</Text> : null}
            </View>
            {bait ? (
              <View style={styles.bait} accessible accessibilityLabel={`${t!.baits![bait]} ${BAITS[bait].name} left`}>
                <Icon name={bait} size={26} />
                <Text style={styles.baitLeft}>{t!.baits![bait]}</Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, width: '100%', maxWidth: 840 },
  now: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 6 },
  strong: { fontFamily: fonts.heavy, color: paper.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  act: { width: 128, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 7 },
  skill: { width: 170, gap: 2 },
  later: { ...type.small, fontFamily: fonts.heavy, color: paper.soft, textAlign: 'right' },
  using: { ...type.small, fontFamily: fonts.heavy, color: '#b05a00' },
  pips: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  pipsName: { ...type.small, fontFamily: fonts.heavy, color: paper.text, width: 52, fontSize: 12.5 },
  pip: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: INK, backgroundColor: 'rgba(60,40,20,0.14)' },
  fish: { alignItems: 'center', gap: 7, maxWidth: 420 },
  got: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 14, paddingVertical: 5 },
  miss: { alignItems: 'center', paddingHorizontal: 18, paddingVertical: 5 },
  gotName: { ...type.name, ...shade, fontSize: 17, lineHeight: 21, color: '#ffe9a8' },
  gotLine: { ...type.small, color: '#ffffff', fontSize: 13, lineHeight: 17 },
  gotUp: { ...type.small, fontFamily: fonts.heavy, color: '#9fe0ff', fontSize: 13, lineHeight: 17 },
  gotXp: { ...type.name, ...shade, flexShrink: 0, fontSize: 15, lineHeight: 19, color: '#9fe0ff' },
  press: { borderRadius: 17, borderWidth: 2, borderColor: INK, padding: 2.5 },
  pressIn: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 12.5, borderWidth: 1.5, borderColor: INK, paddingLeft: 7, paddingRight: 14, paddingVertical: 4, minHeight: 46 },
  pressText: { ...type.name, ...shade, fontSize: 17, lineHeight: 21, color: '#ffffff', textShadowRadius: 1 },
  pressSub: { ...type.small, fontFamily: fonts.heavy, color: '#ffe9a8', fontSize: 12 },
  bait: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 4 },
  baitLeft: { fontFamily: fonts.heavy, fontSize: 14, color: '#ffffff' },
});
