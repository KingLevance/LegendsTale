/* The windows that open over the world: the three shops, the guild's contract board, and the pay slip after a
   contract. */
import React, { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press as Pressable, Scroll as ScrollView, useTurn } from '../ui/Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTRACT_BY_ID, ELEMENT_COLOR, EXAM, FREE_GEAR, NATIONS, OUTFITS, RANKS, SPELLS, spellWords, STAFFS, STIPEND } from '../engine/content';
import { ENDED_GOLD, ENDING, type Ending, ENDINGS, epilogue, free, JOBS, jobOf, PICKING, STAMP, SUMMONS, WHOLE } from '../engine/after';
import { boardTab, type BoardTab, oldHunts, openContracts, storyContracts } from '../engine/board';
import { type BoonId, BOONS, payFor, REST, STAIR, startFrom, SUMMIT, TOP_GOLD } from '../engine/climb';
import { inFormOf, rarityOf } from '../engine/rarity';
import { isForged, perksOf, powerOf } from '../engine/stairgifts';
import { trackedGoal } from '../engine/goal';
import { battleStats, contractLock, rankGift, rankOf, resonanceNote, spellLock, topLevel } from '../engine/game';
import { GRADE_COLOR, GRADE_WORD } from '../engine/grade';
import { bimSays, lessonFor } from '../engine/forms';
import { ENOUGH, FEATHER_NOTE, pellWaiting } from '../engine/feather';
import { stepsDone, underWay, type Who, wordWith } from '../engine/quests';
import { PellPanel } from './Feather';
import { MAGIC } from '../engine/schools';
import { type Adviser, AFTER_HER, ASK, HEIR, PLAN, SUSPECTS } from '../engine/heir';
import { PERMISSION, selwynSays, TOWER, type TowerLine, WAR } from '../engine/tower';
import { HOSTED, hostSays } from '../engine/lodge';
import { FOUND, HAND, MATCHED, NIGHT_IDS, nightKind, pagesFor, RECORDS, STONES } from '../engine/records';
import { playSfx } from '../audio/sound';
import { CAUSED, CHOICE, choosing, LANTERN_ID, CLUES, climbing, type Clue, comparing, GATE, gateReady, NOTES, type Path, picking, plazaTalk, REVEAL, RISING, type Said, type Voice, SALLOW, sallowScroll, sallowWaiting, SETTLED_GOLD, storyGoal, storyOf, SUNDERING, heirWaiting, vennHas, vennSays, vennWaiting } from '../engine/story';
import type { Action, ContractDef, Element, GameState, Hero, Payout, SpellDef } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON, STATION_ICON, weaponIcon } from '../ui/icons';
import { colors, radius, spacing } from '../ui/theme';
import { whoAt, type Station } from '../world/arena';
import type { ClimbView } from '../world/climb';
import { SPEAKER } from '../world/exam';
import { FoeMarks } from './Elements';
import { type Filter, Filters, passes, TurnMark } from './Filters';
import { outfitDetail } from './Inventory';
import { GiftStrip, gotHere, Ladder, LadderPages, nextGiftLine, pageFor, StepGift, Summit, WonGifts } from './Stair';
import { LessonTalk, MainQuest, QuestNews, QuestTalk, SideQuests } from './Quests';

export function Btn({ label, onPress, kind = 'plain', disabled }: { label: string; onPress?: () => void; kind?: 'plain' | 'primary' | 'on'; disabled?: boolean }) {
  return (
    <Pressable onPress={disabled ? undefined : onPress} style={[styles.btn, kind === 'primary' && styles.btnPrimary, kind === 'on' && styles.btnOn, disabled && styles.btnOff]} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

/** The pages of a window, along the top of it. */
function Tabs<T extends string>({ of, on, onPick }: { of: { id: T; label: string }[]; on: T; onPick: (id: T) => void }) {
  useTurn('pages', of.map((t) => t.id), on, onPick);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <TurnMark of="l1" />
      {of.map((t) => (
        <Btn key={t.id} label={t.label} kind={on === t.id ? 'primary' : 'plain'} onPress={() => onPick(t.id)} />
      ))}
      <TurnMark of="r1" />
    </View>
  );
}
/** (With how many there are on, if there are any.) */
const sideLabel = (hero: Hero) => `Side quests${underWay(hero).length ? ` (${underWay(hero).length})` : ''}`;

function Window({ title, icon, subtitle, right, tabs, page, onClose, children }: { title: string; icon?: string; subtitle: string; right?: string; tabs?: React.ReactNode; page?: string; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    // `data-panel` tells the web mouse controls that clicks in here aren't for the world.
    <View style={[styles.scrim, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10, paddingLeft: insets.left + 16, paddingRight: insets.right + 16 }]} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.window}>
        <View style={styles.header}>
          <Icon name={icon} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.muted}>{subtitle}</Text>
          </View>
          {right && <Text style={styles.gold}>{right}</Text>}
          <Btn label="Close" onPress={onClose} />
        </View>
        {tabs}
        <ScrollView key={page} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>{children}</ScrollView>
      </View>
    </View>
  );
}

/** Buy, or say plainly why not. */
function BuyButton({ hero, price, rank, verb = 'Buy', onBuy }: { hero: Hero; price: number; rank: number; verb?: string; onBuy: () => void }) {
  // While gear is free (for playtesting), everything can simply be taken.
  if (FREE_GEAR) return <Btn label={`${verb === 'Buy' ? 'Take' : verb} · free`} kind="primary" onPress={onBuy} />;
  if (rankOf(hero.renown) < rank) return <Signed name="lock" style={styles.locked}>{RANKS[rank].name}</Signed>;
  return <Btn label={`${verb} · ${price}g`} kind="primary" disabled={hero.gold < price} onPress={onBuy} />;
}

/** Be taught a spell: or see what it would take. */
function LearnButton({ hero, spell, onLearn }: { hero: Hero; spell: SpellDef; onLearn: () => void }) {
  const lock = spellLock(hero, spell.id);
  return (
    <View style={{ alignItems: 'flex-end', gap: 3 }}>
      {lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : <Btn label={spell.price ? `Learn · ${spell.price}g` : 'Learn · free'} kind="primary" disabled={hero.gold < spell.price} onPress={onLearn} />}
      {lock ? <Text style={styles.muted}>{spell.price}g</Text> : null}
    </View>
  );
}

function Row({ icon, name, detail, foes, description, children, active }: { icon: string; name: string; detail: string; foes?: React.ReactNode; description: string; children: React.ReactNode; active?: boolean }) {
  return (
    <View style={[styles.row, active && styles.rowActive]}>
      <Icon name={icon} size={38} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowName}>{name}</Text>
        <Text style={styles.detail}>{detail}</Text>
        {foes}
        <Text style={styles.muted}>{description}</Text>
      </View>
      <View style={styles.rowActions}>{children}</View>
    </View>
  );
}


function spellDetail(s: SpellDef, power: number, weapon: string, form?: Element): string {
  const { school, what, cost } = spellWords(s, power * inFormOf(s, form));
  const extra = s.kind === 'chain' ? ` · leaps ×${s.jumps}` : s.radius > 0 ? ` · ${s.radius}m burst` : '';
  // (A spell of your weapon's own element is marked: carrying it raises the weapon's resonance.)
  const r = rarityOf(s);
  return `${'★'.repeat(r.stars)} ${r.name} · ${s.element === weapon ? '✦ ' : ''}${school} · ${what[0].toUpperCase()}${what.slice(1)}${extra} · ${cost} · ${s.cooldown}s`;
}

