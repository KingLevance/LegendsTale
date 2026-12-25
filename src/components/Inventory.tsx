/* The inventory: your mage stands on the left, and everything they own is on the right. Weapons and forms are laid out
   as tiles: touch one and the mage tries it out, with what it would do to each of your numbers beside it. There are three
   sets of gear to change between (weapon, outfit and spells together), the spells you carry, and how you look. */
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press as Pressable, Scroll as ScrollView, useTurn } from '../ui/Press';
import { ElementChart, Mark } from './Elements';
import { type Filter, Filters, passes, TurnMark } from './Filters';
import { WeaponIcon } from './Stair';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DYES, ELEMENT_COLOR, FREE_GEAR, HAIR, HAIR_COLORS, HAIRED, HATS, OUTFITS, RANKS, SKIN_TONES, SPELLS, spellWords, STAFFS } from '../engine/content';
import { appearanceOf, BattleStats, battleStats, outfitSeen, rankOf, resonanceNote, resonanceOf, topLevel } from '../engine/game';
import { formNote } from '../engine/affinity';
import { canLayer } from '../engine/forms';
import { giver, questFor, QUESTS, STORIED } from '../engine/quests';
import { inFormOf, inOrder, type Rarity, rarityOf, type SpellOrder } from '../engine/rarity';
import { forgedAt, isForged, stepOf, titled, TITLES, titlesOf, TRAILS, trailsOf } from '../engine/stairgifts';
import { MAGIC } from '../engine/schools';
import type { Action, Appearance, GameState, OutfitDef, OutfitId, SpellId, StaffDef, StaffId, WeaponKind } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { OUTFIT_ICON, SPELL_ICON, weaponIcon } from '../ui/icons';
import { colors, radius, spacing } from '../ui/theme';
import { cutDef } from '../world/cutaway';
import { specialFor } from '../world/sim';

type Tab = 'weapon' | 'outfit' | 'spells' | 'elements' | 'look';
const TABS: { id: Tab; label: string }[] = [
  { id: 'weapon', label: 'Weapons' },
  { id: 'outfit', label: 'Forms' },
  { id: 'spells', label: 'Spells' },
  { id: 'elements', label: 'Elements' },
  { id: 'look', label: 'Look' },
];
const PAGES = TABS.map((t) => t.id);
const KIND_NAME: Record<WeaponKind, string> = { staff: 'Staff', grimoire: 'Grimoire', sword: 'Sword', chains: 'Chains', scythe: 'Scythe', gauntlets: 'Gauntlets', bow: 'Bow', spear: 'Spear', daggers: 'Daggers', hammer: 'Hammer', axe: 'Axe', flail: 'Flail', fans: 'War fans', talismans: 'Seals', cannon: 'Cannon', drum: 'Drum', mirror: 'Mirror', strings: 'Strings' };

function Item({ icon, name, rarity, detail, active, onPress, children }: { icon?: string; name: string; rarity?: Rarity; detail: string; active: boolean; onPress?: () => void; children?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[styles.item, active && styles.itemOn, rarity && { borderLeftColor: rarity.color, borderLeftWidth: 4 }]} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: active }}>
      <Icon name={icon} size={32} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{name}{rarity ? <Text style={{ color: rarity.color, fontSize: 11 }}>{'  '}{'★'.repeat(rarity.stars)} {rarity.name}</Text> : null}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {children ?? (active ? <Text style={styles.check}>✓</Text> : null)}
    </Pressable>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** One of a handful of choices that wrap onto as many lines as they need. */
