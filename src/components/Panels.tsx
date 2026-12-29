/* The windows that open over the world: the three shops, the guild's contract board, and the pay slip after a
   contract. */
import React, { memo, useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press as Pressable, Scroll as ScrollView, Shown } from '../ui/Press';
import { CONTRACT_BY_ID, EXAM, FREE_GEAR, NATIONS, OUTFITS, RANKS, SPELLS, spellWords, STAFFS, STAIRS, STIPEND } from '../engine/content';
import { atLevel, rungsOf } from '../engine/harder';
import { ENDED_GOLD, ENDING, type Ending, ENDINGS, epilogue, free, JOBS, jobOf, PICKING, STAMP, SUMMONS, WHOLE } from '../engine/after';
import { clueOn, boardTab, type BoardTab, nextUp, oldHunts, openContracts, storyContracts } from '../engine/board';
import { type BoonId, BOONS, payFor, STAIR, startFrom, SUMMIT, TOP_GOLD, upAgain } from '../engine/climb';
import { gearRarity, inFormOf, rarityOf } from '../engine/rarity';
import { STAIR_PAGES } from '../engine/stairpages';
import { BREAKING, CELLAR_NOTE, RULES, SO_THATS } from '../engine/cellar';
import { isForged, perksOf, powerOf } from '../engine/stairgifts';
import { trackedGoal } from '../engine/goal';
import { battleStats, contractLock, rankGift, rankOf, resonanceNote, spellLock, topLevel } from '../engine/game';
import { GRADE_COLOR, GRADE_WORD } from '../engine/grade';
import { bimSays, lessonFor } from '../engine/forms';
import { canEnchant, enchantCost, enchanted, enchantOf, type Essence, formOf } from '../engine/enchant';
import { ENOUGH, FEATHER_NOTE, pellWaiting } from '../engine/feather';
import { busyWith, nextStep, petMeeting, stepsDone, underWay, type Who, wordWith } from '../engine/quests';
import { PellPanel } from './Feather';
import { ELEMENTS, MAGIC } from '../engine/schools';
import { type Adviser, AFTER_HER, ASK, HEIR, PLAN, SUSPECTS } from '../engine/heir';
import { PERMISSION, selwynSays, TOWER, type TowerLine, WAR } from '../engine/tower';
import { deskNote, HOSTED, hostSays } from '../engine/lodge';
import { FOUND, HAND, MATCHED, NIGHT_IDS, nightKind, pagesFor, RECORDS, STONES } from '../engine/records';
import { playSfx } from '../audio/sound';
import { CAUSED, CHOICE, choosing, LANTERN_ID, CLUES, climbing, type Clue, comparing, GATE, gateReady, NOTES, type Path, picking, plazaTalk, REVEAL, RISING, type Said, type Voice, SALLOW, sallowScroll, sallowWaiting, SETTLED_GOLD, storyGoal, storyOf, SUNDERING, heirWaiting, vennHas, vennSays, vennWaiting } from '../engine/story';
import type { Action, ContractDef, Element, GameState, Hero, OutfitId, Payout, SpellDef, StaffId, StairRun } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { formArt, SPELL_ICON, stationIcon, weaponArt } from '../ui/icons';
import { Amount, Art, Book, Button, type ButtonKind, CountUp, Enter, page as leaf, Plate, Rays, Ribbon, Rule, Scrim, Sheet, Speech, Tabs } from '../ui/kit';
import { fonts, INK, onPaper, paper, radius, spacing, type } from '../ui/theme';
import { whoAt, type Station } from '../world/arena';
import type { ClimbView } from '../world/climb';
import { SPEAKER } from '../world/exam';
import { Card } from './Card';
import { FoeMarks, Mark } from './Elements';
import { type Filter, Filters, passes } from './Filters';
import { outfitDetail } from './Inventory';
import { GiftStrip, gotHere, Ladder, LadderPages, nextGiftLine, pageFor, StepGift, Summit, WonGifts } from './Stair';
import { PetsPage, SnackRow } from './Pets';
import { petsOf, snackWords } from '../engine/pets';
import { LessonTalk, MainQuest, QuestNews, QuestTalk, SideQuests } from './Quests';
import { KNACKS } from '../engine/knacks';
import { KnackLine } from './KnackLine';
import { pill, SoundSwitches } from './SoundSwitches';

export const Btn = ({ label, onPress, kind = 'plain', disabled, size }: { label: string; onPress?: () => void; kind?: ButtonKind; disabled?: boolean; size?: number }) => <Button label={label} onPress={onPress} kind={kind} disabled={disabled} size={size} />;

/** (With how many there are on, if there are any.) */
const sideLabel = (hero: Hero) => `Side quests${underWay(hero).length ? ` (${underWay(hero).length})` : ''}`;

/** A window: a book lying open. (`page`: which is showing, for it to begin at the top of.) */
function Window({ title, icon, subtitle, right, tabs, page, onClose, children }: { title: string; icon?: string; subtitle: string; right?: React.ReactNode; tabs?: React.ReactNode; page?: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Scrim style={{ alignItems: 'center' }}>
      <Book title={title} icon={icon} subtitle={subtitle} tabs={tabs} onClose={onClose} style={styles.window} head={right}>
        <ScrollView key={page} contentContainerStyle={leaf.roll}>{children}</ScrollView>
      </Book>
    </Scrim>
  );
}
const Purse = ({ hero }: { hero: Hero }) => <Amount of="coin" size={24}>{num(hero.gold)}</Amount>;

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
      {lock ? <Text style={leaf.soft}>{spell.price}g</Text> : null}
    </View>
  );
}

function Row({ icon, card, name, detail, foes, description, children, active }: { icon?: string; /** Something they could have: see Card.tsx. */ card?: Omit<Parameters<typeof Card>[0], 'size'>; name: string; detail: string; foes?: React.ReactNode; description: string; children: React.ReactNode; active?: boolean }) {
  return (
    <View style={[leaf.card, styles.row, active && leaf.cardOn]}>
      {card ? <Card {...card} size={58} /> : <Icon name={icon} size={46} />}
      <View style={{ flex: 1 }}>
        <Text style={leaf.name}>{name}</Text>
        <Text style={leaf.link}>{detail}</Text>
        {foes}
        {description ? <Text style={leaf.soft}>{description}</Text> : null}
      </View>
      <View style={styles.rowActions}>{children}</View>
    </View>
  );
}

/** What they've got of each essence. */
const Essences = ({ of, size = 17, style }: { of: Essence; size?: number; style?: object }) => (
  <View style={styles.essences}>
    {ELEMENTS.filter((e) => of[e]).map((e) => (
      <View key={e} style={styles.essence} accessibilityLabel={`${of[e]} ${e} essence`}>
        <Mark of={e} size={size} />
        <Text style={style ?? leaf.link}>{of[e]}</Text>
      </View>
    ))}
  </View>
);
/** Every form Bim can put some of it in: what it'd do, and what it takes. */
function EnchantPage({ hero, onEnchant }: { hero: Hero; onEnchant: (id: OutfitId, to: number) => void }) {
  const free = !!hero.kept;
  const mine = hero.outfits.filter(canEnchant).sort((a, b) => Number(b === hero.loadout.outfit) - Number(a === hero.loadout.outfit) || OUTFITS[b].rank - OUTFITS[a].rank);
  return (
    <>
      <Text style={leaf.soft}>Bosses leave essence behind, and so do an army’s champions: it’s whatever they were made of. A form takes its own kind, three times over. Each time it’s stronger, and it glows more.</Text>
      {hero.essence && Object.values(hero.essence).some(Boolean) ? <Essences of={hero.essence} size={22} /> : <Text style={leaf.link}>You haven’t got any essence yet.</Text>}
      {mine.map((id) => {
        const d = OUTFITS[id];
        const n = enchantOf(hero, id);
        const cost = enchantCost(hero, id);
        const had = cost ? (hero.essence?.[cost.of] ?? 0) : 0;
        const [now, then] = [enchanted(d, n), enchanted(d, n + 1)];
        const gains = outfitDetail({ ...then, element: undefined, hp: then.hp - now.hp, defense: then.defense - now.defense, power: then.power - now.power, mana: then.mana - now.mana, regen: Math.round((then.regen - now.regen) * 10) / 10, speed: then.speed - now.speed, haste: then.haste - now.haste, leech: 0, thorns: 0 });
        return (
          <Row key={id} card={{ ...formArt(d), rarity: gearRarity(d) }} name={n ? `${d.name}  ${'✦'.repeat(n)}` : d.name} detail={cost ? gains : 'That’s all it’ll take'} foes={cost && (
            <View style={styles.essence}>
              <Mark of={cost.of} size={16} />
              <Text style={[leaf.soft, !free && had < cost.essence && { color: paper.bad }]}>{cost.essence} {cost.of} essence{free ? '' : ` (you’ve got ${had})`}</Text>
            </View>
          )} description={id === hero.loadout.outfit ? 'You’re holding this one.' : ''} active={id === hero.loadout.outfit}>
            {cost ? <Btn label={free ? 'Enchant · free' : `Enchant · ${num(cost.gold)}g`} kind="primary" disabled={!free && (had < cost.essence || hero.gold < cost.gold)} onPress={() => onEnchant(id, n + 1)} /> : <Btn label="Done" kind="on" />}
          </Row>
        );
      })}
    </>
  );
}

