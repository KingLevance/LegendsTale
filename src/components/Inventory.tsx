/* The inventory: your mage stands on the left, and on the right's a book of everything about them, with its tabs down the
   edge. It opens on what they are and what it all comes to (You.tsx). Weapons and forms are listed by name: touch one and
   the mage tries it out, with what it would do to each of your numbers beside it. (What isn't theirs yet is a question
   mark, that says where to look and not what it is.) There are three sets of gear to change between (weapon, outfit and
   spells together), the spells you carry (SpellPage.tsx), your pets, and how you look. The rest of what there is to keep is in it too: what you've got to do
   (QuestPage.tsx), what you've written down (NotesPage.tsx) and the settings (SettingsPage.tsx). */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press as Pressable, Scroll as ScrollView, Shown } from '../ui/Press';
import { Blank, Card } from './Card';
import { ElementChart, FormMarks, Mark } from './Elements';
import { PetAbout } from './Pets';
import { type Filter, Filters, passes } from './Filters';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTRACTS, DYES, ELEMENT_COLOR, HAIR, HAIR_COLORS, HAIRED, HATS, OUTFITS, RANKS, SKIN_TONES, SPELLS, STAFFS } from '../engine/content';
import { canEnchant, enchantOf, essenceFor, FULL } from '../engine/enchant';
import { appearanceOf, battleStats, LEECH_MOST, nextRank, outfitSeen, rankOf, resonanceNote, resonanceOf } from '../engine/game';
import { formNote } from '../engine/affinity';
import { bagDue, type BagPart } from '../engine/bag';
import { canLayer } from '../engine/forms';
import { usePadKind } from '../pad/usePad';
import { PET_ELEMENT, PET_KINDS, petAge, type PetKind, PETS, petsOf } from '../engine/pets';
import { opensAt } from '../engine/opens';
import { askedAt, giver, questFor, QUESTS, STORIED } from '../engine/quests';
import { gearRarity, type Rarity } from '../engine/rarity';
import { forgedAt, goesBy, isForged, stepOf, TITLES, titlesOf, TRAILS, trailsOf } from '../engine/stairgifts';
import { MAGIC } from '../engine/schools';
import { storyOf } from '../engine/story';
import type { Action, Appearance, Element, GameState, OutfitDef, OutfitId, SpellId, StaffDef, StaffId, WeaponKind } from '../engine/types';
import { Glow } from '../ui/Glow';
import { Signed } from '../ui/Icon';
import { formArt, weaponArt } from '../ui/icons';
import { Amount, Book, Button, Choice, Enter, page, Sheet, SideTabs } from '../ui/kit';
import { setFullBook, useFullBook } from '../ui/room';
import { colors, fonts, INK, onPaper, paper, spacing, type } from '../ui/theme';
import { cutDef } from '../world/cutaway';
import { specialFor } from '../world/sim';
import { KnackLine } from './KnackLine';
import { Stats } from './Stats';
import type { Accept } from './Board';
import { NotesPage } from './NotesPage';
import { QuestPage } from './QuestPage';
import { SettingsPage } from './SettingsPage';
import { SpellPage } from './SpellPage';
import { YouPage } from './You';

export type Tab = 'you' | 'quests' | 'spells' | 'weapon' | 'outfit' | 'pets' | 'look' | 'notes' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'you', label: 'You', icon: 'outfitWizard' },
  { id: 'quests', label: 'Quests', icon: 'contracts' },
  { id: 'spells', label: 'Spells', icon: 'grimoire' },
  { id: 'weapon', label: 'Weapons', icon: 'sword' },
  { id: 'outfit', label: 'Forms', icon: 'robes' },
  { id: 'pets', label: 'Pets', icon: 'pets' },
  { id: 'look', label: 'Look', icon: 'trail' },
  { id: 'notes', label: 'Notes', icon: 'notes' },
  { id: 'settings', label: 'Settings', icon: 'menu' },
];
const KIND_NAME: Record<WeaponKind, string> = { staff: 'Staff', grimoire: 'Grimoire', sword: 'Sword', chains: 'Chains', scythe: 'Scythe', gauntlets: 'Gauntlets', bow: 'Bow', spear: 'Spear', daggers: 'Daggers', hammer: 'Hammer', axe: 'Axe', flail: 'Flail', ring: 'Throwing ring', fans: 'War fans', talismans: 'Seals', cannon: 'Cannon', drum: 'Drum', mirror: 'Mirror', strings: 'Strings' };