export function StationPanel({ station, state, dispatch, onClose, onAccept, onExam }: { station: Station; state: GameState; dispatch: (a: Action) => void; onClose: () => void; onAccept: (c: ContractDef, other?: boolean) => void; onExam: () => void }) {
  const { hero } = state;
  const gold = `${hero.gold} gold`;
  const title = station.name;
  const badge = STATION_ICON[station.id];
  const power = battleStats(hero).power;
  // Somebody with something to say about a quest: at once if you came to ask, or when you ask them what it is.
  const who = whoAt(station);
  const word = who && who !== 'arbiter' ? wordWith(hero, rankOf(hero.renown), who as Who) : null;
  const [listening, setListening] = useState(false);
  const lesson = station.id === 'robes' && lessonFor(hero);
  const [later, setLater] = useState(false);
  const [page, setPage] = useState<BoardTab>(() => boardTab(hero));
  const [ladder, setLadder] = useState(false);
  const [only, setOnly] = useState<Filter>('all');
  if (word && (!word.offer || listening) && !(station.school === 'shadow' && sallowWaiting(hero)) && !(station.school === 'arcane' && pellWaiting(hero)))
    return (
      <QuestTalk
        key={`${word.quest.id}${stepsDone(hero, word.quest.id)}`}
        hero={hero}
        {...word}
        onDone={() => {
          dispatch({ type: 'quest', id: word.quest.id, step: stepsDone(hero, word.quest.id) });
          onClose();
        }}
        onClose={() => setListening(false)}
      />
    );
  const asks = word?.offer && (
    <Row icon="ask" name={`${station.keeper} has something to ask you`} detail={`${word.quest.name} · leads to the ${STAFFS[word.quest.staff].name}`} description="It’ll take a bit of asking around, and perhaps a fight.">
      <Btn label="Listen" kind="primary" onPress={() => setListening(true)} />
    </Row>
  );

  if (station.id === 'staffs') {
    return (
      <Window title={title} icon={badge} subtitle={`${station.keeper}: “Have a swing of anything you like. A better one makes all your spells hit harder, too.”`} right={gold} tabs={<Filters on={only} onPick={setOnly} magic />} page={only} onClose={onClose}>
        <Text style={styles.muted}>There’s more than this about. Some weapons only turn up in the spoils of a contract, and a few belong to people who’d have to be asked: try the teachers.</Text>
        {Object.values(STAFFS).filter((s) => ((s.from ?? 'shop') === 'shop' || hero.staffs.includes(s.id)) && passes(only, hero.staffs.includes(s.id), s.element)).map((s) => {
          const owned = hero.staffs.includes(s.id);
          const equipped = hero.loadout.staff === s.id;
          const detail =
            s.kind === 'grimoire'
              ? `Power ${powerOf(hero, s.id)} · homing pages every ${s.rate}s · a page storm every 4th · ${s.element}`
              : s.kind === 'sword'
                ? `Power ${powerOf(hero, s.id)} · a swing every ${s.rate}s · turns missiles back · ${s.id === 'ninecrown' ? 'never runs out' : 'drinks mana while lit'}`
                : `Power ${powerOf(hero, s.id)} · a bolt every ${s.rate}s · ${s.element}`;
          return (
            <Row key={s.id} icon={weaponIcon(s)} name={isForged(hero, s.id) ? `${s.name}  ♛` : s.name} detail={detail} description={s.description} active={equipped}>
              {equipped ? <Btn label="Equipped" kind="on" /> : owned ? <Btn label="Equip" onPress={() => dispatch({ type: 'equipStaff', id: s.id })} /> : <BuyButton hero={hero} price={s.price} rank={s.rank} onBuy={() => dispatch({ type: 'buyStaff', id: s.id })} />}
            </Row>
          );
        })}
      </Window>
    );
  }

  if (station.id === 'robes') {
    if (lesson && !later)
      return (
        <LessonTalk
          hero={hero}
          onPick={(pick) => {
            dispatch({ type: 'lesson', pick });
            onClose();
          }}
          onDone={() => {
            dispatch({ type: 'lesson' });
            onClose();
          }}
          onClose={() => setLater(true)}
        />
      );
    // (Closed behind you when you change: there's something to see.)
    const change = (a: Action) => {
      dispatch(a);
      onClose();
    };
    return (
      <Window title={title} icon={badge} subtitle={`${station.keeper}: “${bimSays(hero)}”`} right={gold} tabs={<Filters on={only} onPick={setOnly} />} page={only} onClose={onClose}>
        {Object.values(OUTFITS).filter((r) => (r.from === 'shop' || hero.outfits.includes(r.id)) && passes(only, hero.outfits.includes(r.id))).map((r) => {
          const owned = hero.outfits.includes(r.id);
          const equipped = hero.loadout.outfit === r.id;
          return (
            <Row key={r.id} icon={OUTFIT_ICON(r.id)} name={r.name} detail={outfitDetail(r)} description={r.description} active={equipped}>
              {equipped ? <Btn label="Holding" kind="on" /> : owned ? <Btn label="Take form" onPress={() => change({ type: 'equipOutfit', id: r.id })} /> : <BuyButton hero={hero} price={r.price} rank={r.rank} verb="Learn" onBuy={() => change({ type: 'buyOutfit', id: r.id })} />}
            </Row>
          );
        })}
      </Window>
    );
  }

  if (station.school) {
    const school = MAGIC[station.school];
    const { revealed, choice, ending } = storyOf(hero);
    const lines = ending ? [school.after[free(ending) ? 'free' : 'sit']] : choice ? [school.chosen[choice], ...school.since] : revealed ? school.since : school.hello;
    if (station.school === 'arcane' && pellWaiting(hero)) return <PellPanel key={pellWaiting(hero)!} hero={hero} telling={pellWaiting(hero)!} onDone={() => dispatch({ type: 'feather', telling: pellWaiting(hero)! })} />;
    if (station.school === 'shadow' && sallowWaiting(hero)) return <SallowPanel hero={hero} onTake={() => dispatch({ type: 'rubbing' })} />;
    return (
      <Window title={title} icon={badge} subtitle={`${station.keeper}: “${lines[hero.spells.length % lines.length]}”`} right={gold} tabs={<Filters on={only} onPick={setOnly} mine="Learned" />} page={only} onClose={onClose}>
        {asks}
        <Text style={styles.muted}>{resonanceNote(hero)}</Text>
        {Object.values(SPELLS).filter((s) => !s.archived && !s.secret && s.element === station.school && passes(only, hero.spells.includes(s.id))).sort((a, b) => a.rank - b.rank || a.price - b.price).map((s) => {
          const owned = hero.spells.includes(s.id);
          const slot = hero.loadout.spells.indexOf(s.id);
          return (
            <Row key={s.id} icon={SPELL_ICON(s.id)} name={s.name} detail={spellDetail(s, power, STAFFS[hero.loadout.staff].element, OUTFITS[hero.loadout.outfit].element)} description={s.description} active={slot >= 0}>
              {owned ? (
                <Btn label={slot >= 0 ? 'Carried' : 'Carry'} kind={slot >= 0 ? 'on' : 'plain'} onPress={() => dispatch({ type: 'toggleSpell', id: s.id })} />
              ) : (
                <LearnButton hero={hero} spell={s} onLearn={() => dispatch({ type: 'buySpell', id: s.id })} />
              )}
            </Row>
          );
        })}
      </Window>
    );
  }

  if (ladder) return <LadderWindow hero={hero} onClose={() => setLadder(false)} />;
  const story = storyOf(hero);
  // (Nobody's at war any more. The armies still turn out for a mage who wants the practice, though.)
  const peace = (story.settled && story.choice === 'overthrow') || free(story.ending);
  const list = (cs: ContractDef[]) => cs.map((c) => <ContractRow key={c.id} hero={hero} c={c} peace={peace} onAccept={onAccept} />);
  const again = oldHunts(hero);
  const exam = (
    <Row icon="exam" name={EXAM.name} detail={hero.licensed === false ? 'Required before any contract' : 'You hold a license · sit it again for practice'} description={EXAM.description}>
      <Btn label={hero.licensed === false ? 'Begin' : 'Practice'} kind={hero.licensed === false ? 'primary' : 'plain'} onPress={onExam} />
    </Row>
  );
  const pages: { id: BoardTab; label: string }[] = [
    { id: 'main', label: 'Main quest' },
    { id: 'side', label: sideLabel(hero) },
    { id: 'contracts', label: 'Contracts' },
  ];
  return (
    <Window title={title} icon={badge} subtitle={`${station.keeper}: “${vennSays(hero)}”`} right={`${RANKS[rankOf(hero.renown)].name} · ${hero.renown} renown`} tabs={<Tabs of={pages} on={page} onPick={setPage} />} page={page} onClose={onClose}>
      {page === 'main' && (
        <>
          <MainQuest hero={hero} dispatch={dispatch} />
          {hero.licensed === false && exam}
          {list(storyContracts(hero))}
        </>
      )}
      {page === 'side' && (
        <>
          <SideQuests hero={hero} dispatch={dispatch} onAccept={onAccept} />
          {again.length > 0 && <Text style={[styles.muted, { marginTop: 6 }]}>Hunts you’ve finished, if you’d like another go:</Text>}
          {list(again)}
        </>
      )}
      {page === 'contracts' && (
        <>
          <Text style={styles.muted}>{peace ? 'Nobody’s at war just now. The old fronts are still up for practice: both armies turn out with blunted swords, and there’s a lunch afterwards.' : 'Paid work for any mage with a license. Take these as often as you like, for the gold and the renown.'}</Text>
          {openContracts(hero).map((c) => (
            <React.Fragment key={c.id}>
              <ContractRow hero={hero} c={c} peace={peace} onAccept={onAccept} />
              {c.id === STAIR && (
                <GiftStrip hero={hero} take={<Btn label="Take them" kind="primary" onPress={() => (playSfx('victory'), dispatch({ type: 'claimStair' }))} />}>
                  <Btn label="See all the rewards" onPress={() => setLadder(true)} />
                </GiftStrip>
              )}
            </React.Fragment>
          ))}
          {hero.licensed !== false && exam}
        </>
      )}
    </Window>
  );
}