function spellDetail(s: SpellDef, power: number, weapon: string, form?: Element): string {
  const { school, what, cost } = spellWords(s, power * inFormOf(s, form));
  const extra = s.kind === 'chain' ? ` · leaps ×${s.jumps}` : s.radius > 0 ? ` · ${s.radius}m burst` : '';
  // (A spell of your weapon's own element is marked: carrying it raises the weapon's resonance.)
  const r = rarityOf(s);
  return `${'★'.repeat(r.stars)} ${r.name} · ${s.element === weapon ? '✦ ' : ''}${school} · ${what[0].toUpperCase()}${what.slice(1)}${extra} · ${cost} · ${s.cooldown}s`;
}

/** What they can't have yet: how many there are, and what it takes, but not what they are. */
function Unknowns({ needs }: { needs: string[] }) {
  const all = [...new Set(needs)];
  if (!all.length) return null;
  return (
    <View style={[leaf.card, { gap: 6 }]}>
      <Text style={leaf.name}>Not for you yet</Text>
      {all.map((need) => {
        const n = needs.filter((o) => o === need).length;
        return (
          <View key={need} style={styles.unknown} accessible accessibilityLabel={`${n} more, for ${need}`}>
            {Array.from({ length: n }, (_, i) => <View key={i} style={styles.unknownTile}><Text style={styles.unknownText}>?</Text></View>)}
            <Signed name="lock" style={leaf.soft}>{need}</Signed>
          </View>
        );
      })}
    </View>
  );
}
const rankNeed = (rank: number) => `Reach the rank of ${RANKS[rank].name}`;

/** What they've already said about a quest you're on: once for each thing there is to do on it, not every time you want a spell. */
const heard = new Set<string>();

