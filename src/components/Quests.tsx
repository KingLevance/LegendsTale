/* Quests on the screen: what somebody has to say, the log (with what doesn't add up beside it), and what's to do next. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press as Pressable } from '../ui/Press';
import { ELEMENT_COLOR, OUTFITS, STAFFS } from '../engine/content';
import { LESSON, lessonFor, STARTERS } from '../engine/forms';
import { following, trackedGoal } from '../engine/goal';
import { teller, giver, QUESTS, stepsDone, STORIED, type Gift, type QuestDef, type QuestId, type Step } from '../engine/quests';
import { type PetKind, PETS, snackWords } from '../engine/pets';
import type { Action, Hero, OutfitId } from '../engine/types';
import { Icon } from '../ui/Icon';
import { gearRarity } from '../engine/rarity';
import { formArt, weaponArt } from '../ui/icons';
import { Art, Button, Enter, page, Plate, Rule, Scrim, Sheet, Speech } from '../ui/kit';
import { colors, fonts, INK, paper, type } from '../ui/theme';
import { Card } from './Card';
import { outfitDetail } from './Inventory';
import { KnackLine } from './KnackLine';

export const nameOf = teller;

/** What comes with a step: the weapon, the clothes, the gold. */
export function Gifts({ gives, had }: { gives: Gift; had?: boolean }) {
  const staff = gives.staff && STAFFS[gives.staff];
  const outfit = gives.outfit && OUTFITS[gives.outfit];
  return (
    <View style={{ gap: 6 }}>
      {staff && (
        <View style={styles.gift}>
          <Card {...weaponArt(staff)} rarity={gearRarity(staff)} size={58} />
          <View style={{ flex: 1 }}>
            <Text style={styles.giftName}>{staff.name}</Text>
            <Text style={styles.giftText}>{had ? 'You had one already, but now you know its story: ' : 'It’s yours, and you know its story: '}+{Math.round(STORIED * 100)}% attack.</Text>
          </View>
        </View>
      )}
      {outfit && (
        <View style={styles.gift}>
          <Card {...formArt(outfit)} rarity={gearRarity(outfit)} size={58} />
          <View style={{ flex: 1 }}>
            <Text style={styles.giftName}>{outfit.name}</Text>
            <Text style={styles.giftText}>{outfit.good}.</Text>
            <KnackLine of={outfit.id} />
          </View>
        </View>
      )}
      {gives.pet && (
        <View style={styles.gift}>
          <Icon name={`pet_${gives.pet}_baby`} size={104} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.giftName}>{PETS[gives.pet].name}, the {PETS[gives.pet].species}</Text>
            <Text style={styles.giftText}>{PETS[gives.pet].line}</Text>
            <Text style={styles.giftText}>In a fight: {PETS[gives.pet].does[0]}</Text>
          </View>
        </View>
      )}
      {gives.snacks && <Text style={styles.giftText}>And to feed {gives.pet ? PETS[gives.pet].name : 'it'}: {snackWords(gives.snacks)}.</Text>}
      {gives.gold ? <Text style={styles.giftText}>And {gives.gold} gold.</Text> : null}
    </View>
  );
}

