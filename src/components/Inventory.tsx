/* The inventory: your mage stands on the left, and everything they own is on the right. Weapons and forms are laid out
   as tiles: touch one and the mage tries it out, with what it would do to each of your numbers beside it. (What isn't
   theirs yet is a question mark, that says where to look and not what it is.) There are three
   sets of gear to change between (weapon, outfit and spells together), the spells you carry, your pets, and how you look. */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press as Pressable, Scroll as ScrollView } from '../ui/Press';
import { ElementChart, Mark } from './Elements';
import { PetAbout } from './Pets';
import { type Filter, Filters, passes } from './Filters';
import { WeaponIcon } from './Stair';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTRACTS, DYES, ELEMENT_COLOR, HAIR, HAIR_COLORS, HAIRED, HATS, OUTFITS, RANKS, SKIN_TONES, SPELLS, spellWords, STAFFS } from '../engine/content';
import { canEnchant, enchantOf, essenceFor, FULL } from '../engine/enchant';
import { appearanceOf, BattleStats, battleStats, LEECH_MOST, outfitSeen, rankOf, resonanceNote, resonanceOf, spellLock, topLevel } from '../engine/game';
import { formNote } from '../engine/affinity';
import { bagDue, type BagPart } from '../engine/bag';
import { canLayer } from '../engine/forms';
import { usePadKind } from '../pad/usePad';
import { PET_ELEMENT, PET_KINDS, petAge, type PetKind, PETS, petsOf } from '../engine/pets';
import { giver, questFor, QUESTS, STORIED } from '../engine/quests';
import { inFormOf, inOrder, type Rarity, rarityOf, type SpellOrder } from '../engine/rarity';
import { forgedAt, isForged, stepOf, titled, TITLES, titlesOf, TRAILS, trailsOf } from '../engine/stairgifts';
import { MAGIC } from '../engine/schools';
import { storyOf } from '../engine/story';
import type { Action, Appearance, GameState, OutfitDef, OutfitId, SpellId, StaffDef, StaffId, WeaponKind } from '../engine/types';
import { Glow } from '../ui/Glow';
import { Icon, Signed } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON, weaponIcon } from '../ui/icons';
import { Amount, Book, Button, Choice, Enter, page, Sheet, Tabs } from '../ui/kit';
import { colors, fonts, INK, onPaper, paper, radius, shade, spacing, type } from '../ui/theme';
import { cutDef } from '../world/cutaway';
import { specialFor } from '../world/sim';
import { KnackLine } from './KnackLine';

type Tab = 'weapon' | 'outfit' | 'spells' | 'pets' | 'elements' | 'look';
const TABS: { id: Tab; label: string }[] = [
  { id: 'weapon', label: 'Weapons' },
  { id: 'outfit', label: 'Forms' },
  { id: 'spells', label: 'Spells' },
  { id: 'pets', label: 'Pets' },
  { id: 'elements', label: 'Elements' },
  { id: 'look', label: 'Look' },
];
const KIND_NAME: Record<WeaponKind, string> = { staff: 'Staff', grimoire: 'Grimoire', sword: 'Sword', chains: 'Chains', scythe: 'Scythe', gauntlets: 'Gauntlets', bow: 'Bow', spear: 'Spear', daggers: 'Daggers', hammer: 'Hammer', axe: 'Axe', flail: 'Flail', ring: 'Throwing ring', fans: 'War fans', talismans: 'Seals', cannon: 'Cannon', drum: 'Drum', mirror: 'Mirror', strings: 'Strings' };

const ORDERS: SpellOrder[] = ['school', 'rarity', 'damage'];