export function StationPanel({ station, state, dispatch, onClose, onAccept, onExam, onTry }: { onTry: (id: StaffId) => void;  station: Station; state: GameState; dispatch: (a: Action) => void; onClose: () => void; onAccept: (c: ContractDef, other?: boolean) => void; onExam: () => void }) {
  const { hero } = state;
  const gold = <Purse hero={hero} />;
  const title = station.name;
  const badge = stationIcon(station);
  const power = battleStats(hero).power;
  // Somebody with something to say about a quest: at once if you came to ask, or when you ask them what it is.
  const who = whoAt(station);
  const word = who === 'pet' ? petMeeting(hero) : who && who !== 'arbiter' ? wordWith(hero, rankOf(hero.renown), who as Who) : null;
  const [listening, setListening] = useState(false);
  // (And if you're on something for them, they'll ask after it; then it's the shop, as usual.)
  const busy = who && who !== 'pet' && who !== 'arbiter' ? busyWith(hero, rankOf(hero.renown), who as Who) : null;
  const about = busy && `${busy.id}${stepsDone(hero, busy.id)}`;
  const [asked, setAsked] = useState(() => !about || heard.has(about));
  const lesson = station.id === 'robes' && lessonFor(hero);
  const [later, setLater] = useState(false);
  const [page, setPage] = useState<BoardTab>(() => boardTab(hero));
  const [ladder, setLadder] = useState(false);
  const [only, setOnly] = useState<Filter>('all');
  const [work, setWork] = useState<'forms' | 'enchant'>('forms');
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
  if (busy && about && (!asked || station.id === 'hob') && !(station.school === 'shadow' && sallowWaiting(hero)) && !(station.school === 'arcane' && pellWaiting(hero)))
    return (
      <Speech
        who={station.keeper}
        color={station.color}
        text={busy.still}
        note={nextStep(hero, busy.id)!.goal}
        onPress={() => {
          heard.add(about);
          if (station.id === 'hob') onClose();
          else setAsked(true);
        }}
      />
    );
  const asks = word?.offer && (
    <Row icon="ask" name={`${station.keeper} has something to ask you`} detail={`${word.quest.name} · leads to ${word.quest.staff ? `the ${STAFFS[word.quest.staff].name}` : 'a new friend'}`} description="It’ll take a bit of asking around, and perhaps a fight.">
      <Btn label="Listen" kind="primary" onPress={() => setListening(true)} />
    </Row>
  );

  if (station.id === 'hob')
    return word ? (
      <Speech who="Hob Merriweather" color={station.color} text="You’ve got a kind face. The wind thinks so too, and it doesn’t say that about everybody. Could I ask you for a favour?" onPress={() => setListening(true)} />
    ) : (
      <Speech who="Hob Merriweather" color={station.color} text={hero.pets?.windsprite !== undefined ? 'She’s happy with you. The wind told me. It talks to me again now, but it’s mostly about her.' : 'Come back when you’ve got a moment. I was up there for twenty-two years, so I’m not in a hurry.'} onPress={onClose} />
    );

  if (station.id === 'staffs') {
    return (
      <Window title={title} icon={badge} subtitle={`${station.keeper}: “Have a swing of anything you like. A better one makes all your spells hit harder, too.”`} right={gold} tabs={<Filters on={only} onPick={setOnly} magic />} page={only} onClose={onClose}>
        <Text style={leaf.soft}>There’s more than this about. Some weapons only turn up in the spoils of a contract, and a few belong to people who’d have to be asked: try the teachers.</Text>
        {Object.values(STAFFS).filter((s) => (((s.from ?? 'shop') === 'shop' && (FREE_GEAR || rankOf(hero.renown) >= s.rank)) || hero.staffs.includes(s.id)) && passes(only, hero.staffs.includes(s.id), s.element)).map((s) => {
          const owned = hero.staffs.includes(s.id);
          const equipped = hero.loadout.staff === s.id;
          const detail =
            s.kind === 'grimoire'
              ? `+${powerOf(hero, s.id)}% attack · homing pages every ${s.rate}s · a page storm every 4th · ${s.element}`
              : s.kind === 'sword'
                ? `+${powerOf(hero, s.id)}% attack · a swing every ${s.rate}s · turns missiles back · ${s.id === 'ninecrown' ? 'never runs out' : 'drinks mana while lit'} · ${s.element}`
                : `+${powerOf(hero, s.id)}% attack · ${s.kind === 'staff' ? 'a bolt' : 'an attack'} every ${s.rate}s · ${s.element}`;
          return (
            <Row key={s.id} card={{ ...weaponArt(s), rarity: gearRarity(s), crown: isForged(hero, s.id) }} name={isForged(hero, s.id) ? `${s.name}  ♛` : s.name} detail={detail} description={s.description} active={equipped}>
              {equipped ? <Btn label="Equipped" kind="on" /> : owned ? <Btn label="Equip" onPress={() => dispatch({ type: 'equipStaff', id: s.id })} /> : (
                <>
                  <Btn label="Try it" onPress={() => onTry(s.id)} />
                  <BuyButton hero={hero} price={s.price} rank={s.rank} onBuy={() => dispatch({ type: 'buyStaff', id: s.id })} />
                </>
              )}
            </Row>
          );
        })}
        {!FREE_GEAR && passes(only, false) && <Unknowns needs={Object.values(STAFFS).filter((s) => (s.from ?? 'shop') === 'shop' && !hero.staffs.includes(s.id) && rankOf(hero.renown) < s.rank).sort((a, b) => a.rank - b.rank).map((s) => rankNeed(s.rank))} />}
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
    const works = <Tabs of={[{ id: 'forms', label: 'Forms' }, { id: 'enchant', label: 'Enchanting' }]} on={work} onPick={setWork} />;
    if (work === 'enchant')
      return (
        <Window title={title} icon={badge} subtitle={`${station.keeper}: “${hero.essence ? 'Hold still. It tickles, and then it doesn’t.' : 'Bring me what comes out of somebody very hard to beat, and I’ll sew it in.'}”`} right={gold} tabs={works} page="enchant" onClose={onClose}>
          <EnchantPage hero={hero} onEnchant={(id, to) => (id === hero.loadout.outfit ? change : dispatch)({ type: 'enchant', id, to })} />
        </Window>
      );
    return (
      <Window title={title} icon={badge} subtitle={`${station.keeper}: “${bimSays(hero)}”`} right={gold} tabs={works} page={only} onClose={onClose}>
        <Filters on={only} onPick={setOnly} />
        {Object.values(OUTFITS).filter((r) => ((r.from === 'shop' && (FREE_GEAR || rankOf(hero.renown) >= r.rank)) || hero.outfits.includes(r.id)) && passes(only, hero.outfits.includes(r.id))).map((r) => {
          const owned = hero.outfits.includes(r.id);
          const equipped = hero.loadout.outfit === r.id;
          return (
            <Row key={r.id} card={{ ...formArt(r), rarity: gearRarity(r) }} name={enchantOf(hero, r.id) ? `${r.name}  ${'✦'.repeat(enchantOf(hero, r.id))}` : r.name} detail={outfitDetail(formOf(hero, r.id))} foes={<KnackLine of={r.id} />} description={r.description} active={equipped}>
              {equipped ? <Btn label="Holding" kind="on" /> : owned ? <Btn label="Take form" onPress={() => change({ type: 'equipOutfit', id: r.id })} /> : <BuyButton hero={hero} price={r.price} rank={r.rank} verb="Learn" onBuy={() => change({ type: 'buyOutfit', id: r.id })} />}
            </Row>
          );
        })}
        {!FREE_GEAR && passes(only, false) && <Unknowns needs={Object.values(OUTFITS).filter((r) => r.from === 'shop' && !hero.outfits.includes(r.id) && rankOf(hero.renown) < r.rank).sort((a, b) => a.rank - b.rank).map((r) => rankNeed(r.rank))} />}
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
      <Window title={title} icon={badge} subtitle={`${station.keeper}: “${busy ? busy.still : lines[hero.spells.length % lines.length]}”`} right={gold} tabs={<Filters on={only} onPick={setOnly} mine="Learned" />} page={only} onClose={onClose}>
        {asks}
        <Text style={leaf.soft}>{resonanceNote(hero)}</Text>
        {Object.values(SPELLS).filter((s) => !s.archived && !s.secret && s.element === station.school && (hero.spells.includes(s.id) || !spellLock(hero, s.id)) && passes(only, hero.spells.includes(s.id))).sort((a, b) => a.rank - b.rank || a.price - b.price).map((s) => {
          const owned = hero.spells.includes(s.id);
          const slot = hero.loadout.spells.indexOf(s.id);
          return (
            <Row key={s.id} card={{ art: SPELL_ICON(s.id), element: s.element, rarity: rarityOf(s), badge: true }} name={s.name} detail={spellDetail(s, power, STAFFS[hero.loadout.staff].element, OUTFITS[hero.loadout.outfit].element)} description={s.description} active={slot >= 0}>
              {owned ? (
                <Btn label={slot >= 0 ? 'Carried' : 'Carry'} kind={slot >= 0 ? 'on' : 'plain'} onPress={() => dispatch({ type: 'toggleSpell', id: s.id })} />
              ) : (
                <LearnButton hero={hero} spell={s} onLearn={() => dispatch({ type: 'buySpell', id: s.id })} />
              )}
            </Row>
          );
        })}
        {passes(only, false) && <Unknowns needs={Object.values(SPELLS).filter((s) => !s.archived && !s.secret && s.element === station.school && !hero.spells.includes(s.id) && spellLock(hero, s.id)).sort((a, b) => a.rank - b.rank).map((s) => `Reach ${spellLock(hero, s.id)}`)} />}
      </Window>
    );
  }

  if (ladder) return <LadderWindow hero={hero} onClose={() => setLadder(false)} />;
  const story = storyOf(hero);
  // (Nobody's at war any more. The armies still turn out for a mage who wants the practice, though.)
  const peace = (story.settled && story.choice === 'overthrow') || free(story.ending);
  const list = (cs: ContractDef[]) => cs.map((c) => <ContractRow key={c.id} hero={hero} c={c} peace={peace} onAccept={onAccept} />);
  const again = oldHunts(hero);
  const up = nextUp(hero);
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
    <Window title={title} icon={badge} subtitle={`${station.away ? 'A note from Venn' : station.keeper}: “${vennSays(hero, station.away)}”`} right={<Amount of="fame" size={22} text={{ fontSize: 14 }}>{`${RANKS[rankOf(hero.renown)].name} · ${hero.renown}`}</Amount>} tabs={<Tabs of={pages} on={page} onPick={setPage} />} page={page} onClose={onClose}>
      {page === 'main' && (
        <>
          <MainQuest hero={hero} dispatch={dispatch} onJobs={() => setPage('contracts')} />
          {hero.licensed === false && exam}
          {list(storyContracts(hero))}
        </>
      )}
      {page === 'side' && (
        <>
          <SideQuests hero={hero} dispatch={dispatch} onAccept={onAccept} />
          {again.length > 0 && <Text style={[leaf.soft, { marginTop: 6 }]}>Hunts you’ve finished, if you’d like another go:</Text>}
          {list(again)}
        </>
      )}
      {page === 'contracts' && (
        <>
          <Text style={leaf.soft}>{peace ? 'Nobody’s at war just now. The old fronts are still up for practice: both armies turn out with blunted swords, and there’s a lunch afterwards.' : 'Paid work for any mage with a license. Win a job and the next one opens under it. You can take the old ones again, for gold and renown. Renown raises your rank, and a higher rank can buy and learn more.'}</Text>
          {openContracts(hero).map((c) => (
            <React.Fragment key={c.id}>
              <Shown on={c === up} after={0.3}>
                <ContractRow hero={hero} c={c} next={c === up} peace={peace} onAccept={onAccept} />
              </Shown>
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
    <Window title="The King’s Stair" icon="kingsmark" subtitle="Win a step and what’s on it is yours to keep, even if you fall on the next one. Every fifth step you win is one you can start from." tabs={<LadderPages hero={hero} page={page} onPick={setPage} />} page={`${page}`} onClose={onClose}>
      <Ladder hero={hero} page={page} />
    </Window>
  );
}

type Accept = (c: ContractDef, other?: boolean, from?: number, run?: StairRun, level?: number) => void;
/** One contract on the board. */
function ContractRow({ hero, c: posted, next = false, peace, onAccept }: { hero: Hero; c: ContractDef; next?: boolean; peace: boolean; onAccept: (c: ContractDef, other?: boolean, from?: number, run?: StairRun, level?: number) => void }) {
  const story = storyOf(hero);
  // (At its own level, or one of the harder ones once it's been won: see harder.ts.)
  const rungs = rungsOf(hero, posted.id);
  const [level, setLevel] = useState<number>();
  const c = atLevel(posted, level);
  const picked = !story.helped && jobOf(story.choice, story.pick);
  const lock = contractLock(hero, c);
  const clue = clueOn(hero, c);
  const wins = hero.completed[c.id] ?? 0;
  const best = hero.grades?.[c.id];
  const night = NIGHT_IDS.includes(c.id);
  const stair = c.id === STAIR;
  const { run, rest } = stair ? hero : {};
  const top = Math.max(hero.stair ?? 0, rest?.to ?? 0, run?.to ?? 0);
  // (From the highest that's kept, with what they had there. Before any were kept, it's with things dealt out for it.)
  const from = Math.max(perksOf(hero).key ? (hero.stair ?? 0) + 1 : startFrom(hero.stair ?? 0), (rest?.to ?? 0) + 1);
  const kept = rest && rest.to + 1 >= from ? upAgain(rest) : undefined;
  const who = c.from ?? (c.enemy ? `${NATIONS[c.employer].name} vs ${NATIONS[c.enemy].name}` : `For the ${NATIONS[c.employer].name}`);
  return (
    <Row
      active={next || c.id === storyGoal(hero)?.contract}
      icon={(c.hunt && !night) || stair ? 'hunt' : c.id === LANTERN_ID || c.id === RECORDS ? 'lantern' : c.kind === 'front' ? 'front' : 'raid'}
      name={stair || c.id === LANTERN_ID || c.id === RECORDS ? c.name : `${c.name} · Level ${c.level}`}
      detail={stair ? `One after another, on your own · ${top ? `best: step ${top}` : 'nobody’s tried it yet'}` : night ? nightKind(c.id, storyOf(hero).choice) : c.id === LANTERN_ID ? 'Nobody’s hired you for this one · no fighting' : `${c.hunt ? 'Hunt, on your own' : c.kind === 'front' ? (peace ? 'War game' : 'Army front') : 'Raid'} · ${who} · ${c.pay ? `${c.pay}g` : 'no fee'} · ${c.renown} renown${wins ? ` · won ×${wins}` : ''}${best ? ` · best grade ${best}` : ''}${c.id === GATE && gateReady(hero) ? ' · Perrin’s waiting for you there' : ''}`}
      foes={
        <>
          <FoeMarks c={c} />
          {clue && !lock && <Text style={[leaf.soft, { fontFamily: fonts.heavy, color: clue.todo ? paper.gold : paper.good }]}>{clue.text}</Text>}
          {!stair && !lock && c.level > hero.level + 4 && <Text style={[leaf.soft, { fontFamily: fonts.heavy, color: paper.gold }]}>{`You’re level ${hero.level}. Everybody here is level ${c.level}, so this will hurt.`}</Text>}
          {rungs.length > 0 && !lock && (
            <View style={styles.rungs}>
              {[undefined, ...rungs].map((l) => <Btn key={l ?? 0} label={`${l === undefined ? 'Level ' : ''}${l ?? posted.level}${l && l <= (hero.harder?.[c.id] ?? 0) ? ' ✓' : ''}`} kind={l === level ? 'on' : 'plain'} size={30} onPress={() => setLevel(l)} />)}
            </View>
          )}
        </>
      }
      description={picked && c.id === picked.id ? picked.means : c.id !== SUNDERING || !story.revealed ? c.description : story.settled ? CHOICE[story.choice!].settled.text : story.caused ? CHOICE[story.choice!].posted : 'This went up this morning, for a war nobody’s started yet. You’ve seen the other copy.'}
    >
      {c.id === SUNDERING && story.settled && <Btn label="The other road" onPress={() => onAccept(c, true, undefined, undefined, level)} />}
      {lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : <Btn label={stair ? (from > 1 || run ? 'From step 1' : 'Go up') : wins && c.hunt ? 'Go again' : 'Accept'} kind="primary" onPress={() => onAccept(c, false, undefined, undefined, level)} />}
      {stair && !lock && from > 1 && <Btn label={`From step ${from}`} kind={run ? undefined : 'primary'} onPress={() => onAccept(c, false, from, kept)} />}
      {run && !lock && <Btn label={`Pick up at step ${run.to + 1}`} kind="primary" onPress={() => onAccept(c, false, run.from, run)} />}
    </Row>
  );
}

/** The exam's end: the license itself. (`first`: they've just earned it; otherwise it was practice.) */
export function LicensePanel({ hero, first, onDone }: { hero: Hero; first: boolean; onDone: () => void }) {
  return (
    <Letter over="THE CONCORD OF MAGACIA" title="MAGE LICENSE">
      <Text style={styles.licenseName}>{hero.name}</Text>
      <Text style={styles.letterText}>has the Concord’s permission to take contracts from any nation that asks, for the good of the peace.</Text>
      <Text style={styles.sign}>Venn, Grandmaster</Text>
      <Rule />
      {first ? (
        <Text style={styles.letterText}>
          Stipend: {STIPEND.gold} gold. Concord tithe: {STIPEND.tithe}. Yours: {STIPEND.gold - STIPEND.tithe} gold.
        </Text>
      ) : (
        <Text style={styles.letterText}>You already hold this one. Practice noted.</Text>
      )}
      <Text style={styles.small}>The bearer gives the Concord fifteen percent of every fee, and a little of themselves every day.</Text>
      <View style={styles.stamp}>
        <Icon name="exam" size={58} />
      </View>
      <Btn label="Into Magacia" kind="primary" size={40} onPress={onDone} />
    </Letter>
  );
}

/** Something written, held up to be read: what it is, a title, a line across, and the rest. (`below`: under the sheet.) */
function Letter({ over, title, wide, below, children }: { over: string; title: string; wide?: boolean; below?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Scrim style={styles.middle}>
      <LetterSheet over={over} title={title} wide={wide}>{children}</LetterSheet>
      {below}
    </Scrim>
  );
}
const LetterSheet = ({ over, title, wide, children }: { over: string; title: string; wide?: boolean; children: React.ReactNode }) => (
  <Enter style={[styles.letter, wide && { maxWidth: 560 }]}>
    <Sheet inner={styles.letterIn}>
      <Text style={styles.letterOver}>{over}</Text>
      <Text style={[styles.letterTitle, wide && { fontSize: 21, lineHeight: 25 }]}>{title}</Text>
      <Rule />
      {children}
    </Sheet>
  </Enter>
);
/** Something to be decided: the question, and whatever there is to choose from. */
const Ask = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Scrim style={styles.middle}>
    <Enter style={styles.ask}>
      <Sheet inner={styles.askIn}>
        <Text style={styles.askTitle}>{title}</Text>
        {children}
      </Sheet>
    </Enter>
  </Scrim>
);
const BOON_ICON: Record<BoonId, string> = { might: 'heavy', heart: 'mend', spring: 'drop', thirst: 'fallen', haste: 'chronolock', feet: 'shoe', fury: 'special', swift: 'blink', chance: 'phoenix' };
/** One of the answers. (`boon`: with its picture, one of three abreast.) */
function Answer({ name, means, onPress, out, half, boon }: { name: string; means: string; onPress: () => void; out?: boolean; half?: boolean; boon?: BoonId }) {
  return (
    <Pressable onPress={onPress} disabled={out} style={[styles.answer, half && { width: '48.5%' }, !!boon && styles.boon, out && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel={`${name}. ${means}`}>
      {boon ? <Icon name={BOON_ICON[boon]} size={52} /> : null}
      <Text style={styles.answerName}>{name}</Text>
      <Text style={[styles.answerText, !!boon && { textAlign: 'center' }]}>{means}</Text>
    </Pressable>
  );
}

/** Leaving the exam early. */
export function SkipPanel({ first, onStay, onLeave }: { first: boolean; onStay: () => void; onLeave: () => void }) {
  return (
    <Ask title="Leave the exam?">
      <Text style={styles.askText}>{first ? 'You’ll get your license either way. You can come back to the exam any time at the Contract Board.' : 'You can sit it again any time at the Contract Board.'}</Text>
      <View style={styles.pair}>
        <Btn label="Keep going" kind="primary" size={40} onPress={onStay} />
        <Btn label="Leave" size={40} onPress={onLeave} />
      </View>
      <View style={[pill.settings, { marginTop: 6 }]}>
        <SoundSwitches />
      </View>
    </Ask>
  );
}

/** On the way out of a fight: do they mean it? (And, while everything's stopped, the sound.) */
export function RetreatPanel({ stair, onStay, onLeave }: { stair: boolean; onStay: () => void; onLeave: () => void }) {
  return (
    <Ask title={stair ? 'Come down from the Stair?' : 'Leave the fight?'}>
      <Text style={styles.askText}>{stair ? 'You keep everything you’ve won so far. This climb ends here.' : 'You won’t be paid for this one. You can take it again any time at the Contract Board.'}</Text>
      <View style={styles.pair}>
        <Btn label="Keep fighting" kind="primary" size={40} onPress={onStay} />
        <Btn label={stair ? 'Come down' : 'Retreat'} size={40} onPress={onLeave} />
      </View>
      <View style={[pill.settings, { marginTop: 6 }]}>
        <SoundSwitches />
      </View>
    </Ask>
  );
}

/** Back after the game was shut with a run up the King's Stair unfinished. */
export function RunPanel({ run, onGo, onLater }: { run: StairRun; onGo: () => void; onLater: () => void }) {
  return (
    <Ask title="You were on the King’s Stair">
      <Text style={styles.askText}>{`You’d won step ${run.to}. You can go on from there with everything you had. If you leave it for now, it’ll be waiting at the Contract Board.`}</Text>
      <View style={styles.pair}>
        <Btn label={`Pick up at step ${run.to + 1}`} kind="primary" size={40} onPress={onGo} />
        <Btn label="Not now" size={40} onPress={onLater} />
      </View>
    </Ask>
  );
}

/** The pay slip after a contract. */
const num = (n: number) => Math.round(n).toLocaleString('en-US');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** One of the figures: what it is, over what it's of. */
const Figure = ({ n, of }: { n: string; of: string }) => (
  <View style={styles.figure} accessible accessibilityLabel={`${n} ${of}`}>
    <Text style={styles.figureN} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{n}</Text>
    <Text style={styles.figureOf} numberOfLines={1}>{of}</Text>
  </View>
);
/** How the contract was fought: the grade, stamped on it, and the figures behind it. */
const ReportCard = memo(function ReportCard({ payout, calm }: { payout: Payout; calm: boolean }) {
  const { report: r, grade, kills } = payout;
  if (!r || !grade) return calm ? <Text style={leaf.soft}>Nobody fought anybody</Text> : <Figure n={num(kills)} of={kills === 1 ? 'foe felled' : 'foes felled'} />;
  return (
    <View style={styles.report}>
      <View style={styles.graded}>
        {(grade === 'S' || grade === 'A') && <Rays size={170} color={grade === 'S' ? '#ffb31a' : '#6fd86a'} style={styles.graderays} />}
        <Enter drop delay={380}>
          <View accessible accessibilityLabel={`Grade ${grade}`}>
            <Art of={`seal_${grade}`} w={104} />
          </View>
        </Enter>
        <Text style={[styles.gradeWord, { color: grade === 'S' ? paper.gold : onPaper(GRADE_COLOR[grade]) }]}>{GRADE_WORD[grade]}</Text>
        {payout.newBest ? (
          <Enter delay={700}>
            <Text style={styles.newBest}>New best!</Text>
          </Enter>
        ) : null}
      </View>
      <View style={styles.figures}>
        <View style={styles.dealt}>
          <CountUp to={r.dealt} delay={250} style={[styles.dealtN, r.dealt >= 1e6 && styles.dealtBig]} />
          <Text style={styles.dealtOf}>damage done</Text>
        </View>
        <View style={styles.figureRow}>
          <Figure n={num(payout.perMinute ?? 0)} of="a minute" />
          <Figure n={num(r.best)} of="biggest hit" />
          <Figure n={num(kills)} of={kills === 1 ? 'foe felled' : 'foes felled'} />
        </View>
        <View style={styles.figureRow}>
          <Figure n={num(r.taken)} of="damage taken" />
          <Figure n={r.falls === 0 ? 'Never' : r.falls === 1 ? 'Once' : `${r.falls} times`} of="you fell" />
          <Figure n={clock(r.time)} of="time" />
        </View>
      </View>
    </View>
  );
});

/** Something that came of it, with its picture: on a card, or (`small`) in a line. */
interface Win {
  picture?: 'level' | 'fame';
  card?: Omit<React.ComponentProps<typeof Card>, 'size'>;
  over: string;
  name: string;
  text?: string;
  n?: number;
}
const Won = ({ picture, card, over, name, text, n, delay, small }: Win & { delay: number; small?: boolean }) => {
  const size = small ? 24 : 38;
  return (
    <Enter delay={delay} style={{ maxWidth: '100%' }}>
      <View style={[styles.won, small && styles.wonSmall]} accessible accessibilityLabel={`${over.toLowerCase()}: ${name} ${text ?? ''}`}>
        {card ? <Card {...card} size={small ? 40 : 54} /> : (
          <View style={styles.wonArt}>
            <Art of={picture!} w={size} h={picture === 'level' ? size * 1.06 : size} />
            {n !== undefined && <Text style={[styles.wonN, small && { fontSize: 11, lineHeight: 14 }]}>{n}</Text>}
          </View>
        )}
        <View style={small ? { flexShrink: 1 } : { flex: 1 }}>
          <Text style={[leaf.over, small && styles.wonOver]}>{over}</Text>
          <Text style={[styles.wonName, small && { fontSize: 14, lineHeight: 17 }]}>{name}</Text>
          {text ? <Text style={leaf.soft}>{text}</Text> : null}
        </View>
      </View>
    </Enter>
  );
};
/** What you were paid: a purse, a name for yourself, and what you've learned by it. */
const Paid = ({ of, n, what, delay }: { of: 'coin' | 'fame' | 'gem'; n: number; what: string; delay: number }) => (
  <Enter delay={delay}>
    <Plate inner={styles.paid}>
      <Art of={of} w={24} />
      <CountUp to={n} delay={delay} before="+" style={styles.paidN} />
      <Text style={styles.paidOf}>{what}</Text>
    </Plate>
  </Enter>
);

/** Your notebook: what doesn't add up, and what you've yet to find. */
/** Who's come along with you, who else could, and something to eat. (`onFuss`: you're stood next to it.) */
export function PetsPanel({ hero, dispatch, onClose, onFuss, tabs }: { hero: Hero; dispatch: (a: Action) => void; onClose: () => void; onFuss?: () => void; tabs?: React.ReactNode }) {
  return (
    <Window title={tabs ? 'Notebook' : 'Pets'} icon="pets" subtitle="One can come with you at a time. The rest are in the Pet Room, at Lantern House." right={<SnackRow snacks={hero.snacks} />} tabs={tabs} page="pets" onClose={onClose}>
      <PetsPage hero={hero} dispatch={dispatch} onFuss={onFuss} />
    </Window>
  );
}

export function NotebookPanel({ hero, dispatch, onAccept, onClose }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: (c: ContractDef) => void; onClose: () => void }) {
  const [page, setPage] = useState<'main' | 'side' | 'pets' | 'clues'>(() => (trackedGoal(hero)?.side ? 'side' : 'main'));
  const pages: { id: typeof page; label: string }[] = [
    { id: 'main', label: 'Main quest' },
    { id: 'side', label: sideLabel(hero) },
    ...(petsOf(hero).length ? [{ id: 'pets' as const, label: 'Pets' }] : []),
    ...(hero.story?.clues.length ? [{ id: 'clues' as const, label: 'Things that don’t add up' }] : []),
  ];
  const tabs = <Tabs of={pages} on={page} onPick={setPage} />;
  if (page === 'pets') return <PetsPanel hero={hero} dispatch={dispatch} tabs={tabs} onClose={onClose} />;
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
  const { clues, revealed, rubbing, choice, invited, heard, caused, settled, founder, rime, pick, helped, summoned, ending, letters, matched, searched, saved, stones, tombed, feather, cellar } = storyOf(hero);
  const pell: Clue[] = [...(feather?.palace ? [FEATHER_NOTE.palace] : []), ...(feather?.crossed ? [FEATHER_NOTE.crossed] : [])];
  const done = helped && jobOf(choice, pick)?.done;
  const since: Clue[] = [...(ending ? [ENDING[ending].told] : []), ...(summoned ? [SUMMONS[choice!].given] : []), ...(tombed ? [FOUND.tombed] : []), ...(stones && choice ? [STONES[choice].given] : []), ...(done ? [done] : []), ...(rime ? [HEIR[choice!].note] : []), ...(saved && choice === 'overthrow' ? [FOUND.saved] : []), ...(founder ? [NOTES.founder] : []), ...(settled ? [CHOICE[choice!].settled, NOTES.letters] : []), ...(caused ? [CAUSED[choice!]] : []), ...(choice === 'uphold' ? (heard ? [PERMISSION, NOTES.chair] : invited ? [CHOICE.uphold.given] : []) : heard ? [CHOICE[choice!].given] : [])];
  const left = CLUES.filter((id) => !clues.includes(id));
  const his: Clue[] = STAIR_PAGES.slice(0, hero.pages ?? 0).map((p, i) => ({ title: `The King’s page ${i + 1}`, text: `“${p.body.join(' ')}” Signed, ${p.sign}` })).reverse();
  // (As much of it as you've worked out so far.)
  const first: Clue[] = [...(searched ? [NOTES.eskerfell, NOTES.courts, NOTES.sundering] : []), ...(matched ? [MATCHED] : []), ...(letters ? [FOUND.letters] : [])];
  return (
    <Window title="Things that don’t add up" icon="grimoire" subtitle={revealed ? 'It adds up now.' : letters ? 'Somebody wrote all of it, and you’re getting close.' : left.length ? `${clues.length} of ${CLUES.length} found. Perrin keeps spotting them.` : 'All six of them lead back to the Concord.'} tabs={tabs} page="clues" onClose={onClose}>
      {(revealed ? [...his, ...(cellar === 'open' ? [CELLAR_NOTE] : []), ...since, ...(rubbing ? [NOTES.rubbing] : []), NOTES.selwyn, REVEAL, ...pell, ...first] : [...pell, ...first]).map((n) => (
        <View key={n.title} style={leaf.card}>
          <Text style={styles.noteTitle}>{n.title}</Text>
          <Text style={styles.noteText}>{n.text}</Text>
        </View>
      ))}
      {clues.map((id) => (
        <View key={id} style={leaf.card}>
          <Text style={styles.noteTitle}>{RISING[id].clue.title}</Text>
          <Text style={styles.noteText}>{RISING[id].clue.text}</Text>
          <Text style={styles.noteFrom}>{CONTRACT_BY_ID[id].name}</Text>
        </View>
      ))}
      <View style={leaf.card}>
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
      <Ask title={HAND.ask}>
        <Text style={styles.askText}>{HAND.look}</Text>
        {wrong.length > 0 && <Text style={[styles.askText, { color: onPaper(SPEAKER.rook.color) }]}>{HAND.with.find((s) => s.id === wrong[wrong.length - 1])!.no}</Text>}
        <View style={styles.answers}>
          {HAND.with.map((s) => (
            <Answer
              key={s.id}
              half
              name={s.name}
              means={s.means}
              out={wrong.includes(s.id)}
              onPress={() => {
                if (s.no) return setWrong([...wrong, s.id]);
                setLines(HAND.after);
                setI(0);
                setAsked(false);
                dispatch({ type: 'match' });
              }}
            />
          ))}
        </View>
      </Ask>
    );
  const ask = choosing(hero) || comparing(hero);
  if (asked && choosing(hero))
    return (
      <Ask title={path ? CHOICE[path].label : 'What are you going to do?'}>
        {path ? (
          <>
            <Text style={styles.askText}>{CHOICE[path].means} You can’t take this back.</Text>
            <View style={styles.pair}>
              <Btn label="Let me think" size={40} onPress={() => setPath(null)} />
              <Btn
                label="I’m sure"
                kind="primary"
                size={40}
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
              <Answer key={p} name={CHOICE[p].label} means={CHOICE[p].means} onPress={() => setPath(p)} />
            ))}
            <Btn label="Not yet" size={38} onPress={onDone} />
          </>
        )}
      </Ask>
    );
  return <Speech who={SPEAKER[who].name} color={SPEAKER[who].color} text={line} more={!last ? 'Tap to go on' : comparing(hero) ? 'Tap to compare them' : ask ? 'Tap to answer' : 'Tap to go'} onPress={() => (!last ? setI(i + 1) : ask ? setAsked(true) : onDone())} />;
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
    <Speech
      small
      dim="rgba(12,6,34,0.72)"
      who={by.name}
      color={by.color}
      text={page.rook}
      more={`${last ? 'Tap to look up' : 'Tap to read the next one'}${pages.length > 1 ? ` · ${i + 1} of ${pages.length}` : ''}`}
      label={`${page.title}. ${page.body.join(' ')} ${page.sign}. ${by.name}: ${page.rook} Tap to go on`}
      onPress={() => (last ? onDone() : setI(i + 1))}
      over={
        <LetterSheet key={i} over={page.over} title={page.title} wide>
          {page.body.map((line) => (
            <Text key={line} style={styles.letterText}>
              {line}
            </Text>
          ))}
          <Text style={styles.sign}>{page.sign}</Text>
        </LetterSheet>
      }
    />
  );
}

/** Mr. Sallow, the first time you come in after the gate. */
function SallowPanel({ hero, onTake }: { hero: Hero; onTake: () => void }) {
  const [i, setI] = useState(0);
  const last = i >= SALLOW.length;
  const scroll = sallowScroll(hero);
  if (last)
    return (
      <Letter over="A RUBBING, IN CHARCOAL" title={NOTES.rubbing.title}>
        <Text style={styles.letterText}>{NOTES.rubbing.text}</Text>
        {scroll ? <Text style={styles.sign}>And a scroll: {SPELLS[scroll].name}</Text> : null}
        <Btn label="Take it" kind="primary" size={40} onPress={onTake} />
      </Letter>
    );
  return <Speech who={MAGIC.shadow.teacher} color={SPEAKER.sallow.color} text={SALLOW[i]} onPress={() => setI(i + 1)} />;
}

/** Up in Venn's room: the first time you've seen it, and then whatever it is that couldn't be said at the board. */
export function StudyPanel({ hero, away, onView, dispatch, onDone }: { hero: Hero; away?: boolean; onView: (c: { n: number; who: string; view: TowerLine['view'] } | null) => void; dispatch: (a: Action) => void; onDone: () => void }) {
  const [asked] = useState(() => (!vennWaiting(hero) ? null : heirWaiting(hero) ? 'heir' : 'venn'));
  const [lines] = useState<TowerLine[]>(() => (!hero.hosted ? HOSTED : asked ? [] : [{ who: 'venn', view: 'venn', text: hostSays(hero) }]));
  const [i, setI] = useState(0);
  const line: TowerLine | undefined = lines[i];
  const view = useEffectEvent(onView);
  useEffect(() => {
    if (lines[i] && !away) view({ n: i, who: lines[i].who, view: lines[i].view });
  }, [i, lines, away]);
  useEffect(() => () => view(null), []);
  if (away)
    return (
      <Letter over="A NOTE ON THE DESK" title="Gone to Work">
        <Text style={styles.letterText}>{deskNote(hero)}</Text>
        <Text style={styles.sign}>Venn</Text>
        <Btn label="Put it back" kind="primary" size={38} onPress={onDone} />
      </Letter>
    );
  const say = (n: number, who: string) => onView({ n: n + 100, who, view: who === 'you' ? 'guest' : 'venn' });
  if (line)
    return (
      <Speech
        dim="transparent"
        who={SPEAKER[line.who].name}
        color={SPEAKER[line.who].color}
        text={line.text}
        onPress={() => {
          const last = i === lines.length - 1;
          if (last && lines === HOSTED) dispatch({ type: 'hosted' });
          if (last && !asked) onDone();
          else setI(i + 1);
        }}
      />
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
      <Letter over={STAMP.over} title={STAMP.title}>
        <Text style={styles.letterText}>{STAMP.text}</Text>
        <Btn
          label={STAMP.button}
          kind="primary"
          size={40}
          onPress={() => {
            setStamp(false);
            setI(0);
          }}
        />
      </Letter>
    );
  if (i >= lines.length && !given) return <PickPanel hero={hero} dispatch={dispatch} button="Go" onDone={onClose} />;
  if (i >= lines.length)
    return (
      <Paper
        over="FROM GRANDMASTER VENN"
        title={given!.title}
        text={given!.text}
        button="Take it"
        onDone={() => {
          dispatch({ type: 'heard' });
          onClose();
        }}
      />
    );
  return <Speech dim="transparent" who={SPEAKER.venn.name} color={SPEAKER.venn.color} text={lines[i]} onPress={() => setI(i + 1)} />;
}

/** Which of the three. */
function PickPanel({ hero, dispatch, button, onDone }: { hero: Hero; dispatch: (a: Action) => void; button: string; onDone: () => void }) {
  const { choice, pick } = storyOf(hero);
  const job = jobOf(choice, pick);
  return (
    <Ask title={job ? job.label : PICKING[choice!].ask}>
      {job ? (
        <>
          <Text style={styles.askText}>
            {PICKING[choice!].note}{choice === 'overthrow' && ` ${CONTRACT_BY_ID[job.id].name} is at the top of the Contract Board.`}
          </Text>
          <Btn label={button} kind="primary" size={40} onPress={onDone} />
        </>
      ) : (
        JOBS[choice!].map((j) => <Answer key={j.id} name={j.label} means={j.means} onPress={() => dispatch({ type: 'pick', id: j.id })} />)
      )}
    </Ask>
  );
}

/** A paper you've been handed, or are leaving for somebody. */
const Paper = ({ over, title, text, button, onDone }: { over: string; title: string; text: string; button: string; onDone: () => void }) => (
  <Letter over={over} title={title}>
    <Text style={styles.letterText}>{text}</Text>
    <Btn label={button} kind="primary" size={40} onPress={onDone} />
  </Letter>
);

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
  return <Speech dim="transparent" who={SPEAKER[line.who].name} color={SPEAKER[line.who].color} text={line.text} onPress={() => (asked || i < lines.length - 1 ? setI(i + 1) : onDone())} />;
}