/** Everything there is to be won on the King's Stair. */
function LadderWindow({ hero, onClose }: { hero: Hero; onClose: () => void }) {
  const [page, setPage] = useState(pageFor(hero));
  return (
    <Window title="The King’s Stair" icon="kingsmark" subtitle="Win a step and what’s on it is yours to keep, even if you fall on the next one." tabs={<LadderPages hero={hero} page={page} onPick={setPage} />} page={`${page}`} onClose={onClose}>
      <Ladder hero={hero} page={page} />
    </Window>
  );
}

/** One contract on the board. */
function ContractRow({ hero, c, peace, onAccept }: { hero: Hero; c: ContractDef; peace: boolean; onAccept: (c: ContractDef, other?: boolean, from?: number) => void }) {
  const story = storyOf(hero);
  const picked = !story.helped && jobOf(story.choice, story.pick);
  const lock = contractLock(hero, c);
  const wins = hero.completed[c.id] ?? 0;
  const best = hero.grades?.[c.id];
  const night = NIGHT_IDS.includes(c.id);
  const stair = c.id === STAIR;
  const top = hero.stair ?? 0;
  const from = perksOf(hero).key ? top + 1 : startFrom(top);
  const who = c.enemy ? `${NATIONS[c.employer].name} vs ${NATIONS[c.enemy].name}` : `For the ${NATIONS[c.employer].name}`;
  return (
    <Row
      active={c.id === storyGoal(hero)?.contract}
      icon={(c.hunt && !night) || stair ? 'hunt' : c.id === LANTERN_ID || c.id === RECORDS ? 'lantern' : c.kind === 'front' ? 'front' : 'raid'}
      name={`${c.name}  ${'★'.repeat(c.tier)}`}
      detail={stair ? `One after another, on your own · ${top ? `best: step ${top}` : 'nobody’s tried it yet'}` : night ? nightKind(c.id, storyOf(hero).choice) : c.id === LANTERN_ID ? 'Nobody’s hired you for this one · no fighting' : `${c.hunt ? 'Hunt, on your own' : c.kind === 'front' ? (peace ? 'War game' : 'Army front') : 'Raid'} · ${who} · ${c.pay ? `${c.pay}g` : 'no fee'} · ${c.renown} renown${wins ? ` · won ×${wins}` : ''}${best ? ` · best grade ${best}` : ''}${c.id === GATE && gateReady(hero) ? ' · Perrin’s waiting for you there' : ''}`}
      foes={<FoeMarks c={c} />}
      description={picked && c.id === picked.id ? picked.means : c.id !== SUNDERING || !story.revealed ? c.description : story.settled ? CHOICE[story.choice!].settled.text : story.caused ? CHOICE[story.choice!].posted : 'This went up this morning, for a war nobody’s started yet. You’ve seen the other copy.'}
    >
      {c.id === SUNDERING && story.settled && <Btn label="The other road" onPress={() => onAccept(c, true)} />}
      {lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : <Btn label={stair ? (top >= REST ? 'From step 1' : 'Go up') : wins && c.hunt ? 'Go again' : 'Accept'} kind="primary" onPress={() => onAccept(c)} />}
      {stair && !lock && top >= REST && <Btn label={`From step ${from}`} kind="primary" onPress={() => onAccept(c, false, from)} />}
    </Row>
  );
}

/** The exam's end: the license itself. (`first`: they've just earned it; otherwise it was practice.) */
export function LicensePanel({ hero, first, onDone }: { hero: Hero; first: boolean; onDone: () => void }) {
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, styles.license]}>
        <Text style={styles.licenseOver}>THE CONCORD OF MAGACIA</Text>
        <Text style={styles.licenseTitle}>MAGE LICENSE</Text>
        <View style={styles.licenseRule} />
        <Text style={styles.licenseName}>{hero.name}</Text>
        <Text style={styles.licenseBody}>is licensed to take up contracts for any nation that asks, by leave of the Concord, and for the good of the peace.</Text>
        <Text style={styles.licenseSign}>Venn, Grandmaster</Text>
        <View style={styles.licenseRule} />
        {first ? (
          <Text style={styles.licenseBody}>
            Stipend: {STIPEND.gold} gold. Concord tithe: {STIPEND.tithe}. Yours: {STIPEND.gold - STIPEND.tithe} gold.
          </Text>
        ) : (
          <Text style={styles.licenseBody}>You already hold this one. Practice noted.</Text>
        )}
        <Text style={styles.small}>The bearer gives up, for the upkeep of the peace, fifteen parts in the hundred of every fee, and a little of themselves daily.</Text>
        <Btn label="Into Magacia" kind="primary" onPress={onDone} />
      </View>
    </View>
  );
}

/** Leaving the exam early. */
export function SkipPanel({ first, onStay, onLeave }: { first: boolean; onStay: () => void; onLeave: () => void }) {
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, { maxWidth: 420 }]}>
        <Text style={styles.title}>Leave the exam?</Text>
        <Text style={[styles.muted, { textAlign: 'center', fontSize: 13 }]}>{first ? 'You’ll get your license either way. You can come back to the exam any time at the Guild Contract Board.' : 'You can sit it again any time at the Guild Contract Board.'}</Text>
        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: 6 }}>
          <Btn label="Keep going" kind="primary" onPress={onStay} />
          <Btn label="Leave" onPress={onLeave} />
        </View>
      </View>
    </View>
  );
}

/** The pay slip after a contract. */
const num = (n: number) => Math.round(n).toLocaleString('en-US');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** How the contract was fought: the grade in a seal, and the figures behind it. */
function ReportCard({ payout }: { payout: Payout }) {
  const { report: r, grade } = payout;
  if (!r || !grade) return null;
  const tint = GRADE_COLOR[grade];
  return (
    <View style={styles.card}>
      <View style={[styles.seal, { borderColor: tint, backgroundColor: `${tint}22` }]} accessibilityLabel={`Grade ${grade}`}>
        <Text style={[styles.sealLetter, { color: tint }]}>{grade}</Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text style={[styles.cardWord, { color: tint }]}>
          {GRADE_WORD[grade]}
          {payout.newBest ? '  ·  New best!' : ''}
        </Text>
        <Text style={styles.cardBig}>
          {num(r.dealt)} <Text style={styles.cardUnit}>damage done</Text>
        </Text>
        <Text style={styles.cardLine}>
          {num(payout.perMinute ?? 0)} a minute · biggest hit {num(r.best)}
        </Text>
        <Text style={styles.cardLine}>
          {num(r.taken)} taken · {r.falls === 0 ? 'never fell' : r.falls === 1 ? 'fell once' : `fell ${r.falls} times`} · {clock(r.time)}
        </Text>
      </View>
    </View>
  );
}

