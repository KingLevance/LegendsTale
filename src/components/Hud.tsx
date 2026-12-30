/* The heads-up displays over the world: one for Magacia (who you are, what you can afford, who's nearby to talk to)
   and one for battle (health and mana, how the fight is going, news from the field). */
import React from 'react';
import { type LayoutChangeEvent, Pressable as Plain, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press as Pressable } from '../ui/Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { footOf } from '../ui/buttons';
import { useButtonLayout } from '../ui/layout';
import { ELEMENT_COLOR, NATIONS, RANKS, SPELLS } from '../engine/content';
import { cellsOpen } from '../engine/cells';
import { bagDue } from '../engine/bag';
import { trackedGoal } from '../engine/goal';
import { MAGIC } from '../engine/schools';
import { letterFor, storyOf, towerOpen } from '../engine/story';
import { outfitSeen, rankOf, RESONANCE_NAME, RESONANCE_POWER, topLevel, xpToNext } from '../engine/game';
import { goesBy } from '../engine/stairgifts';
import type { Action, ContractDef, Element, GameState, Hero, SpellId } from '../engine/types';
import { usePadKind } from '../pad/usePad';
import { Glow } from '../ui/Glow';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON, stationIcon } from '../ui/icons';
import { Amount, Art, Bar, Button, Enter, Outlined, Pill, Plate, Say } from '../ui/kit';
import { FishHud } from './Dock';
import { Tracker } from './Quests';
import { colors, fonts, GOLD, grad, INK, shade, spacing, type } from '../ui/theme';
import { BLOOD } from '../world/blood';
import type { ExamView } from '../world/exam';
import { togglePerf, type HudSnapshot } from '../world/runtime';

function Frame({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + spacing.sm, paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md, paddingBottom: insets.bottom + spacing.sm }]}>
      {children}
    </View>
  );
}

/** How much of the top of the screen's taken up in the middle, as a share of it, each time that changes: whatever's drawn over
    a foe's head keeps below it (see plate.ts). `sides`: and how far in from the left and the right it's clear of the notch, the
    same way. */
type Taken = (share: number, sides: [number, number]) => void;
function useTaken(onTaken: Taken) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (e: LayoutChangeEvent) => onTaken((insets.top + spacing.sm + e.nativeEvent.layout.height + 3) / height, [insets.left / height, insets.right / height]);
}

/** How big the badges in the corner of the screen are. */
const CORNER = 44;

/** What the arrow's pointing to, under it. */
function WaySays({ text }: { text: string | null }) {
  return text ? (
    <View pointerEvents="none" style={styles.way}>
      <Outlined style={styles.wayText} line={1.5}>{text}</Outlined>
    </View>
  ) : null;
}