/** Down in the cellar: the seal, and how you broke it; and from then on, the way to the King's Stair. */
export function CellarPanel({ hero, onView, dispatch, onAccept, onClose }: { hero: Hero; onView: (c: { n: number; who: string; view: TowerLine['view']; order?: TowerLine['order'] } | null) => void; dispatch: (a: Action) => void; onAccept: Accept; onClose: () => void }) {
  const [sealed] = useState(() => storyOf(hero).cellar !== 'open');
  const [i, setI] = useState(0);
  const [ladder, setLadder] = useState(false);
  const view = useEffectEvent(onView);
  useEffect(() => {
    if (!sealed) return;
    const at = BREAKING[Math.min(i, BREAKING.length - 1)];
    view({ n: Math.min(i, BREAKING.length - 1), who: at.who, view: at.view, order: at.order });
    if (i < BREAKING.length && at.order) playSfx(at.order === 'open' ? 'portal_open' : 'appear');
  }, [i, sealed]);
  useEffect(() => () => view(null), []);
  if (ladder) return <LadderWindow hero={hero} onClose={() => setLadder(false)} />;
  if (!sealed)
    return (
      <Window title="The King’s Portal" icon="kingsmark" subtitle="It goes to his palace in Aurelia, and the stairs on the left." page="stair" onClose={onClose}>
        <ContractRow hero={hero} c={STAIRS} peace={false} onAccept={onAccept} />
        <GiftStrip hero={hero} take={<Btn label="Take them" kind="primary" onPress={() => (playSfx('victory'), dispatch({ type: 'claimStair' }))} />}>
          <Btn label="See all the rewards" onPress={() => setLadder(true)} />
        </GiftStrip>
      </Window>
    );
  const next = () => setI(i + 1);
  if (i < BREAKING.length) return <Speech dim="transparent" who={SPEAKER.you.name} color={SPEAKER.you.color} text={BREAKING[i].text} onPress={next} />;
  if (i === BREAKING.length)
    return (
      <Letter over={RULES.over} title={RULES.title} wide>
        {RULES.body.map((line) => (
          <Text key={line} style={styles.letterText}>{line}</Text>
        ))}
        <Text style={styles.sign}>{RULES.sign}</Text>
        <Btn label="Put it back" kind="primary" size={38} onPress={next} />
      </Letter>
    );
  return (
    <Speech
      dim="transparent"
      who={SPEAKER.you.name}
      color={SPEAKER.you.color}
      text={SO_THATS[storyOf(hero).choice ?? 'overthrow']}
      onPress={() => {
        dispatch({ type: 'unsealed' });
        onClose();
      }}
    />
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
      <Letter over={PLAN.over} title={PLAN.title} wide>
        {PLAN.body.map((line) => (
          <Text key={line} style={styles.letterText}>
            {line}
          </Text>
        ))}
        <Text style={styles.sign}>{sign}</Text>
        <Btn label={ASK} kind="primary" size={38} onPress={() => setStage('who')} />
      </Letter>
    );
  if (stage === 'who') {
    const last = wrong[wrong.length - 1];
    return (
      <Ask title={ASK}>
        <Text style={styles.askText}>{last ? SUSPECTS.find((s) => s.id === last)!.no : 'It’s one of the four advisers. Think about what the person who wrote it knows.'}</Text>
        <View style={styles.answers}>
          {SUSPECTS.map((s) => (
            <Answer
              key={s.id}
              half
              name={s.name}
              means={s.means}
              out={wrong.includes(s.id)}
              onPress={() => {
                if (s.no) return setWrong([...wrong, s.id]);
                setI(0);
                setStage('face');
              }}
            />
          ))}
        </View>
        <Btn label="Read it again" onPress={() => setStage('plan')} />
      </Ask>
    );
  }
  const lines = stage === 'before' ? before : follow;
  const [who, text] = lines[i];
  const cell = stage === 'face' && path === 'overthrow' && i > 0;
  const next = () => (i < lines.length - 1 ? setI(i + 1) : stage === 'before' ? setStage('plan') : path === 'uphold' ? setStage('after') : onDone());
  return <Speech dim={cell ? '#080618' : 'transparent'} who={SPEAKER[who].name} color={SPEAKER[who].color} text={text} onPress={next} />;
}