/** Your notebook: what doesn't add up, and what you've yet to find. */
export function NotebookPanel({ hero, dispatch, onAccept, onClose }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: (c: ContractDef) => void; onClose: () => void }) {
  const [page, setPage] = useState<'main' | 'side' | 'clues'>(() => (trackedGoal(hero)?.side ? 'side' : 'main'));
  const pages: { id: typeof page; label: string }[] = [
    { id: 'main', label: 'Main quest' },
    { id: 'side', label: sideLabel(hero) },
    ...(hero.story?.clues.length ? [{ id: 'clues' as const, label: 'Things that don’t add up' }] : []),
  ];
  const tabs = <Tabs of={pages} on={page} onPick={setPage} />;
  const Page = page === 'side' ? SideQuests : MainQuest;
  if (page !== 'clues')
    return (
      <Window title="Notebook" icon="grimoire" subtitle="What you’ve said you’d do, and who for." tabs={tabs} page={page} onClose={onClose}>
        <Page hero={hero} dispatch={dispatch} onAccept={onAccept} />
      </Window>
    );
  return <Clues hero={hero} tabs={tabs} onClose={onClose} />;
}

function Clues({ hero, tabs, onClose }: { hero: Hero; tabs: React.ReactNode; onClose: () => void }) {
  const { clues, revealed, rubbing, choice, invited, heard, caused, settled, founder, rime, pick, helped, summoned, ending, letters, matched, searched, saved, stones, tombed, feather } = storyOf(hero);
  const pell: Clue[] = [...(feather?.palace ? [FEATHER_NOTE.palace] : []), ...(feather?.crossed ? [FEATHER_NOTE.crossed] : [])];
  const done = helped && jobOf(choice, pick)?.done;
  const since: Clue[] = [...(ending ? [ENDING[ending].told] : []), ...(summoned ? [SUMMONS[choice!].given] : []), ...(tombed ? [FOUND.tombed] : []), ...(stones && choice ? [STONES[choice].given] : []), ...(done ? [done] : []), ...(rime ? [HEIR[choice!].note] : []), ...(saved && choice === 'overthrow' ? [FOUND.saved] : []), ...(founder ? [NOTES.founder] : []), ...(settled ? [CHOICE[choice!].settled, NOTES.letters] : []), ...(caused ? [CAUSED[choice!]] : []), ...(choice === 'uphold' ? (heard ? [PERMISSION, NOTES.chair] : invited ? [CHOICE.uphold.given] : []) : heard ? [CHOICE[choice!].given] : [])];
  const left = CLUES.filter((id) => !clues.includes(id));
  // (As much of it as you've worked out so far.)
  const first: Clue[] = [...(searched ? [NOTES.eskerfell, NOTES.courts, NOTES.sundering] : []), ...(matched ? [MATCHED] : []), ...(letters ? [FOUND.letters] : [])];
  return (
    <Window title="Things that don’t add up" icon="grimoire" subtitle={revealed ? 'It adds up now.' : letters ? 'Somebody wrote all of it, and you’re getting close.' : left.length ? `${clues.length} of ${CLUES.length} found. Perrin keeps spotting them.` : 'All six of them lead back to the Concord.'} tabs={tabs} page="clues" onClose={onClose}>
      {(revealed ? [...since, ...(rubbing ? [NOTES.rubbing] : []), NOTES.selwyn, REVEAL, ...pell, ...first] : [...pell, ...first]).map((n) => (
        <View key={n.title} style={styles.note}>
          <Text style={styles.noteTitle}>{n.title}</Text>
          <Text style={styles.noteText}>{n.text}</Text>
        </View>
      ))}
      {clues.map((id) => (
        <View key={id} style={styles.note}>
          <Text style={styles.noteTitle}>{RISING[id].clue.title}</Text>
          <Text style={styles.noteText}>{RISING[id].clue.text}</Text>
          <Text style={styles.noteFrom}>{CONTRACT_BY_ID[id].name}</Text>
        </View>
      ))}
      <View style={styles.note}>
        <Text style={styles.noteTitle}>The tithe</Text>
        <Text style={styles.noteText}>The Concord has taken {num(hero.tithed ?? 0)} gold on the wars you’ve fought in so far.</Text>
      </View>
      {left.map((id) => (
        <Text key={id} style={styles.locked2}>
          Nothing yet from {CONTRACT_BY_ID[id].name}
        </Text>
      ))}
    </Window>
  );
}

