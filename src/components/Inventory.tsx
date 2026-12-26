/* The inventory: your mage stands on the left, and everything they own is on the right. Weapons and forms are laid out
   as tiles: touch one and the mage tries it out, with what it would do to each of your numbers beside it. There are three
   sets of gear to change between (weapon, outfit and spells together), the spells you carry, and how you look. */
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press as Pressable, Scroll as ScrollView } from '../ui/Press';
import { ElementChart, Mark } from './Elements';
import { type Filter, Filters, passes } from './Filters';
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
import { Amount, Book, Button, Choice, page, Tabs } from '../ui/kit';
import { colors, fonts, INK, onPaper, paper, radius, shade, spacing, type } from '../ui/theme';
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
const KIND_NAME: Record<WeaponKind, string> = { staff: 'Staff', grimoire: 'Grimoire', sword: 'Sword', chains: 'Chains', scythe: 'Scythe', gauntlets: 'Gauntlets', bow: 'Bow', spear: 'Spear', daggers: 'Daggers', hammer: 'Hammer', axe: 'Axe', flail: 'Flail', ring: 'Throwing ring', fans: 'War fans', talismans: 'Seals', cannon: 'Cannon', drum: 'Drum', mirror: 'Mirror', strings: 'Strings' };

function Item({ icon, name, rarity, detail, active, onPress, children }: { icon?: string; name: string; rarity?: Rarity; detail: string; active: boolean; onPress?: () => void; children?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[page.card, styles.item, active && page.cardOn, rarity && { borderLeftColor: rarity.color, borderLeftWidth: 7 }]} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: active }}>
      <Icon name={icon} size={40} />
      <View style={{ flex: 1 }}>
        <Text style={page.name}>{name}{rarity ? <Text style={{ color: onPaper(rarity.color), fontFamily: fonts.heavy, fontSize: 11 }}>{'  '}{'★'.repeat(rarity.stars)} {rarity.name}</Text> : null}</Text>
        <Text style={page.link}>{detail}</Text>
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

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <Text style={[page.name, { flex: 1 }]}>{label}</Text>
      <Choice label="Show" on={on} onPress={() => onChange(true)} />
      <Choice label="Hide" on={!on} onPress={() => onChange(false)} />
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
            <Text style={[styles.statValue, moved && { color: d > 0 ? paper.good : paper.bad }]}>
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

function Tile({ icon, name, rim, dot, on, picked, owned, crown, onPress }: { crown?: boolean; icon: string; name: string; rim: string; dot?: string; on: boolean; picked: boolean; owned: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tile, { borderColor: rim }, picked && styles.tileOn]} accessibilityRole="button" accessibilityLabel={`${name}${on ? ', equipped' : owned ? '' : ', not yours yet'}`} accessibilityState={{ selected: picked }}>
      <View style={!owned && { opacity: 0.38 }}>
        <WeaponIcon icon={icon} size={46} forged={crown} />
      </View>
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      {on ? <Text style={styles.worn}>✓</Text> : !owned ? <View style={styles.lock}><Icon name="lock" size={18} /></View> : null}
    </Pressable>
  );
}

