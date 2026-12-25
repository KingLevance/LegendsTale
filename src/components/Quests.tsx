/* Quests on the screen: what somebody has to say, the log (with what doesn't add up beside it), and what's to do next. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press as Pressable } from '../ui/Press';
import { CONTRACT_BY_ID, ELEMENT_COLOR, OUTFITS, RANKS, STAFFS } from '../engine/content';
import { contractLock, rankOf } from '../engine/game';
import { LESSON, lessonFor, lessonGoal, STARTERS } from '../engine/forms';
import { trackedGoal } from '../engine/goal';
import { giver, nextStep, QUEST_LIST, questDone, QUESTS, stepsDone, STORIED, underWay, type Gift, type QuestDef, type QuestId, type Step } from '../engine/quests';
import { MAGIC } from '../engine/schools';
import { storyGoal, storySoFar } from '../engine/story';
import type { Action, ContractDef, Element, Hero, OutfitId } from '../engine/types';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON, WEAPON_ICON } from '../ui/icons';
import { colors, radius, spacing } from '../ui/theme';
import { FoeMarks } from './Elements';
import { outfitDetail } from './Inventory';

const NAME: Record<string, string> = { orla: 'Orla', bim: 'Shaper Bim', venn: 'Grandmaster Venn' };
export const nameOf = (who: string) => NAME[who] ?? MAGIC[who as Element].teacher;

/** What comes with a step: the weapon, the clothes, the gold. */
export function Gifts({ gives, had }: { gives: Gift; had?: boolean }) {
  const staff = gives.staff && STAFFS[gives.staff];
  const outfit = gives.outfit && OUTFITS[gives.outfit];
  return (
    <View style={{ gap: 6 }}>
      {staff && (
        <View style={styles.gift}>
          <Icon name={WEAPON_ICON[staff.kind]} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.giftName}>{staff.name}</Text>
            <Text style={styles.giftText}>{had ? 'You had one already, but now you know its story: ' : 'It’s yours, and you know its story: '}+{Math.round(STORIED * 100)}% power.</Text>
          </View>
        </View>
      )}
      {outfit && (
        <View style={styles.gift}>
          <Icon name={OUTFIT_ICON(outfit.id)} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.giftName}>{outfit.name}</Text>
            <Text style={styles.giftText}>{outfit.good}.</Text>
          </View>
        </View>
      )}
      {gives.gold ? <Text style={styles.giftText}>And {gives.gold} gold.</Text> : null}
    </View>
  );
}