function Pick({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.pick, on && styles.chipOn]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** A row of dyes, led by "the gear's own colour". */
function Dyes({ value, own, ownLabel, onPick }: { value: string | null; own: string; ownLabel: string; onPick: (c: string | null) => void }) {
  return (
    <View style={styles.dyes}>
      <Pressable onPress={() => onPick(null)} style={[styles.dyeOwn, value === null && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={ownLabel}>
        <View style={[styles.dyeDot, { backgroundColor: own }]} />
        <Text style={styles.chipText}>{ownLabel}</Text>
      </Pressable>
      {DYES.map((d) => (
        <Pressable key={d.color} onPress={() => onPick(d.color)} style={[styles.dye, { backgroundColor: d.color }, value === d.color && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={d.name} />
      ))}
    </View>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Text style={[styles.name, { flex: 1 }]}>{label}</Text>
      <Chip label="Show" on={on} onPress={() => onChange(true)} />
      <Chip label="Hide" on={!on} onPress={() => onChange(false)} />
    </View>
  );
}


/** What's being tried on: seen on the mage (and usable in the training yard), whoever it belongs to. */
export type Trial = { staff?: StaffId; outfit?: OutfitId };

/** The numbers an outfit or a weapon moves, and how each is written. */
const STATS: { label: string; of: (s: BattleStats) => number; show: (n: number) => string; some?: true }[] = [
  { label: 'Health', of: (s) => s.maxHp, show: (n) => `${Math.round(n)}` },
  { label: 'Mana', of: (s) => s.maxMana, show: (n) => `${Math.round(n)}` },
  { label: 'Mana back', of: (s) => s.manaRegen, show: (n) => `${n.toFixed(1)}/s` },
  { label: 'Power', of: (s) => s.power, show: (n) => n.toFixed(1) },
  { label: 'Attacks', of: (s) => 1 / s.rate, show: (n) => `${n.toFixed(1)}/s` },
  { label: 'Ward', of: (s) => s.ward, show: (n) => `${Math.round(n)}` },
  { label: 'Speed', of: (s) => s.speed, show: (n) => n.toFixed(1) },
  { label: 'Dashes', of: (s) => s.dashes, show: (n) => `${n}` },
  { label: 'Dash back in', of: (s) => s.dashBack, show: (n) => `${n.toFixed(1)}s` },
  { label: 'Harm taken', of: (s) => -(s.guard ?? 0) * 100, show: (n) => `${Math.round(n)}%`, some: true },
  { label: 'Life drain', of: (s) => (s.leech ?? 0) * 100, show: (n) => `${Math.round(n)}%`, some: true },
  { label: 'Thorns', of: (s) => (s.thorns ?? 0) * 100, show: (n) => `${Math.round(n)}%`, some: true },
];

function Stats({ now, then }: { now: BattleStats; then: BattleStats }) {
  return (
    <View style={styles.stats}>
      {STATS.filter((s) => !s.some || s.of(now) || s.of(then)).map((s) => {
        const d = s.of(then) - s.of(now);
        const moved = s.show(s.of(then)) !== s.show(s.of(now));
        return (
          <View key={s.label} style={styles.stat}>
            <Text style={styles.statName}>{s.label}</Text>
            <Text style={[styles.statValue, moved && { color: d > 0 ? colors.good : colors.danger }]}>
              {s.show(s.of(then))}
              {moved ? (d > 0 ? ' ▲' : ' ▼') : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const RIM: Record<OutfitDef['from'], string> = { shop: '#7d77b8', found: '#5cc8ff', quest: '#ffc94a', won: '#ff8a5c', stair: '#c79bff' };

function Tile({ icon, name, rim, dot, on, picked, owned, crown, onPress }: { crown?: boolean; icon: string; name: string; rim: string; dot?: string; on: boolean; picked: boolean; owned: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tile, { borderColor: rim }, picked && styles.tileOn]} accessibilityRole="button" accessibilityLabel={`${name}${on ? ', equipped' : owned ? '' : ', not yours yet'}`} accessibilityState={{ selected: picked }}>
      <View style={!owned && { opacity: 0.38 }}>
        <WeaponIcon icon={icon} size={50} forged={crown} />
      </View>
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      {on ? <Text style={styles.worn}>✓</Text> : !owned ? <View style={styles.lock}><Icon name="lock" size={18} /></View> : null}
    </Pressable>
  );
}

/** Where to get what isn't yours. */
export function whereFrom(d: Pick<StaffDef | OutfitDef, 'id' | 'rank' | 'price' | 'from'>, shop: string): string {
  if (d.from === 'won') return 'It belongs to somebody, and he’s still using it. You’ll meet him at the end of the story.';
  if (d.from === 'stair') return `Won on the King’s Stair${stepOf(d.id) ? `, step ${stepOf(d.id)}` : ''}. The Stair goes up on the Guild Board once the story’s over.`;
  const form = d.id in OUTFITS;
  if (d.from === 'found') return `${form ? 'You’d have to beat one to get its pattern. It turns up' : 'Turns up'} in the spoils of ${d.rank > 1 ? `tier ${d.rank} contracts and harder` : 'any contract'}.`;
  if (d.from === 'quest') {
    const q = questFor(d.id);
    return `It can’t be ${form ? 'taught' : 'bought'}. ${q ? `Ask ${MAGIC[giver(q)].teacher}, at ${MAGIC[giver(q)].hall.replace(/^The/, 'the')}${q.rank ? `, once you’re an ${RANKS[q.rank].name} or better`.replace('an J', 'a J') : ''}${q.after ? `, and after “${QUESTS[q.after].name}”` : ''}.` : 'Somebody in one of the schools knows about it.'}`;
  }
  return `${shop} ${form ? 'teaches' : 'sells'} it: ${d.price} gold${d.rank ? `, to a mage of the rank of ${RANKS[d.rank].name}` : ''}.`;
}

/** What a form does, in one line. */
export function outfitDetail(o: OutfitDef): string {
  const pct = (n: number, what: string) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n * 100))}% ${what}` : '');
  return [o.element && `${o.element} form`, o.hp && `+${o.hp} health`, o.mana && `+${o.mana} mana`, o.regen && `+${o.regen} mana/s`, o.ward && `ward ${o.ward}`, pct(o.power, 'power'), pct(o.haste, 'attack speed'), pct(o.speed, 'speed'), o.leech && `drains ${Math.round(o.leech * 100)}%`, o.thorns && 'thorns'].filter(Boolean).join(' · ');
}

export function Inventory({ state, dispatch, trial, onTrial, onKeep, onClose }: { state: GameState; dispatch: (a: Action) => void; trial: Trial | null; onTrial: (t: Trial | null) => void; onKeep: () => void; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('weapon');
  const { hero } = state;
  const { loadout } = hero;
  const look = appearanceOf(hero);
  const seen = outfitSeen(hero);
  const now = useMemo(() => battleStats(hero), [hero]);
  const power = now.power;
  const trails = trailsOf(hero);
  const titles = titlesOf(hero);
  const element = STAFFS[loadout.staff].element;
  const style = (a: Partial<Appearance>) => dispatch({ type: 'setAppearance', appearance: a });
  const carry = (id: SpellId) => dispatch({ type: 'toggleSpell', id });
  const gear = tab === 'weapon' || tab === 'outfit';
  const show = (t: Tab) => {
    setTab(t);
    onTrial(null);
  };
  useTurn('pages', PAGES, tab, show);
  const [picks, setPicks] = useState<Partial<Record<Tab, Filter>>>({});
  const only = picks[tab] ?? 'all';
  const [by, setBy] = useState<SpellOrder>('school');
  const spells = inOrder(Object.values(SPELLS).filter((s) => hero.spells.includes(s.id) && !s.archived && passes(only, loadout.spells.includes(s.id), s.element)), by);

  // What's picked: what's being tried on, or else what's worn.
  const staff = STAFFS[trial?.staff ?? loadout.staff];
  const outfit = OUTFITS[trial?.outfit ?? loadout.outfit];
  const def = tab === 'weapon' ? staff : outfit;
  const owned = tab === 'weapon' ? hero.staffs.includes(staff.id) : hero.outfits.includes(outfit.id);
  const on = tab === 'weapon' ? loadout.staff === staff.id : loadout.outfit === outfit.id;
  const then = useMemo(() => (trial ? battleStats({ ...hero, loadout: { ...loadout, ...trial } }) : now), [hero, loadout, trial, now]);
  const equip = () => {
    if (tab === 'weapon') dispatch(owned ? { type: 'equipStaff', id: staff.id } : { type: 'buyStaff', id: staff.id });
    else dispatch(owned ? { type: 'equipOutfit', id: outfit.id } : { type: 'buyOutfit', id: outfit.id });
    onTrial(null);
  };
  // (Yours first, then by what it takes to get them.)
  const order = <T extends { id: string; rank: number }>(all: T[], mine: string[]) => [...all].sort((a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)) || a.rank - b.rank);

  return (
    // `data-panel` tells the web mouse controls that clicks in here aren't for the world.
    <View style={[styles.panel, { width: Math.min(560, width * 0.6), top: insets.top + 8, bottom: insets.bottom + 8, right: insets.right + 10 }]} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {titled(hero)}
          </Text>
          <Text style={styles.muted}>
            {RANKS[rankOf(hero.renown)].name} · level {hero.level}{topLevel(hero) ? ' (max)' : ''} · <Text style={{ color: colors.gold }}>{hero.gold} gold</Text>
          </Text>
        </View>
        <Text style={styles.muted}>Set</Text>
        {[0, 1, 2].map((n) => {
          const at = (hero.set ?? 0) === n;
          return (
            <Pressable key={n} onPress={() => (onTrial(null), dispatch({ type: 'useSet', n }))} style={[styles.set, at && styles.chipOn]} accessibilityRole="button" accessibilityLabel={`Gear set ${n + 1}`} accessibilityState={{ selected: at }}>
              <Text style={[styles.chipText, at && styles.chipTextOn]}>{n + 1}</Text>
            </Pressable>
          );
        })}
        <Pressable onPress={onClose} style={styles.done} accessibilityRole="button" accessibilityLabel="Done">
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
      <View style={styles.tabs}>
        <TurnMark of="l1" />
        {TABS.map((t) => (
          <Chip key={t.id} label={t.label} on={tab === t.id} onPress={() => show(t.id)} />
        ))}
        <TurnMark of="r1" />
      </View>
      {tab !== 'look' && tab !== 'elements' && <Filters key={tab} on={only} onPick={(f) => setPicks({ ...picks, [tab]: f })} magic mine={tab === 'spells' ? 'Equipped' : 'Yours'} rest={tab === 'spells' ? 'Put away' : 'Not yet'} />}
      {gear ? (
        <View style={styles.gear}>
          <ScrollView key={tab + only} style={{ flex: 1.12 }} contentContainerStyle={styles.tiles}>
            {tab === 'weapon'
              ? order(Object.values(STAFFS), hero.staffs).filter((w) => passes(only, hero.staffs.includes(w.id), w.element)).map((w) => <Tile key={w.id} icon={weaponIcon(w)} name={w.name} rim={RIM[w.from ?? 'shop']} dot={ELEMENT_COLOR[w.element]} on={loadout.staff === w.id} picked={staff.id === w.id} owned={hero.staffs.includes(w.id)} crown={isForged(hero, w.id)} onPress={() => onTrial(w.id === loadout.staff ? null : { staff: w.id })} />)
              : order(Object.values(OUTFITS), hero.outfits).filter((o) => passes(only, hero.outfits.includes(o.id), o.element)).map((o) => <Tile key={o.id} icon={OUTFIT_ICON(o.id)} name={o.name} rim={RIM[o.from]} dot={o.element && ELEMENT_COLOR[o.element]} on={loadout.outfit === o.id} picked={outfit.id === o.id} owned={hero.outfits.includes(o.id)} onPress={() => onTrial(o.id === loadout.outfit ? null : { outfit: o.id })} />)}
          </ScrollView>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }}>
            <Text style={styles.pickName}>{def.name}</Text>
            <View style={styles.made}>
              {def.element && <Mark of={def.element} size={18} />}
              <Text style={[styles.detail, { flex: 1, color: RIM[def.from ?? 'shop'] }]}>{tab === 'weapon' ? `${KIND_NAME[staff.kind]} · ${staff.element}` : `${outfit.element ? `${outfit.element[0].toUpperCase()}${outfit.element.slice(1)} form · ` : ''}${outfit.good}`}</Text>
            </View>
            {on ? (
              <Text style={styles.wearing}>✓ {tab === 'weapon' ? 'Equipped' : 'You’re holding it'}</Text>
            ) : owned || FREE_GEAR ? (
              <Pressable onPress={equip} style={styles.equip} accessibilityRole="button" accessibilityLabel={`Equip ${def.name}`}>
                <Text style={styles.doneText}>{owned ? (tab === 'weapon' ? 'Equip' : 'Take form') : tab === 'weapon' ? 'Take it · free' : 'Learn it · free'}</Text>
              </Pressable>
            ) : (
              <Signed name="lock" style={styles.muted}>{whereFrom(def, tab === 'weapon' ? 'Orla' : 'Bim')}</Signed>
            )}
            {!owned && tab === 'weapon' && (
              <Pressable onPress={onKeep} style={styles.pick} accessibilityRole="button" accessibilityLabel={`Try ${def.name} in the training yard`}>
                <Text style={styles.chipText}>Borrow it for the training yard</Text>
              </Pressable>
            )}
            {tab === 'weapon' && hero.storied?.includes(staff.id) && <Text style={[styles.detail, { color: '#ffc94a', fontWeight: '900' }]}>✦ Storied: +{Math.round(STORIED * 100)}% power</Text>}
            {tab === 'weapon' && (isForged(hero, staff.id) ? <Text style={[styles.detail, { color: '#ffc94a', fontWeight: '900' }]}>♛ Kingforged: made over in gold, as strong as the best</Text> : hero.stair ? <Text style={styles.detail}>It can be kingforged: King’s Stair, step {forgedAt(staff.id)}</Text> : null)}
            <Stats now={now} then={then} />
            {tab === 'outfit' && <Text style={styles.muted}>{formNote(outfit.element)}</Text>}
            {RANKS.slice(0, rankOf(hero.renown) + 1).map((r) => r.perk && <Text key={r.name} style={styles.muted}><Text style={{ color: colors.gold, fontWeight: '800' }}>{r.name}:</Text> {r.perk}</Text>)}
            <Text style={styles.muted}>{def.description}</Text>
            {tab === 'weapon' && <Text style={styles.muted}>Special move: <Text style={{ color: colors.text, fontWeight: '800' }}>{cutDef(specialFor({ ...loadout, staff: staff.id }))?.name}</Text></Text>}
            {tab === 'weapon' && <Text style={[styles.muted, resonanceOf(hero) > 0 && on && { color: ELEMENT_COLOR[element] }]}>{on ? resonanceNote(hero) : ''}</Text>}
          </ScrollView>
        </View>
      ) : tab === 'elements' ? (
        <ElementChart loadout={loadout} />
      ) : (
      <ScrollView key={tab + only} contentContainerStyle={styles.list}>
        {tab === 'spells' && <Text style={[styles.muted, resonanceOf(hero) > 0 && { color: ELEMENT_COLOR[element], fontWeight: '800' }]}>{resonanceNote(hero)}</Text>}
        {tab === 'spells' && (
          <>
            <Text style={styles.muted}>Carry as many as you like. Three are on your buttons at a time: swipe round them for the rest, and hold one down to see what it is.</Text>
            <View style={styles.hats}>
              <Pick label={only === 'all' ? `Equip all (${spells.length})` : `Equip these (${spells.length})`} on={false} onPress={() => dispatch({ type: 'carryAll', on: true, of: spells.map((s) => s.id) })} />
              <Pick label={only === 'all' ? 'Unequip all' : 'Unequip these'} on={false} onPress={() => dispatch({ type: 'carryAll', on: false, of: spells.map((s) => s.id) })} />
            </View>
            <View style={styles.hats}>
              {(['school', 'rarity', 'damage'] as const).map((o) => <Pick key={o} label={`By ${o}`} on={by === o} onPress={() => setBy(o)} />)}
            </View>
            {!spells.length && <Text style={styles.muted}>Nothing here. Try another of the buttons above.</Text>}
            {spells
              .map((s) => {
                const slot = loadout.spells.indexOf(s.id);
                const words = spellWords(s, power * inFormOf(s, now.form));
                return (
                  <Item key={s.id} icon={SPELL_ICON(s.id)} name={s.name} rarity={rarityOf(s)} detail={`${s.element === element ? '✦ ' : ''}${words.school} · ${words.what} · ${words.cost} · ${s.cooldown}s`} active={slot >= 0}>
                    <View style={styles.slots}>
                      <Pressable onPress={() => carry(s.id)} style={[styles.slot, slot >= 0 && { backgroundColor: ELEMENT_COLOR[s.element], borderColor: '#fff' }]} accessibilityRole="button" accessibilityLabel={`${slot >= 0 ? 'Put away' : 'Carry'} ${s.name}`}>
                        <Text style={[styles.slotText, slot >= 0 && { color: '#1a1530' }]}>{slot >= 0 ? `${slot + 1}` : '+'}</Text>
                      </Pressable>
                    </View>
                  </Item>
                );
              })}
          </>
        )}
        {tab === 'look' && (
          <>
            <Text style={styles.muted}>Only for looks: the form you’re holding still does its job underneath, and hidden gear too.</Text>
            <Text style={styles.section}>Look like</Text>
            {!canLayer(hero) && <Text style={styles.muted}>You can hold one form and look like another, but it takes learning. Finish Bim’s lesson, at the Changing Room.</Text>}
            {canLayer(hero) && <View style={styles.tiles}>
              {[hero.loadout.outfit, ...hero.outfits.filter((id) => id !== hero.loadout.outfit)].map((id) => {
                const own = id === hero.loadout.outfit;
                return <Tile key={id} icon={OUTFIT_ICON(id)} name={own ? `${OUTFITS[id].name}, as it is` : OUTFITS[id].name} rim={own ? colors.trim : '#7d77b8'} on={own} picked={seen.id === id} owned onPress={() => style({ outfit: own ? null : id })} />;
              })}
            </View>}
            <Text style={styles.section}>Skin</Text>
            <View style={styles.dyes}>
              {SKIN_TONES.map((s) => {
                const on = (look.skin ?? null) === (s.own ? null : s.color);
                return <Pressable key={s.color} onPress={() => style({ skin: s.own ? null : s.color })} style={[styles.dye, { backgroundColor: s.color }, on && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={`Skin: ${s.name}`} accessibilityState={{ selected: on }} />;
              })}
            </View>
            {!seen.bare && <Text style={styles.muted}>This form covers you up: your skin shows on the ones with a bare face.</Text>}
            <Text style={styles.section}>Hair</Text>
            {HAIRED.has(seen.id) ? (
              <>
                <View style={styles.hats}>
                  <Pick label="Its own" on={!look.hair} onPress={() => style({ hair: null })} />
                  {Object.values(HAIR).map((h) => (
                    <Pick key={h.id} label={h.name} on={look.hair === h.id} onPress={() => style({ hair: h.id })} />
                  ))}
                </View>
                <View style={styles.dyes}>
                  <Pick label="Its own color" on={!look.hairColor} onPress={() => style({ hairColor: null })} />
                  {HAIR_COLORS.map((h) => (
                    <Pressable key={h.color} onPress={() => style({ hairColor: h.color })} style={[styles.dye, { backgroundColor: h.color }, look.hairColor === h.color && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={`Hair: ${h.name}`} accessibilityState={{ selected: look.hairColor === h.color }} />
                  ))}
                </View>
                {look.hat && seen.hats && <Text style={styles.muted}>A hat covers most of it. Choose None below to see it all.</Text>}
              </>
            ) : (
              <Text style={styles.muted}>This form has no hair of its own to change.</Text>
            )}
            <Text style={styles.section}>Hat</Text>
            <View style={styles.hats}>
              <Pick label="None" on={!look.hat} onPress={() => style({ hat: false })} />
              {Object.values(HATS)
                .filter((h) => h.id === 'own' || seen.hats)
                .map((h) => (
                  <Pick key={h.id} label={h.name} on={look.hat && (h.id === 'own' ? !seen.hats || look.headwear === 'own' : look.headwear === h.id)} onPress={() => style({ hat: true, headwear: h.id })} />
                ))}
            </View>
            {!seen.hats && <Text style={styles.muted}>This form’s headgear is part of it: other hats go on the ones with a bare head underneath.</Text>}
            <Text style={styles.section}>Show</Text>
            <Toggle label="Cape" on={look.cape} onChange={(cape) => style({ cape })} />
            <Toggle label="Weapon" on={look.weapon} onChange={(weapon) => style({ weapon })} />
            {trails.length > 0 && (
              <>
                <Text style={styles.section}>Trail</Text>
                <View style={styles.hats}>
                  <Pick label="None" on={!look.trail} onPress={() => style({ trail: null })} />
                  {trails.map((t) => (
                    <Pick key={t} label={TRAILS[t].name} on={look.trail === t} onPress={() => style({ trail: t })} />
                  ))}
                </View>
              </>
            )}
            {titles.length > 0 && (
              <>
                <Text style={styles.section}>What people call you</Text>
                <View style={styles.hats}>
                  <Pick label={`Just ${hero.name}`} on={!look.title} onPress={() => style({ title: null })} />
                  {titles.map((t) => (
                    <Pick key={t} label={TITLES[t].after} on={look.title === t} onPress={() => style({ title: t })} />
                  ))}
                </View>
              </>
            )}
            <Text style={styles.section}>Clothes colour</Text>
            {seen.dyes !== 'all' && <Text style={styles.muted}>{seen.dyes === 'cape' ? 'Only this one’s cape takes a dye.' : 'This one won’t take a dye.'}</Text>}
            <Dyes value={look.robeColor} own={seen.color ?? '#8d86c9'} ownLabel="Its own" onPick={(robeColor) => style({ robeColor })} />
            <Text style={styles.section}>Hat colour</Text>
            <Dyes value={look.hatColor} own={look.robeColor ?? seen.color ?? '#8d86c9'} ownLabel="Match clothes" onPick={(hatColor) => style({ hatColor })} />
            <Text style={styles.section}>Cape colour</Text>
            <Dyes value={look.capeColor} own={look.robeColor ?? seen.color ?? '#8d86c9'} ownLabel="Match clothes" onPick={(capeColor) => style({ capeColor })} />
          </>
        )}
      </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', backgroundColor: 'rgba(33,29,71,0.92)', borderColor: colors.trim, borderWidth: 2, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.text, fontSize: 17, fontWeight: '900' },
  muted: { color: colors.muted, fontSize: 11.5 },
  done: { backgroundColor: '#9a7420', borderRadius: radius.sm, paddingHorizontal: spacing.lg, paddingVertical: 8 },
  doneText: { color: colors.text, fontWeight: '900', fontSize: 13 },
  tabs: { flexDirection: 'row', gap: 6 },
  list: { gap: 6, paddingBottom: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingVertical: 7, paddingHorizontal: spacing.sm },
  itemOn: { borderColor: colors.trim, backgroundColor: '#3b3478' },
  name: { color: colors.text, fontWeight: '800', fontSize: 13.5 },
  detail: { color: colors.accent, fontSize: 11 },
  check: { color: colors.trim, fontSize: 18, fontWeight: '900', paddingHorizontal: 4 },
  chip: { flex: 1, alignItems: 'center', backgroundColor: colors.border, borderRadius: radius.sm, paddingVertical: 7, paddingHorizontal: 10 },
  chipOn: { backgroundColor: colors.trim },
  pick: { backgroundColor: colors.border, borderRadius: radius.sm, paddingVertical: 7, paddingHorizontal: 11 },
  hats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chipText: { color: colors.text, fontWeight: '800', fontSize: 12 },
  chipTextOn: { color: '#2a1d05' },
  gear: { flex: 1, flexDirection: 'row', gap: spacing.sm },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: spacing.sm },
  tile: { width: 62, height: 62, borderRadius: radius.md, borderWidth: 2, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  tileOn: { backgroundColor: '#574da8', borderColor: '#ffffff' },
  dot: { position: 'absolute', left: 4, top: 4, width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: '#1a1230' },
  worn: { position: 'absolute', right: 3, bottom: 0, color: colors.good, fontSize: 15, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 3 },
  lock: { position: 'absolute', right: 2, bottom: 2 },
  pickName: { color: colors.text, fontWeight: '900', fontSize: 15 },
  made: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  wearing: { color: colors.good, fontWeight: '900', fontSize: 12.5 },
  equip: { backgroundColor: '#9a7420', borderRadius: radius.sm, paddingVertical: 8, alignItems: 'center' },
  stats: { backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: radius.md, paddingVertical: 5, paddingHorizontal: 8 },
  stat: { flexDirection: 'row', justifyContent: 'space-between' },
  statName: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  statValue: { color: colors.text, fontSize: 12, lineHeight: 17, fontWeight: '800' },
  set: { width: 34, height: 32, borderRadius: radius.sm, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  slots: { flexDirection: 'row', gap: 5 },
  slot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  slotText: { color: colors.text, fontWeight: '900', fontSize: 13 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.sm },
  section: { color: colors.text, fontWeight: '900', fontSize: 13, marginTop: spacing.sm },
  dyes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  dye: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  dyeOwn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.border, borderRadius: 15, paddingHorizontal: 10, height: 30, borderWidth: 2, borderColor: 'transparent' },
  dyeDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  dyeOn: { borderColor: '#ffffff', borderWidth: 3 },
});