/** He's beaten: what happens to him, or to the seat, is up to you. The world stands still for it. */
export function KingPanel({ path, onChoose }: { path: Path; onChoose: (e: Ending) => void }) {
  const [e, setE] = useState<Ending | null>(null);
  return (
    <Ask title={e ? ENDING[e].label : path === 'uphold' ? 'What are you going to do with the chair?' : 'What are you going to do with him?'}>
      {e ? (
        <>
          <Text style={styles.askText}>{ENDING[e].means} You can’t take this back.</Text>
          <View style={styles.pair}>
            <Btn label="Let me think" size={40} onPress={() => setE(null)} />
            <Btn label="I’m sure" kind="primary" size={40} onPress={() => onChoose(e)} />
          </View>
        </>
      ) : (
        ENDINGS[path].map((q) => <Answer key={q} name={ENDING[q].label} means={ENDING[q].means} onPress={() => setE(q)} />)
      )}
    </Ask>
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
      <Scrim style={[styles.middle, { backgroundColor: 'rgba(8,3,6,0.35)' }]}>
        <Summit hero={hero}>
          <Btn label="Carry on" kind="primary" size={40} onPress={() => setSeen(true)} />
        </Summit>
      </Scrim>
    );
  return (
    <Scrim style={styles.middle}>
      <Enter style={styles.step}>
        <Sheet style={{ flexShrink: 1 }} inner={{ flexShrink: 1, paddingHorizontal: 0, paddingVertical: 0 }}>
        <ScrollView style={{ flexGrow: 0, width: '100%' }} contentContainerStyle={styles.stepIn}>
          <Text style={styles.askTitle}>{owed ? `Before you start: ${owed} to pick` : `Step ${at} won`}</Text>
          <Text style={[leaf.soft, { textAlign: 'center', fontSize: 12.5, lineHeight: 16.5 }]}>
            {owed ? `You’re starting from step ${at}${dealt ? `, with ${dealt} ${dealt === 1 ? 'thing' : 'things'} already for the steps below it` : ''}. ` : `So far: ${num(pay.gold)} gold · ${num(pay.renown)} renown · ${num(pay.xp)} XP. You keep it even if you fall. `}Next up: {next}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
            {offer.map((id) => (
              <Answer key={id} boon={id} name={BOONS[id].name} means={BOONS[id].means} onPress={() => onPick(id)} />
            ))}
          </View>
          {(swaps > 0 || !owed) && (
            <View style={styles.pair}>
              {swaps > 0 && <Btn label={`Swap these for others (${swaps} left)`} onPress={() => onPick('again')} />}
              {!owed && <Btn label="Go home with what you’ve won" onPress={() => onPick('leave')} />}
            </View>
          )}
          <StepGift hero={hero} at={at} got={got}>
            <Btn label="See all" onPress={() => setLadder(true)} />
          </StepGift>
          {kept.length > 0 && <Text style={[leaf.soft, { textAlign: 'center' }]}>You’ve got: {kept.map(([id, n]) => `${BOONS[id].name}${n > 1 ? ` ×${n}` : ''}`).join(' · ')}</Text>}
        </ScrollView>
        </Sheet>
      </Enter>
    </Scrim>
  );
}