/** Perrin, by the fountain. */
export function RookPanel({ hero, dispatch, onDone }: { hero: Hero; dispatch: (a: Action) => void; onDone: () => void }) {
  const [lines, setLines] = useState<Said[]>(() => plazaTalk(hero));
  const [i, setI] = useState(0);
  // (What you're about to say, till you've said you mean it.)
  const [path, setPath] = useState<Path | null>(null);
  const [asked, setAsked] = useState(false);
  const last = i >= lines.length - 1;
  const [who, line] = typeof lines[i] === 'string' ? (['rook', lines[i]] as const) : (lines[i] as [Voice, string]);
  const [wrong, setWrong] = useState<string[]>([]);
  if (asked && comparing(hero))
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12 }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, { maxWidth: 600, gap: 7 }]}>
          <Text style={styles.title}>{HAND.ask}</Text>
          <Text style={[styles.choiceMeans, { textAlign: 'center' }]}>{HAND.look}</Text>
          {wrong.length > 0 && <Text style={[styles.choiceMeans, { textAlign: 'center', color: SPEAKER.rook.color }]}>{HAND.with.find((s) => s.id === wrong[wrong.length - 1])!.no}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'center' }}>
            {HAND.with.map((s) => {
              const out = wrong.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  disabled={out}
                  onPress={() => {
                    if (s.no) return setWrong([...wrong, s.id]);
                    setLines(HAND.after);
                    setI(0);
                    setAsked(false);
                    dispatch({ type: 'match' });
                  }}
                  style={[styles.choice, { width: '48%', paddingVertical: 8, opacity: out ? 0.4 : 1 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.name}. ${s.means}`}
                >
                  <Text style={styles.choiceName}>{s.name}</Text>
                  <Text style={styles.choiceMeans}>{s.means}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    );
  const ask = choosing(hero) || comparing(hero);
  if (asked && choosing(hero))
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12 }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, { maxWidth: 560, gap: 10 }]}>
          <Text style={styles.title}>{path ? CHOICE[path].label : 'What are you going to do?'}</Text>
          {path ? (
            <>
              <Text style={[styles.noteText, { textAlign: 'center', color: colors.text }]}>{CHOICE[path].means} Perrin will take the other side, and you can’t take this back.</Text>
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <Btn label="Let me think" onPress={() => setPath(null)} />
                <Btn
                  label="I’m sure"
                  kind="primary"
                  onPress={() => {
                    setLines(CHOICE[path].reply);
                    setI(0);
                    setAsked(false);
                    dispatch({ type: 'choose', path });
                  }}
                />
              </View>
            </>
          ) : (
            <>
              {(['overthrow', 'uphold'] as const).map((p) => (
                <Pressable key={p} onPress={() => setPath(p)} style={styles.choice} accessibilityRole="button" accessibilityLabel={`${CHOICE[p].label}. ${CHOICE[p].means}`}>
                  <Text style={styles.choiceName}>{CHOICE[p].label}</Text>
                  <Text style={styles.choiceMeans}>{CHOICE[p].means}</Text>
                </Pressable>
              ))}
              <Btn label="Not yet" onPress={onDone} />
            </>
          )}
        </View>
      </View>
    );
  return (
    <Pressable onPress={() => (!last ? setI(i + 1) : ask ? setAsked(true) : onDone())} style={[styles.scrim, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 26, backgroundColor: 'rgba(8,6,24,0.28)' }]} accessibilityRole="button" accessibilityLabel={`${SPEAKER[who].name}: ${line} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.talk}>
        <Text style={[styles.talkWho, who !== 'rook' && { color: SPEAKER[who].color }]}>{SPEAKER[who].name}</Text>
        <Text style={styles.talkText}>{line}</Text>
        <Text style={styles.talkMore}>{!last ? 'Tap to go on' : comparing(hero) ? 'Tap to compare them' : ask ? 'Tap to answer' : 'Tap to go'}</Text>
      </View>
    </Pressable>
  );
}

/** What's been found (the courier's bag, or a page out of the Record House), a page at a time, with whoever's there reading
    over your shoulder. The world stands still for it. */
export function PapersPanel({ which, hero, onDone }: { which: string; hero: Hero; onDone: () => void }) {
  const [pages] = useState(() => pagesFor(which, hero));
  const [i, setI] = useState(0);
  const last = i >= pages.length - 1;
  const page = pages[i];
  const by = SPEAKER[page.by ?? 'rook'];
  return (
    <Pressable onPress={() => (last ? onDone() : setI(i + 1))} style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(8,6,24,0.78)' }]} accessibilityRole="button" accessibilityLabel={`${page.title}. ${page.body.join(' ')} ${page.sign}. ${by.name}: ${page.rook} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, styles.license, styles.paper]}>
        <Text style={[styles.licenseOver, { letterSpacing: 1.4, textAlign: 'center' }]}>{page.over}</Text>
        <Text style={[styles.licenseTitle, styles.paperTitle]}>{page.title}</Text>
        <View style={styles.licenseRule} />
        {page.body.map((line) => (
          <Text key={line} style={styles.licenseBody}>
            {line}
          </Text>
        ))}
        <Text style={styles.licenseSign}>{page.sign}</Text>
      </View>
      <View style={[styles.talk, { paddingVertical: 9 }]}>
        <Text style={[styles.talkWho, page.by && { color: by.color }]}>{by.name}</Text>
        <Text style={[styles.talkText, { fontSize: 14.5, lineHeight: 19 }]}>{page.rook}</Text>
        <Text style={styles.talkMore}>
          {last ? 'Tap to look up' : 'Tap to read the next one'}{pages.length > 1 ? ` · ${i + 1} of ${pages.length}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

/** Mr. Sallow, the first time you come in after the gate. */
function SallowPanel({ hero, onTake }: { hero: Hero; onTake: () => void }) {
  const [i, setI] = useState(0);
  const last = i >= SALLOW.length;
  const scroll = sallowScroll(hero);
  if (last)
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, styles.license]}>
          <Text style={styles.licenseOver}>A RUBBING, IN CHARCOAL</Text>
          <Text style={[styles.licenseTitle, styles.paperTitle]}>{NOTES.rubbing.title}</Text>
          <View style={styles.licenseRule} />
          <Text style={styles.licenseBody}>{NOTES.rubbing.text}</Text>
          {scroll ? <Text style={styles.licenseSign}>And a scroll: {SPELLS[scroll].name}</Text> : null}
          <Btn label="Take it" kind="primary" onPress={onTake} />
        </View>
      </View>
    );
  return (
    <Pressable onPress={() => setI(i + 1)} style={[styles.scrim, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 26, backgroundColor: 'rgba(8,6,24,0.28)' }]} accessibilityRole="button" accessibilityLabel={`Mr. Sallow: ${SALLOW[i]} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.talk}>
        <Text style={styles.talkWho}>{MAGIC.shadow.teacher}</Text>
        <Text style={styles.talkText}>{SALLOW[i]}</Text>
        <Text style={styles.talkMore}>Tap to go on</Text>
      </View>
    </Pressable>
  );
}

/** Up in Venn's room: the first time you've seen it, and then whatever it is that couldn't be said at the board. */
export function StudyPanel({ hero, onView, dispatch, onDone }: { hero: Hero; onView: (c: { n: number; who: string; view: TowerLine['view'] } | null) => void; dispatch: (a: Action) => void; onDone: () => void }) {
  const [asked] = useState(() => (!vennWaiting(hero) ? null : heirWaiting(hero) ? 'heir' : 'venn'));
  const [lines] = useState<TowerLine[]>(() => (!hero.hosted ? HOSTED : asked ? [] : [{ who: 'venn', view: 'venn', text: hostSays(hero) }]));
  const [i, setI] = useState(0);
  const line: TowerLine | undefined = lines[i];
  const view = useEffectEvent(onView);
  useEffect(() => {
    if (lines[i]) view({ n: i, who: lines[i].who, view: lines[i].view });
  }, [i, lines]);
  useEffect(() => () => view(null), []);
  const say = (n: number, who: string) => onView({ n: n + 100, who, view: who === 'you' ? 'guest' : 'venn' });
  if (line)
    return (
      <Pressable
        onPress={() => {
          const last = i === lines.length - 1;
          if (last && lines === HOSTED) dispatch({ type: 'hosted' });
          if (last && !asked) onDone();
          else setI(i + 1);
        }}
        style={[styles.scrim, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 18, backgroundColor: 'transparent' }]}
        accessibilityRole="button"
        accessibilityLabel={`${SPEAKER[line.who].name}: ${line.text} Tap to go on`}
        {...{ dataSet: { panel: '1' } }}
      >
        <View style={styles.talk}>
          <Text style={[styles.talkWho, { color: SPEAKER[line.who].color }]}>{SPEAKER[line.who].name}</Text>
          <Text style={styles.talkText}>{line.text}</Text>
          <Text style={styles.talkMore}>Tap to go on</Text>
        </View>
      </Pressable>
    );
  if (asked === 'heir')
    return (
      <HeirPanel
        path={storyOf(hero).choice!}
        onSay={say}
        onDone={() => {
          dispatch({ type: 'heir' });
          onDone();
        }}
      />
    );
  return <VennPanel hero={hero} onSay={say} dispatch={dispatch} onClose={onDone} />;
}

/** Venn, with something for you, and what it is; or with a question, and it's yours to answer. */
function VennPanel({ hero, onSay, dispatch, onClose }: { hero: Hero; onSay: (n: number, who: string) => void; dispatch: (a: Action) => void; onClose: () => void }) {
  const [{ lines: said, given }] = useState(() => vennHas(hero));
  const [i, setI] = useState(0);
  // (Before there's any picking to be done, on the other road: what's to be done about the licenses.)
  const [stamp, setStamp] = useState(() => picking(hero) && storyOf(hero).choice === 'overthrow');
  const lines = stamp ? STAMP.lines : said;
  const say = useEffectEvent(onSay);
  useEffect(() => say(i + (stamp ? 0 : 50), 'venn'), [i, stamp]);
  if (stamp && i >= lines.length)
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, styles.license]}>
          <Text style={styles.licenseOver}>{STAMP.over}</Text>
          <Text style={[styles.licenseTitle, styles.paperTitle]}>{STAMP.title}</Text>
          <View style={styles.licenseRule} />
          <Text style={styles.licenseBody}>{STAMP.text}</Text>
          <Btn
            label={STAMP.button}
            kind="primary"
            onPress={() => {
              setStamp(false);
              setI(0);
            }}
          />
        </View>
      </View>
    );
  if (i >= lines.length && !given) return <PickPanel hero={hero} dispatch={dispatch} button="Go" onDone={onClose} />;
  if (i >= lines.length)
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, styles.license]}>
          <Text style={styles.licenseOver}>FROM GRANDMASTER VENN</Text>
          <Text style={[styles.licenseTitle, styles.paperTitle]}>{given!.title}</Text>
          <View style={styles.licenseRule} />
          <Text style={styles.licenseBody}>{given!.text}</Text>
          <Btn
            label="Take it"
            kind="primary"
            onPress={() => {
              dispatch({ type: 'heard' });
              onClose();
            }}
          />
        </View>
      </View>
    );
  return (
    <Pressable onPress={() => setI(i + 1)} style={[styles.scrim, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 18, backgroundColor: 'transparent' }]} accessibilityRole="button" accessibilityLabel={`Grandmaster Venn: ${lines[i]} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.talk}>
        <Text style={[styles.talkWho, { color: SPEAKER.venn.color }]}>Grandmaster Venn</Text>
        <Text style={styles.talkText}>{lines[i]}</Text>
        <Text style={styles.talkMore}>Tap to go on</Text>
      </View>
    </Pressable>
  );
}

/** Which of the three. */
function PickPanel({ hero, dispatch, button, onDone }: { hero: Hero; dispatch: (a: Action) => void; button: string; onDone: () => void }) {
  const { choice, pick } = storyOf(hero);
  const job = jobOf(choice, pick);
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12 }]} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, { maxWidth: 600, gap: 7 }]}>
        <Text style={styles.title}>{job ? job.label : PICKING[choice!].ask}</Text>
        {job ? (
          <>
            <Text style={[styles.choiceMeans, { textAlign: 'center' }]}>
              {PICKING[choice!].note}{choice === 'overthrow' && ` ${CONTRACT_BY_ID[job.id].name} is at the top of the Guild Board.`}
            </Text>
            <Btn label={button} kind="primary" onPress={onDone} />
          </>
        ) : (
          JOBS[choice!].map((j) => (
            <Pressable key={j.id} onPress={() => dispatch({ type: 'pick', id: j.id })} style={[styles.choice, { paddingVertical: 8 }]} accessibilityRole="button" accessibilityLabel={`${j.label}. ${j.means}`}>
              <Text style={styles.choiceName}>{j.label}</Text>
              <Text style={styles.choiceMeans}>{j.means}</Text>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}

/** A paper you've been handed, or are leaving for somebody. */
function Paper({ over, title, text, button, onDone }: { over: string; title: string; text: string; button: string; onDone: () => void }) {
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, styles.license]}>
        <Text style={styles.licenseOver}>{over}</Text>
        <Text style={[styles.licenseTitle, styles.paperTitle]}>{title}</Text>
        <View style={styles.licenseRule} />
        <Text style={styles.licenseBody}>{text}</Text>
        <Btn label={button} kind="primary" onPress={onDone} />
      </View>
    </View>
  );
}

/** Up in the Concord's tower: the order, as it comes; or a word from Selwyn. */
export function TowerPanel({ hero, onView, dispatch, onDone }: { hero: Hero; onView: (c: { n: number; who: string; view: TowerLine['view']; order?: TowerLine['order'] } | null) => void; dispatch: (a: Action) => void; onDone: () => void }) {
  const [asked] = useState(() => (climbing(hero) ? 'order' : heirWaiting(hero) ? 'heir' : picking(hero) ? 'war' : null));
  const [lines] = useState<TowerLine[]>(() => (asked === 'order' ? TOWER : asked === 'war' ? WAR : asked ? HEIR.uphold.before.map(([, text]) => ({ who: 'arbiter', view: 'selwyn', order: 'hand', text })) : [{ who: 'arbiter', view: 'selwyn', text: selwynSays(hero) }]));
  const [i, setI] = useState(0);
  const line: TowerLine | undefined = lines[i];
  // (The room's shown whoever's talking, and carries on while they do.)
  const view = useEffectEvent(onView);
  useEffect(() => {
    const at = lines[Math.min(i, lines.length - 1)];
    view({ n: i, who: at.who, view: at.view, order: at.order });
    if (at.view === 'order') playSfx('appear');
  }, [i, lines]);
  useEffect(() => () => view(null), []);
  if (asked === 'heir')
    return (
      <HeirPanel
        path="uphold"
        onSay={(n, who) => onView({ n, who, view: who === 'you' ? 'you' : 'selwyn', order: 'hand' })}
        onDone={() => {
          dispatch({ type: 'heir' });
          onDone();
        }}
      />
    );
  if (!line && asked === 'war') return <PickPanel hero={hero} dispatch={dispatch} button="Go" onDone={onDone} />;
  if (!line) return <Paper over="FROM ARBITER SELWYN" {...PERMISSION} button="Take it" onDone={() => {
          dispatch({ type: 'ordered' });
          onDone();
        }} />;
  return (
    <Pressable onPress={() => (asked || i < lines.length - 1 ? setI(i + 1) : onDone())} style={[styles.scrim, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 18, backgroundColor: 'transparent' }]} accessibilityRole="button" accessibilityLabel={`${SPEAKER[line.who].name}: ${line.text} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.talk}>
        <Text style={[styles.talkWho, { color: SPEAKER[line.who].color }]}>{SPEAKER[line.who].name}</Text>
        <Text style={styles.talkText}>{line.text}</Text>
        <Text style={styles.talkMore}>Tap to go on</Text>
      </View>
    </Pressable>
  );
}