/** Somebody telling you something, a line at a time; then what you've got out of it, and what's next. */
export function QuestTalk({ hero, quest, step, offer, onDone, onClose }: { hero: Hero; quest: QuestDef; step: Step & { kind: 'talk' }; offer: boolean; onDone: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const who = nameOf(step.who);
  const color = ELEMENT_COLOR[giver(quest)];
  if (i < step.lines.length)
    return (
      <Pressable onPress={() => setI(i + 1)} style={[styles.scrim, styles.low]} accessibilityRole="button" accessibilityLabel={`${who}: ${step.lines[i]} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.talk, { borderColor: color }]}>
          <Text style={[styles.who, { color }]}>{who}</Text>
          <Text style={styles.said}>{step.lines[i]}</Text>
          <Text style={styles.more}>
            Tap to go on · {i + 1} of {step.lines.length}
          </Text>
        </View>
      </Pressable>
    );
  const n = stepsDone(hero, quest.id);
  const next = quest.steps[n + 1];
  return (
    <View style={[styles.scrim, styles.mid]} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.paper}>
        <Text style={styles.over}>{next ? (offer ? 'A FAVOUR' : 'WHAT’S NEXT') : 'DONE'}</Text>
        <Text style={styles.title}>{quest.name}</Text>
        {step.gives && <Gifts gives={step.gives} had={!!step.gives.staff && hero.staffs.includes(step.gives.staff)} />}
        {next && <Text style={styles.goal}>{next.goal}</Text>}
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
          {offer && (
            <Pressable onPress={onClose} style={[styles.btn, styles.plain]} accessibilityRole="button">
              <Text style={styles.btnText}>Not just now</Text>
            </Pressable>
          )}
          <Pressable onPress={onDone} style={styles.btn} accessibilityRole="button">
            <Text style={styles.btnText}>{offer ? 'I’ll do it' : step.gives ? 'Thank you' : 'Right'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const SHAPE = '#ff8ae0';

/** Bim's lesson (see engine/forms.ts): what he has to say, and then your first shape, or the trick with two. */
export function LessonTalk({ hero, onPick, onDone, onClose }: { hero: Hero; onPick: (id: OutfitId) => void; onDone: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  // (Held on to: it's over as far as the hero's concerned the moment it's taken in.)
  const [part] = useState(() => lessonFor(hero) ?? 'second');
  const lines = LESSON[part];
  if (i < lines.length)
    return (
      <Pressable onPress={() => setI(i + 1)} style={[styles.scrim, styles.low]} accessibilityRole="button" accessibilityLabel={`${NAME.bim}: ${lines[i]} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.talk, { borderColor: SHAPE }]}>
          <Text style={[styles.who, { color: SHAPE }]}>{NAME.bim}</Text>
          <Text style={styles.said}>{lines[i]}</Text>
          <Text style={styles.more}>
            Tap to go on · {i + 1} of {lines.length}
          </Text>
        </View>
      </Pressable>
    );
  if (part === 'first')
    return (
      <View style={[styles.scrim, styles.mid]} {...{ dataSet: { panel: '1' } }}>
        <View style={[styles.paper, { width: 560 }]}>
          <Text style={styles.over}>YOUR FIRST SHAPE</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {STARTERS.map((id) => {
              const o = OUTFITS[id];
              return (
                <Pressable key={id} onPress={() => onPick(id)} style={styles.shape} accessibilityRole="button" accessibilityLabel={`Take the shape of the ${o.name}`}>
                  <Icon name={OUTFIT_ICON(id)} size={62} />
                  <Text style={[styles.giftName, { textAlign: 'center' }]}>{o.name}</Text>
                  <Text style={[styles.giftText, { textAlign: 'center', fontWeight: '800' }]}>{o.good}</Text>
                  <Text style={[styles.giftText, { textAlign: 'center' }]}>{outfitDetail(o)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={onClose} style={[styles.btn, styles.plain, { alignSelf: 'center' }]} accessibilityRole="button">
            <Text style={styles.btnText}>Not just now</Text>
          </Pressable>
        </View>
      </View>
    );
  return (
    <View style={[styles.scrim, styles.mid]} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.paper}>
        <Text style={styles.over}>LEARNED</Text>
        <Text style={styles.title}>One under another</Text>
        <Text style={styles.goal}>Hold one form for what it does, and wear the look of any other. It’s under Look, in your inventory.</Text>
        <Text style={styles.giftText}>Beat things out on contracts to get the patterns of new forms.</Text>
        <Pressable onPress={onDone} style={[styles.btn, { alignSelf: 'center' }]} accessibilityRole="button">
          <Text style={styles.btnText}>Thank you</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The arrow and the note on the screen are for this one, from now on. */
function FollowButton({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.btn, styles.plain]} accessibilityRole="button" accessibilityLabel={`Follow ${name}`}>
      <Text style={styles.btnText}>Follow</Text>
    </Pressable>
  );
}

/** What sort of a fight it is, where, and what it pays. */
function workOf(hero: Hero, c: ContractDef): string {
  const lock = contractLock(hero, c);
  const kind = c.hunt ? 'On your own, against whatever’s there' : c.kind === 'front' ? 'With an army' : 'With a small warband';
  return `${c.name} ${'★'.repeat(c.tier)} · ${kind} · ${c.pay}g · ${c.renown} renown${lock ? ` · ${lock}` : ''}`;
}

/** The story, and what it wants of you now. */
export function MainQuest({ hero, dispatch, onAccept }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: (c: ContractDef) => void }) {
  const main = storyGoal(hero);
  const lesson = lessonGoal(hero);
  return (
    <>
      {lesson && (
        <View style={[styles.card, { borderColor: SHAPE }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.dot, { backgroundColor: SHAPE }]} />
            <Text style={[styles.name, { flex: 1 }]}>{lesson.title}</Text>
          </View>
          <Text style={styles.now}>◆ {lesson.goal}</Text>
        </View>
      )}
      <View style={[styles.card, { gap: 6 }]}>
        <Text style={styles.name}>The story so far</Text>
        {storySoFar(hero).map((line) => (
          <Text key={line} style={styles.about}>{line}</Text>
        ))}
      </View>
      {main ? (
        <View style={[styles.card, { borderColor: '#b79cff' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.dot, { backgroundColor: '#b79cff' }]} />
            <Text style={[styles.name, { flex: 1 }]}>{main.title}</Text>
            {trackedGoal(hero)?.side && <FollowButton name={main.title} onPress={() => dispatch({ type: 'track', id: 'story' })} />}
            {main.contract && onAccept && !contractLock(hero, CONTRACT_BY_ID[main.contract]) && (
              <Pressable onPress={() => onAccept(CONTRACT_BY_ID[main.contract!])} style={styles.btn} accessibilityRole="button" accessibilityLabel={`Set out for ${CONTRACT_BY_ID[main.contract].name}`}>
                <Text style={styles.btnText}>Set out</Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.now}>◆ {main.goal}</Text>
        </View>
      ) : (
        <Text style={styles.small}>You’ve seen the story through to the end. Its last fights are still up on the Guild Board, if you’d like another go at them.</Text>
      )}
    </>
  );
}

/** The side quests: what each is about, what's next on it and what it's worth; and who else has something to ask. */
export function SideQuests({ hero, dispatch, onAccept }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: (c: ContractDef) => void }) {
  const active = underWay(hero);
  const followed = trackedGoal(hero)?.side ? active[0].id : null;
  const rank = rankOf(hero.renown);
  const open = QUEST_LIST.filter((q) => stepsDone(hero, q.id) === 0 && (!q.after || questDone(hero, q.after))).sort((a, b) => a.rank - b.rank);
  const done = QUEST_LIST.filter((q) => questDone(hero, q.id));
  return (
    <>
      {active.map((q) => {
        const n = stepsDone(hero, q.id);
        const step = nextStep(hero, q.id)!;
        return (
          <View key={q.id} style={[styles.card, { borderColor: followed === q.id ? colors.trim : colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[styles.dot, { backgroundColor: ELEMENT_COLOR[giver(q)] }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{q.name}</Text>
                <Text style={styles.small}>For {MAGIC[giver(q)].teacher}{followed === q.id ? ' · Following' : ''}</Text>
              </View>
              {followed !== q.id && !lessonGoal(hero) && <FollowButton name={q.name} onPress={() => dispatch({ type: 'track', id: q.id })} />}
              {step.kind !== 'talk' && onAccept && !contractLock(hero, CONTRACT_BY_ID[step.contract]) && (
                <Pressable onPress={() => onAccept(CONTRACT_BY_ID[step.contract])} style={styles.btn} accessibilityRole="button" accessibilityLabel={`Set out for ${CONTRACT_BY_ID[step.contract].name}`}>
                  <Text style={styles.btnText}>Set out</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.about}>{q.about}</Text>
            <Text style={styles.now}>◆ {step.goal}</Text>
            {step.kind !== 'talk' && <Text style={styles.small}>{workOf(hero, CONTRACT_BY_ID[step.contract])}</Text>}
            {step.kind !== 'talk' && <FoeMarks c={CONTRACT_BY_ID[step.contract]} />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name={WEAPON_ICON[STAFFS[q.staff].kind]} size={26} />
              <Text style={[styles.small, { flex: 1 }]}>
                At the end of it: <Text style={{ color: colors.trim, fontWeight: '900' }}>{STAFFS[q.staff].name}</Text>, which nobody sells
              </Text>
            </View>
            {q.steps.slice(1, n).map((s) => (
              <Text key={s.goal} style={styles.past}>
                ✓ {s.goal}
              </Text>
            ))}
          </View>
        );
      })}
      {!active.length && <Text style={styles.small}>You haven’t got a side quest on just now. The weapons nobody sells all belong to somebody, and it’s usually one of the eight teachers who knows about it.</Text>}
      {open.map((q) => (
        <Text key={q.id} style={[styles.small, { paddingHorizontal: spacing.md }]}>
          {rank >= q.rank ? (
            <>
              <Text style={{ color: '#7fd4ff', fontWeight: '900' }}>! </Text>
              {MAGIC[giver(q)].teacher} has something to ask you, at {MAGIC[giver(q)].hall.replace(/^The/, 'the')}.
            </>
          ) : (
            <>
              {MAGIC[giver(q)].teacher} might have something for a mage of the rank of {RANKS[q.rank].name}.
            </>
          )}
        </Text>
      ))}
      {done.map((q) => (
        <Text key={q.id} style={[styles.past, { paddingHorizontal: spacing.md }]}>
          ✓ {q.name} · {STAFFS[q.staff].name}
        </Text>
      ))}
    </>
  );
}

/** The one being followed, on the screen in Magacia: what to do next. (Never more than four lines of it: the jump button's
    right below. It's wider than the panel it hangs from, without pushing what's beside that along.) */
export function Tracker({ hero, onPress }: { hero: Hero; onPress: () => void }) {
  const g = trackedGoal(hero);
  if (!g) return null;
  return (
    <View pointerEvents="box-none" style={styles.trackRoom}>
      <Pressable onPress={onPress} style={[styles.tracker, { borderLeftColor: g.color }]} accessibilityRole="button" accessibilityLabel={`${g.title}: ${g.goal}`}>
        <Text style={styles.trackName} numberOfLines={1}>
          {g.title}
        </Text>
        <Text style={styles.trackGoal} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
          {g.goal}
        </Text>
        {g.board && (
          <Text style={styles.trackBoard} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            Guild Board, {g.side ? 'Side quests' : 'Main quest'}: {g.board}
          </Text>
        )}
      </Pressable>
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
          <View key={id} style={[styles.paper, { width: 262, paddingVertical: 8, gap: 5 }]}>
            <Text style={styles.over}>{q.name.toUpperCase()}</Text>
            {gives && <Gifts gives={gives} />}
            <Text style={[styles.goal, { textAlign: 'left' }]}>{q.steps[step + 1]?.goal ?? 'That’s the end of it.'}</Text>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center' },
  low: { justifyContent: 'flex-end', paddingBottom: 26, paddingHorizontal: 16, backgroundColor: 'rgba(8,6,24,0.28)' },
  mid: { justifyContent: 'center', padding: 16, backgroundColor: 'rgba(8,6,24,0.6)' },
  talk: { width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderWidth: 2, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, gap: 4 },
  who: { fontSize: 13, fontWeight: '900', letterSpacing: 0.6 },
  said: { color: colors.text, fontSize: 16, fontWeight: '600', lineHeight: 22 },
  more: { color: colors.muted, fontSize: 11.5, textAlign: 'right' },
  paper: { width: 400, maxWidth: '100%', backgroundColor: '#efe3c4', borderColor: '#a8842f', borderWidth: 2, borderRadius: radius.md, padding: spacing.lg, gap: 10 },
  over: { color: '#8a6a1f', fontSize: 10, fontWeight: '900', letterSpacing: 1.8 },
  title: { color: '#5a2f86', fontSize: 20, fontWeight: '900' },
  goal: { color: '#4d3f24', fontSize: 14, fontWeight: '700', lineHeight: 19 },
  shape: { flex: 1, alignItems: 'center', gap: 3, backgroundColor: '#fbf3dc', borderColor: '#a8842f', borderWidth: 1.5, borderRadius: radius.md, padding: 8 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  giftName: { color: '#5a2f86', fontSize: 16, fontWeight: '900' },
  giftText: { color: '#4d3f24', fontSize: 12.5, fontWeight: '600', lineHeight: 17 },
  btn: { backgroundColor: '#9a7420', borderRadius: radius.sm, paddingVertical: 8, paddingHorizontal: 16, alignItems: 'center' },
  plain: { backgroundColor: colors.border },
  btnText: { color: '#fffaf0', fontWeight: '900', fontSize: 13 },
  card: { backgroundColor: colors.surfaceAlt, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 9, gap: 4 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  name: { color: colors.text, fontSize: 15, fontWeight: '900' },
  now: { color: '#ffe9b0', fontSize: 13.5, fontWeight: '700', lineHeight: 18 },
  about: { color: colors.text, fontSize: 13, fontWeight: '500', lineHeight: 18 },
  past: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  small: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
  trackRoom: { width: 300, marginRight: -80, alignItems: 'flex-start' },
  tracker: { marginTop: 5, maxWidth: 300, backgroundColor: 'rgba(24,20,56,0.78)', borderLeftWidth: 4, borderRadius: radius.sm, paddingVertical: 5, paddingHorizontal: 9 },
  trackName: { color: colors.trim, fontSize: 11.5, fontWeight: '900' },
  trackBoard: { color: '#ffd24a', fontSize: 11.5, fontWeight: '800', marginTop: 1 },
  trackGoal: { color: colors.text, fontSize: 12, fontWeight: '600', lineHeight: 16 },
});