/** A row of dyes, led by "the gear's own colour". */
function Dyes({ value, own, ownLabel, onPick }: { value: string | null; own: string; ownLabel: string; onPick: (c: string | null) => void }) {
  return (
    <View style={styles.dyes}>
      <Pressable onPress={() => onPick(null)} hitSlop={6} style={[styles.dyeOwn, value === null && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={ownLabel}>
        <View style={[styles.dyeDot, { backgroundColor: own }]} />
        <Text style={styles.dyeName}>{ownLabel}</Text>
      </Pressable>
      {DYES.map((d) => (
        <Pressable key={d.color} onPress={() => onPick(d.color)} hitSlop={4} style={[styles.dye, { backgroundColor: d.color }, value === d.color && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={d.name} />
      ))}
    </View>
  );
}

function Toggle({ label, on, onChange, yes = 'Show', no = 'Hide' }: { label: string; on: boolean; onChange: (on: boolean) => void; yes?: string; no?: string }) {
  return (
    <View style={styles.toggle}>
      <Text style={[page.name, { flex: 1 }]}>{label}</Text>
      <Choice label={yes} on={on} onPress={() => onChange(true)} />
      <Choice label={no} on={!on} onPress={() => onChange(false)} />
    </View>
  );
}

/** Opens the book out over the whole screen, or puts it back to one side: four corners, pointing the way it'll go. */
function Opener({ full, onPress }: { full: boolean; onPress: () => void }) {
  const edge = full ? 1 : 0;
  return (
    <Pressable onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 3, right: 3 }} style={styles.set} accessibilityRole="button" accessibilityLabel={full ? 'Back to one side' : 'Full screen'}>
      <View style={styles.corners}>
        {[0, 1, 2, 3].map((n) => {
          const [low, far] = [n > 1 ? 1 : 0, n % 2];
          return <View key={n} style={[styles.corner, { [low ? 'bottom' : 'top']: 0, [far ? 'right' : 'left']: 0, [low === edge ? 'borderTopWidth' : 'borderBottomWidth']: 2.5, [far === edge ? 'borderLeftWidth' : 'borderRightWidth']: 2.5 }]} />;
        })}
      </View>
    </Pressable>
  );
}

/** What's being tried on: seen on the mage. (Or a weapon borrowed from Orla, to take out to the training yard.) */
export type Trial = { staff?: StaffId; outfit?: OutfitId };

const CARD = 64;
/** One of theirs, in a list: its picture, and what it's called. */
function Named({ name, line, on, picked, big, onPress, ...card }: Omit<Parameters<typeof Card>[0], 'size'> & { /** There's the whole screen for it. */ big?: boolean; name: string; line: React.ReactNode; on: boolean; picked: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[page.card, styles.named, picked && styles.namedOn]} accessibilityRole="button" accessibilityLabel={`${name}${card.rarity ? `, ${card.rarity.name}` : ''}${card.element ? `, ${card.element}` : ''}${on ? ', equipped' : ''}`} accessibilityState={{ selected: picked }}>
      <Card {...card} size={big ? 54 : 39} on={on} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.namedName, big && styles.namedBig]} numberOfLines={2}>{name}</Text>
        {line}
      </View>
    </Pressable>
  );
}
function Tile({ name, on, picked, size = CARD, onPress, ...card }: Omit<Parameters<typeof Card>[0], 'size'> & { size?: number; name: string; on: boolean; picked: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${name}${card.rarity ? `, ${card.rarity.name}` : ''}${card.element ? `, ${card.element}` : ''}${on ? ', equipped' : ''}`} accessibilityState={{ selected: picked }}>
      <Card {...card} size={size} on={on} picked={picked} />
    </Pressable>
  );
}
/** Something that isn't theirs: there's one more to be had, and that's all it says. */
const Unknown = ({ picked, size = CARD, onPress }: { picked: boolean; size?: number; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Not found yet" accessibilityState={{ selected: picked }}>
    <Blank size={size} picked={picked} />
  </Pressable>
);

/** How rare it is, in words. */
const Rare = ({ of, short }: { of: Rarity; /** (Or only its stars.) */ short?: boolean }) => <Text style={{ color: onPaper(of.color), fontFamily: fonts.heavy, fontSize: 12, lineHeight: 16 }}>{'★'.repeat(of.stars)}{short ? '' : ` ${of.name}`}</Text>;

/** Where to get what isn't yours. */
export function whereFrom(d: Pick<StaffDef | OutfitDef, 'id' | 'rank' | 'price' | 'from'>, shop: string): string {
  if (d.from === 'won') return 'It belongs to somebody, and he’s still using it. You’ll meet him at the end of the story.';
  if (d.from === 'stair') return `Won on the King’s Stair${stepOf(d.id) ? `, step ${stepOf(d.id)}` : ''}. The Stair goes up on the Contract Board once the story’s over.`;
  const form = d.id in OUTFITS;
  const needs = d.rank > 1 && CONTRACTS.find((c) => c.tier >= d.rank);
  if (d.from === 'found') return `${form ? 'You’d have to beat one to get its pattern. It turns up' : 'Turns up'} in the spoils of ${needs ? `“${needs.name}”, or any harder contract` : 'any contract'}.`;
  if (d.from === 'quest') {
    const q = questFor(d.id);
    return `It can’t be ${form ? 'taught' : 'bought'}. ${q ? `Ask ${MAGIC[giver(q)].teacher}, at ${MAGIC[giver(q)].hall.replace(/^The/, 'the')}${askedAt(q) > 1 ? `, once you’re level ${askedAt(q)}` : ''}${q.after ? `, and after “${QUESTS[q.after].name}”` : ''}${q.told ? ', and once the story has taken you to Drakmoor Gate' : ''}.` : 'Somebody in one of the schools knows about it.'}`;
  }
  return `${shop} ${form ? 'teaches' : 'sells'} it: ${d.price} gold${opensAt(d) > 1 ? `, once you’re level ${opensAt(d)}` : ''}.`;
}

/** Being shown how to change what you're carrying, a part at a time (see engine/bag.ts): it says what to press, and what you've
    pressed moves it on. */
function Lesson({ of, says, done, onNext, style }: { of: BagPart; says: string; done: boolean; onNext: () => void; style: object }) {
  return (
    <View pointerEvents="box-none" style={[styles.lesson, style]} {...{ dataSet: { panel: '1' } }}>
      <Enter key={of}>
        <Sheet inner={styles.lessonIn}>
          <Text style={page.over}>{of === 'staff' ? 'CHANGING YOUR WEAPON' : of === 'spells' ? 'CHANGING YOUR SPELLS' : 'CHANGING YOUR FORM'}</Text>
          <Text style={[page.body, { fontSize: 14.5, lineHeight: 19 }]} accessibilityLiveRegion="polite">{says}</Text>
          <View style={{ alignSelf: 'flex-end' }}>
            <Button label={done ? 'Got it' : 'Skip'} says={done ? 'Got it' : 'Skip this part'} kind={done ? 'primary' : 'plain'} size={32} onPress={onNext} />
          </View>
        </Sheet>
      </Enter>
    </View>
  );
}
const TAB_OF: Record<BagPart, Tab> = { staff: 'weapon', spells: 'spells', outfit: 'outfit' };

/** What a form does, in one line. */
export function outfitDetail(o: OutfitDef): string {
  const pct = (n: number, what: string) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n * 100))}% ${what}` : '');
  return [o.element && `${o.element} form`, pct(o.hp, 'health'), o.mana && `+${o.mana} mana`, o.regen && `+${o.regen} mana/s`, pct(o.defense, 'defense'), pct(o.power, 'attack'), pct(o.haste, 'attack speed'), pct(o.speed, 'speed'), o.leech && `drains ${Math.round(o.leech * 100)}%`, o.thorns && `hits back ${Math.round(o.thorns * 100)}%`, o.flies && 'flies'].filter(Boolean).join(' · ');
}

