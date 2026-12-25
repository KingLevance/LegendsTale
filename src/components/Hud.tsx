/* The heads-up displays over the world: one for Magacia (who you are, what you can afford, who's nearby to talk to)
   and one for battle (health and mana, how the fight is going, news from the field). */
import React from 'react';
import { Pressable as Plain, StyleSheet, Text, View } from 'react-native';
import { Press as Pressable } from '../ui/Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ELEMENT_COLOR, NATIONS, RANKS, SPELLS } from '../engine/content';
import { MAGIC } from '../engine/schools';
import { letterFor, storyOf, towerOpen } from '../engine/story';
import { rankOf, RESONANCE_NAME, RESONANCE_POWER, topLevel, xpToNext } from '../engine/game';
import { titled } from '../engine/stairgifts';
import type { ContractDef, Element, GameState, SpellId } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { SPELL_ICON, STATION_ICON } from '../ui/icons';
import { Mark, WeakTo } from './Elements';
import { Tracker } from './Quests';
import { colors, hud as hudTheme, radius, spacing } from '../ui/theme';
import { BLOOD } from '../world/blood';
import { SPEAKER, type ExamView } from '../world/exam';
import { togglePerf, type HudSnapshot } from '../world/runtime';

function Bar({ value, max, color, height = 9 }: { value: number; max: number; color: string; height?: number }) {
  return (
    <View style={[styles.bar, { height, borderRadius: height / 2 }]}>
      <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, value / max)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + spacing.sm, paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md, paddingBottom: insets.bottom + spacing.sm }]}>
      {children}
    </View>
  );
}

/** How big the badges in the corner of the screen are. */
const CORNER = 44;