/** Somebody telling you something, a line at a time; then what you've got out of it, and what's next. */
export function QuestTalk({ hero, quest, step, offer, onDone, onClose }: { hero: Hero; quest: QuestDef; step: Step & { kind: 'talk' | 'meet' }; offer: boolean; onDone: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const who = step.kind === 'meet' ? PETS[step.pet].species : nameOf(step.who);
  const color = ELEMENT_COLOR[giver(quest)];
  if (i < step.lines.length)
    return <Speech who={who} color={color} text={step.lines[i]} more={`Tap to go on · ${i + 1} of ${step.lines.length}`} onPress={() => setI(i + 1)} />;
  const n = stepsDone(hero, quest.id);
  const next = quest.steps[n + 1];
  return (
    <Handed over={next ? (offer ? 'A FAVOUR' : 'WHAT’S NEXT') : step.kind === 'meet' ? 'A NEW FRIEND' : 'DONE'} title={quest.name}>
      {step.gives && <Gifts gives={step.gives} had={!!step.gives.staff && hero.staffs.includes(step.gives.staff)} />}
      {next && <Text style={styles.goal}>{next.goal}</Text>}
      <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
        {offer && <Button label="Not just now" size={40} onPress={onClose} />}
        <Button label={offer ? 'I’ll do it' : step.gives ? 'Thank you' : 'Right'} kind="primary" size={40} onPress={onDone} />
      </View>
    </Handed>
  );
}
/** What it comes to, once they've said it: on a sheet of its own. */
const Handed = ({ over, title, wide, children }: { over: string; title?: string; wide?: boolean; children: React.ReactNode }) => (
  <Scrim style={{ alignItems: 'center', justifyContent: 'center' }}>
    <Enter style={{ width: wide ? 580 : 430, maxWidth: '100%' }}>
      <Sheet inner={{ gap: 9 }}>
        <View style={{ alignItems: 'center' }}>
          <Text style={[page.over, { letterSpacing: 2 }]}>{over}</Text>
          {title ? <Text style={[page.title, { fontSize: 23, lineHeight: 28, textAlign: 'center' }]}>{title}</Text> : null}
        </View>
        <Rule />
        {children}
      </Sheet>
    </Enter>
  </Scrim>
);

const SHAPE = '#ff8ae0';

/** Bim's lesson (see engine/forms.ts): what she has to say, and then your first shape, or the trick with two. */
export function LessonTalk({ hero, onPick, onDone, onClose }: { hero: Hero; onPick: (id: OutfitId) => void; onDone: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  // (Held on to: it's over as far as the hero's concerned the moment it's taken in.)
  const [part] = useState(() => lessonFor(hero) ?? 'second');
  const lines = LESSON[part];
  if (i < lines.length)
    return <Speech who={nameOf('bim')} color={SHAPE} text={lines[i]} more={`Tap to go on · ${i + 1} of ${lines.length}`} onPress={() => setI(i + 1)} />;
  if (part === 'first')
    return (
      <Handed over="YOUR FIRST SHAPE" wide>
        <View style={{ flexDirection: 'row', gap: 9 }}>
          {STARTERS.map((id) => {
            const o = OUTFITS[id];
            return (
              <Pressable key={id} onPress={() => onPick(id)} style={styles.shape} accessibilityRole="button" accessibilityLabel={`Take the shape of the ${o.name}`}>
                <Card {...formArt(o)} rarity={gearRarity(o)} size={66} />
                <Text style={[styles.giftName, { textAlign: 'center' }]}>{o.name}</Text>
                <Text style={[styles.giftText, { textAlign: 'center', fontFamily: fonts.heavy }]}>{o.good}</Text>
                <Text style={[page.soft, { textAlign: 'center' }]}>{outfitDetail(o)}</Text>
                <KnackLine of={id} />
              </Pressable>
            );
          })}
        </View>
        <Button label="Not just now" size={36} onPress={onClose} />
      </Handed>
    );
  return (
    <Handed over="LEARNED" title="One under another">
      <Text style={styles.goal}>Hold one form for what it does, and wear the look of any other. It’s under Look, in your inventory.</Text>
      <Text style={[styles.giftText, { textAlign: 'center' }]}>Beat things out on contracts to get the patterns of new forms.</Text>
      <Button label="Thank you" kind="primary" size={40} onPress={onDone} />
    </Handed>
  );
}

/** What was last read in the corner (a new screen of the city, and it's still been read). */
let read: string | null = null;
/** How long something new stays open by itself, for whoever keeps it folded away. */
const STAYS = 7000;
/** Under your name in Magacia: the quest being followed, on one card as wide as the plate it's under. Press it and it's
    folded up to its name, and again and it's open; there's nothing beside it. Folded, it opens by itself for a moment when
    there's something new to do. If you could be following something else, that's in the corner of it. Under that, your pet,
    when it's by you: a slip like the folded one. (There's the jump button to keep clear of, when the card's a tall one.) */
export function Tracker({ hero, dispatch, pet }: { hero: Hero; dispatch: (a: Action) => void; pet?: { kind: PetKind; name: string; says: string; onPress: () => void } | null }) {
  const g = trackedGoal(hero);
  const now = g ? `${g.title}: ${g.goal}` : null;
  const [seen, setSeen] = useState(read ?? now);
  const [tall, setTall] = useState(false);
  const fresh = !!now && now !== seen;
  useEffect(() => {
    if (!fresh) {
      read = now;
      return;
    }
    const t = setTimeout(() => {
      read = now;
      setSeen(now);
    }, STAYS);
    return () => clearTimeout(t);
  }, [fresh, now]);
  const open = !hero.unnoted || fresh;
  const { ids, at } = following(hero);
  return (
    <View pointerEvents="box-none" style={styles.corner}>
      {g && (
        <Pressable
          onPress={() => {
            // (Folded, it's folded, however new it is.)
            if (open) setSeen(now);
            if (!(open && hero.unnoted)) dispatch({ type: 'note' });
          }}
          onLayout={(e) => setTall(e.nativeEvent.layout.height > 62)}
          hitSlop={{ top: 6, right: 10, bottom: 2, left: 8 }}
          style={open && styles.slipOpen}
          accessibilityRole="button"
          accessibilityLabel={open ? `${now}. Hide quest` : `Show quest: ${g.title}`}
        >
          <Plate inner={styles.slip}>
            <View style={styles.slipTop}>
              <Text style={[styles.trackName, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {g.title}
              </Text>
              <Art of="next" w={10} h={8} style={open && { transform: [{ rotate: '180deg' }] }} />
              {open && ids.length > (at < 0 ? 0 : 1) && (
                <Pressable onPress={() => dispatch({ type: 'track', id: ids[(at + 1) % ids.length] })} hitSlop={{ top: 10, right: 12, bottom: 12, left: 14 }} style={styles.trackNext} accessibilityRole="button" accessibilityLabel={at < 0 ? 'Next quest' : `Next quest: following ${at + 1} of ${ids.length}`}>
                  <Text style={styles.trackCount}>
                    {at < 0 ? 'Next' : `${at + 1} of ${ids.length}`}
                  </Text>
                  <Art of="next" w={9} h={7} style={{ transform: [{ rotate: '-90deg' }] }} />
                </Pressable>
              )}
            </View>
            {open && (
              <Text style={styles.trackGoal} numberOfLines={g.board ? 2 : 3} adjustsFontSizeToFit minimumFontScale={0.8}>
                {g.goal}
              </Text>
            )}
            {open && g.board && (
              <Text style={styles.trackBoard} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                Contract Board: {g.board}
              </Text>
            )}
          </Plate>
        </Pressable>
      )}
      {pet && (
        <Pressable onPress={pet.onPress} hitSlop={{ top: 2, right: 12, bottom: 6, left: 8 }} style={g && open && tall && { marginLeft: 78 }} accessibilityRole="button" accessibilityLabel={pet.says}>
          <Plate inner={styles.slip}>
            <View style={styles.slipTop}>
              <Icon name="pets" size={18} />
              <Text style={styles.trackName} numberOfLines={1}>
                {pet.name}
              </Text>
            </View>
          </Plate>
        </Pressable>
      )}
    </View>
  );
}

/** On the pay slip: what the win was for. */
export function QuestNews({ moved }: { moved: { id: QuestId; step: number }[] }) {
  return (
    <>
      {moved.map(({ id, step }) => {
        const q = QUESTS[id];
        const gives = q.steps[step].gives;
        return (
          <View key={id} style={[page.card, { gap: 5 }]}>
            <Text style={page.over}>{q.name.toUpperCase()}</Text>
            {gives && <Gifts gives={gives} />}
            <Text style={[styles.goal, { textAlign: 'left' }]}>{q.steps[step + 1]?.goal ?? 'That’s the end of it.'}</Text>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  goal: { ...type.body, fontSize: 14.5, lineHeight: 19, color: paper.text, textAlign: 'center' },
  shape: { flex: 1, alignItems: 'center', gap: 2, backgroundColor: paper.card, borderColor: INK, borderWidth: 2, borderBottomWidth: 4, borderRadius: 13, padding: 8 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  giftName: { ...type.name, fontSize: 17, lineHeight: 21, color: paper.head },
  giftText: { ...type.body, color: paper.text },
  corner: { marginTop: 4, marginLeft: 6, width: 240, gap: 4, alignItems: 'flex-start' },
  // A small plate of the same enamel as the one it's under.
  slip: { paddingHorizontal: 9, paddingVertical: 3 },
  slipOpen: { alignSelf: 'stretch' },
  slipTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trackNext: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  trackCount: { ...type.small, fontFamily: fonts.heavy, fontSize: 11, lineHeight: 14, color: colors.muted },
  trackName: { ...type.name, fontSize: 13.5, lineHeight: 17, color: colors.text },
  trackBoard: { ...type.small, fontFamily: fonts.heavy, color: colors.trim, lineHeight: 14.5 },
  trackGoal: { ...type.small, fontSize: 12, lineHeight: 15, color: colors.text },
});