/** The other one who's up for the King's place: a plan, whose it must be, and having it out with her. */
function HeirPanel({ path, onSay, onDone }: { path: Path; onSay: (n: number, who: string) => void; onDone: () => void }) {
  const { before, sign, face, follow = face } = HEIR[path];
  const [stage, setStage] = useState<'before' | 'plan' | 'who' | 'face' | 'after'>('before');
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState<Adviser[]>([]);
  // (Whoever's talking has the picture. Only on the one road she's in a cell, a long way under Venn's room, and it's dark down there.)
  const say = useEffectEvent((n: number, who: string) => onSay(n, who));
  useEffect(() => {
    if (stage === 'before' || stage === 'face') say(i + (stage === 'face' ? 50 : 0), (stage === 'before' ? HEIR[path].before : (HEIR[path].follow ?? HEIR[path].face))[i][0]);
  }, [stage, i, path]);
  if (stage === 'after') return <Paper {...AFTER_HER} onDone={onDone} />;
  if (stage === 'plan')
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, styles.license, styles.paper]}>
          <Text style={styles.licenseOver}>{PLAN.over}</Text>
          <Text style={[styles.licenseTitle, styles.paperTitle]}>{PLAN.title}</Text>
          <View style={styles.licenseRule} />
          {PLAN.body.map((line) => (
            <Text key={line} style={styles.licenseBody}>
              {line}
            </Text>
          ))}
          <Text style={styles.licenseSign}>{sign}</Text>
          <Btn label={ASK} kind="primary" onPress={() => setStage('who')} />
        </View>
      </View>
    );
  if (stage === 'who') {
    const last = wrong[wrong.length - 1];
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12 }]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.slip, { maxWidth: 600, gap: 7 }]}>
          <Text style={styles.title}>{ASK}</Text>
          <Text style={[styles.choiceMeans, { textAlign: 'center' }]}>{last ? SUSPECTS.find((s) => s.id === last)!.no : 'It’s one of the four advisers. Think about what the person who wrote it knows.'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'center' }}>
            {SUSPECTS.map((s) => {
              const out = wrong.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  disabled={out}
                  onPress={() => {
                    if (s.no) return setWrong([...wrong, s.id]);
                    setI(0);
                    setStage('face');
                  }}
                  style={[styles.choice, { width: '48%', paddingVertical: 8, opacity: out ? 0.4 : 1 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.name}. ${s.means}`}
                >
                  <Text style={styles.choiceName}>{s.name}</Text>
                  <Text style={styles.choiceMeans}>{s.means}</Text>
                </Pressable>
              );
            })}
          </View>
          <Btn label="Read it again" onPress={() => setStage('plan')} />
        </View>
      </View>
    );
  }
  const lines = stage === 'before' ? before : follow;
  const [who, text] = lines[i];
  const cell = stage === 'face' && path === 'overthrow' && i > 0;
  const next = () => (i < lines.length - 1 ? setI(i + 1) : stage === 'before' ? setStage('plan') : path === 'uphold' ? setStage('after') : onDone());
  return (
    <Pressable onPress={next} style={[styles.scrim, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 18, backgroundColor: cell ? '#080618' : 'transparent' }]} accessibilityRole="button" accessibilityLabel={`${SPEAKER[who].name}: ${text}`} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.talk}>
        <Text style={[styles.talkWho, { color: SPEAKER[who].color }]}>{SPEAKER[who].name}</Text>
        <Text style={styles.talkText}>{text}</Text>
        <Text style={styles.talkMore}>Tap to go on</Text>
      </View>
    </Pressable>
  );
}

/** He's beaten: what happens to him, or to the seat, is up to you. The world stands still for it. */
export function KingPanel({ path, onChoose }: { path: Path; onChoose: (e: Ending) => void }) {
  const [e, setE] = useState<Ending | null>(null);
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12 }]} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, { maxWidth: 560, gap: 10 }]}>
        <Text style={styles.title}>{e ? ENDING[e].label : path === 'uphold' ? 'What are you going to do with the chair?' : 'What are you going to do with him?'}</Text>
        {e ? (
          <>
            <Text style={[styles.choiceMeans, { textAlign: 'center' }]}>{ENDING[e].means} You can’t take this back.</Text>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Btn label="Let me think" onPress={() => setE(null)} />
              <Btn label="I’m sure" kind="primary" onPress={() => onChoose(e)} />
            </View>
          </>
        ) : (
          ENDINGS[path].map((q) => (
            <Pressable key={q} onPress={() => setE(q)} style={styles.choice} accessibilityRole="button" accessibilityLabel={`${ENDING[q].label}. ${ENDING[q].means}`}>
              <Text style={styles.choiceName}>{ENDING[q].label}</Text>
              <Text style={styles.choiceMeans}>{ENDING[q].means}</Text>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}

/** On the King's Stair, between one step and the next: something to take on with you, or home. */
export function StairPanel({ hero, climb, onPick }: { hero: Hero; climb: ClimbView; onPick: (what: BoonId | 'leave' | 'again') => void }) {
  const [ladder, setLadder] = useState(false);
  const [seen, setSeen] = useState(false);
  const { at, won, offer, have, owed, next, dealt, swaps } = climb;
  const kept = (Object.keys(BOONS) as BoonId[]).map((id) => [id, have.filter((h) => h === id).length] as const).filter(([, n]) => n);
  const pay = payFor(at - won + 1, at);
  const got = gotHere(hero, at, won === 1);
  // (Once, not again on coming back from looking at the rest.)
  const any = got.length > 0;
  useEffect(() => {
    if (any) playSfx('victory');
  }, [any]);
  if (ladder) return <LadderWindow hero={hero} onClose={() => setLadder(false)} />;
  // (The top of it, the first time: that's all there is to look at, till you've had enough of looking.)
  if (at === SUMMIT && !owed && got.includes(at) && !seen)
    return (
      <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: 'rgba(8,3,6,0.35)' }]} {...{ dataSet: { panel: '1' } }}>
        <Summit hero={hero}>
          <Btn label="Carry on" kind="primary" onPress={() => setSeen(true)} />
        </Summit>
      </View>
    );
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', padding: 12 }]} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, { width: '100%', maxWidth: 640, maxHeight: '100%' }]}>
        <ScrollView style={{ flexGrow: 0, width: '100%' }} contentContainerStyle={{ alignItems: 'center', gap: 8 }}>
          <Text style={styles.title}>{owed ? `Before you start: ${owed} to pick` : `Step ${at} won`}</Text>
          <Text style={[styles.muted, { textAlign: 'center' }]}>
            {owed ? `You’re starting from step ${at}${dealt ? `, with ${dealt} ${dealt === 1 ? 'thing' : 'things'} already for the steps below it` : ''}. ` : `So far: ${num(pay.gold)} gold · ${num(pay.renown)} renown · ${num(pay.xp)} XP. You keep it even if you fall. `}Next up: {next}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
            {offer.map((id) => (
              <Pressable key={id} onPress={() => onPick(id)} style={[styles.choice, styles.boon]} accessibilityRole="button" accessibilityLabel={`${BOONS[id].name}. ${BOONS[id].means}`}>
                <Text style={styles.choiceName}>{BOONS[id].name}</Text>
                <Text style={styles.choiceMeans}>{BOONS[id].means}</Text>
              </Pressable>
            ))}
          </View>
          {(swaps > 0 || !owed) && (
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              {swaps > 0 && <Btn label={`Swap these for others (${swaps} left)`} onPress={() => onPick('again')} />}
              {!owed && <Btn label="Go home with what you’ve won" onPress={() => onPick('leave')} />}
            </View>
          )}
          <StepGift hero={hero} at={at} got={got}>
            <Btn label="See all" onPress={() => setLadder(true)} />
          </StepGift>
          {kept.length > 0 && <Text style={[styles.muted, { textAlign: 'center', fontSize: 11 }]}>You’ve got: {kept.map(([id, n]) => `${BOONS[id].name}${n > 1 ? ` ×${n}` : ''}`).join(' · ')}</Text>}
        </ScrollView>
      </View>
    </View>
  );
}

/** What became of everyone, a page at a time. */
function EpiloguePanel({ pages, onDone }: { pages: Clue[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i >= pages.length - 1;
  const page = pages[i];
  return (
    <Pressable onPress={() => (last ? onDone() : setI(i + 1))} style={[styles.scrim, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,6,24,0.3)' }]} accessibilityRole="button" accessibilityLabel={`${page.title}. ${page.text} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={[styles.slip, styles.license, styles.paper, { gap: 9 }]}>
        <Text style={styles.licenseOver}>WHAT CAME AFTER</Text>
        <Text style={[styles.licenseTitle, styles.paperTitle]}>{page.title}</Text>
        <View style={styles.licenseRule} />
        <Text style={[styles.licenseBody, { fontSize: 15, lineHeight: 21 }]}>{page.text}</Text>
        <Text style={styles.licenseSign}>
          {last ? 'Tap to go home' : 'Tap to go on'} · {i + 1} of {pages.length}
        </Text>
      </View>
    </Pressable>
  );
}

/** What came after, for a story that's over. (Told over the city: see `afterwards` in play.tsx.) */
export function AfterPanel({ hero, ending, onDone }: { hero: Hero; ending: Ending; onDone: () => void }) {
  const story = storyOf(hero);
  return <EpiloguePanel pages={epilogue(ending, story.choice!, story.pick)} onDone={onDone} />;
}

export function PayoutPanel({ hero, payout, onDone, onAfter }: { hero: Hero; payout: Payout; onDone: () => void; onAfter: () => void }) {
  const story = storyOf(hero);
  const c = CONTRACT_BY_ID[payout.contract];
  const told = payout.settled ? CHOICE[payout.settled].settled : payout.caused ? CAUSED[payout.caused] : payout.followed ? HEIR.uphold.note : payout.helped ? (jobOf(story.choice, payout.helped)?.done ?? null) : payout.ended ? ENDING[payout.ended].told : payout.found ? FOUND[payout.found] : null;
  const calm = !!payout.followed || payout.found === 'searched';
  return (
    <View style={[styles.scrim, { alignItems: 'center', justifyContent: 'center' }]} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.slip}>
        <Text style={[styles.result, { color: payout.victory ? colors.good : colors.hp }]}>{payout.climb ? (payout.climb.to >= payout.climb.from ? `STEP ${payout.climb.to}` : 'BACK DOWN') : payout.followed ? 'ESKERFELL' : calm ? 'NOBODY SAW YOU' : payout.victory ? 'VICTORY' : 'DEFEAT'}</Text>
        <Text style={styles.muted}>{c?.name}</Text>
        {payout.climb && <Text style={[styles.payLine, { color: colors.trim }]}>{payout.climb.topped ? `You beat yourself, at the top! +${num(TOP_GOLD)} gold for that. The stairs go on, if you do.` : payout.newBest ? 'That’s the furthest you’ve ever got!' : `The furthest you’ve got is step ${payout.climb.best}.`}</Text>}
        <View style={payout.clue || payout.revealed || payout.quests || payout.feather || payout.climb?.gifts || told ? styles.beside : styles.stack}>
          <View style={styles.stack}>
            <ReportCard payout={payout} />
            <View style={styles.pay}>
              <Text style={styles.payLine}>
                <Text style={{ color: colors.gold }}>+{payout.gold} gold</Text> · +{payout.renown} renown · +{payout.xp} XP
              </Text>
              <Text style={styles.muted}>
                {calm ? 'Nobody fought anybody' : `${payout.kills} ${payout.kills === 1 ? 'foe' : 'foes'} felled`}{payout.climb && payout.report ? ` · ${num(payout.report.dealt)} damage · ${clock(payout.report.time)}` : payout.victory ? '' : ' · a quarter fee for showing up'}
              </Text>
              {payout.tithe ? (
                <Text style={styles.muted}>
                  Concord tithe: {payout.tithe} gold, paid by {c ? NATIONS[c.employer].name : 'your employer'}
                </Text>
              ) : null}
              {payout.scroll && <Text style={[styles.payLine, { color: ELEMENT_COLOR[SPELLS[payout.scroll].element] }]}>Learned from a scroll: {SPELLS[payout.scroll].name}!</Text>}
              {payout.drop && <Text style={[styles.payLine, { color: ELEMENT_COLOR.storm }]}>{payout.dropId && payout.dropId in OUTFITS ? `You’ve got the pattern of a new form: ${payout.drop}!` : `Found in the spoils: ${payout.drop}!`}</Text>}
              {payout.levelsGained > 0 && <Text style={[styles.payLine, { color: colors.accent }]}>{topLevel(hero) ? `Level ${hero.level}. That’s as high as it goes!` : `Level up! You’re level ${hero.level}.`}</Text>}
              {payout.rankUp && <Text style={[styles.payLine, { color: colors.trim }]}>The guild names you {payout.rankUp}! {rankGift(RANKS.findIndex((r) => r.name === payout.rankUp))}</Text>}
              {payout.climb && <Text style={styles.muted}>{nextGiftLine(hero)}</Text>}
            </View>
          </View>
          {payout.quests && <QuestNews moved={payout.quests} />}
          {payout.feather && (
            <View style={[styles.note, { width: 262, gap: 4 }]}>
              <Text style={styles.noteOver}>PELL’S FEATHER</Text>
              <Text style={styles.noteText}>{payout.feather < ENOUGH ? 'It pointed toward Aurelia. That’s one line. Hang it up in one more place.' : 'That’s two lines. Take the feather back to Scribe Pell, and see where they cross.'}</Text>
            </View>
          )}
          {payout.climb?.gifts && <WonGifts hero={hero} gifts={payout.climb.gifts} />}
          {told ? (
            <View style={[styles.note, { width: 262, gap: 4 }]}>
              <Text style={styles.noteTitle}>{told.title}</Text>
              <Text style={styles.noteText}>{told.text}</Text>
              {payout.settled && (
                <Text style={styles.noteText}>
                  And {num(SETTLED_GOLD)} gold. {CHOICE[payout.settled].paid}
                </Text>
              )}
              {payout.ended && (
                <Text style={styles.noteText}>
                  And {num(ENDED_GOLD)} gold, the Sword of Nine Kings, and the scroll that was with it: you’ve learned Blood Draw. {payout.ended === 'sit' ? 'Everybody’s magic is yours now' : 'Your magic’s all your own now'}: {Math.round(WHOLE.power * 100)}% more power, and {WHOLE.mana} more mana.
                </Text>
              )}
            </View>
          ) : payout.revealed ? (
            <View style={[styles.note, { width: 262, gap: 4 }]}>
              <Text style={styles.noteOver}>PAID IN FULL</Text>
              <Text style={styles.noteTitle}>{REVEAL.title}</Text>
              <Text style={styles.noteText}>{REVEAL.text}</Text>
              <Text style={styles.noteText}>Your fee was paid by the Concord, the day before you signed.</Text>
            </View>
          ) : payout.clue ? (
            <View style={[styles.note, { width: 262, gap: 4 }]}>
              <Text style={styles.noteOver}>SOMETHING DOESN’T ADD UP</Text>
              <Text style={styles.noteTitle}>{RISING[payout.clue].clue.title}</Text>
              <Text style={styles.noteText}>{RISING[payout.clue].clue.text}</Text>
            </View>
          ) : payout.missed ? (
            <Text style={styles.muted}>Perrin Rook had something to tell you. {payout.victory ? 'Beat them next time to hear it.' : 'Win this one to hear it.'}</Text>
          ) : null}
        </View>
        {payout.ended ? <Btn label="What came after" kind="primary" onPress={onAfter} /> : <Btn label="Return to Magacia" kind="primary" onPress={onDone} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { width: '100%', backgroundColor: colors.surfaceAlt, borderColor: colors.trim, borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 14, gap: 2 },
  boon: { flex: 1, width: undefined, minHeight: 88 },
  choiceName: { color: colors.trim, fontSize: 16, fontWeight: '900' },
  choiceMeans: { color: colors.text, fontSize: 13, lineHeight: 18 },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,6,24,0.62)' },
  window: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 820, backgroundColor: colors.surface, borderColor: colors.trim, borderWidth: 2, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { color: colors.text, fontSize: 17, fontWeight: '900' },
  muted: { color: colors.muted, fontSize: 11.5 },
  gold: { color: colors.gold, fontWeight: '800', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  rowActive: { borderColor: colors.trim },
  rowName: { color: colors.text, fontWeight: '800', fontSize: 14 },
  detail: { color: colors.accent, fontSize: 11.5 },
  rowActions: { flexDirection: 'row', gap: 6, alignItems: 'center', maxWidth: 240, justifyContent: 'flex-end' },
  locked: { color: colors.muted, fontSize: 11.5, textAlign: 'right', maxWidth: 170 },
  btn: { backgroundColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 8, minWidth: 36, alignItems: 'center' },
  btnPrimary: { backgroundColor: '#9a7420' },
  btnOn: { backgroundColor: '#2f8a4a' },
  btnOff: { opacity: 0.4 },
  btnText: { color: colors.text, fontWeight: '800', fontSize: 13 },
  slip: { backgroundColor: colors.surface, borderColor: colors.trim, borderWidth: 2, borderRadius: radius.lg, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, alignItems: 'center', gap: 6, minWidth: 340 },
  result: { fontSize: 30, fontWeight: '900', letterSpacing: 5 },
  pay: { alignItems: 'center', gap: 3, marginVertical: 2 },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: spacing.md, marginTop: 2 },
  seal: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  sealLetter: { fontSize: 46, fontWeight: '900', lineHeight: 52 },
  cardWord: { fontSize: 12, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' },
  cardBig: { color: colors.text, fontSize: 20, fontWeight: '900' },
  cardUnit: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  cardLine: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  license: { backgroundColor: '#efe3c4', borderColor: '#a8842f', maxWidth: 430 },
  paper: { maxWidth: 520, paddingVertical: 9 },
  paperTitle: { fontSize: 20, letterSpacing: 0.5, textAlign: 'center' },
  licenseOver: { color: '#8a6a1f', fontSize: 11, fontWeight: '900', letterSpacing: 2.5 },
  licenseTitle: { color: '#3a2c12', fontSize: 28, fontWeight: '900', letterSpacing: 4 },
  licenseRule: { height: 1.5, alignSelf: 'stretch', backgroundColor: '#c9ac66', marginVertical: 2 },
  licenseName: { color: '#5a2f86', fontSize: 24, fontWeight: '900', fontStyle: 'italic' },
  licenseBody: { color: '#4d3f24', fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 18 },
  small: { color: '#8a7a52', fontSize: 9, fontWeight: '600', textAlign: 'center' },
  licenseSign: { color: '#6d5522', fontSize: 14, fontStyle: 'italic', fontWeight: '700' },
  beside: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  stack: { alignItems: 'center', gap: 6 },
  note: { backgroundColor: '#efe3c4', borderColor: '#a8842f', borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 8, gap: 2 },
  noteOver: { color: '#8a6a1f', fontSize: 10, fontWeight: '900', letterSpacing: 1.8 },
  noteTitle: { color: '#5a2f86', fontSize: 15, fontWeight: '900' },
  noteText: { color: '#4d3f24', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  noteFrom: { color: '#8a6a1f', fontSize: 11.5, fontStyle: 'italic', fontWeight: '700' },
  locked2: { color: colors.muted, fontSize: 12.5, paddingHorizontal: spacing.md },
  talk: { width: '100%', maxWidth: 520, backgroundColor: colors.surface, borderColor: '#b79cff', borderWidth: 2, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, gap: 4 },
  talkWho: { color: '#b79cff', fontSize: 13, fontWeight: '900', letterSpacing: 0.6 },
  talkText: { color: colors.text, fontSize: 16, fontWeight: '600', lineHeight: 22 },
  talkMore: { color: colors.muted, fontSize: 11.5, textAlign: 'right' },
  payLine: { color: colors.text, fontSize: 15, fontWeight: '700' },
});