/** What the arrow's pointing to, under it. */
function WaySays({ text }: { text: string | null }) {
  return text ? (
    <View pointerEvents="none" style={styles.way}>
      <Text style={styles.wayText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  ) : null;
}

/** The arrow: shown, or not. */
function GuideButton({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={4} style={styles.corner} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel="Quest arrow">
      <View style={!on && { opacity: 0.45 }}>
        <Icon name="signpost" size={CORNER} />
      </View>
      {!on && <View pointerEvents="none" style={styles.struck} />}
    </Pressable>
  );
}

function CornerButton({ label, onPress, icon }: { label: string; onPress: () => void; icon: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={4} style={styles.corner} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={CORNER} />
    </Pressable>
  );
}

export function HubHud({ state, hud, onTalk, onMenu, onWardrobe, onNotes, onGuide, school, tower, lodge, borrowed }: { state: GameState; hud: HudSnapshot; onTalk: () => void; onMenu: () => void; onWardrobe: () => void; onNotes: () => void; onGuide: () => void; school?: Element; tower?: boolean; lodge?: 'lodge' | 'room' | 'study'; borrowed?: string }) {
  const { hero } = state;
  const rank = rankOf(hero.renown);
  const next = RANKS[rank + 1];
  return (
    <Frame>
      <View pointerEvents="box-none" style={styles.top}>
        <View pointerEvents="box-none">
        <View pointerEvents="none" style={styles.panel}>
          <Text style={styles.name}>
            {titled(hero)} · {RANKS[rank].name}
          </Text>
          <Bar value={hero.renown - RANKS[rank].renown} max={next ? next.renown - RANKS[rank].renown : 1} color={colors.trim} />
          <Text style={styles.small}>{next ? `Renown ${hero.renown} / ${next.renown} to ${next.name}` : `Renown ${hero.renown} · the highest rank`}</Text>
          <Bar value={topLevel(hero) ? 1 : hero.xp} max={topLevel(hero) ? 1 : xpToNext(hero.level)} color={colors.accent} height={6} />
          <Text style={styles.small}>
            Level {hero.level}{topLevel(hero) ? ' (max)' : ''} · <Text style={{ color: colors.gold }}>{hero.gold} gold</Text>
          </Text>
        </View>
        <Tracker hero={hero} onPress={onNotes} />
        </View>
        <View pointerEvents="none" style={styles.place}>
          <Text style={styles.placeName}>{lodge ? (lodge === 'room' ? 'YOUR ROOM' : lodge === 'study' ? 'VENN’S ROOM' : 'LANTERN HOUSE') : tower ? 'THE TOWER' : school ? MAGIC[school].hall.toUpperCase() : 'MAGACIA'}</Text>
          <Text style={styles.small}>{lodge ? (lodge !== 'lodge' ? 'Lantern House' : 'Where the mages for hire live') : tower ? 'Where the Concord meets' : school ? `School of ${school} magic` : 'City of mages for hire'}</Text>
          {/* (Here, and not under the quest: that corner's full, with the jump button right below it.) */}
          {hud.used ? <Text style={styles.used}>Last used: {hud.used}</Text> : null}
        </View>
        <View style={styles.corners}>
          <GuideButton on={!hero.unguided} onPress={onGuide} />
          <CornerButton label="Notebook" onPress={onNotes} icon="notes" />
          <CornerButton label="Inventory" onPress={onWardrobe} icon="bag" />
          <CornerButton label="Menu" onPress={onMenu} icon="menu" />
        </View>
      </View>
      <View pointerEvents="box-none" style={styles.bottomCenter}>
        {hud.yard && (borrowed || !hud.way) ? (
          <Text style={styles.hint} pointerEvents="none">
            {borrowed ? `Trying out: ${borrowed} · ` : 'Training yard · '}special always ready · no spell cooldowns
          </Text>
        ) : hud.near ? (
          <Pressable onPress={onTalk} style={styles.talk} accessibilityRole="button" accessibilityLabel={`Visit ${hud.near.name}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name={STATION_ICON[hud.near.id]} size={26} />
              <Text style={styles.talkText}>{hud.near.name}</Text>
            </View>
            <Text style={styles.small}>{hud.near.id === 'bed' ? (hud.lying ? 'Tap to get up' : 'Tap to lie down') : hud.near.id === 'leave' ? 'Tap to go out' : hud.near.id === 'lodge' || hud.near.id === 'mine' || hud.near.id === 'study' ? 'Tap to go in' : hud.near.id === 'neighbor' ? (storyOf(hero).wrote ? 'Tap to slip the letter under it' : 'Tap to knock') : hud.near.id === 'desk' ? (letterFor(hero) && !storyOf(hero).wrote ? 'Tap to write to Perrin' : 'Tap to read your notebook') : hud.near.id === 'tower' ? (towerOpen(hero) ? 'Tap to go in' : 'By invitation only') : hud.near.id === 'school' ? `School of ${hud.near.school} · tap to go in` : `Tap to talk${hud.near.id === 'rook' ? '' : ` to ${hud.near.keeper}`}`}</Text>
          </Pressable>
        ) : hud.way ? null : (
          <Text style={styles.hint} pointerEvents="none">
            {lodge || tower ? 'The door’s behind you.' : school ? `Talk to ${MAGIC[school].teacher} to learn a spell. The door’s behind you.` : 'Learn a spell at one of the eight schools, then take a contract at the Guild Board.'}
          </Text>
        )}
      </View>
      {hud.drawn && <MyDraw lot={hud.drawn} />}
      {!(hud.yard && borrowed) && <WaySays text={hud.way} />}
    </Frame>
  );
}

function Banner({ owner, progress, mine, theirs }: { owner: -1 | 0 | 1; progress: number; mine: string; theirs: string }) {
  const side = progress >= 0 ? mine : theirs;
  return (
    <View style={[styles.pip, { borderColor: owner === 0 ? mine : owner === 1 ? theirs : '#ddd' }]}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${Math.abs(progress) * 100}%`, backgroundColor: side }} />
    </View>
  );
}

/** The License exam: what Venn or Rook is saying (a tap moves it on), what you're to do and how much of it is done; and,
    against Rook, their health. */
export function ExamHud({ hud, exam, onHurry, onSkip }: { hud: HudSnapshot; exam: ExamView; onHurry: () => void; onSkip: () => void }) {
  return (
    <Frame>
      <View pointerEvents="box-none" style={styles.top}>
        <View pointerEvents="none" style={[styles.panel, { width: 172 }]}>
          <Bar value={hud.hp} max={hud.maxHp} color={colors.hp} height={11} />
          <Text style={styles.small}>Health {hud.hp}/{hud.maxHp}</Text>
          <Bar value={hud.mana} max={hud.maxMana} color={colors.mana} />
          <Text style={styles.small}>Mana {hud.mana}/{hud.maxMana}</Text>
          {exam.fight !== 'none' || exam.teach.includes('special') ? (
            <>
              <Bar value={hud.surge} max={1} color={hud.surge >= 1 ? '#ffe27a' : '#b388ff'} />
              <Text style={[styles.small, hud.surge >= 1 && { color: '#ffe27a', fontWeight: '800' }]}>{hud.surge >= 1 ? `${hud.special} ready!` : hud.special}</Text>
            </>
          ) : null}
        </View>

        <View pointerEvents="box-none" style={styles.exam}>
          {exam.foe !== null && (
            <View pointerEvents="none" style={styles.rival} accessibilityLabel={`Perrin Rook, ${Math.round(exam.foe * 100)}% health`}>
              <Text style={styles.rivalName}>PERRIN ROOK</Text>
              <Bar value={exam.foe} max={1} color="#a47cff" height={10} />
            </View>
          )}
          {exam.who ? (
            <Pressable onPress={onHurry} style={[styles.say, { borderColor: exam.color }]} accessibilityRole="button" accessibilityLabel={`${exam.who}: ${exam.text} Tap to go on`}>
              <Text style={[styles.sayWho, { color: exam.color }]}>{exam.who}</Text>
              <Text style={styles.sayText}>{exam.text}</Text>
            </Pressable>
          ) : null}
          {exam.hint ? (
            <Text pointerEvents="none" style={styles.warn}>
              {exam.hint}
            </Text>
          ) : null}
          {exam.task && exam.foe === null ? (
            <View pointerEvents="none" style={[styles.task, exam.done && styles.taskDone]}>
              <Text style={styles.taskText}>
                {exam.done ? '✓  ' : ''}
                {exam.task}
              </Text>
              {exam.need > 1 ? (
                <View style={styles.pips}>
                  {Array.from({ length: exam.need }, (_, i) => (
                    <View key={i} style={[styles.dot, i < exam.count && styles.dotOn]} />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }} pointerEvents="box-none">
          <Pressable onPress={onSkip} style={styles.skip} accessibilityRole="button" accessibilityLabel="Skip the exam">
            <Text style={[styles.skipText, { fontSize: 14, fontWeight: '800' }]}>Skip</Text>
          </Pressable>
          <Text style={[styles.small, hudTheme.shadow]} pointerEvents="none">
            Part {Math.max(1, exam.part)} of {exam.parts}
          </Text>
        </View>
      </View>
    </Frame>
  );
}

/** Perrin Rook on a contract: their health, if it's you they've come for, and what they're saying. */
/** The blood type that's come up (or the ones going by, till it does): a drop as full as that kind is common. */
function BloodDrop({ lot }: { lot: NonNullable<HudSnapshot['lot']> }) {
  const { name, odds } = BLOOD[lot.type];
  const rare = lot.up && odds <= 3;
  return (
    <View pointerEvents="none" style={styles.lot} accessibilityLiveRegion="polite" accessibilityLabel={lot.up ? `Blood type ${lot.type}: ${name}` : 'Rolling a blood type'}>
      <View style={[styles.drop, lot.up && { transform: [{ rotate: '45deg' }, { scale: 1.12 }] }, rare && { borderColor: '#ffd36a' }]}>
        <View style={[styles.dropFill, { height: 14 + odds * 0.62 }]} />
        <Text style={styles.dropType}>{lot.type}</Text>
      </View>
      {lot.up && (
        <View>
          <Text style={[styles.lotName, rare && { color: '#ffd36a' }]}>{name}</Text>
          <Text style={styles.lotOdds}>{odds} in 100</Text>
        </View>
      )}
    </View>
  );
}

/** What's come up in your own hand: down at your feet, out of the way of his. */
export function MyDraw({ lot }: { lot: NonNullable<HudSnapshot['drawn']> }) {
  return (
    <View pointerEvents="none" style={styles.drawn}>
      <BloodDrop lot={lot} />
    </View>
  );
}

/** Scales of Truth: which way they lean, and how long there is to change it. */
export function Weighed({ scales }: { scales: NonNullable<HudSnapshot['scales']> }) {
  const { lean, left } = scales;
  const says = Math.abs(lean) < 0.05 ? 'IN THE BALANCE' : lean > 0 ? 'IN YOUR FAVOUR' : 'AGAINST YOU';
  const color = Math.abs(lean) < 0.05 ? '#ffffff' : lean > 0 ? '#ffd860' : '#ff7a6a';
  return (
    <View pointerEvents="none" style={styles.weighed} accessibilityLabel={`Scales of Truth: ${says.toLowerCase()}, ${left} seconds left`}>
      <Text style={[styles.weighedSays, { color }]}>
        {says} · {left}
      </Text>
      <View style={styles.weighedRow}>
        <Text style={[styles.weighedEnd, { color: '#ff9a8c', textAlign: 'right' }]}>TAKEN</Text>
        <View style={styles.weighedBar}>
          <View style={[styles.weighedFill, lean < 0 ? { right: '50%', backgroundColor: '#ff5a4a' } : { left: '50%', backgroundColor: '#ffc93c' }, { width: `${Math.abs(lean) * 50}%` }]} />
          <View style={styles.weighedMid} />
        </View>
        <Text style={[styles.weighedEnd, { color: '#ffe08a' }]}>DEALT</Text>
      </View>
    </View>
  );
}

function RivalTalk({ rival, lot, onHurry }: { rival: NonNullable<HudSnapshot['rival']>; lot: HudSnapshot['lot']; onHurry: () => void }) {
  return (
    <View pointerEvents="box-none" style={styles.rivalTalk}>
      {rival.foe !== null && (
        <View pointerEvents="none" style={styles.rival} accessibilityLabel={`${rival.name}, ${Math.round(rival.foe * 100)}% health`}>
          <View style={styles.rivalRow}>
            {rival.element && <Mark of={rival.element} size={18} />}
            <Text style={styles.rivalName}>{rival.name.toUpperCase()}</Text>
            {rival.element && <WeakTo of={rival.element} size={18} />}
          </View>
          <Bar value={rival.foe} max={1} color={rival.name === SPEAKER.arbiter.name || rival.name === SPEAKER.king.name ? '#ffc94a' : rival.who === rival.name ? rival.color : '#a47cff'} height={9} />
        </View>
      )}
      {rival.text ? (
        <Pressable onPress={onHurry} style={[styles.say, { borderColor: rival.color, paddingVertical: 5 }]} accessibilityRole="button" accessibilityLabel={`${rival.who}: ${rival.text} Tap to go on`}>
          {(rival.foe === null || rival.who !== rival.name) && <Text style={[styles.sayWho, { color: rival.color }]}>{rival.who}</Text>}
          <Text style={[styles.sayText, { fontSize: 13, lineHeight: 17 }]}>{rival.text}</Text>
        </Pressable>
      ) : null}
      {lot && <BloodDrop lot={lot} />}
      {rival.hint ? (
        <Text pointerEvents="none" style={styles.warn}>
          {rival.hint}
        </Text>
      ) : null}
    </View>
  );
}

/** A scroll's been read: what you've learned. */
function ScrollCard({ id }: { id: SpellId }) {
  const s = SPELLS[id];
  return (
    <View pointerEvents="none" style={[styles.say, styles.scroll, { borderColor: ELEMENT_COLOR[s.element] }]} accessibilityLabel={`Scroll found. You've learned ${s.name}`}>
      <Icon name={SPELL_ICON(id)} size={34} />
      <View>
        <Text style={[styles.sayWho, { color: ELEMENT_COLOR[s.element] }]}>Scroll found! You’ve learned</Text>
        <Text style={styles.scrollName}>{s.name}</Text>
      </View>
    </View>
  );
}

export function BattleHud({ hud, contract, guided, onGuide, onRetreat, onHurry }: { hud: HudSnapshot; contract: ContractDef; guided: boolean; onGuide: () => void; onRetreat: () => void; onHurry: () => void }) {
  const mine = NATIONS[contract.employer];
  const theirs = contract.enemy ? NATIONS[contract.enemy] : null;
  return (
    <Frame>
      <View pointerEvents="box-none" style={styles.top}>
        <Plain style={[styles.panel, { width: 190 }, hud.sneaking && { opacity: 0 }]} onPress={togglePerf} accessibilityLabel="Health and mana">
          <Bar value={hud.hp} max={hud.maxHp} color={colors.hp} height={11} />
          <Text style={styles.small}>
            Health {hud.hp}/{hud.maxHp}
            {hud.shield > 0 ? ` · shield ${hud.shield}` : ''}
          </Text>
          <Bar value={hud.mana} max={hud.maxMana} color={colors.mana} />
          <Text style={styles.small}>
            Mana {hud.mana}/{hud.maxMana}
          </Text>
          {hud.special ? (
            <>
              <Bar value={hud.surge} max={1} color={hud.surge >= 1 ? '#ffe27a' : '#b388ff'} />
              <Signed name="special" style={[styles.small, hud.surge >= 1 && { color: '#ffe27a', fontWeight: '800' }]}>{hud.surge >= 1 ? `${hud.special} ready!` : `${hud.special} ${Math.floor(hud.surge * 100)}%`}</Signed>
            </>
          ) : null}
          {hud.resonance > 0 ? <Text style={[styles.small, { color: '#ffe27a', fontWeight: '800' }]}>✦ {RESONANCE_NAME[hud.resonance]} · power +{Math.round((RESONANCE_POWER[hud.resonance] - 1) * 100)}%</Text> : null}
          {hud.slices > 0 ? <Signed name="sword" style={[styles.small, { color: '#ff7a86', fontWeight: '800' }]}>Souls in the blade · {hud.slices} {hud.slices === 1 ? 'slice' : 'slices'}</Signed> : null}
          {hud.stored > 0 ? <Text style={[styles.small, { color: '#fff0b8', fontWeight: '800' }]}>In the mirror · {hud.stored} damage</Text> : null}
          {hud.perf ? <Text style={styles.small}>{hud.perf}</Text> : null}
          {hud.used ? <Text style={styles.small}>Last used: {hud.used}</Text> : null}
        </Plain>

        <View pointerEvents="box-none" style={styles.score}>
          {hud.tickets && theirs ? (
            <>
              <View style={styles.scoreRow}>
                <Text style={[styles.side, { color: mine.color }]} numberOfLines={1}>
                  {mine.name}
                </Text>
                <Text style={styles.count}>{hud.tickets[0]}</Text>
                <View style={styles.pips}>
                  {hud.points.map((p, i) => (
                    <Banner key={i} owner={p.owner} progress={p.progress} mine={mine.color} theirs={theirs.color} />
                  ))}
                </View>
                <Text style={styles.count}>{hud.tickets[1]}</Text>
                <Text style={[styles.side, { color: theirs.color, textAlign: 'right' }]} numberOfLines={1}>
                  {theirs.name}
                </Text>
              </View>
              <View style={styles.scoreRow}>
                <View style={{ flex: 1 }}>
                  <Bar value={hud.tickets[0]} max={hud.reserves} color={mine.color} height={6} />
                </View>
                <View style={{ width: 8 }} />
                <View style={{ flex: 1, transform: [{ scaleX: -1 }] }}>
                  <Bar value={hud.tickets[1]} max={hud.reserves} color={theirs.color} height={6} />
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.count}>
              {hud.sneaking ? hud.siege?.label : hud.siege?.label ? `${hud.siege.label} · ${'♥\uFE0E'.repeat(Math.max(0, hud.lives))}` : `Wave ${hud.wave}/${hud.waves} · ${hud.foesLeft} left · ${'♥\uFE0E'.repeat(Math.max(0, hud.lives))}`}
            </Text>
          )}
          {hud.scroll && <ScrollCard id={hud.scroll} />}
          {hud.rival ? <RivalTalk rival={hud.rival} lot={hud.lot} onHurry={onHurry} /> : hud.feed.map((line, i) => (
            <Text key={`${i}${line}`} style={[styles.feed, { opacity: 1 - i * 0.3 }]} numberOfLines={1}>
              {line}
            </Text>
          ))}
          {hud.lock && !(hud.rival && hud.rival.foe !== null && hud.lock.name === hud.rival.name) && (
            <View style={styles.lock}>
              <View style={styles.lockRow}>
                {hud.lock.element ? <Mark of={hud.lock.element} /> : <Text style={styles.lockName}>◆</Text>}
                <Text style={[styles.lockName, { flexShrink: 1 }]} numberOfLines={1}>
                  {hud.lock.name}
                </Text>
                {hud.lock.element && <WeakTo of={hud.lock.element} />}
              </View>
              <Bar value={hud.lock.hp} max={hud.lock.maxHp} color={colors.hp} height={6} />
            </View>
          )}
          {!hud.lock && hud.facing && hud.rival?.foe == null && (
            <View style={[styles.lock, styles.lockRow, styles.facing]}>
              <Mark of={hud.facing.element} />
              <Text style={[styles.lockName, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
                {hud.facing.name}
              </Text>
              <WeakTo of={hud.facing.element} />
            </View>
          )}
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }} pointerEvents="box-none">
          <View style={styles.corners} pointerEvents="box-none">
            {hud.guides && <GuideButton on={guided} onPress={onGuide} />}
            <CornerButton label="Retreat" onPress={onRetreat} icon="retreat" />
          </View>
          {!hud.sneaking && (
            <Signed name="fallen" style={[styles.small, hudTheme.shadow]}>
              {hud.kills} · <Text style={{ color: colors.gold }}>{hud.loot}g</Text>
            </Signed>
          )}
          {!hud.sneaking && <View pointerEvents="none" style={styles.dealt} accessibilityLabel={`Damage done: ${hud.dealt}`}>
            <Text style={styles.dealtLabel}>DAMAGE</Text>
            <Text style={styles.dealtValue}>{hud.dealt.toLocaleString('en-US')}</Text>
          </View>}
        </View>
      </View>
      {hud.drawn && <MyDraw lot={hud.drawn} />}
      {hud.clash === null && <WaySays text={hud.way} />}
      {hud.down > 0 && !hud.over && (
        <View pointerEvents="none" style={styles.down}>
          <Text style={styles.downTitle}>The portal has you!</Text>
          <Text style={styles.small}>{hud.tickets || hud.lives > 0 ? `Back through it in ${Math.ceil(hud.down)}…` : 'Out of lives: it’s taking you home.'}</Text>
        </View>
      )}
    </Frame>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  panel: { backgroundColor: hudTheme.panel, borderColor: hudTheme.rim, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, width: 236, gap: 3 },
  name: { color: colors.text, fontWeight: '800', fontSize: 13 },
  small: { color: colors.muted, fontSize: 11 },
  used: { color: '#fff8ea', fontSize: 11, fontWeight: '700', marginTop: 2, textShadowColor: '#000', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  // (No box behind it: the figures stand on their own, shadowed, as the move banner's total does.)
  dealt: { alignItems: 'flex-end', paddingHorizontal: 8, paddingVertical: 3 },
  dealtLabel: { color: '#fff8ea', fontSize: 8, fontWeight: '900', letterSpacing: 1.5, textShadowColor: '#000', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  dealtValue: { color: '#ffe9a0', fontSize: 17, fontWeight: '900', fontStyle: 'italic', fontVariant: ['tabular-nums'], textShadowColor: '#000', textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 }, paddingHorizontal: 6, marginHorizontal: -6, paddingVertical: 3, marginVertical: -3 },
  bar: { backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  fill: { height: '100%' },
  place: { alignItems: 'center' },
  placeName: { color: colors.trim, fontWeight: '900', fontSize: 18, letterSpacing: 4, ...hudTheme.shadow },
  corner: { width: CORNER, height: CORNER, alignItems: 'center', justifyContent: 'center' },
  skip: { backgroundColor: hudTheme.panel, borderColor: hudTheme.rim, borderWidth: 1, borderRadius: radius.md, width: 64, height: 44, alignItems: 'center', justifyContent: 'center' },
  skipText: { color: colors.text },
  struck: { position: 'absolute', width: 46, height: 5, borderRadius: 3, borderWidth: 1, borderColor: '#140c06', backgroundColor: '#ff4a4a', transform: [{ rotate: '-45deg' }] },
  corners: { flexDirection: 'row', gap: spacing.sm },
  bottomCenter: { position: 'absolute', left: 0, right: 0, bottom: 18, alignItems: 'center' },
  talk: { backgroundColor: 'rgba(138,106,31,0.92)', borderColor: colors.trim, borderWidth: 2, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, alignItems: 'center' },
  talkText: { color: colors.text, fontWeight: '800', fontSize: 15 },
  hint: { color: colors.text, fontSize: 13, ...hudTheme.shadow },
  score: { flex: 1, maxWidth: 420, alignItems: 'center', gap: 3 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'stretch' },
  side: { flex: 1, fontWeight: '800', fontSize: 11, ...hudTheme.shadow },
  count: { color: colors.text, fontWeight: '900', fontSize: 15, ...hudTheme.shadow },
  pips: { flexDirection: 'row', gap: 4 },
  pip: { width: 16, height: 20, borderRadius: 4, borderWidth: 2, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  scroll: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  scrollName: { color: '#fff', fontSize: 17, fontWeight: '900' },
  feed: { color: colors.text, fontSize: 12, ...hudTheme.shadow },
  rivalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  lockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  facing: { width: undefined, borderColor: 'rgba(255,255,255,0.18)', paddingVertical: 2 },
  lock: { minWidth: 160, maxWidth: 260, gap: 2, marginTop: 2, backgroundColor: hudTheme.panel, borderColor: 'rgba(255,106,74,0.7)', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  lockName: { color: '#ff8a6a', fontWeight: '800', fontSize: 12, textAlign: 'center' },
  exam: { flex: 1, maxWidth: 430, alignItems: 'center', gap: 6 },
  say: { backgroundColor: hudTheme.panel, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 7, alignSelf: 'stretch' },
  sayWho: { fontSize: 11, fontWeight: '900', letterSpacing: 0.6 },
  sayText: { color: colors.text, fontSize: 14, fontWeight: '600', lineHeight: 19 },
  task: { backgroundColor: 'rgba(138,106,31,0.9)', borderColor: colors.trim, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: 5, alignItems: 'center', gap: 4 },
  taskDone: { backgroundColor: 'rgba(38,122,66,0.92)', borderColor: colors.good },
  taskText: { color: colors.text, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: '#ffe9a8' },
  dotOn: { backgroundColor: '#ffe27a' },
  warn: { color: '#ffb27a', fontSize: 14, fontWeight: '900', textAlign: 'center', ...hudTheme.shadow },
  rival: { alignSelf: 'stretch', gap: 3 },
  rivalTalk: { alignSelf: 'stretch', alignItems: 'center', gap: 4, marginTop: 2 },
  way: { position: 'absolute', left: 0, right: 0, bottom: 6, alignItems: 'center' },
  wayText: { color: '#ffe81a', fontSize: 14, fontWeight: '900', textShadowColor: '#2a2200', textShadowRadius: 3, textShadowOffset: { width: 1, height: 1 } },
  drawn: { position: 'absolute', left: 0, right: 0, bottom: 10, alignItems: 'center' },
  weighed: { position: 'absolute', left: 0, right: 0, top: 74, alignItems: 'center', gap: 3 },
  weighedSays: { fontSize: 13, fontWeight: '900', letterSpacing: 1.5, ...hudTheme.shadow },
  weighedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weighedEnd: { width: 44, fontSize: 10, fontWeight: '900', letterSpacing: 1, ...hudTheme.shadow },
  weighedBar: { width: 150, height: 11, borderRadius: 6, borderWidth: 2, borderColor: '#ffe9b0', backgroundColor: 'rgba(20,14,34,0.75)', overflow: 'hidden' },
  weighedFill: { position: 'absolute', top: 0, bottom: 0 },
  weighedMid: { position: 'absolute', top: 0, bottom: 0, left: '50%', width: 2, marginLeft: -1, backgroundColor: '#ffffff' },
  lot: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 50, marginTop: 4 },
  // (A square with one sharp corner, stood on its end.)
  drop: { width: 38, height: 38, borderRadius: 19, borderTopLeftRadius: 2, borderWidth: 2, borderColor: '#ffffff', backgroundColor: '#fff4f4', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  dropFill: { position: 'absolute', left: -12, right: -12, bottom: -12, backgroundColor: '#e02440', transform: [{ rotate: '-45deg' }] },
  dropType: { transform: [{ rotate: '-45deg' }], color: '#3a0410', fontSize: 14, fontWeight: '900' },
  lotName: { color: '#ffb3bd', fontSize: 15, fontWeight: '900', ...hudTheme.shadow },
  lotOdds: { color: '#ffffff', fontSize: 11, fontWeight: '700', ...hudTheme.shadow },
  rivalName: { color: '#d9c8ff', fontSize: 12, fontWeight: '900', letterSpacing: 3, textAlign: 'center', ...hudTheme.shadow },
  // Low on the screen, out of the way of the beam and the portal above.
  down: { position: 'absolute', bottom: 22, left: 0, right: 0, alignItems: 'center' },
  downTitle: { color: '#e6d6ff', fontSize: 22, fontWeight: '900', ...hudTheme.shadow },
});