function Item({ icon, name, rarity, detail, more, active, onPress, children }: { icon?: string; name: string; rarity?: Rarity; detail: string; /** All about it, once it's been asked for. */ more?: string; active: boolean; onPress?: () => void; children?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[page.card, styles.item, active && page.cardOn]} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: active }}>
      <Icon name={icon} size={40} />
      <View style={{ flex: 1 }}>
        <Text style={page.name}>{name}{rarity ? <Text style={{ color: onPaper(rarity.color), fontFamily: fonts.heavy, fontSize: 11 }}>{'  '}{'★'.repeat(rarity.stars)} {rarity.name}</Text> : null}</Text>
        <Text style={page.link}>{detail}</Text>
        {more ? <Text style={page.body}>{more}</Text> : null}
      </View>
      {children ?? (active ? <Text style={styles.check}>✓</Text> : null)}
    </Pressable>
  );
}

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


/** What's being tried on: seen on the mage. (Or a weapon borrowed from Orla, to take out to the training yard.) */
export type Trial = { staff?: StaffId; outfit?: OutfitId };

/** The numbers an outfit or a weapon moves, and how each is written. */
const STATS: { label: string; of: (s: BattleStats) => number; show: (n: number) => string; some?: true }[] = [
  { label: 'Health', of: (s) => s.maxHp, show: (n) => `${Math.round(n)}` },
  { label: 'Mana', of: (s) => s.maxMana, show: (n) => `${Math.round(n)}` },
  { label: 'Mana back', of: (s) => s.manaRegen, show: (n) => `${n.toFixed(1)}/s` },
  { label: 'Attack', of: (s) => s.power, show: (n) => `${Math.round(n)}` },
  { label: 'Weapon hit', of: (s) => s.hit, show: (n) => `${Math.round(n)}` },
  { label: 'Attack speed', of: (s) => 1 / s.rate, show: (n) => `${n.toFixed(1)}/s` },
  { label: 'Defense', of: (s) => s.defense, show: (n) => `${Math.round(n)}` },
  { label: 'Speed', of: (s) => s.speed, show: (n) => n.toFixed(1) },
  { label: 'Dashes', of: (s) => s.dashes, show: (n) => `${n}` },
  { label: 'Dash back in', of: (s) => s.dashBack, show: (n) => `${n.toFixed(1)}s` },
  { label: 'Harm taken', of: (s) => -(s.guard ?? 0) * 100, show: (n) => `${Math.round(n)}%`, some: true },
  { label: 'Life drain', of: (s) => (s.leech ?? 0) * 100, show: (n) => `${Math.round(n)}%`, some: true },
  { label: 'Hits back', of: (s) => (s.thorns ?? 0) * 100, show: (n) => `${Math.round(n)}%`, some: true },
];

