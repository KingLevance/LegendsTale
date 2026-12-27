/* Quests on the screen: what somebody has to say, the log (with what doesn't add up beside it), and what's to do next. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press as Pressable } from '../ui/Press';
import { CONTRACT_BY_ID, ELEMENT_COLOR, OUTFITS, RANKS, STAFFS } from '../engine/content';
import { contractLock, rankOf } from '../engine/game';
import { LESSON, lessonFor, lessonGoal, STARTERS } from '../engine/forms';
import { following, trackedGoal } from '../engine/goal';
import { asker, giver, held, nextStep, QUEST_LIST, questDone, QUESTS, stepsDone, STORIED, underWay, type Gift, type QuestDef, type QuestId, type Step } from '../engine/quests';
import { dockGoal } from '../engine/fishing';
import { PET_ELEMENT, type PetKind, PETS, snackWords } from '../engine/pets';
import { tuckGoal } from '../engine/petroom';
import { MAGIC } from '../engine/schools';
import { storyGoal, storySoFar } from '../engine/story';
import type { Action, ContractDef, Element, Hero, OutfitId } from '../engine/types';
import { Icon } from '../ui/Icon';
import { OUTFIT_ICON, weaponIcon } from '../ui/icons';
import { Art, Button, Enter, page, Rule, Scrim, Sheet, Speech } from '../ui/kit';
import { fonts, INK, paper, radius, spacing, type } from '../ui/theme';
import { FoeMarks } from './Elements';
import { outfitDetail } from './Inventory';

const NAME: Record<string, string> = { orla: 'Orla', bim: 'Shaper Bim', venn: 'Grandmaster Venn', hob: 'Hob Merriweather' };
export const nameOf = (who: string) => NAME[who] ?? MAGIC[who as Element].teacher;

/** What comes with a step: the weapon, the clothes, the gold. */
export function Gifts({ gives, had }: { gives: Gift; had?: boolean }) {
  const staff = gives.staff && STAFFS[gives.staff];
  const outfit = gives.outfit && OUTFITS[gives.outfit];
  return (
    <View style={{ gap: 6 }}>
      {staff && (
        <View style={styles.gift}>
          <Icon name={weaponIcon(staff)} size={44} />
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

/** Bim's lesson (see engine/forms.ts): what he has to say, and then your first shape, or the trick with two. */
export function LessonTalk({ hero, onPick, onDone, onClose }: { hero: Hero; onPick: (id: OutfitId) => void; onDone: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  // (Held on to: it's over as far as the hero's concerned the moment it's taken in.)
  const [part] = useState(() => lessonFor(hero) ?? 'second');
  const lines = LESSON[part];
  if (i < lines.length)
    return <Speech who={NAME.bim} color={SHAPE} text={lines[i]} more={`Tap to go on · ${i + 1} of ${lines.length}`} onPress={() => setI(i + 1)} />;
  if (part === 'first')
    return (
      <Handed over="YOUR FIRST SHAPE" wide>
        <View style={{ flexDirection: 'row', gap: 9 }}>
          {STARTERS.map((id) => {
            const o = OUTFITS[id];
            return (
              <Pressable key={id} onPress={() => onPick(id)} style={styles.shape} accessibilityRole="button" accessibilityLabel={`Take the shape of the ${o.name}`}>
                <Icon name={OUTFIT_ICON(id)} size={66} />
                <Text style={[styles.giftName, { textAlign: 'center' }]}>{o.name}</Text>
                <Text style={[styles.giftText, { textAlign: 'center', fontFamily: fonts.heavy }]}>{o.good}</Text>
                <Text style={[page.soft, { textAlign: 'center' }]}>{outfitDetail(o)}</Text>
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

/** The arrow and the note on the screen are for this one, from now on. */
const FollowButton = ({ name, onPress }: { name: string; onPress: () => void }) => <Button label="Follow" says={`Follow ${name}`} onPress={onPress} />;
const SetOut = ({ c, onPress }: { c: ContractDef; onPress: () => void }) => <Button label="Set out" says={`Set out for ${c.name}`} kind="primary" onPress={onPress} />;

/** What sort of a fight it is, where, and what it pays. */
function workOf(hero: Hero, c: ContractDef): string {
  const lock = contractLock(hero, c);
  const kind = c.hunt ? 'On your own, against whatever’s there' : c.kind === 'front' ? 'With an army' : 'With a small warband';
  return `${c.name} ${'★'.repeat(c.tier)} · ${kind} · ${c.pay}g · ${c.renown} renown${lock ? ` · ${lock}` : ''}`;
}

/** The story, and what it wants of you now. */
export function MainQuest({ hero, dispatch, onAccept, onJobs }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: (c: ContractDef) => void; onJobs?: () => void }) {
  const main = storyGoal(hero);
  const lesson = lessonGoal(hero) ?? tuckGoal(hero);
  return (
    <>
      {lesson && (
        <View style={[page.card, styles.on, { borderLeftColor: lesson.color }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[page.name, { flex: 1 }]}>{lesson.title}</Text>
          </View>
          <Text style={styles.now}>◆ {lesson.goal}</Text>
        </View>
      )}
      <View style={[page.card, { gap: 5 }]}>
        <Text style={page.name}>The story so far</Text>
        {storySoFar(hero).map((line) => (
          <Text key={line} style={page.body}>{line}</Text>
        ))}
      </View>
      {main ? (
        <View style={[page.card, styles.on, { borderLeftColor: '#b79cff' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[page.name, { flex: 1 }]}>{main.title}</Text>
            {trackedGoal(hero)?.side && <FollowButton name={main.title} onPress={() => dispatch({ type: 'track', id: 'story' })} />}
            {main.job && onJobs && <Button label="Contracts tab" says="Go to the Contracts tab" kind="primary" onPress={onJobs} />}
            {main.contract && onAccept && !contractLock(hero, CONTRACT_BY_ID[main.contract]) && (
              <SetOut c={CONTRACT_BY_ID[main.contract!]} onPress={() => onAccept(CONTRACT_BY_ID[main.contract!])} />
            )}
          </View>
          <Text style={styles.now}>◆ {main.goal}</Text>
        </View>
      ) : (
        <Text style={page.soft}>You’ve seen the story through to the end. Its last fights are still up on the Contract Board, if you’d like another go at them.{hero.stair ? '' : ' So is something new: the King’s Stair, at the top of the Contracts tab.'}</Text>
      )}
    </>
  );
}

/** The side quests: what each is about, what's next on it and what it's worth; and who else has something to ask. */
export function SideQuests({ hero, dispatch, onAccept }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: (c: ContractDef) => void }) {
  const active = underWay(hero);
  const followed = trackedGoal(hero)?.side ? (active[0]?.id ?? null) : null;
  const rank = rankOf(hero.renown);
  const open = QUEST_LIST.filter((q) => stepsDone(hero, q.id) === 0 && (!q.after || questDone(hero, q.after)) && (!q.pet || (rank >= q.rank && !held(hero, q)))).sort((a, b) => a.rank - b.rank);
  const done = QUEST_LIST.filter((q) => questDone(hero, q.id));
  const dock = dockGoal(hero);
  return (
    <>
      {dock && (
        <View style={[page.card, styles.on, { borderLeftColor: dock.color }, trackedGoal(hero)?.who === dock.who && { backgroundColor: paper.cardOn }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[page.name, { flex: 1 }]}>{dock.title}</Text>
            {trackedGoal(hero)?.who !== dock.who && !lessonGoal(hero) && !tuckGoal(hero) && <FollowButton name={dock.title} onPress={() => dispatch({ type: 'track', id: 'dock' })} />}
          </View>
          <Text style={styles.now}>◆ {dock.goal}</Text>
        </View>
      )}
      {active.map((q) => {
        const n = stepsDone(hero, q.id);
        const step = nextStep(hero, q.id)!;
        return (
          <View key={q.id} style={[page.card, styles.on, { borderLeftColor: ELEMENT_COLOR[giver(q)] }, followed === q.id && { backgroundColor: paper.cardOn }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={page.name}>{q.name}</Text>
                <Text style={page.soft}>For {nameOf(asker(q))}{followed === q.id ? ' · Following' : ''}</Text>
              </View>
              {followed !== q.id && !lessonGoal(hero) && !tuckGoal(hero) && <FollowButton name={q.name} onPress={() => dispatch({ type: 'track', id: q.id })} />}
              {'contract' in step && onAccept && !contractLock(hero, CONTRACT_BY_ID[step.contract]) && (
                <SetOut c={CONTRACT_BY_ID[step.contract]} onPress={() => onAccept(CONTRACT_BY_ID[step.contract])} />
              )}
            </View>
            <Text style={page.body}>{q.about}</Text>
            <Text style={styles.now}>◆ {step.goal}</Text>
            {'contract' in step && <Text style={page.soft}>{workOf(hero, CONTRACT_BY_ID[step.contract])}</Text>}
            {'contract' in step && <FoeMarks c={CONTRACT_BY_ID[step.contract]} />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name={q.staff ? weaponIcon(STAFFS[q.staff]) : 'pets'} size={26} />
              <Text style={[page.soft, { flex: 1 }]}>
                At the end of it: <Text style={{ color: paper.head, fontFamily: fonts.heavy }}>{q.staff ? STAFFS[q.staff].name : 'a friend'}</Text>{q.staff ? ', which nobody sells' : ', to come along with you'}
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
      {!active.length && <Text style={page.soft}>You haven’t got a side quest on just now. The weapons nobody sells, and the strange animals, are mostly known about by one of the eight teachers.</Text>}
      {open.map((q) => (
        <Text key={q.id} style={[page.soft, { paddingHorizontal: spacing.md }]}>
          {held(hero, q) ? (
            <>{MAGIC[giver(q)].teacher} might have something for you later on in the story.</>
          ) : rank >= q.rank ? (
            <>
              <Text style={{ color: paper.link, fontFamily: fonts.title, fontSize: 15 }}>! </Text>
              {nameOf(asker(q))} has something to ask you, {q.by ? 'outside' : 'at'} {MAGIC[giver(q)].hall.replace(/^The/, 'the')}.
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
          ✓ {q.name} · {q.staff ? STAFFS[q.staff].name : PETS[q.pet!].name}
        </Text>
      ))}
    </>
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
          style={[styles.slip, open && styles.slipOpen]}
          accessibilityRole="button"
          accessibilityLabel={open ? `${now}. Hide quest` : `Show quest: ${g.title}`}
        >
          <View style={[styles.tag, { backgroundColor: g.color }]} />
          <View style={styles.slipTop}>
            <Text style={[styles.trackName, { flexShrink: 1 }]} numberOfLines={1}>
              {g.title}
            </Text>
            <Art of="next" w={10} h={8} style={open && { transform: [{ rotate: '180deg' }] }} />
            {open && ids.length > 1 && (
              <Pressable onPress={() => dispatch({ type: 'track', id: ids[(at + 1) % ids.length] })} hitSlop={{ top: 10, right: 12, bottom: 12, left: 14 }} style={styles.trackNext} accessibilityRole="button" accessibilityLabel={`Next quest: following ${at + 1} of ${ids.length}`}>
                <Text style={styles.trackCount}>
                  {at + 1} of {ids.length}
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
        </Pressable>
      )}
      {pet && (
        <Pressable onPress={pet.onPress} hitSlop={{ top: 2, right: 12, bottom: 6, left: 8 }} style={[styles.slip, g && open && tall && { marginLeft: 78 }]} accessibilityRole="button" accessibilityLabel={pet.says}>
          <View style={[styles.tag, { backgroundColor: ELEMENT_COLOR[PET_ELEMENT[pet.kind]] }]} />
          <View style={styles.slipTop}>
            <Icon name="pets" size={16} />
            <Text style={styles.trackName} numberOfLines={1}>
              {pet.name}
            </Text>
          </View>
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
  // (Whose it is, down the side of it.)
  on: { borderLeftWidth: 7, gap: 3 },
  now: { ...type.body, fontFamily: fonts.heavy, color: paper.gold, fontSize: 13.5, lineHeight: 18 },
  past: { ...type.small, fontSize: 12, color: paper.good },
  corner: { marginTop: 4, marginLeft: 6, width: 240, gap: 4, alignItems: 'flex-start' },
  // A slip of parchment, pinned under the corner.
  slip: { maxWidth: '100%', backgroundColor: 'rgba(250,238,206,0.94)', borderWidth: 2, borderColor: INK, borderRadius: radius.sm, paddingVertical: 4, paddingLeft: 14, paddingRight: 9 },
  slipOpen: { alignSelf: 'stretch' },
  slipTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trackNext: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  trackCount: { ...type.small, fontFamily: fonts.heavy, fontSize: 11, lineHeight: 14, color: paper.text },
  tag: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 7, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, borderRightWidth: 1.5, borderColor: INK },
  trackName: { ...type.name, fontSize: 13, lineHeight: 16, color: paper.head },
  trackBoard: { ...type.small, fontFamily: fonts.heavy, color: paper.gold, lineHeight: 14.5 },
  trackGoal: { ...type.small, fontSize: 12, lineHeight: 15, color: paper.text },
});