/** Where to get what isn't yours. */
export function whereFrom(d: Pick<StaffDef | OutfitDef, 'id' | 'rank' | 'price' | 'from'>, shop: string): string {
  if (d.from === 'won') return 'It belongs to somebody, and he’s still using it. You’ll meet him at the end of the story.';
  if (d.from === 'stair') return `Won on the King’s Stair${stepOf(d.id) ? `, step ${stepOf(d.id)}` : ''}. The Stair goes up on the Contract Board once the story’s over.`;
  const form = d.id in OUTFITS;
  if (d.from === 'found') return `${form ? 'You’d have to beat one to get its pattern. It turns up' : 'Turns up'} in the spoils of ${d.rank > 1 ? `tier ${d.rank} contracts and harder` : 'any contract'}.`;
  if (d.from === 'quest') {
    const q = questFor(d.id);
    return `It can’t be ${form ? 'taught' : 'bought'}. ${q ? `Ask ${MAGIC[giver(q)].teacher}, at ${MAGIC[giver(q)].hall.replace(/^The/, 'the')}${q.rank ? `, once you’re an ${RANKS[q.rank].name} or better`.replace('an J', 'a J') : ''}${q.after ? `, and after “${QUESTS[q.after].name}”` : ''}${q.told ? ', and once the story has taken you to Drakmoor Gate' : ''}.` : 'Somebody in one of the schools knows about it.'}`;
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
  const wide = Math.min(560, Math.max(430, width * 0.6));
  const small = wide < 480;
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
    <View style={[styles.panel, { width: wide, top: insets.top + 8, bottom: insets.bottom + 8, right: insets.right + 10 }]} {...{ dataSet: { panel: '1' } }}>
      <Book
        style={{ flex: 1 }}
        title={titled(hero)}
        subtitle={`${RANKS[rankOf(hero.renown)].name} · level ${hero.level}${topLevel(hero) ? ' (max)' : ''}${small ? ` · ${hero.gold.toLocaleString('en-US')} gold` : ''}`}
        tabs={<Tabs of={TABS} on={tab} onPick={show} />}
        head={
          <>
            {!small && <Amount of="coin" size={19}>{hero.gold.toLocaleString('en-US')}</Amount>}
            <View style={styles.sets}>
              <Text style={styles.setOf}>Set</Text>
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
      {tab !== 'look' && tab !== 'elements' && <View style={styles.filters}><Filters key={tab} on={only} onPick={(f) => setPicks({ ...picks, [tab]: f })} magic mine={tab === 'spells' ? 'Equipped' : 'Yours'} rest={tab === 'spells' ? 'Put away' : 'Not yet'} /></View>}
      {gear ? (
        <View style={styles.gear}>
          <ScrollView key={tab + only} style={{ flex: 1.2 }} contentContainerStyle={styles.tiles}>
            {tab === 'weapon'
              ? order(Object.values(STAFFS), hero.staffs).filter((w) => passes(only, hero.staffs.includes(w.id), w.element)).map((w) => <Tile key={w.id} icon={weaponIcon(w)} name={w.name} rim={RIM[w.from ?? 'shop']} dot={ELEMENT_COLOR[w.element]} on={loadout.staff === w.id} picked={staff.id === w.id} owned={hero.staffs.includes(w.id)} crown={isForged(hero, w.id)} onPress={() => onTrial(w.id === loadout.staff ? null : { staff: w.id })} />)
              : order(Object.values(OUTFITS), hero.outfits).filter((o) => passes(only, hero.outfits.includes(o.id), o.element)).map((o) => <Tile key={o.id} icon={OUTFIT_ICON(o.id)} name={o.name} rim={RIM[o.from]} dot={o.element && ELEMENT_COLOR[o.element]} on={loadout.outfit === o.id} picked={outfit.id === o.id} owned={hero.outfits.includes(o.id)} onPress={() => onTrial(o.id === loadout.outfit ? null : { outfit: o.id })} />)}
          </ScrollView>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.about}>
            <Text style={styles.pickName}>{def.name}</Text>
            <View style={styles.made}>
              {def.element && <Mark of={def.element} size={18} />}
              <Text style={[page.link, { flex: 1, color: onPaper(RIM[def.from ?? 'shop']) }]}>{tab === 'weapon' ? `${KIND_NAME[staff.kind]} · ${staff.element}` : `${outfit.element ? `${outfit.element[0].toUpperCase()}${outfit.element.slice(1)} form · ` : ''}${outfit.good}`}</Text>
            </View>
            {on ? (
              <Text style={styles.wearing}>✓ {tab === 'weapon' ? 'Equipped' : 'You’re holding it'}</Text>
            ) : owned || FREE_GEAR ? (
              <Button wide label={owned ? (tab === 'weapon' ? 'Equip' : 'Take form') : tab === 'weapon' ? 'Take it · free' : 'Learn it · free'} says={`Equip ${def.name}`} kind="primary" size={38} onPress={equip} />
            ) : (
              <Signed name="lock" style={page.soft}>{whereFrom(def, tab === 'weapon' ? 'Orla' : 'Bim')}</Signed>
            )}
            {!owned && tab === 'weapon' && (
              <Choice label="Borrow it for the training yard" says={`Try ${def.name} in the training yard`} on={false} onPress={onKeep} />
            )}
            {tab === 'weapon' && hero.storied?.includes(staff.id) && <Text style={[page.link, { color: paper.gold, fontFamily: fonts.heavy }]}>✦ Storied: +{Math.round(STORIED * 100)}% power</Text>}
            {tab === 'weapon' && (isForged(hero, staff.id) ? <Text style={[page.link, { color: paper.gold, fontFamily: fonts.heavy }]}>♛ Kingforged: made over in gold, as strong as the best</Text> : hero.stair ? <Text style={page.link}>It can be kingforged: King’s Stair, step {forgedAt(staff.id)}</Text> : null)}
            <Stats now={now} then={then} />
            {tab === 'outfit' && <Text style={page.soft}>{formNote(outfit.element)}</Text>}
            {RANKS.slice(0, rankOf(hero.renown) + 1).map((r) => r.perk && <Text key={r.name} style={page.soft}><Text style={{ color: paper.gold, fontFamily: fonts.heavy }}>{r.name}:</Text> {r.perk}</Text>)}
            <Text style={page.soft}>{def.description}</Text>
            {tab === 'weapon' && <Text style={page.soft}>Special move: <Text style={{ color: paper.text, fontFamily: fonts.heavy }}>{cutDef(specialFor({ ...loadout, staff: staff.id }))?.name}</Text></Text>}
            {tab === 'weapon' && <Text style={[page.soft, resonanceOf(hero) > 0 && on && { color: onPaper(ELEMENT_COLOR[element]) }]}>{on ? resonanceNote(hero) : ''}</Text>}
          </ScrollView>
        </View>
      ) : tab === 'elements' ? (
        <ElementChart loadout={loadout} />
      ) : (
      <ScrollView key={tab + only} contentContainerStyle={page.roll}>
        {tab === 'spells' && <Text style={[page.soft, resonanceOf(hero) > 0 && { color: onPaper(ELEMENT_COLOR[element]), fontFamily: fonts.heavy }]}>{resonanceNote(hero)}</Text>}
        {tab === 'spells' && (
          <>
            <Text style={page.soft}>Carry as many as you like. Three are on your buttons at a time: swipe round them for the rest, and hold one down to see what it is.</Text>
            <View style={styles.hats}>
              <Choice label={only === 'all' ? `Equip all (${spells.length})` : `Equip these (${spells.length})`} on={false} onPress={() => dispatch({ type: 'carryAll', on: true, of: spells.map((s) => s.id) })} />
              <Choice label={only === 'all' ? 'Unequip all' : 'Unequip these'} on={false} onPress={() => dispatch({ type: 'carryAll', on: false, of: spells.map((s) => s.id) })} />
            </View>
            <View style={styles.hats}>
              {(['school', 'rarity', 'damage'] as const).map((o) => <Choice key={o} label={`By ${o}`} on={by === o} onPress={() => setBy(o)} />)}
            </View>
            {!spells.length && <Text style={page.soft}>Nothing here. Try another of the buttons above.</Text>}
            {spells
              .map((s) => {
                const slot = loadout.spells.indexOf(s.id);
                const words = spellWords(s, power * inFormOf(s, now.form));
                return (
                  <Item key={s.id} icon={SPELL_ICON(s.id)} name={s.name} rarity={rarityOf(s)} detail={`${s.element === element ? '✦ ' : ''}${words.school} · ${words.what} · ${words.cost} · ${s.cooldown}s`} active={slot >= 0}>
                    <View style={styles.slots}>
                      <Pressable onPress={() => carry(s.id)} hitSlop={6} style={[styles.slot, slot >= 0 && { backgroundColor: ELEMENT_COLOR[s.element], borderColor: INK }]} accessibilityRole="button" accessibilityLabel={`${slot >= 0 ? 'Put away' : 'Carry'} ${s.name}`}>
                        <Text style={[styles.slotText, slot >= 0 && { color: INK }]}>{slot >= 0 ? `${slot + 1}` : '+'}</Text>
                      </Pressable>
                    </View>
                  </Item>
                );
              })}
          </>
        )}
        {tab === 'look' && (
          <>
            <Text style={page.soft}>Only for looks: the form you’re holding still does its job underneath, and hidden gear too.</Text>
            <Text style={styles.section}>Look like</Text>
            {!canLayer(hero) && <Text style={page.soft}>You can hold one form and look like another, but it takes learning. Finish Bim’s lesson, at the Changing Room.</Text>}
            {canLayer(hero) && <View style={styles.hats}>
              {[hero.loadout.outfit, ...hero.outfits.filter((id) => id !== hero.loadout.outfit)].map((id) => {
                const own = id === hero.loadout.outfit;
                return <Tile key={id} icon={OUTFIT_ICON(id)} name={own ? `${OUTFITS[id].name}, as it is` : OUTFITS[id].name} rim={own ? '#f0a81a' : RIM.shop} on={own} picked={seen.id === id} owned onPress={() => style({ outfit: own ? null : id })} />;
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
            <Toggle label="Weapon" on={look.weapon} onChange={(weapon) => style({ weapon })} />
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
  worn: { ...shade, position: 'absolute', right: 3, bottom: 0, color: '#7dff8a', fontSize: 16, fontWeight: '900' },
  lock: { position: 'absolute', right: 2, bottom: 2 },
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