/** (`at`: the page to open it on. `onAccept`: they can set out from here.) */
export function Inventory({ state, dispatch, trial, onTrial, at = 'you', onAccept, onPadHelp, onLeave, onClose }: { state: GameState; dispatch: (a: Action) => void; trial: Trial | null; onTrial: (t: Trial | null) => void; at?: Tab; onAccept?: Accept; onPadHelp: () => void; onLeave: () => void; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { hero } = state;
  const { loadout } = hero;
  const [part, after] = bagDue(hero);
  // Over the whole screen, if that's how they like it. (Not while they're being shown round: that's told beside it.)
  const full = useFullBook() && !part;
  const wide = full ? Math.min(1100, width - insets.left - insets.right - 20) : Math.min(600, Math.max(476, width * 0.64));
  const small = wide < 500;
  /** There's room for things to be bigger, and side by side. */
  const big = full && wide > 620;
  const [tab, setTab] = useState<Tab>(part ? TAB_OF[part] : at);
  // The wheel of what beats what, over the first page: and what it's turned to.
  const [wheel, setWheel] = useState<{ at: Element | null } | null>(null);
  // Being shown round: what they'd equipped when they came in; and whether they've put a spell away yet, and got one out again.
  const [came] = useState(loadout.staff);
  const [did, setDid] = useState(false);
  const [put, setPut] = useState<0 | 1 | 2>(0);
  const pad = usePadKind();
  // (Nothing's said of them till you've met Mr. Tuck, or got one.)
  const tame = petsOf(hero);
  const tabs = hero.petroom || storyOf(hero).ending || tame.length ? TABS : TABS.filter((t) => t.id !== 'pets');
  const [petted, setPetted] = useState<PetKind>(hero.pet ?? tame[0] ?? 'emberbear');
  // Something that isn't theirs, that they've asked about.
  const [asked, setAsked] = useState<string | null>(null);
  // (Back from Orla's with something of hers: it's what's yours that's laid out here.)
  useEffect(() => onTrial(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  const look = appearanceOf(hero);
  const seen = outfitSeen(hero);
  const now = useMemo(() => battleStats(hero), [hero]);
  const trails = trailsOf(hero);
  const titles = titlesOf(hero);
  const element = STAFFS[loadout.staff].element;
  const style = (a: Partial<Appearance>) => dispatch({ type: 'setAppearance', appearance: a });
  const moved = (off: boolean) => setPut((n) => (off ? 1 : n === 1 ? 2 : n));
  const carry = (id: SpellId) => {
    moved(loadout.spells.includes(id));
    dispatch({ type: 'toggleSpell', id });
  };
  const gear = tab === 'weapon' || tab === 'outfit';
  /** (Nothing to do with what they're wearing.) */
  const papers = tab === 'quests' || tab === 'notes' || tab === 'settings';
  const show = (t: Tab) => {
    setTab(t);
    onTrial(null);
    setAsked(null);
    setWheel(null);
  };
  const [picks, setPicks] = useState<Partial<Record<Tab, Filter>>>({});
  const only = picks[tab] ?? 'all';
  const newest = hero.spells[hero.spells.length - 1];

  // What's picked: what's being tried on, or else what's worn.
  const staff = STAFFS[trial?.staff ?? loadout.staff];
  const outfit = OUTFITS[trial?.outfit ?? loadout.outfit];
  const upTo = nextRank(hero);
  const lost = asked && (tab === 'weapon' ? STAFFS[asked as StaffId] : OUTFITS[asked as OutfitId]);
  const def = tab === 'weapon' ? staff : outfit;
  const on = tab === 'weapon' ? loadout.staff === staff.id : loadout.outfit === outfit.id;
  const then = useMemo(() => (trial ? battleStats({ ...hero, loadout: { ...loadout, ...trial } }) : now), [hero, loadout, trial, now]);
  const equip = () => {
    setDid(did || tab === 'weapon');
    if (tab === 'weapon') dispatch({ type: 'equipStaff', id: staff.id });
    else dispatch({ type: 'equipOutfit', id: outfit.id });
    onTrial(null);
  };
  // (Yours first, the rarest at the top; and then the rest, by what it takes to get them.)
  const order = <T extends { id: string; rank: number }>(all: T[], mine: string[]) => [...all].sort((a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)) || (mine.includes(a.id) ? b.rank - a.rank : a.rank - b.rank));
  /** The list of one sort of gear: theirs by name, and a question mark for each of the rest. (Those keep out of it when it's
      one kind of magic that's being looked at: that would be telling.) */
  const listed = <T extends StaffDef | OutfitDef>(all: T[], mine: string[], row: (d: T) => React.ReactNode) => {
    const some = order(all, mine).filter((d) => passes(only, mine.includes(d.id), mine.includes(d.id) ? d.element : undefined));
    return (
      <>
        {some.filter((d) => mine.includes(d.id)).map((d) => <Shown key={d.id} on={d.id === loadout.staff || d.id === loadout.outfit} after={2}>{row(d)}</Shown>)}
        <View style={styles.rest}>{some.filter((d) => !mine.includes(d.id)).map((d) => <Unknown key={d.id} size={big ? 54 : 44} picked={asked === d.id} onPress={() => (onTrial(null), setAsked(d.id))} />)}</View>
      </>
    );
  };
  const wear = (t: Trial | null) => {
    setAsked(null);
    onTrial(t);
  };

  // What the lesson says next, and what's lit up for it. (The newest weapon that isn't in their hand is the one to go for.)
  const other = [...hero.staffs].reverse().find((id) => id !== loadout.staff);
  const got = hero.staffs[hero.staffs.length - 1];
  const swapped = did || loadout.staff !== came;
  const holding = !!trial?.staff && trial.staff !== loadout.staff;
  const away = put === 1 || (put === 0 && !loadout.spells.includes(newest));
  const lesson = !part
    ? null
    : tab !== TAB_OF[part]
      ? { says: `Press ${TABS.find((t) => t.id === TAB_OF[part])!.label}, down the side.`, done: false }
      : part === 'staff'
        ? swapped || !other
          ? { says: `That’s it! You’re using your ${STAFFS[loadout.staff].name} now. You can change weapons like this whenever you’re in Magacia.`, done: true }
          : holding
            ? { says: `This is your ${staff.name}. The arrows show which of your numbers would go up or down. Press Equip to use it.`, done: false }
            : { says: `${got === loadout.staff ? `Your new ${STAFFS[got].name} is already equipped (✓). To change back,` : 'You’ve got a new weapon!'} ${got === loadout.staff ? 'press' : 'Press'} your ${STAFFS[other].name}.`, done: false }
        : part === 'spells'
          ? put === 2
            ? { says: `That’s it! Carry as many spells as you like. You’ll see three at a time in a fight: ${pad ? 'press left or right on the D-pad' : 'swipe round the buttons'} for the rest.`, done: true }
            : away
              ? { says: 'It’s not on your spell buttons now. Press the + to put it back on.', done: false }
              : { says: `You’ve learned ${SPELLS[newest].name}! The number next to it means it’s on your spell buttons. Press the number to take it off.`, done: false }
          : { says: 'Forms work the same way as weapons. Press one to try it on, and then press Take form.', done: true };
  const next = () => {
    dispatch({ type: 'bag', part: part! });
    if (after) show(TAB_OF[after]);
  };

  return (
    <>
    {/* (`data-panel` tells the web mouse controls that clicks in here aren’t for the world.) */}
    <View style={[styles.panel, { width: wide, top: insets.top + 8, bottom: insets.bottom + 8, right: insets.right + 10 }]} {...{ dataSet: { panel: '1' } }}>
      <Book
        style={{ flex: 1 }}
        title={hero.name}
        // (One line of it: what they're called can be long, and their level's on the first page. A small phone has room for one or the other.)
        subtitle={small ? `Level ${hero.level} · ${hero.gold.toLocaleString('en-US')}g` : goesBy(hero) ?? `${RANKS[rankOf(hero)].name} · level ${hero.level}`}
        side={<SideTabs of={tabs} on={tab} onPick={show} />}
        head={
          <>
            {!small && <Amount of="coin" size={19}>{hero.gold.toLocaleString('en-US')}</Amount>}
            {!papers && <View style={styles.sets}>
              <Text style={styles.setOf}>{big ? 'Saved gear' : 'Gear'}</Text>
              {[0, 1, 2].map((n) => {
                const at = (hero.set ?? 0) === n;
                return (
                  <Pressable key={n} onPress={() => (onTrial(null), dispatch({ type: 'useSet', n }))} hitSlop={{ top: 8, bottom: 8, left: 2, right: 2 }} style={[styles.set, at && styles.setOn]} accessibilityRole="button" accessibilityLabel={`Gear set ${n + 1}`} accessibilityState={{ selected: at }}>
                    <Text style={[styles.setText, at && { color: '#4a2200' }]}>{n + 1}</Text>
                  </Pressable>
                );
              })}
            </View>}
            {!part && <Opener full={full} onPress={() => setFullBook(!full)} />}
            <Button label="Done" kind="primary" size={36} back={!wheel} onPress={onClose} />
          </>
        }>
      {(gear || tab === 'spells') && <View style={styles.filters}><Filters key={tab} on={only} onPick={(f) => setPicks({ ...picks, [tab]: f })} magic mine={tab === 'spells' ? 'Equipped' : 'Yours'} rest={tab === 'spells' ? 'Put away' : 'Not yet'} signs={wide < (tab === 'spells' ? 570 : 500) ? ['✓', tab === 'spells' ? '+' : '?'] : undefined} /></View>}
      {tab === 'quests' ? (
        <QuestPage hero={hero} cols={wide > 700 ? 3 : 2} dispatch={dispatch} onAccept={onAccept} onWay={onClose} />
      ) : tab === 'notes' ? (
        <NotesPage hero={hero} />
      ) : tab === 'settings' ? (
        <SettingsPage hero={hero} dispatch={dispatch} onPadHelp={onPadHelp} onLeave={onLeave} />
      ) : gear ? (
        <View style={styles.gear}>
          <ScrollView key={tab + only} style={[styles.list, small && styles.listSmall, big && { width: wide * 0.4 }]} contentContainerStyle={styles.rows}>
            {tab === 'weapon'
              ? listed(Object.values(STAFFS), hero.staffs, (w) => <Named big={big} {...weaponArt(w)} name={w.name} line={<Rare short={small} of={gearRarity(w)} />} rarity={gearRarity(w)} on={loadout.staff === w.id} picked={!asked && staff.id === w.id} glow={part === 'staff' && !swapped && !holding && w.id === other} crown={isForged(hero, w.id)} onPress={() => wear(w.id === loadout.staff ? null : { staff: w.id })} />)
              : listed(Object.values(OUTFITS), hero.outfits, (o) => <Named big={big} {...formArt(o)} name={o.name} line={<Rare short={small} of={gearRarity(o)} />} rarity={gearRarity(o)} enchanted={enchantOf(hero, o.id)} on={loadout.outfit === o.id} picked={!asked && outfit.id === o.id} onPress={() => wear(o.id === loadout.outfit ? null : { outfit: o.id })} />)}
          </ScrollView>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.about}>
            {lost ? (
              <>
                <Text style={[styles.mystery, { fontSize: 54, lineHeight: 62, alignSelf: 'center' }]}>?</Text>
                <Text style={styles.pickName}>{tab === 'weapon' ? 'A weapon you haven’t found yet' : 'A form you haven’t learned yet'}</Text>
                <Signed name="lock" style={page.soft}>{whereFrom(lost, tab === 'weapon' ? 'Orla' : 'Bim')}</Signed>
              </>
            ) : (
            <>
            {big ? (
              <View style={styles.shown}>
                <Card {...(tab === 'weapon' ? weaponArt(staff) : formArt(outfit))} rarity={gearRarity(def)} enchanted={tab === 'outfit' ? enchantOf(hero, outfit.id) : 0} crown={tab === 'weapon' && isForged(hero, staff.id)} size={92} />
                <Text style={[styles.pickName, styles.pickBig]}>{def.name}</Text>
              </View>
            ) : (
              <Text style={styles.pickName}>{def.name}</Text>
            )}
            {on ? (
              <Text style={styles.wearing}>✓ {tab === 'weapon' ? 'Equipped' : 'You’re holding it'}</Text>
            ) : (
              <View>
                {part === 'staff' && holding && !swapped && <Glow />}
                <Button wide label={tab === 'weapon' ? 'Equip' : 'Take form'} says={`Equip ${def.name}`} kind="primary" size={38} onPress={equip} />
              </View>
            )}
            <Rare of={gearRarity(def)} />
            <View style={styles.made}>
              {def.element && <Mark of={def.element} size={18} />}
              <Text style={[page.link, { flex: 1, color: def.element ? onPaper(ELEMENT_COLOR[def.element]) : paper.link }]}>{tab === 'weapon' ? `${KIND_NAME[staff.kind]} · ${staff.element}` : `${outfit.element ? `${outfit.element[0].toUpperCase()}${outfit.element.slice(1)} form · ` : ''}${outfit.good}`}</Text>
            </View>
            <Stats now={now} then={then} moved />
            {tab === 'outfit' && <KnackLine of={outfit.id} />}
            {tab === 'weapon' && hero.storied?.includes(staff.id) && <Text style={[page.link, { color: paper.gold, fontFamily: fonts.heavy }]}>✦ Storied: +{Math.round(STORIED * 100)}% attack</Text>}
            {tab === 'weapon' && (isForged(hero, staff.id) ? <Text style={[page.link, { color: paper.gold, fontFamily: fonts.heavy }]}>♛ Kingforged: made over in gold, as strong as the best</Text> : hero.stair ? <Text style={page.link}>It can be kingforged: King’s Stair, step {forgedAt(staff.id)}</Text> : null)}
            {tab === 'outfit' && canEnchant(outfit.id) && (enchantOf(hero, outfit.id) ? <Text style={[page.link, { color: onPaper(ELEMENT_COLOR[essenceFor(outfit.id)]), fontFamily: fonts.heavy }]}>{'✦'.repeat(enchantOf(hero, outfit.id))} Enchanted: {enchantOf(hero, outfit.id)} of {FULL}</Text> : hero.essence ? <Text style={page.link}>Bim can enchant it with {essenceFor(outfit.id)} essence</Text> : null)}
            {tab === 'outfit' && (outfit.element ? <FormMarks form={outfit.element} /> : <Text style={page.soft}>{formNote()}</Text>)}
            <Text style={page.soft}>{def.description}</Text>
            <Stats now={now} then={then} />
            {tab === 'outfit' && !!then.leech && <Text style={page.soft}>Life drain heals you for {Math.round(then.leech * 100)}% of the damage you do, up to {Math.round(LEECH_MOST * 100)}% of your health a hit.</Text>}
            {RANKS.slice(0, rankOf(hero) + 1).map((r) => r.perk && <Text key={r.level} style={page.soft}><Text style={{ color: paper.gold, fontFamily: fonts.heavy }}>{r.name}:</Text> {r.perk}</Text>)}
            {upTo && <Text style={page.soft}>You’ll be made {/^[AEIO]/.test(upTo.name) ? 'an' : 'a'} {upTo.name} at level {upTo.level}.</Text>}
            {tab === 'weapon' && <Text style={page.soft}>Special move: <Text style={{ color: paper.text, fontFamily: fonts.heavy }}>{cutDef(specialFor({ ...loadout, staff: staff.id }))?.name}</Text></Text>}
            {tab === 'weapon' && <Text style={[page.soft, resonanceOf(hero) > 0 && on && { color: onPaper(ELEMENT_COLOR[element]) }]}>{on ? resonanceNote(hero) : ''}</Text>}
            </>
            )}
          </ScrollView>
        </View>
      ) : tab === 'pets' ? (
        <View style={styles.gear}>
          <ScrollView style={[styles.list, small && styles.listSmall, big && { width: wide * 0.4 }]} contentContainerStyle={styles.rows}>
            {tame.map((k) => <Named key={k} big={big} art={`pet_${k}_${petAge(hero, k)}`} name={PETS[k].name} line={<Text style={page.soft}>{PETS[k].species}</Text>} element={PET_ELEMENT[k]} on={hero.pet === k} picked={petted === k} onPress={() => setPetted(k)} />)}
            <View style={styles.rest}>{PET_KINDS.filter((k) => !tame.includes(k)).map((k) => <Unknown key={k} size={big ? 54 : 44} picked={petted === k} onPress={() => setPetted(k)} />)}</View>
          </ScrollView>
          <ScrollView key={petted} style={{ flex: 1 }} contentContainerStyle={styles.about}>
            <PetAbout hero={hero} kind={petted} slim={small} dispatch={dispatch} />
          </ScrollView>
        </View>
      ) : tab === 'spells' ? (
        <SpellPage hero={hero} stats={now} only={only} small={small} big={wide < 690 ? undefined : wide < 780 ? 'tight' : 'loose'} lesson={part === 'spells' ? { id: newest, glow: put < 2 } : undefined} onCarry={carry} dispatch={dispatch} />
      ) : tab === 'you' ? (
        wheel ? <ElementChart loadout={loadout} at={wheel.at} onBack={() => setWheel(null)} /> : <YouPage hero={hero} stats={now} small={small} big={wide < 690 ? undefined : wide < 800 ? 2 : 3} onShow={show} onWheel={(at) => setWheel({ at })} />
      ) : (
      <ScrollView key={tab + only} contentContainerStyle={page.roll}>
        {tab === 'look' && (
          <>
            <Text style={page.soft}>This page changes how you look, not how you fight.</Text>
            <Text style={styles.section}>Look like</Text>
            {!canLayer(hero) && <Text style={page.soft}>You can hold one form and look like another, but it takes learning. Finish Bim’s lesson, at the Changing Room.</Text>}
            {canLayer(hero) && <View style={styles.hats}>
              {[hero.loadout.outfit, ...hero.outfits.filter((id) => id !== hero.loadout.outfit)].map((id) => {
                const own = id === hero.loadout.outfit;
                return <Tile key={id} {...formArt(OUTFITS[id])} name={own ? `${OUTFITS[id].name}, as it is` : OUTFITS[id].name} rarity={gearRarity(OUTFITS[id])} on={own} picked={seen.id === id} onPress={() => style({ outfit: own ? null : id })} />;
              })}
            </View>}
            <Text style={styles.section}>Skin</Text>
            <View style={styles.dyes}>
              {SKIN_TONES.map((s) => {
                const on = (look.skin ?? null) === (s.own ? null : s.color);
                return <Pressable key={s.color} onPress={() => style({ skin: s.own ? null : s.color })} hitSlop={4} style={[styles.dye, { backgroundColor: s.color }, on && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={`Skin: ${s.name}`} accessibilityState={{ selected: on }} />;
              })}
            </View>
            {!seen.bare && <Text style={page.soft}>This form covers you up: your skin shows on the ones with a bare face.</Text>}
            <Text style={styles.section}>Hair</Text>
            {HAIRED.has(seen.id) ? (
              <>
                <View style={styles.hats}>
                  <Choice label="Its own" on={!look.hair} onPress={() => style({ hair: null })} />
                  {Object.values(HAIR).map((h) => (
                    <Choice key={h.id} label={h.name} on={look.hair === h.id} onPress={() => style({ hair: h.id })} />
                  ))}
                </View>
                <View style={styles.dyes}>
                  <Choice label="Its own color" on={!look.hairColor} onPress={() => style({ hairColor: null })} />
                  {HAIR_COLORS.map((h) => (
                    <Pressable key={h.color} onPress={() => style({ hairColor: h.color })} hitSlop={4} style={[styles.dye, { backgroundColor: h.color }, look.hairColor === h.color && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={`Hair: ${h.name}`} accessibilityState={{ selected: look.hairColor === h.color }} />
                  ))}
                </View>
                {look.hat && seen.hats && <Text style={page.soft}>A hat covers most of it. Choose None below to see it all.</Text>}
              </>
            ) : (
              <Text style={page.soft}>This form has no hair of its own to change.</Text>
            )}
            <Text style={styles.section}>Hat</Text>
            <View style={styles.hats}>
              <Choice label="None" on={!look.hat} onPress={() => style({ hat: false })} />
              {Object.values(HATS)
                .filter((h) => h.id === 'own' || seen.hats)
                .map((h) => (
                  <Choice key={h.id} label={h.name} on={look.hat && (h.id === 'own' ? !seen.hats || look.headwear === 'own' : look.headwear === h.id)} onPress={() => style({ hat: true, headwear: h.id })} />
                ))}
            </View>
            {!seen.hats && <Text style={page.soft}>This form’s headgear is part of it: other hats go on the ones with a bare head underneath.</Text>}
            <Text style={styles.section}>Show</Text>
            <Toggle label="Cape" on={look.cape} onChange={(cape) => style({ cape })} />
            {Object.keys(hero.enchanted ?? {}).length > 0 && <Toggle label="Enchanted glow" on={look.glow !== false} onChange={(glow) => style({ glow })} />}
            <Toggle label="Weapon" yes="Always" no="When used" on={look.weapon} onChange={(weapon) => style({ weapon })} />
            {trails.length > 0 && (
              <>
                <Text style={styles.section}>Trail</Text>
                <View style={styles.hats}>
                  <Choice label="None" on={!look.trail} onPress={() => style({ trail: null })} />
                  {trails.map((t) => (
                    <Choice key={t} label={TRAILS[t].name} on={look.trail === t} onPress={() => style({ trail: t })} />
                  ))}
                </View>
              </>
            )}
            {titles.length > 0 && (
              <>
                <Text style={styles.section}>What people call you</Text>
                <View style={styles.hats}>
                  <Choice label={`Just ${hero.name}`} on={!look.title} onPress={() => style({ title: null })} />
                  {titles.map((t) => (
                    <Choice key={t} label={TITLES[t].after} on={look.title === t} onPress={() => style({ title: t })} />
                  ))}
                </View>
              </>
            )}
            <Text style={styles.section}>Clothes colour</Text>
            {seen.dyes !== 'all' && <Text style={page.soft}>{seen.dyes === 'cape' ? 'Only this one’s cape takes a dye.' : 'This one won’t take a dye.'}</Text>}
            <Dyes value={look.robeColor} own={seen.color ?? '#8d86c9'} ownLabel="Its own" onPick={(robeColor) => style({ robeColor })} />
            <Text style={styles.section}>Hat colour</Text>
            <Dyes value={look.hatColor} own={look.robeColor ?? seen.color ?? '#8d86c9'} ownLabel="Match clothes" onPick={(hatColor) => style({ hatColor })} />
            <Text style={styles.section}>Cape colour</Text>
            <Dyes value={look.capeColor} own={look.robeColor ?? seen.color ?? '#8d86c9'} ownLabel="Match clothes" onPick={(capeColor) => style({ capeColor })} />
          </>
        )}
      </ScrollView>
      )}
      </Book>
    </View>
    {lesson && <Lesson of={part} {...lesson} onNext={next} style={{ left: insets.left + 12, top: insets.top + 12, width: Math.min(330, width - wide - insets.left - insets.right - 32) }} />}
    </>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute' },
  sets: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  setOf: { ...type.small, color: colors.muted },
  set: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: INK, backgroundColor: '#5a47bc', alignItems: 'center', justifyContent: 'center' },
  setOn: { backgroundColor: '#ffd046' },
  setText: { fontFamily: fonts.title, fontSize: 15, lineHeight: 19, color: colors.text },
  filters: { paddingHorizontal: 7, paddingTop: 8, paddingBottom: 5 },
  hats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  gear: { flex: 1, flexDirection: 'row' },
  list: { flexGrow: 0, width: 212 },
  listSmall: { width: 166 },
  rows: { gap: 5, padding: 7, paddingBottom: 14 },
  rest: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  corners: { width: 15, height: 15 },
  corner: { position: 'absolute', width: 6, height: 6, borderColor: colors.text },
  shown: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickBig: { flex: 1, fontSize: 25, lineHeight: 30 },
  namedBig: { fontSize: 16.5, lineHeight: 20 },
  named: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 4 },
  namedOn: { backgroundColor: paper.cardOn, borderColor: '#e08a00' },
  namedName: { ...type.name, fontSize: 13, lineHeight: 16, color: paper.text },
  mystery: { fontFamily: fonts.title, fontSize: 30, lineHeight: 36, color: paper.soft },
  lesson: { position: 'absolute' },
  lessonIn: { gap: 5, paddingHorizontal: 14, paddingVertical: 10 },
  about: { gap: 6, padding: 8, paddingLeft: 6, paddingBottom: 14 },
  pickName: { ...type.title, fontSize: 18, lineHeight: 22, color: paper.head },
  made: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  wearing: { ...type.name, color: paper.good, fontSize: 14 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  section: { ...type.name, color: paper.head, marginTop: spacing.sm },
  dyes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  dye: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: INK },
  dyeOwn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: paper.card, borderRadius: 16, paddingHorizontal: 10, height: 32, borderWidth: 1.5, borderColor: paper.line },
  dyeName: { fontFamily: fonts.heavy, fontSize: 12.5, lineHeight: 17, color: paper.text },
  dyeDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: INK },
  dyeOn: { borderColor: '#5b37c4', borderWidth: 4 },
});
