/* The wardrobe: everything about your mage in one place, while they stand facing you on the left of the screen. Pick a
   weapon, a robe and your three spells (while gear is free, anything in the shops can be put straight on), and choose
   how you look: an outfit, a hat to go with it, your skin, cape and weapon shown or hidden, and dyes for the robe, hat and cape. */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BARE_FACED, DYES, ELEMENT_COLOR, FREE_GEAR, HATS, OUTFITS, ROBES, SKIN_TONES, SPELLS, STAFFS } from '../engine/content';
import { appearanceOf, battleStats, resonanceNote, resonanceOf } from '../engine/game';
import type { Action, Appearance, GameState, SpellId, WeaponKind } from '../engine/types';
import { Icon } from '../ui/Icon';
import { SPELL_ICON, WEAPON_ICON } from '../ui/icons';
import { colors, radius, spacing } from '../ui/theme';

type Tab = 'weapon' | 'robe' | 'spells' | 'look';
const TABS: { id: Tab; label: string }[] = [
  { id: 'weapon', label: 'Weapon' },
  { id: 'robe', label: 'Robe' },
  { id: 'spells', label: 'Spells' },
  { id: 'look', label: 'Look' },
];
const KIND_NAME: Record<WeaponKind, string> = { staff: 'Staff', grimoire: 'Grimoire', sword: 'Sword', chains: 'Chains', scythe: 'Scythe', gauntlets: 'Gauntlets', bow: 'Bow', spear: 'Spear', daggers: 'Daggers', hammer: 'Hammer', fans: 'War fans', talismans: 'Seals', cannon: 'Cannon', drum: 'Drum', mirror: 'Mirror', strings: 'Strings' };

function Item({ icon, swatch, name, detail, active, onPress, children }: { icon?: string; swatch?: string; name: string; detail: string; active: boolean; onPress?: () => void; children?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[styles.item, active && styles.itemOn]} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: active }}>
      {swatch ? <View style={[styles.swatchIcon, { backgroundColor: swatch }]} /> : <Icon name={icon} size={32} />}
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{name}</Text>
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