/** One of the old King's pages, off the wall of his tower. */
export function StairPagePanel({ n, onDone }: { n: number; onDone: () => void }) {
  const { over, body, sign } = STAIR_PAGES[n];
  return (
    <Pressable ring={false} onPress={onDone} style={[StyleSheet.absoluteFill, styles.middle, { backgroundColor: 'rgba(12,6,34,0.6)' }]} accessibilityRole="button" accessibilityLabel={`A page the King left. ${body.join(' ')} Signed, ${sign} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <LetterSheet over={over} title={`Page ${n + 1} of ${STAIR_PAGES.length}`} wide>
        {body.map((line) => (
          <Text key={line} style={[styles.letterText, { fontSize: 15, lineHeight: 20 }]}>{line}</Text>
        ))}
        <Text style={styles.sign}>{sign}</Text>
        <Text style={leaf.soft}>Tap to go on</Text>
      </LetterSheet>
    </Pressable>
  );
}

/** What became of everyone, a page at a time. */
function EpiloguePanel({ pages, onDone }: { pages: Clue[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i >= pages.length - 1;
  const page = pages[i];
  return (
    <Pressable ring={false} onPress={() => (last ? onDone() : setI(i + 1))} style={[StyleSheet.absoluteFill, styles.middle, { backgroundColor: 'rgba(12,6,34,0.3)' }]} accessibilityRole="button" accessibilityLabel={`${page.title}. ${page.text} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <LetterSheet key={i} over="WHAT CAME AFTER" title={page.title} wide>
        <Text style={[styles.letterText, { fontSize: 15.5, lineHeight: 21 }]}>{page.text}</Text>
        <Text style={styles.sign}>
          {last ? 'Tap to go home' : 'Tap to go on'} · {i + 1} of {pages.length}
        </Text>
      </LetterSheet>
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
const news = !!(payout.clue || payout.revealed || payout.quests || payout.feather || payout.climb?.gifts || payout.climb?.snacks || told);
  const title = payout.climb ? (payout.climb.to >= payout.climb.from ? `STEP ${payout.climb.to}` : 'BACK DOWN') : payout.followed ? 'ESKERFELL' : calm ? 'NOBODY SAW YOU' : payout.victory ? 'VICTORY' : 'DEFEAT';
  const drop = payout.dropId;
  const form = !!drop && drop in OUTFITS;
  const wins: Win[] = [
    payout.levelsGained > 0 && { picture: 'level' as const, n: hero.level, over: 'LEVEL UP', name: `You’re level ${hero.level}!`, text: topLevel(hero) ? 'That’s as high as it goes.' : undefined },
    payout.rankUp && { picture: 'fame' as const, over: 'THE GUILD NAMES YOU', name: `${payout.rankUp}!`, text: rankGift(RANKS.findIndex((r) => r.name === payout.rankUp)) },
    payout.scroll && { card: { art: SPELL_ICON(payout.scroll), badge: true, element: SPELLS[payout.scroll].element, rarity: rarityOf(SPELLS[payout.scroll]) }, over: 'LEARNED FROM A SCROLL', name: `${SPELLS[payout.scroll].name}!`, text: 'It’s on your spell buttons.' },
    payout.drop && { card: form ? { ...formArt(OUTFITS[drop as OutfitId]), rarity: gearRarity(OUTFITS[drop as OutfitId]) } : drop && drop in STAFFS ? { ...weaponArt(STAFFS[drop as StaffId]), rarity: gearRarity(STAFFS[drop as StaffId]) } : { art: 'purse', badge: true }, over: form ? 'THE PATTERN OF A NEW FORM' : 'FOUND IN THE SPOILS', name: `${payout.drop}!`, text: form ? `${KNACKS[drop as OutfitId].does} It’s in your Inventory, back in Magacia.` : drop ? 'It’s in your Inventory, back in Magacia.' : 'It’s on your spell buttons.' },
  ].filter((w) => !!w);
  // (If there's something to be read, that has the side of it, and what you've won goes small under what you're paid.)
  const beside = news || wins.length > 0;
  return (
    <Scrim style={styles.middle}>
      {payout.victory && !calm ? <Rays size={620} style={styles.rays} /> : null}
      <Enter style={[styles.slip, { width: beside ? 740 : 560 }]}>
        <Sheet style={{ flexShrink: 1, marginTop: 21 }} inner={styles.slipIn}>
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={styles.slipRoll} showsVerticalScrollIndicator={false}>
            <Text style={styles.contract}>{payout.level ? `${c?.name} · Level ${payout.level}` : c?.name}</Text>
            {payout.opened ? <Text style={styles.payLine}>{`You can take this one again at level ${payout.opened} now. It’s on the Contract Board.`}</Text> : null}
            {payout.climb && <Text style={styles.payLine}>{payout.climb.topped ? `You beat yourself! +${num(TOP_GOLD)} gold for that. That’s ten steps, and there are ${SUMMIT}.` : payout.newBest ? 'That’s the furthest you’ve ever got!' : `The furthest you’ve got is step ${payout.climb.best}.`}</Text>}
            <View style={beside ? styles.beside : { gap: 9 }}>
              <View style={{ flex: beside ? 1 : undefined, gap: 9 }}>
                <ReportCard payout={payout} calm={calm} />
                <View style={styles.pay}>
                  <Paid of="coin" n={payout.gold} what="gold" delay={650} />
                  <Paid of="fame" n={payout.renown} what="renown" delay={800} />
                  <Paid of="gem" n={payout.xp} what="XP" delay={950} />
                </View>
                {payout.essence && (
                  <Enter delay={1050}>
                    <Plate inner={styles.paidEssence}>
                      <Essences of={payout.essence} size={20} style={styles.paidN} />
                      <Text style={styles.paidOf}>essence, for Bim</Text>
                    </Plate>
                  </Enter>
                )}
                {news && wins.length > 0 && (
                  <View style={styles.pay}>
                    {wins.map((w, n) => <Won key={w.over} small {...w} delay={1000 + n * 150} />)}
                  </View>
                )}
                {payout.victory || payout.climb || calm ? null : <Text style={styles.aside}>A quarter fee for showing up</Text>}
                {payout.tithe && !c?.from ? (
                  <Text style={styles.aside}>
                    Concord tithe: {payout.tithe} gold, paid by {c ? NATIONS[c.employer].name : 'your employer'}
                  </Text>
                ) : null}
                {payout.climb && <Text style={styles.aside}>{nextGiftLine(hero)}</Text>}
              </View>
              {beside && (
                <View style={styles.side}>
                  {!news && wins.map((w, n) => <Won key={w.over} {...w} delay={1000 + n * 150} />)}
                  <Enter delay={420} style={{ gap: 8 }}>
                    {payout.quests && <QuestNews moved={payout.quests} />}
                    {payout.feather && (
                      <Told over="PELL’S FEATHER">{payout.feather < ENOUGH ? 'It’s pointing at something a long way off. That’s one line. Hang it up in one more place.' : 'That’s two lines. Take the feather back to Scribe Pell, and see where they cross.'}</Told>
                    )}
                    {payout.climb?.gifts && <WonGifts hero={hero} gifts={payout.climb.gifts} />}
                    {payout.climb?.snacks && <Told over="FOR YOUR PETS">{`${snackWords(payout.climb.snacks)}.${petsOf(hero).length ? '' : ' You haven’t got a pet yet. Ask the teachers: they’ve each seen something odd.'}`}</Told>}
                    {told ? (
                      <Told title={told.title} more={[payout.settled && `And ${num(SETTLED_GOLD)} gold. ${CHOICE[payout.settled].paid}`, payout.ended && `And ${num(ENDED_GOLD)} gold, the Sword of Nine Kings, and the scroll that was with it: you’ve learned Blood Draw. ${payout.ended === 'sit' ? 'Everybody’s magic is yours now' : 'Your magic’s all your own now'}: ${Math.round(WHOLE.power * 100)}% more power, and ${WHOLE.mana} more mana.`]}>
                        {told.text}
                      </Told>
                    ) : payout.revealed ? (
                      <Told over="PAID IN FULL" title={REVEAL.title} more={['The Concord paid your fee before the battle. It didn’t expect you to come back for it.']}>
                        {REVEAL.text}
                      </Told>
                    ) : payout.clue ? (
                      <Told over={`SOMETHING DOESN’T ADD UP · CLUE ${story.clues.length} OF ${CLUES.length}`} title={RISING[payout.clue].clue.title}>
                        {RISING[payout.clue].clue.text}
                      </Told>
                    ) : null}
                  </Enter>
                </View>
              )}
            </View>
            {!told && !payout.revealed && !payout.clue && payout.missed ? <Text style={styles.aside}>Perrin Rook had something to tell you. Win this one to hear it.</Text> : null}
          </ScrollView>
          <Btn label={payout.ended ? 'What came after' : 'Return to Magacia'} kind="primary" size={40} onPress={payout.ended ? onAfter : onDone} />
        </Sheet>
        <Ribbon of={calm ? 'royal' : payout.climb ? 'sky' : payout.victory ? 'ruby' : 'slate'} size={27} style={styles.result}>
          {title}
        </Ribbon>
      </Enter>
    </Scrim>
  );
}
/** What you've found out by it, on a slip of its own. */
const Told = ({ over, title, more = [], children }: { over?: string; title?: string; more?: (string | false | undefined)[]; children: string }) => (
  <View style={[leaf.card, { gap: 3 }]}>
    {over ? <Text style={leaf.over}>{over}</Text> : null}
    {title ? <Text style={styles.noteTitle}>{title}</Text> : null}
    {[children, ...more].map((t) => t && <Text key={t} style={styles.noteText}>{t}</Text>)}
  </View>
);

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
  window: { flex: 1, width: '100%', maxWidth: 840 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowActions: { flexDirection: 'row', gap: 7, alignItems: 'center', maxWidth: 260, justifyContent: 'flex-end' },
  rungs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  locked: { ...type.small, fontFamily: fonts.heavy, color: paper.soft, textAlign: 'right', maxWidth: 150 },
  unknown: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  unknownTile: { width: 32, height: 32, borderRadius: 9, borderWidth: 2, borderColor: paper.line, backgroundColor: 'rgba(120,90,50,0.16)', alignItems: 'center', justifyContent: 'center' },
  unknownText: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23, color: paper.soft },
  pair: { flexDirection: 'row', gap: 14, justifyContent: 'center', marginTop: 3 },
  // Something to decide.
  ask: { width: '100%', maxWidth: 610 },
  askIn: { alignItems: 'center', gap: 8, paddingHorizontal: 18 },
  askTitle: { ...type.title, color: paper.head, textAlign: 'center' },
  askText: { ...type.body, fontSize: 14, lineHeight: 18.5, color: paper.text, textAlign: 'center', maxWidth: 500 },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  answer: { width: '100%', backgroundColor: paper.card, borderColor: INK, borderWidth: 2, borderBottomWidth: 4, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14, gap: 1 },
  boon: { flex: 1, width: undefined, alignItems: 'center', paddingVertical: 5 },
  answerName: { ...type.name, fontSize: 17, lineHeight: 21, color: paper.head },
  answerText: { ...type.body, color: paper.text },
  step: { width: '100%', maxWidth: 660, maxHeight: '100%' },
  stepIn: { alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8 },
  // Something to be read.
  letter: { maxWidth: 460, width: '100%' },
  letterIn: { alignItems: 'center', gap: 5, paddingHorizontal: 24 },
  letterOver: { ...type.over, color: paper.gold, letterSpacing: 2, textAlign: 'center' },
  letterTitle: { ...type.title, fontSize: 24, lineHeight: 28, color: paper.text, textAlign: 'center' },
  letterText: { ...type.body, fontSize: 13.5, lineHeight: 18, color: paper.text, textAlign: 'center' },
  licenseName: { fontFamily: fonts.slant, fontSize: 28, lineHeight: 33, color: paper.head },
  small: { ...type.small, fontSize: 10, lineHeight: 13, color: paper.soft, textAlign: 'center' },
  sign: { fontFamily: fonts.slant, fontSize: 15, lineHeight: 19, color: paper.gold, textAlign: 'center' },
  stamp: { position: 'absolute', right: 14, bottom: 12, transform: [{ rotate: '-12deg' }] },
  noteTitle: { ...type.name, color: paper.head },
  noteText: { ...type.body, color: paper.text },
  noteFrom: { fontFamily: fonts.slant, fontSize: 13, lineHeight: 17, color: paper.gold },
  locked2: { ...type.small, fontSize: 12.5, color: paper.soft, paddingHorizontal: spacing.md },
  // How it went.
  rays: { position: 'absolute', opacity: 0.55 },
  slip: { maxWidth: '100%', maxHeight: '100%' },
  slipIn: { flexShrink: 1, paddingTop: 27, paddingBottom: 9, paddingHorizontal: 14, gap: 8 },
  slipRoll: { gap: 7, paddingBottom: 2 },
  result: { position: 'absolute', top: 0 },
  contract: { ...type.name, fontSize: 16, color: paper.text, textAlign: 'center' },
  payLine: { ...type.name, fontSize: 14.5, color: paper.gold, textAlign: 'center' },
  aside: { ...type.small, fontSize: 12, color: paper.soft, textAlign: 'center' },
  beside: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  side: { width: '37%', maxWidth: 262, gap: 6 },
  report: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  graded: { width: 116, alignItems: 'center' },
  graderays: { position: 'absolute', left: -27, top: -35, opacity: 0.75 },
  gradeWord: { fontFamily: fonts.title, fontSize: 15.5, lineHeight: 19, textAlign: 'center' },
  newBest: { fontFamily: fonts.slant, fontSize: 14, lineHeight: 17, color: paper.bad },
  figures: { flex: 1, gap: 5 },
  dealt: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'center', columnGap: 7 },
  dealtN: { fontFamily: fonts.title, fontSize: 37, lineHeight: 42, color: paper.bad },
  dealtBig: { fontSize: 31, lineHeight: 36 },
  dealtOf: { ...type.name, color: paper.soft, fontSize: 15 },
  figureRow: { flexDirection: 'row', gap: 5 },
  figure: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(255,250,232,0.86)', borderColor: paper.edge, borderWidth: 1.5, borderRadius: 9, paddingVertical: 3, paddingHorizontal: 4 },
  figureN: { fontFamily: fonts.title, fontSize: 16.5, lineHeight: 20, color: paper.text },
  figureOf: { ...type.small, fontSize: 11, lineHeight: 13.5, color: paper.soft },
  pay: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  paid: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 5, paddingRight: 8, paddingVertical: 2 },
  paidEssence: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 5 },
  essences: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  essence: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  paidN: { fontFamily: fonts.title, fontSize: 18, lineHeight: 22, color: '#ffe27a' },
  paidOf: { ...type.small, fontFamily: fonts.heavy, fontSize: 12, color: '#fff9e8' },
  won: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: paper.cardOn, borderColor: '#e08a00', borderWidth: 2, borderRadius: radius.md, paddingHorizontal: 9, paddingVertical: 3 },
  wonArt: { alignItems: 'center', justifyContent: 'center' },
  wonN: { position: 'absolute', fontFamily: fonts.title, fontSize: 17, lineHeight: 21, color: '#ffffff' },
  wonOver: { fontSize: 9, lineHeight: 12, letterSpacing: 0.8 },
  wonSmall: { gap: 5, paddingHorizontal: 7, paddingVertical: 0 },
  wonName: { ...type.name, color: paper.head },
});