/** You, in the corner: the form you're in, and your level on a shield. */
const Face = ({ hero, size = 52 }: { hero: Hero; size?: number }) => (
  <View accessible accessibilityLabel={`Level ${hero.level}`} style={{ width: size, height: size + 6 }}>
    <Icon name={OUTFIT_ICON(outfitSeen(hero).id)} size={size} />
    <View style={styles.level}>
      <Art of="level" w={25} h={26.5} style={StyleSheet.absoluteFill} />
      <Text style={styles.levelText}>{hero.level}</Text>
    </View>
  </View>
);
/** A line of something that's true just now, under your bars. */
const Note = ({ children, color = colors.text, icon }: { children: React.ReactNode; color?: string; icon?: string }) => (
  <Pill style={styles.note}>
    {icon ? <Icon name={icon} size={15} /> : null}
    <Text style={[styles.noteText, { color }]}>{children}</Text>
  </Pill>
);
/** Health, mana, and the special move. */
function Vitals({ hud, hero, special }: { hud: HudSnapshot; hero: Hero; special: boolean }) {
  const ready = hud.surge >= 1;
  return (
    <View style={styles.vitals}>
      <Face hero={hero} />
      <View style={styles.bars}>
        <Bar of="hp" lag value={hud.hp} max={hud.maxHp} height={18} label={`${hud.hp}/${hud.maxHp}${hud.shield > 0 ? `  +${hud.shield}` : ''}`} />
        <Bar of="mana" value={hud.mana} max={hud.maxMana} height={15} label={`${hud.mana}/${hud.maxMana}`} />
        {special ? <Bar of={ready ? 'ready' : 'surge'} value={hud.surge} max={1} height={15} label={ready ? `${hud.special} ready!` : `${hud.special} ${Math.floor(hud.surge * 100)}%`} /> : null}
      </View>
    </View>
  );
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

function CornerButton({ label, onPress, icon, glow = false }: { label: string; onPress: () => void; icon: string; /** It's what you're being asked to press. */ glow?: boolean }) {
  return (
    <Pressable first={glow} onPress={onPress} hitSlop={4} style={styles.corner} accessibilityRole="button" accessibilityLabel={label}>
      {glow && <Glow round={CORNER / 2} />}
      <Icon name={icon} size={CORNER} />
    </Pressable>
  );
}

const TALK = grad('#5a45c8', '#7a66ec', '#5a45c8 55%', '#4433a0');
const Hint = ({ children }: { children: string }) => (
  <View pointerEvents="none">
    <Pill style={styles.hint}>
      <Text style={styles.hintText}>{children}</Text>
    </Pill>
  </View>
);

export function HubHud({ state, dispatch, hud, onTalk, onMenu, onWardrobe, onNotes, onGuide, school, tower, cellar, cells, lodge, borrowed, away }: { /** Something else is up over all this: a talk, a page. */ away?: boolean; state: GameState; dispatch: (a: Action) => void; hud: HudSnapshot; onTalk: () => void; onMenu: () => void; onWardrobe: () => void; onNotes: () => void; onGuide: () => void; school?: Element; tower?: boolean; cellar?: boolean; cells?: boolean; lodge?: 'lodge' | 'room' | 'study' | 'pets'; borrowed?: string }) {
  const { hero } = state;
  const rank = rankOf(hero.renown);
  const next = RANKS[rank + 1];
  const called = goesBy(hero);
  const renown = hero.renown.toLocaleString('en-US');
  const gold = <Amount of="coin" size={16} text={{ fontSize: 13.5 }}>{hero.gold.toLocaleString('en-US')}</Amount>;
  const packing = trackedGoal(hero)?.who === 'bag' && bagDue(hero).length > 0;
  const pad = usePadKind();
  // (A pet's nearly always by you, so it's a slip in the corner, with the quest, and not a sign.)
  const pet = hud.near?.id === 'pet' ? hud.near : null;
  return (
    <Frame>
      <View pointerEvents="box-none" style={styles.top}>
        <View pointerEvents="box-none">
        <View pointerEvents="none" style={styles.you}>
          <View style={styles.youFace}>
            <Face hero={hero} size={58} />
          </View>
          <Plate inner={styles.youIn}>
            {/* (What they go by has a line to itself: the gold goes up by the name for it, and the rank on to the bar.) */}
            <View style={styles.youName}>
              <Text style={[styles.name, { flex: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={called ? 0.65 : 0.8}>{hero.name}</Text>
              {called ? gold : null}
            </View>
            <View style={styles.youTop}>
              <Text style={styles.rank} numberOfLines={1}>{called ?? `${RANKS[rank].name}${topLevel(hero) ? ' · highest level' : ''}`}</Text>
              {called ? null : gold}
            </View>
            <Bar of="gold" value={hero.renown - RANKS[rank].renown} max={next ? next.renown - RANKS[rank].renown : 1} height={14} label={called ? `${RANKS[rank].name} · ${next ? `${renown} / ${next.renown.toLocaleString('en-US')}` : `Renown ${renown}`}` : next ? `${renown} / ${next.renown.toLocaleString('en-US')} to ${next.name}` : `Renown ${renown}`} />
            <Bar of="xp" value={topLevel(hero) ? 1 : hero.xp} max={topLevel(hero) ? 1 : xpToNext(hero.level)} height={8} />
          </Plate>
        </View>
        <Tracker hero={hero} dispatch={dispatch} pet={pet?.pet && !away ? { kind: pet.pet, name: pet.name, says: lodge === 'pets' ? `Say hello to ${pet.name}` : `Pet or feed ${pet.name}`, onPress: onTalk } : null} />
        </View>
        <View pointerEvents="none" style={styles.place}>
          <Outlined style={styles.placeName}>{lodge ? (lodge === 'room' ? 'YOUR ROOM' : lodge === 'study' ? 'VENN’S ROOM' : lodge === 'pets' ? 'THE PET ROOM' : 'LANTERN HOUSE') : cells ? 'THE CELLS' : cellar ? 'THE CELLAR' : tower ? 'THE TOWER' : school ? MAGIC[school].hall.toUpperCase() : 'MAGACIA'}</Outlined>
          <Text style={styles.placeSub}>{lodge ? (lodge !== 'lodge' ? 'Lantern House' : 'Where the mages for hire live') : cells ? 'Under the castle' : cellar ? 'Under the Concord’s tower' : tower ? (storyOf(hero).ending ? 'Where the Concord met' : 'Where the Concord meets') : school ? `School of ${school} magic` : 'City of mages for hire'}</Text>
          {/* (Here, and not under the quest: that corner's full, with the jump button right below it.) */}
          {hud.scales ? <Weighed scales={hud.scales} /> : null}
          {hud.used ? <Text style={styles.used}>Last used: {hud.used}</Text> : null}
        </View>
        <View style={styles.corners}>
          <GuideButton on={!hero.unguided} onPress={onGuide} />
          <CornerButton label="Notebook" onPress={onNotes} icon="notes" />
          <CornerButton label="Inventory" onPress={onWardrobe} icon="bag" glow={packing && !away} />
          <CornerButton label="Menu" onPress={onMenu} icon="menu" />
        </View>
      </View>
      {/* (Your pet's by you and you're being shown the way as well: both are to be read.) */}
      <View pointerEvents="box-none" style={[styles.bottomCenter, hud.near && !pet && hud.way && !borrowed ? { bottom: 26 } : null]}>
        {hud.yard && (borrowed || (!hud.way && !packing)) ? (
          <Hint>{`${borrowed ? `Trying out: ${borrowed} · ` : 'Training yard · '}special always ready · no spell cooldowns`}</Hint>
        ) : away ? null : hud.fishing ? (
          <FishHud hero={hero} fishing={hud.fishing} onPress={onTalk} />
        ) : hud.near && !pet ? (
          <Enter key={hud.near.name}>
          <Pressable onPress={onTalk} style={[styles.talk, GOLD]} accessibilityRole="button" accessibilityLabel={`Visit ${hud.near.name}`}>
            <View style={[styles.talkIn, TALK]}>
              <Icon name={stationIcon(hud.near)} size={40} />
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.talkText} numberOfLines={1}>{hud.near.name}</Text>
                <Text style={styles.talkSub}>{hud.near.id === 'meet' ? 'Tap to say hello' : hud.near.id === 'bed' ? (hud.lying ? 'Tap to get up' : 'Tap to lie down') : hud.near.id === 'leave' ? 'Tap to go out' : hud.near.id === 'cellar' ? 'Tap to go down' : hud.near.id === 'cells' ? (cellsOpen(hero) ? 'Tap to go down' : 'It’s locked') : hud.near.id === 'seal' ? (storyOf(hero).cellar === 'open' ? 'Tap to go up the King’s Stair' : 'Tap to look closer') : hud.near.id === 'lodge' || hud.near.id === 'mine' || hud.near.id === 'study' || hud.near.id === 'petroom' ? 'Tap to go in' : hud.near.id === 'neighbor' ? (storyOf(hero).wrote ? 'Tap to slip the letter under it' : 'Tap to knock') : hud.near.id === 'desk' ? (letterFor(hero) && !storyOf(hero).wrote ? 'Tap to write to Perrin' : 'Tap to read your notebook') : hud.near.id === 'tower' ? (towerOpen(hero) ? 'Tap to go in' : 'By invitation only') : hud.near.id === 'school' ? `School of ${hud.near.school} · tap to go in` : hud.near.away ? (hud.near.id === 'venn' ? 'Tap to read the note' : 'Tap to have a look') : `Tap to talk${hud.near.id === 'rook' ? '' : ` to ${hud.near.keeper}`}`}</Text>
              </View>
            </View>
          </Pressable>
          </Enter>
        ) : borrowed ? (
          <Hint>{`Trying out: ${borrowed}. Take it out through the arch, to the training yard.`}</Hint>
        ) : packing ? (
          <Hint>{pad ? `Press ${pad === 'ps' ? 'Options' : 'the menu button'}, and pick the glowing bag.` : 'Tap the glowing bag, at the top right.'}</Hint>
        ) : hud.way ? null : (
          <Hint>{lodge || tower || cells ? 'The door’s behind you.' : school ? `Talk to ${MAGIC[school].teacher} to learn a spell. The door’s behind you.` : 'Learn a spell at one of the eight schools, then take a contract at the Contract Board.'}</Hint>
        )}
      </View>
      {hud.drawn && <MyDraw lot={hud.drawn} />}
      {!borrowed && <WaySays text={hud.way} />}
    </Frame>
  );
}

function Banner({ owner, progress, mine, theirs }: { owner: -1 | 0 | 1; progress: number; mine: string; theirs: string }) {
  const side = progress >= 0 ? mine : theirs;
  return (
    <View style={[styles.flag, { backgroundColor: owner === 0 ? mine : owner === 1 ? theirs : '#fff4d8' }]}>
      <View style={styles.flagIn}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${Math.abs(progress) * 100}%`, backgroundColor: side }} />
      </View>
    </View>
  );
}

/** The License exam: what Venn or Rook is saying in the middle of a fight (the rest of the time it's a Speech: see play.tsx), what you're to do and how much of it is done. */
export function ExamHud({ hud, hero, exam, onHurry, onSkip, onTaken }: { hud: HudSnapshot; hero: Hero; exam: ExamView; onHurry: () => void; onSkip: () => void; onTaken: Taken }) {
  return (
    <Frame>
      <View pointerEvents="box-none" style={styles.top}>
        <View pointerEvents="none" accessible accessibilityLabel={`Health ${hud.hp} of ${hud.maxHp}, mana ${hud.mana} of ${hud.maxMana}`}>
          <Vitals hud={hud} hero={hero} special={exam.fight !== 'none' || exam.teach.includes('special')} />
        </View>

        <View pointerEvents="box-none" style={styles.exam} onLayout={useTaken(onTaken)}>
          {exam.who && !exam.waits ? (
            <Say who={exam.who} color={exam.color} onPress={onHurry} label={`${exam.who}: ${exam.text} Tap to go on`}>
              {exam.text}
            </Say>
          ) : null}
          {exam.hint ? <Warn>{exam.hint}</Warn> : null}
          {exam.task && exam.foe === null && !exam.waits ? (
            <Plate style={{ alignSelf: 'center' }} tint={exam.done ? '#2fb84c' : '#ffb02a'} inner={styles.task}>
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
            </Plate>
          ) : null}
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }} pointerEvents="box-none">
          <Button label="Skip" says="Skip the exam" onPress={onSkip} size={38} />
          <Text style={styles.part} pointerEvents="none">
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

/** Scales of Truth: which way they lean, and how long there is to change it. (One small line with the rest of what's yours,
    under your own bars: the middle of the screen's for the fight.) */
function Weighed({ scales }: { scales: NonNullable<HudSnapshot['scales']> }) {
  const { lean, left } = scales;
  const even = Math.abs(lean) < 0.05;
  return (
    <View pointerEvents="none" accessible accessibilityLabel={`Scales of Truth: ${even ? 'in the balance' : lean > 0 ? 'in your favour' : 'against you'}, ${left} seconds left`}>
      <Pill style={styles.note}>
        <Icon name="scalesoftruth" size={15} />
        <View style={styles.weighedBar}>
          <View style={[styles.weighedFill, lean < 0 ? { right: '50%', backgroundColor: '#ff5a4a' } : { left: '50%', backgroundColor: '#ffc93c' }, { width: `${Math.abs(lean) * 50}%` }]} />
          <View style={styles.weighedMid} />
        </View>
        <Text style={[styles.noteText, styles.weighedLeft, { color: even ? '#ffffff' : lean > 0 ? '#ffd860' : '#ff9a8c' }]}>{left}</Text>
      </Pill>
    </View>
  );
}

const Warn = ({ children }: { children: string }) => (
  <View pointerEvents="none">
    <Outlined style={styles.warn}>{children}</Outlined>
  </View>
);

/** What's said to you in the middle of a fight: along the foot of the screen, between the buttons, where it hides nobody's
    face. (It's only to be read, not pressed: that's where your thumb steers from. A tap on it still gets through to go on:
    see `tap` in runtime.ts.) */
function Subtitle({ rival }: { rival: NonNullable<HudSnapshot['rival']> }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const layout = useButtonLayout();
  return (
    <View pointerEvents="none" style={[styles.subtitle, { left: insets.left + 92, right: footOf(layout, width, height, insets), bottom: Math.max(7, insets.bottom - 11) }]}>
      <Say who={rival.who} color={rival.color} label={`${rival.who}: ${rival.text}`} style={styles.subtitleIn}>
        {rival.text!}
      </Say>
    </View>
  );
}

/** `up`: what they say goes at the top after all, with something else going on at the bottom. */
function RivalTalk({ rival, lot, up, onHurry }: { rival: NonNullable<HudSnapshot['rival']>; lot: HudSnapshot['lot']; up: boolean; onHurry: () => void }) {
  return (
    <View pointerEvents="box-none" style={styles.rivalTalk}>
      {rival.text && up ? (
        <Say who={rival.who} color={rival.color} onPress={onHurry} label={`${rival.who}: ${rival.text} Tap to go on`}>
          {rival.text}
        </Say>
      ) : null}
      {lot && <BloodDrop lot={lot} />}
      {rival.hint ? <Warn>{rival.hint}</Warn> : null}
    </View>
  );
}

/** A scroll's been read: what you've learned. */
function ScrollCard({ id }: { id: SpellId }) {
  const s = SPELLS[id];
  return (
    <Enter style={{ alignSelf: 'center' }}>
      <View pointerEvents="none" accessible accessibilityLabel={`Scroll found. You've learned ${s.name}`}>
        <Plate inner={styles.scroll} tint={ELEMENT_COLOR[s.element]}>
          <Icon name={SPELL_ICON(id)} size={36} />
          <View>
            <Text style={styles.scrollOver}>Scroll found! You’ve learned</Text>
            <Text style={styles.scrollName}>{s.name}</Text>
          </View>
        </Plate>
      </View>
    </Enter>
  );
}

/** The lives you've left. */
const Lives = ({ of }: { of: number }) => (
  <View style={styles.lives} accessible accessibilityLabel={`${of} ${of === 1 ? 'life' : 'lives'} left`}>
    {Array.from({ length: Math.max(0, of) }, (_, i) => <Art key={i} of="heart" w={17} />)}
  </View>
);

export function BattleHud({ hud, hero, contract, guided, onGuide, onRetreat, onHurry, onTaken }: { hud: HudSnapshot; hero: Hero; contract: ContractDef; guided: boolean; onGuide: () => void; onRetreat: () => void; onHurry: () => void; onTaken: Taken }) {
  const mine = NATIONS[contract.employer];
  const theirs = contract.enemy ? NATIONS[contract.enemy] : null;
  return (
    <Frame>
      <View pointerEvents="box-none" style={styles.top}>
        <Plain style={hud.sneaking && { opacity: 0 }} onPress={togglePerf} accessibilityLabel="Health and mana">
          <Vitals hud={hud} hero={hero} special={!!hud.special} />
          <View style={styles.notes}>
            {hud.scales ? <Weighed scales={hud.scales} /> : null}
            {hud.resonance > 0 ? <Note color="#ffe27a">✦ {RESONANCE_NAME[hud.resonance]} · attack +{Math.round(RESONANCE_POWER[hud.resonance] * 100)}%</Note> : null}
            {hud.slices > 0 ? <Note color="#ff9aa2" icon="sword">Souls to hurl · {hud.slices} {hud.slices === 1 ? 'slice' : 'slices'}</Note> : null}
            {hud.stored > 0 ? <Note color="#fff0b8">In the mirror · {hud.stored} damage</Note> : null}
            {hud.perf ? <Note>{hud.perf}</Note> : null}
            {hud.used ? <Text style={styles.used} numberOfLines={1}>Last used: {hud.used}</Text> : null}
          </View>
        </Plain>

        <View pointerEvents="box-none" style={styles.score} onLayout={useTaken(onTaken)}>
          {hud.tickets && theirs ? (
            <>
              <View style={styles.scoreRow}>
                <Text style={styles.side} numberOfLines={1}>
                  {mine.name.replace('Kingdom of ', '')}
                </Text>
                <Text style={styles.count}>{hud.tickets[0]}</Text>
                <View style={styles.pips}>
                  {hud.points.map((p, i) => (
                    <Banner key={i} owner={p.owner} progress={p.progress} mine={mine.color} theirs={theirs.color} />
                  ))}
                </View>
                <Text style={styles.count}>{hud.tickets[1]}</Text>
                <Text style={[styles.side, { textAlign: 'right' }]} numberOfLines={1}>
                  {theirs.name.replace('Kingdom of ', '')}
                </Text>
              </View>
              <View style={styles.scoreRow}>
                <View style={{ flex: 1 }}>
                  <Bar value={hud.tickets[0]} max={hud.reserves} color={mine.color} height={10} />
                </View>
                <View style={{ flex: 1 }}>
                  <Bar flip value={hud.tickets[1]} max={hud.reserves} color={theirs.color} height={10} />
                </View>
              </View>
            </>
          ) : (
            <Plate style={{ alignSelf: 'center' }} inner={styles.wave}>
              <Text style={styles.waveText}>{hud.sneaking || hud.siege?.label ? hud.siege?.label : `Wave ${hud.wave}/${hud.waves} · ${hud.foesLeft} left`}</Text>
              {!hud.sneaking && <Lives of={hud.lives} />}
            </Plate>
          )}
          {hud.scroll && <ScrollCard id={hud.scroll} />}
          {hud.rival ? <RivalTalk rival={hud.rival} lot={hud.lot} up={hud.clash !== null} onHurry={onHurry} /> : hud.feed.map((line, i) => (
            <Text key={`${i}${line}`} style={[styles.feed, { opacity: 1 - i * 0.3 }]} numberOfLines={1}>
              {line}
            </Text>
          ))}
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }} pointerEvents="box-none">
          <View style={styles.corners} pointerEvents="box-none">
            {hud.guides && <GuideButton on={guided} onPress={onGuide} />}
            <CornerButton label="Retreat" onPress={onRetreat} icon="retreat" />
          </View>
          {!hud.sneaking && (
            <Pill style={{ gap: 9 }}>
              <View style={styles.tally}>
                <Icon name="fallen" size={17} />
                <Text style={styles.tallyText}>{hud.kills}</Text>
              </View>
              <Amount of="coin" size={16} text={{ fontSize: 14 }}>{hud.loot}</Amount>
            </Pill>
          )}
          {!hud.sneaking && <View pointerEvents="none" style={styles.dealt} accessibilityLabel={`Damage done: ${hud.dealt}`}>
            <Text style={styles.dealtLabel}>DAMAGE</Text>
            <Text style={[styles.dealtValue, hud.dealt >= 1e6 && { fontSize: 16 }]}>{hud.dealt.toLocaleString('en-US')}</Text>
          </View>}
        </View>
      </View>
      {hud.drawn && <MyDraw lot={hud.drawn} />}
      {hud.clash === null && (hud.rival?.waits ? null : hud.rival?.text ? <Subtitle rival={hud.rival} /> : <WaySays text={hud.way} />)}
      {hud.down > 0 && !hud.over && (
        <View pointerEvents="none" style={styles.down}>
          <Outlined style={styles.downTitle}>The portal has you!</Outlined>
          <Text style={styles.placeSub}>{hud.tickets || hud.lives > 0 ? `Back through it in ${Math.ceil(hud.down)}…` : 'Out of lives: it’s taking you home.'}</Text>
        </View>
      )}
    </Frame>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  you: { flexDirection: 'row', alignItems: 'center', width: 248 },
  youFace: { zIndex: 1, marginRight: -17 },
  youIn: { width: 200, paddingLeft: 21, paddingRight: 7, paddingVertical: 4, gap: 2 },
  youName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  youTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -2 },
  level: { position: 'absolute', left: -3, bottom: 0, width: 25, height: 26.5, alignItems: 'center', justifyContent: 'center' },
  levelText: { ...shade, fontFamily: fonts.title, fontSize: 11.5, lineHeight: 15, color: '#ffffff', marginBottom: 2, textShadowRadius: 1 },
  vitals: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bars: { width: 146, gap: 1 },
  notes: { alignItems: 'flex-start', gap: 2, marginTop: 2 },
  note: { paddingHorizontal: 8, paddingVertical: 0.5 },
  noteText: { ...type.small, fontFamily: fonts.heavy, fontSize: 11, lineHeight: 15 },
  name: { ...type.name, fontSize: 15, lineHeight: 18, color: colors.text },
  rank: { ...type.small, flex: 1, fontFamily: fonts.heavy, color: colors.trim, fontSize: 11.5, lineHeight: 15 },
  used: { ...type.small, ...shade, fontFamily: fonts.heavy, color: '#fff8ea', fontSize: 11 },
  // (No box behind it: the figures stand on their own, shadowed, as the move banner's total does.)
  dealt: { alignItems: 'flex-end', paddingHorizontal: 4 },
  dealtLabel: { ...shade, color: '#fff8ea', fontFamily: fonts.heavy, fontSize: 9, lineHeight: 11, letterSpacing: 1.4 },
  dealtValue: { ...shade, color: '#ffe07a', fontFamily: fonts.slant, fontSize: 20, lineHeight: 24, paddingHorizontal: 6, marginHorizontal: -6 },
  place: { alignItems: 'center', flexShrink: 1 },
  placeName: { color: colors.trim, fontSize: 21, lineHeight: 25, letterSpacing: 2.5 },
  placeSub: { ...type.small, ...shade, fontFamily: fonts.heavy, fontSize: 12, color: colors.text, marginTop: -2 },
  corner: { width: CORNER, height: CORNER, alignItems: 'center', justifyContent: 'center', borderRadius: CORNER / 2 },
  part: { ...type.small, ...shade, fontFamily: fonts.heavy, color: colors.text },
  struck: { position: 'absolute', width: 46, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: INK, backgroundColor: '#ff4a4a', transform: [{ rotate: '-45deg' }] },
  corners: { flexDirection: 'row', gap: spacing.sm },
  bottomCenter: { position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' },
  talk: { borderRadius: 17, borderWidth: 2, borderColor: INK, padding: 2.5 },
  talkIn: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 12.5, borderWidth: 1.5, borderColor: INK, paddingLeft: 7, paddingRight: 18, paddingVertical: 4 },
  talkText: { ...type.name, ...shade, fontSize: 17, lineHeight: 21, color: '#ffffff', textShadowRadius: 1 },
  talkSub: { ...type.small, fontFamily: fonts.heavy, color: '#ffe9a8', fontSize: 12 },
  hint: { paddingHorizontal: 14, paddingVertical: 4 },
  hintText: { ...type.body, color: colors.text },
  score: { flex: 1, maxWidth: 420, alignItems: 'center', gap: 3 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'stretch' },
  side: { ...shade, flex: 1, fontFamily: fonts.title, fontSize: 14, lineHeight: 18, color: colors.text },
  count: { ...shade, color: colors.text, fontFamily: fonts.title, fontSize: 20, lineHeight: 24, fontVariant: ['tabular-nums'] },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 2 },
  waveText: { fontFamily: fonts.title, color: colors.text, fontSize: 15, lineHeight: 20 },
  lives: { flexDirection: 'row', gap: 1 },
  tally: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tallyText: { fontFamily: fonts.title, color: colors.text, fontSize: 14, lineHeight: 17 },
  pips: { flexDirection: 'row', gap: 4 },
  // (A banner on its pole, seen from here: whose it is round the edge, and how far it's turned filling it.)
  flag: { width: 19, height: 23, borderWidth: 1.5, borderColor: INK, borderRadius: 4, borderBottomLeftRadius: 9.5, borderBottomRightRadius: 9.5, padding: 2 },
  flagIn: { flex: 1, borderRadius: 2, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: 'rgba(40,26,60,0.6)', overflow: 'hidden' },
  scroll: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 16 },
  scrollOver: { ...type.small, fontFamily: fonts.heavy, color: '#fff0c8' },
  scrollName: { ...type.title, ...shade, fontSize: 18, lineHeight: 22, color: '#ffffff', textShadowRadius: 1 },
  feed: { ...type.small, ...shade, fontFamily: fonts.heavy, color: colors.text, fontSize: 12.5, lineHeight: 16 },
  exam: { flex: 1, maxWidth: 430, alignItems: 'center', gap: 6 },
  task: { paddingHorizontal: 14, paddingVertical: 4, alignItems: 'center', gap: 4 },
  taskText: { ...shade, color: '#ffffff', fontFamily: fonts.title, fontSize: 14.5, lineHeight: 18, textAlign: 'center', textShadowRadius: 1 },
  dot: { width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: INK, backgroundColor: 'rgba(40,20,10,0.5)' },
  dotOn: { backgroundColor: '#ffe27a' },
  warn: { color: '#ffb27a', fontSize: 16, lineHeight: 20 },
  subtitle: { position: 'absolute', alignItems: 'center' },
  subtitleIn: { alignSelf: 'center', maxWidth: 430, marginRight: 0 },
  rivalTalk: { alignSelf: 'stretch', alignItems: 'center', gap: 4 },
  way: { position: 'absolute', left: 0, right: 0, bottom: 4, alignItems: 'center' },
  wayText: { color: '#ffe81a', fontSize: 15, lineHeight: 19 },
  drawn: { position: 'absolute', left: 0, right: 0, bottom: 10, alignItems: 'center' },
  weighedBar: { width: 78, height: 8, borderRadius: 4, borderWidth: 1, borderColor: INK, backgroundColor: '#43305c', overflow: 'hidden' },
  weighedLeft: { minWidth: 15, textAlign: 'right', fontVariant: ['tabular-nums'] },
  weighedFill: { position: 'absolute', top: 0, bottom: 0 },
  weighedMid: { position: 'absolute', top: 0, bottom: 0, left: '50%', width: 2, marginLeft: -1, backgroundColor: '#ffffff' },
  lot: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 50, marginTop: 4 },
  // (A square with one sharp corner, stood on its end.)
  drop: { width: 38, height: 38, borderRadius: 19, borderTopLeftRadius: 2, borderWidth: 2.5, borderColor: '#ffffff', backgroundColor: '#fff4f4', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  dropFill: { position: 'absolute', left: -12, right: -12, bottom: -12, backgroundColor: '#e02440', transform: [{ rotate: '-45deg' }] },
  dropType: { transform: [{ rotate: '-45deg' }], color: '#3a0410', fontFamily: fonts.title, fontSize: 14, lineHeight: 18 },
  lotName: { ...shade, color: '#ffc4cc', fontFamily: fonts.title, fontSize: 17, lineHeight: 21 },
  lotOdds: { ...type.small, ...shade, fontFamily: fonts.heavy, color: '#ffffff' },
  // Low on the screen, out of the way of the beam and the portal above.
  down: { position: 'absolute', bottom: 22, left: 0, right: 0, alignItems: 'center' },
  downTitle: { color: '#eadcff', fontSize: 24, lineHeight: 29 },
});