export function Wardrobe({ state, dispatch, onClose }: { state: GameState; dispatch: (a: Action) => void; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('weapon');
  const { hero } = state;
  const { loadout } = hero;
  const look = appearanceOf(hero);
  const power = battleStats(hero).power;
  const element = STAFFS[loadout.staff].element;
  // While gear is free everything is on offer (and is taken as it's put on); otherwise only what you own.
  const has = (owned: string[], id: string) => FREE_GEAR || owned.includes(id);
  const style = (a: Partial<Appearance>) => dispatch({ type: 'setAppearance', appearance: a });
  const carry = (id: SpellId) => {
    // (Taking one you don't own yet, while gear is free, buys it, which puts it on the wheel.)
    if (!hero.spells.includes(id)) dispatch({ type: 'buySpell', id });
    else dispatch({ type: 'toggleSpell', id });
  };

  return (
    // `data-panel` tells the web mouse controls that clicks in here aren't for the world.
    <View
      style={[styles.panel, { width: Math.min(440, width * 0.5), top: insets.top + 10, bottom: insets.bottom + 10, right: insets.right + 12 }]}
      {...{ dataSet: { panel: '1' } }}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>🧙 Wardrobe</Text>
          <Text style={styles.muted}>Drag the world to turn {hero.name} around.</Text>
        </View>
        <Pressable onPress={onClose} style={styles.done} accessibilityRole="button" accessibilityLabel="Done">
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Chip key={t.id} label={t.label} on={tab === t.id} onPress={() => setTab(t.id)} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {(tab === 'weapon' || tab === 'spells') && <Text style={[styles.muted, resonanceOf(hero) > 0 && { color: ELEMENT_COLOR[element], fontWeight: '800' }]}>{resonanceNote(hero)}</Text>}
        {tab === 'weapon' &&
          Object.values(STAFFS)
            .filter((w) => has(hero.staffs, w.id))
            .map((w) => (
              <Item
                key={w.id}
                icon={WEAPON_ICON[w.kind]}
                name={w.name}
                detail={`${KIND_NAME[w.kind]} · power ${w.power} · ${w.kind === 'sword' ? 'melee, runs on mana' : w.element}`}
                active={loadout.staff === w.id}
                onPress={() => dispatch(hero.staffs.includes(w.id) ? { type: 'equipStaff', id: w.id } : { type: 'buyStaff', id: w.id })}
              />
            ))}
        {tab === 'robe' &&
          Object.values(ROBES)
            .filter((r) => has(hero.robes, r.id))
            .map((r) => (
              <Item
                key={r.id}
                swatch={r.color}
                name={r.name}
                detail={`+${r.hp} health · +${r.mana} mana · blocks ${r.ward}`}
                active={loadout.robe === r.id}
                onPress={() => dispatch(hero.robes.includes(r.id) ? { type: 'equipRobe', id: r.id } : { type: 'buyRobe', id: r.id })}
              />
            ))}
        {tab === 'spells' && (
          <>
            <Text style={styles.muted}>Carry as many spells as you like. Three are on your buttons at a time: swipe round them (or press Z / C) to turn up the rest.</Text>
            {Object.values(SPELLS)
              .filter((s) => has(hero.spells, s.id) && !s.archived)
              .map((s) => {
                const slot = loadout.spells.indexOf(s.id);
                const amount = Math.round(s.potency * power);
                return (
                  <Item key={s.id} icon={SPELL_ICON(s.id)} name={s.name} detail={`${s.element === element ? '✦ ' : ''}${s.element} · ${s.kind === 'heal' ? `heals ${amount}` : s.id === 'latticeward' ? `each plate takes ${amount}` : s.kind === 'ward' ? `absorbs ${amount}` : s.id === 'rampart' ? `seven stones, ${Math.round(amount * 0.8)} each` : s.kind === 'raise' ? `${Math.round(amount * 5)} health, ${Math.round(amount * 0.3)} a blow` : `${amount} damage`} · ${s.mana} mana · ${s.cooldown}s`} active={slot >= 0}>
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
            <Text style={styles.muted}>Only for looks: hidden gear still does its job.</Text>
            <Text style={styles.section}>Skin</Text>
            <View style={styles.dyes}>
              {SKIN_TONES.map((s) => {
                const on = (look.skin ?? null) === (s.own ? null : s.color);
                return <Pressable key={s.color} onPress={() => style({ skin: s.own ? null : s.color })} style={[styles.dye, { backgroundColor: s.color }, on && styles.dyeOn]} accessibilityRole="button" accessibilityLabel={`Skin: ${s.name}`} accessibilityState={{ selected: on }} />;
              })}
            </View>
            {!BARE_FACED.includes(look.outfit) && <Text style={styles.muted}>This outfit covers you up: your skin shows on the ones with a bare face.</Text>}
            <Text style={styles.section}>Hat</Text>
            <View style={styles.hats}>
              <Pick label="None" on={!look.hat} onPress={() => style({ hat: false })} />
              {Object.values(HATS)
                .filter((h) => h.id === 'own' || OUTFITS[look.outfit].hats)
                .map((h) => (
                  <Pick key={h.id} label={h.name} on={look.hat && (h.id === 'own' ? !OUTFITS[look.outfit].hats || look.headwear === 'own' : look.headwear === h.id)} onPress={() => style({ hat: true, headwear: h.id })} />
                ))}
            </View>
            {!OUTFITS[look.outfit].hats && <Text style={styles.muted}>This outfit’s headgear is part of it: other hats go on the outfits with a bare head underneath.</Text>}
            <Text style={styles.section}>Outfit</Text>
            {Object.values(OUTFITS).map((o) => (
              <Item key={o.id} icon={o.icon} name={o.name} detail={o.dyes === 'all' ? o.description : `${o.description} ${o.dyes === 'cape' ? '(Only its cape takes dye.)' : '(Can’t be dyed.)'}`} active={look.outfit === o.id} onPress={() => style({ outfit: o.id })} />
            ))}
            <Text style={styles.section}>Show</Text>
            <Toggle label="Cape" on={look.cape} onChange={(cape) => style({ cape })} />
            <Toggle label="Weapon" on={look.weapon} onChange={(weapon) => style({ weapon })} />
            <Text style={styles.section}>Robe colour</Text>
            <Dyes value={look.robeColor} own={ROBES[loadout.robe].color} ownLabel="Robe’s own" onPick={(robeColor) => style({ robeColor })} />
            <Text style={styles.section}>Hat colour</Text>
            <Dyes value={look.hatColor} own={look.robeColor ?? ROBES[loadout.robe].color} ownLabel="Match robe" onPick={(hatColor) => style({ hatColor })} />
            <Text style={styles.section}>Cape colour</Text>
            <Dyes value={look.capeColor} own={look.robeColor ?? ROBES[loadout.robe].color} ownLabel="Match robe" onPick={(capeColor) => style({ capeColor })} />
          </>
        )}
      </ScrollView>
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
  swatchIcon: { width: 22, height: 22, borderRadius: 11, marginHorizontal: 3, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  name: { color: colors.text, fontWeight: '800', fontSize: 13.5 },
  detail: { color: colors.accent, fontSize: 11 },
  check: { color: colors.trim, fontSize: 18, fontWeight: '900', paddingHorizontal: 4 },
  chip: { flex: 1, alignItems: 'center', backgroundColor: colors.border, borderRadius: radius.sm, paddingVertical: 7, paddingHorizontal: 10 },
  chipOn: { backgroundColor: colors.trim },
  pick: { backgroundColor: colors.border, borderRadius: radius.sm, paddingVertical: 7, paddingHorizontal: 11 },
  hats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chipText: { color: colors.text, fontWeight: '800', fontSize: 12 },
  chipTextOn: { color: '#2a1d05' },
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