/** (`moved`: only what'd change, from this to that. Otherwise, everything that wouldn't.) */
function Stats({ now, then, moved = false }: { now: BattleStats; then: BattleStats; moved?: boolean }) {
  const some = STATS.filter((s) => (!s.some || s.of(now) || s.of(then)) && moved === (s.show(s.of(then)) !== s.show(s.of(now))));
  if (!some.length) return null;
  return (
    <View style={styles.stats}>
      {some.map((s) => {
        const d = s.of(then) - s.of(now);
        return (
          <View key={s.label} style={styles.stat}>
            <Text style={styles.statName}>{s.label}</Text>
            <Text style={[styles.statValue, moved && { color: d > 0 ? paper.good : paper.bad }]}>
              {moved && <Text style={{ color: paper.soft }}>{s.show(s.of(now))} → </Text>}
              {s.show(s.of(then))}
              {moved ? (d > 0 ? ' ▲' : ' ▼') : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const RIM: Record<OutfitDef['from'], string> = { shop: '#a8895a', found: '#2f9fe0', quest: '#f0a81a', won: '#e8562a', stair: '#9a5cf0' };

function Tile({ icon, name, rim, dot, on, picked, crown, stars = 0, glow, onPress }: { crown?: boolean; /** How many times it's been enchanted. */ stars?: number; /** It's the one you're being asked to touch. */ glow?: boolean; icon: string; name: string; rim: string; dot?: string; on: boolean; picked: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tile, { borderColor: rim }, picked && styles.tileOn]} accessibilityRole="button" accessibilityLabel={`${name}${on ? ', equipped' : ''}`} accessibilityState={{ selected: picked }}>
      {glow && <Glow />}
      <WeaponIcon icon={icon} size={46} forged={crown} />
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      {stars > 0 && <Text style={styles.enchanted}>{'✦'.repeat(stars)}</Text>}
      {on ? <Text style={styles.worn}>✓</Text> : null}
    </Pressable>
  );
}
/** Something that isn't theirs: there's one more to be had, and that's all it says. */
const Unknown = ({ picked, onPress }: { picked: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[styles.tile, styles.unknown, picked && styles.tileOn]} accessibilityRole="button" accessibilityLabel="Not found yet" accessibilityState={{ selected: picked }}>
    <Text style={[styles.mystery, picked && { color: paper.text }]}>?</Text>
  </Pressable>
);

/** Where to get what isn't yours. */
export function whereFrom(d: Pick<StaffDef | OutfitDef, 'id' | 'rank' | 'price' | 'from'>, shop: string): string {
  if (d.from === 'won') return 'It belongs to somebody, and he’s still using it. You’ll meet him at the end of the story.';
  if (d.from === 'stair') return `Won on the King’s Stair${stepOf(d.id) ? `, step ${stepOf(d.id)}` : ''}. The Stair goes up on the Contract Board once the story’s over.`;
  const form = d.id in OUTFITS;
  const needs = d.rank > 1 && CONTRACTS.find((c) => c.tier >= d.rank);
  if (d.from === 'found') return `${form ? 'You’d have to beat one to get its pattern. It turns up' : 'Turns up'} in the spoils of ${needs ? `“${needs.name}”, or any harder contract` : 'any contract'}.`;
  if (d.from === 'quest') {
    const q = questFor(d.id);
    return `It can’t be ${form ? 'taught' : 'bought'}. ${q ? `Ask ${MAGIC[giver(q)].teacher}, at ${MAGIC[giver(q)].hall.replace(/^The/, 'the')}${q.rank ? `, once you’re an ${RANKS[q.rank].name} or better`.replace('an J', 'a J') : ''}${q.after ? `, and after “${QUESTS[q.after].name}”` : ''}${q.told ? ', and once the story has taken you to Drakmoor Gate' : ''}.` : 'Somebody in one of the schools knows about it.'}`;
  }
  return `${shop} ${form ? 'teaches' : 'sells'} it: ${d.price} gold${d.rank ? `, to a mage of the rank of ${RANKS[d.rank].name}` : ''}.`;
}

/** ...and a spell. */
export function whoTeaches(hero: GameState['hero'], id: SpellId): string {
  const s = SPELLS[id];
  if (s.secret) return 'Nobody teaches this one. You’ll have to win it.';
  const school = MAGIC[s.element];
  const lock = spellLock(hero, id);
  return `${school.teacher} teaches it, at ${school.hall.replace(/^The/, 'the')}: ${s.price ? `${s.price} gold` : 'free'}${lock ? `, once you’ve reached ${lock}` : ''}.`;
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

export function Inventory({ state, dispatch, trial, onTrial, onClose }: { state: GameState; dispatch: (a: Action) => void; trial: Trial | null; onTrial: (t: Trial | null) => void; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = Math.min(560, Math.max(430, width * 0.6));
  const small = wide < 480;
  const { hero } = state;
  const { loadout } = hero;
  const [part, after] = bagDue(hero);
  const [tab, setTab] = useState<Tab>(part ? TAB_OF[part] : 'weapon');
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
  const power = now.power;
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
  const show = (t: Tab) => {
    setTab(t);
    onTrial(null);
    setAsked(null);
  };
  const [picks, setPicks] = useState<Partial<Record<Tab, Filter>>>({});
  const only = picks[tab] ?? 'all';
  const [by, setBy] = useState<SpellOrder>('school');
  /** The spell they're reading about. */
  const [read, setRead] = useState<SpellId | null>(null);
  const newest = hero.spells[hero.spells.length - 1];
  const known = inOrder(Object.values(SPELLS).filter((s) => hero.spells.includes(s.id) && !s.archived && passes(only, loadout.spells.includes(s.id), s.element)), by);
  // (While it's being explained, the new one's at the top.)
  const spells = part === 'spells' ? [...known].sort((a, b) => Number(b.id === newest) - Number(a.id === newest)) : known;
  const untold = only === 'all' && part !== 'spells' ? Object.values(SPELLS).filter((s) => !s.archived && !hero.spells.includes(s.id)).sort((a, b) => a.rank - b.rank) : [];

  // What's picked: what's being tried on, or else what's worn.
  const staff = STAFFS[trial?.staff ?? loadout.staff];
  const outfit = OUTFITS[trial?.outfit ?? loadout.outfit];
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
  // (Yours first, then by what it takes to get them.)
  const order = <T extends { id: string; rank: number }>(all: T[], mine: string[]) => [...all].sort((a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)) || a.rank - b.rank);
  /** The tiles of one sort of gear: theirs, and a question mark for each of the rest. (Those keep out of it when it's one kind
      of magic that's being looked at: that would be telling.) */
  const tiles = <T extends StaffDef | OutfitDef>(all: T[], mine: string[], tile: (d: T) => React.ReactNode) =>
    order(all, mine)
      .filter((d) => passes(only, mine.includes(d.id), mine.includes(d.id) ? d.element : undefined))
      .map((d) => (mine.includes(d.id) ? tile(d) : <Unknown key={d.id} picked={asked === d.id} onPress={() => (onTrial(null), setAsked(d.id))} />));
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
      ? { says: `Press ${TABS.find((t) => t.id === TAB_OF[part])!.label}, at the top.`, done: false }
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
        title={titled(hero)}
        subtitle={`${RANKS[rankOf(hero.renown)].name} · level ${hero.level}${topLevel(hero) ? ' (max)' : ''}${small ? ` · ${hero.gold.toLocaleString('en-US')}g` : ''}`}
        tabs={<Tabs of={tabs} on={tab} onPick={show} />}
        head={
          <>
            {!small && <Amount of="coin" size={19}>{hero.gold.toLocaleString('en-US')}</Amount>}
            <View style={styles.sets}>
              <Text style={styles.setOf}>{small ? 'Gear' : 'Saved gear'}</Text>
              {[0, 1, 2].map((n) => {
                const at = (hero.set ?? 0) === n;
                return (
                  <Pressable key={n} onPress={() => (onTrial(null), dispatch({ type: 'useSet', n }))} hitSlop={{ top: 8, bottom: 8, left: 2, right: 2 }} style={[styles.set, at && styles.setOn]} accessibilityRole="button" accessibilityLabel={`Gear set ${n + 1}`} accessibilityState={{ selected: at }}>
                    <Text style={[styles.setText, at && { color: '#4a2200' }]}>{n + 1}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Button label="Done" kind="primary" size={36} onPress={onClose} />
          </>
        }>
      {tab !== 'look' && tab !== 'elements' && tab !== 'pets' && <View style={styles.filters}><Filters key={tab} on={only} onPick={(f) => setPicks({ ...picks, [tab]: f })} magic mine={tab === 'spells' ? 'Equipped' : 'Yours'} rest={tab === 'spells' ? 'Put away' : 'Not yet'} /></View>}
      {gear ? (
        <View style={styles.gear}>
          <ScrollView key={tab + only} style={{ flex: 1.2 }} contentContainerStyle={styles.tiles}>
            {tab === 'weapon'
              ? tiles(Object.values(STAFFS), hero.staffs, (w) => <Tile key={w.id} icon={weaponIcon(w)} name={w.name} rim={RIM[w.from ?? 'shop']} dot={ELEMENT_COLOR[w.element]} on={loadout.staff === w.id} picked={!asked && staff.id === w.id} glow={part === 'staff' && !swapped && !holding && w.id === other} crown={isForged(hero, w.id)} onPress={() => wear(w.id === loadout.staff ? null : { staff: w.id })} />)
              : tiles(Object.values(OUTFITS), hero.outfits, (o) => <Tile key={o.id} icon={OUTFIT_ICON(o.id)} name={o.name} rim={RIM[o.from]} dot={o.element && ELEMENT_COLOR[o.element]} stars={enchantOf(hero, o.id)} on={loadout.outfit === o.id} picked={!asked && outfit.id === o.id} onPress={() => wear(o.id === loadout.outfit ? null : { outfit: o.id })} />)}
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
            <Text style={styles.pickName}>{def.name}</Text>
            <View style={styles.made}>
              {def.element && <Mark of={def.element} size={18} />}
              <Text style={[page.link, { flex: 1, color: onPaper(RIM[def.from ?? 'shop']) }]}>{tab === 'weapon' ? `${KIND_NAME[staff.kind]} · ${staff.element}` : `${outfit.element ? `${outfit.element[0].toUpperCase()}${outfit.element.slice(1)} form · ` : ''}${outfit.good}`}</Text>
            </View>
            {on ? (
              <Text style={styles.wearing}>✓ {tab === 'weapon' ? 'Equipped' : 'You’re holding it'}</Text>
            ) : (
              <View>
                {part === 'staff' && holding && !swapped && <Glow />}
                <Button wide label={tab === 'weapon' ? 'Equip' : 'Take form'} says={`Equip ${def.name}`} kind="primary" size={38} onPress={equip} />
              </View>
            )}
            {tab === 'outfit' && <KnackLine of={outfit.id} />}
            {tab === 'weapon' && hero.storied?.includes(staff.id) && <Text style={[page.link, { color: paper.gold, fontFamily: fonts.heavy }]}>✦ Storied: +{Math.round(STORIED * 100)}% attack</Text>}
            {tab === 'weapon' && (isForged(hero, staff.id) ? <Text style={[page.link, { color: paper.gold, fontFamily: fonts.heavy }]}>♛ Kingforged: made over in gold, as strong as the best</Text> : hero.stair ? <Text style={page.link}>It can be kingforged: King’s Stair, step {forgedAt(staff.id)}</Text> : null)}
            {tab === 'outfit' && canEnchant(outfit.id) && (enchantOf(hero, outfit.id) ? <Text style={[page.link, { color: onPaper(ELEMENT_COLOR[essenceFor(outfit.id)]), fontFamily: fonts.heavy }]}>{'✦'.repeat(enchantOf(hero, outfit.id))} Enchanted: {enchantOf(hero, outfit.id)} of {FULL}</Text> : hero.essence ? <Text style={page.link}>Bim can enchant it with {essenceFor(outfit.id)} essence</Text> : null)}
            <Stats now={now} then={then} moved />
            <Text style={page.soft}>{def.description}</Text>
            <Stats now={now} then={then} />
            {tab === 'outfit' && !!then.leech && <Text style={page.soft}>Life drain heals you for {Math.round(then.leech * 100)}% of the damage you do, up to {Math.round(LEECH_MOST * 100)}% of your health a hit.</Text>}
            {tab === 'outfit' && <Text style={page.soft}>{formNote(outfit.element)}</Text>}
            {RANKS.slice(0, rankOf(hero.renown) + 1).map((r) => r.perk && <Text key={r.name} style={page.soft}><Text style={{ color: paper.gold, fontFamily: fonts.heavy }}>{r.name}:</Text> {r.perk}</Text>)}
            {tab === 'weapon' && <Text style={page.soft}>Special move: <Text style={{ color: paper.text, fontFamily: fonts.heavy }}>{cutDef(specialFor({ ...loadout, staff: staff.id }))?.name}</Text></Text>}
            {tab === 'weapon' && <Text style={[page.soft, resonanceOf(hero) > 0 && on && { color: onPaper(ELEMENT_COLOR[element]) }]}>{on ? resonanceNote(hero) : ''}</Text>}
            </>
            )}
          </ScrollView>
        </View>
      ) : tab === 'pets' ? (
        <View style={styles.gear}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tiles}>
            {[...tame, ...PET_KINDS.filter((k) => !tame.includes(k))].map((k) =>
              tame.includes(k)
                ? <Tile key={k} icon={`pet_${k}_${petAge(hero, k)}`} name={PETS[k].name} rim={ELEMENT_COLOR[PET_ELEMENT[k]]} on={hero.pet === k} picked={petted === k} onPress={() => setPetted(k)} />
                : <Unknown key={k} picked={petted === k} onPress={() => setPetted(k)} />)}
          </ScrollView>
          <ScrollView key={petted} style={{ flex: 1.2 }} contentContainerStyle={styles.about}>
            <PetAbout hero={hero} kind={petted} dispatch={dispatch} />
          </ScrollView>
        </View>
      ) : tab === 'elements' ? (
        <ElementChart loadout={loadout} />
      ) : (
      <ScrollView key={tab + only} contentContainerStyle={page.roll}>
        {tab === 'spells' && (
          <>
            {part !== 'spells' && <>
            <Text style={page.soft}>Tap a spell to see what it does, or its + to carry it. A ✦ means it matches your weapon.</Text>
            <View style={styles.hats}>
              <Choice label={only === 'all' ? `Equip all (${spells.length})` : `Equip these (${spells.length})`} on={false} onPress={() => dispatch({ type: 'carryAll', on: true, of: spells.map((s) => s.id) })} />
              <Choice label={only === 'all' ? 'Unequip all' : 'Unequip these'} on={false} onPress={() => dispatch({ type: 'carryAll', on: false, of: spells.map((s) => s.id) })} />
              <Choice label={`Sorted by ${by}`} on={false} onPress={() => setBy(ORDERS[(ORDERS.indexOf(by) + 1) % ORDERS.length])} />
            </View>
            </>}
            {!spells.length && <Text style={page.soft}>Nothing here. Try another of the buttons above.</Text>}
            {spells
              .map((s) => {
                const slot = loadout.spells.indexOf(s.id);
                const words = spellWords(s, power * inFormOf(s, now.form));
                return (
                  <Item key={s.id} icon={SPELL_ICON(s.id)} name={s.name} rarity={rarityOf(s)} detail={`${s.element === element ? '✦ ' : ''}${words.school} · ${words.what} · ${words.cost} · ${s.cooldown}s`} active={slot >= 0} more={read === s.id ? s.description : undefined} onPress={() => setRead(read === s.id ? null : s.id)}>
                    <View style={styles.slots}>
                      {part === 'spells' && put < 2 && s.id === newest && <Glow round={17} out={2} />}
                      <Pressable onPress={() => carry(s.id)} hitSlop={6} style={[styles.slot, slot >= 0 && { backgroundColor: ELEMENT_COLOR[s.element], borderColor: INK }]} accessibilityRole="button" accessibilityLabel={`${slot >= 0 ? 'Put away' : 'Carry'} ${s.name}`}>
                        <Text style={[styles.slotText, slot >= 0 && { color: INK }]}>{slot >= 0 ? `${slot + 1}` : '+'}</Text>
                      </Pressable>
                    </View>
                  </Item>
                );
              })}
            {part !== 'spells' && <Text style={[page.soft, resonanceOf(hero) > 0 && { color: onPaper(ELEMENT_COLOR[element]), fontFamily: fonts.heavy }]}>{resonanceNote(hero)}</Text>}
            {part !== 'spells' && spells.length > 0 && <Text style={page.soft}>Carry as many as you like. Three are on your buttons at a time: swipe round them for the rest, and hold one down to see what it is.</Text>}
            {untold.length > 0 && (
              <>
                <Text style={styles.section}>Not learned yet</Text>
                {asked && !hero.spells.includes(asked as SpellId) && asked in SPELLS ? <Signed name="lock" style={page.soft}>{whoTeaches(hero, asked as SpellId)}</Signed> : <Text style={page.soft}>Press one to find out where to learn it.</Text>}
                <View style={styles.hats}>{untold.map((s) => <Unknown key={s.id} picked={asked === s.id} onPress={() => setAsked(s.id)} />)}</View>
              </>
            )}
          </>
        )}
        {tab === 'look' && (
          <>
            <Text style={page.soft}>This page changes how you look, not how you fight.</Text>
            <Text style={styles.section}>Look like</Text>
            {!canLayer(hero) && <Text style={page.soft}>You can hold one form and look like another, but it takes learning. Finish Bim’s lesson, at the Changing Room.</Text>}
            {canLayer(hero) && <View style={styles.hats}>
              {[hero.loadout.outfit, ...hero.outfits.filter((id) => id !== hero.loadout.outfit)].map((id) => {
                const own = id === hero.loadout.outfit;
                return <Tile key={id} icon={OUTFIT_ICON(id)} name={own ? `${OUTFITS[id].name}, as it is` : OUTFITS[id].name} rim={own ? '#f0a81a' : RIM.shop} on={own} picked={seen.id === id} onPress={() => style({ outfit: own ? null : id })} />;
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
  filters: { paddingHorizontal: 7, paddingTop: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  check: { fontFamily: fonts.title, color: paper.good, fontSize: 18, paddingHorizontal: 4 },
  hats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  gear: { flex: 1, flexDirection: 'row' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, paddingRight: 4 },
  tile: { width: 56, height: 56, borderRadius: 13, borderWidth: 2.5, backgroundColor: paper.card, alignItems: 'center', justifyContent: 'center' },
  tileOn: { backgroundColor: '#ffd95e', borderColor: INK, borderWidth: 3 },
  dot: { position: 'absolute', left: 3, top: 3, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: INK },
  enchanted: { position: 'absolute', bottom: -1, left: 0, right: 0, textAlign: 'center', color: '#fff2b0', fontSize: 12, lineHeight: 14, textShadowColor: '#3a1c00', textShadowRadius: 3 },
  worn: { ...shade, position: 'absolute', right: 3, bottom: 0, color: '#7dff8a', fontSize: 16, fontWeight: '900' },
  unknown: { borderColor: paper.line, backgroundColor: 'rgba(120,90,50,0.16)' },
  mystery: { fontFamily: fonts.title, fontSize: 30, lineHeight: 36, color: paper.soft },
  lesson: { position: 'absolute' },
  lessonIn: { gap: 5, paddingHorizontal: 14, paddingVertical: 10 },
  about: { gap: 6, padding: 8, paddingLeft: 6, paddingBottom: 14 },
  pickName: { ...type.title, fontSize: 18, lineHeight: 22, color: paper.head },
  made: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  wearing: { ...type.name, color: paper.good, fontSize: 14 },
  stats: { backgroundColor: 'rgba(255,250,232,0.86)', borderWidth: 1.5, borderColor: paper.edge, borderRadius: radius.md, paddingVertical: 5, paddingHorizontal: 9 },
  stat: { flexDirection: 'row', justifyContent: 'space-between' },
  statName: { ...type.small, color: paper.soft, fontSize: 12, lineHeight: 16.5 },
  statValue: { fontFamily: fonts.heavy, color: paper.text, fontSize: 12, lineHeight: 16.5 },
  slots: { flexDirection: 'row', gap: 5 },
  slot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: paper.line, backgroundColor: paper.card },
  slotText: { fontFamily: fonts.title, color: paper.text, fontSize: 15, lineHeight: 19 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  section: { ...type.name, color: paper.head, marginTop: spacing.sm },
  dyes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  dye: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: INK },
  dyeOwn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: paper.card, borderRadius: 16, paddingHorizontal: 10, height: 32, borderWidth: 1.5, borderColor: paper.line },
  dyeName: { fontFamily: fonts.heavy, fontSize: 12.5, lineHeight: 17, color: paper.text },
  dyeDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: INK },
  dyeOn: { borderColor: '#5b37c4', borderWidth: 4 },
});
