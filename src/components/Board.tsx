/* The Contract Board, a page to each sort of thing: the story, paid work, side quests, the King's Stair, and whatever you've
   won already and might like another go at. Where there's a list it's down the left, a line to each, and the one that's
   picked is on the right with its button always in sight. The notebook has the first and third of them too. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { jobOf } from '../engine/after';
import { againContracts, clueOn, nextUp, oldHunts, openContracts } from '../engine/board';
import { STAIR, startFrom, upAgain } from '../engine/climb';
import { CONTRACT_BY_ID, EXAM, NATIONS, STAFFS, STAIRS } from '../engine/content';
import { dockGoal } from '../engine/fishing';
import { lessonGoal } from '../engine/forms';
import { contractLock, rankOf } from '../engine/game';
import { trackedGoal } from '../engine/goal';
import { asPosted, atLevel, rungsOf } from '../engine/harder';
import { tuckGoal } from '../engine/petroom';
import { PETS } from '../engine/pets';
import { askedAt, asker, giver, held, nextStep, offersOf, QUEST_LIST, questDone, type QuestDef, readyFor, stepsDone, underWay, whereIs } from '../engine/quests';
import { contractIcon } from '../engine/questcards';
import { gearRarity } from '../engine/rarity';
import { NIGHT_IDS, nightKind, RECORDS } from '../engine/records';
import { perksOf } from '../engine/stairgifts';
import { CHOICE, GATE, gateReady, LANTERN_ID, storyGoal, storyOf, storySoFar, SUNDERING } from '../engine/story';
import type { Action, ContractDef, Hero, StairRun } from '../engine/types';
import { Icon, Signed } from '../ui/Icon';
import { ELEMENT_ICON, weaponArt } from '../ui/icons';
import { Button, page as leaf } from '../ui/kit';
import { Press, Scroll, Shown } from '../ui/Press';
import { fonts, INK, paper, radius, type } from '../ui/theme';
import { Card } from './Card';
import { FoeMarks } from './Elements';
import { nameOf } from './Quests';
import { GiftStrip } from './Stair';

export type Accept = (c: ContractDef, other?: boolean, from?: number, run?: StairRun, level?: number) => void;

// ---------------------------------------------------------------------------------------------------------------------
// A list, and whichever of it's picked.

export type Item = { id: string; icon: string; name: string; sub: string; /** What's over it, if it's the first of its sort. */ head?: string; mark?: 'done' | 'lock' | 'new' | 'on' };
const MARK = { done: ['✓', paper.good], new: ['!', paper.link], on: ['◆', paper.gold], lock: ['', paper.soft] } as const;

export function Split({ items, on, onPick, note, children }: { items: Item[]; on: string; onPick: (id: string) => void; note?: string; children: React.ReactNode }) {
  const [first] = useState(on);
  return (
    <View style={styles.split}>
      <Scroll style={styles.list} contentContainerStyle={styles.listIn}>
        {items.map((it) => (
          <React.Fragment key={it.id}>
            {it.head && <Text style={styles.head}>{it.head}</Text>}
            <Shown on={it.id === first} after={0.6}>
              <Press first={it.id === on} onPress={() => onPick(it.id)} style={[styles.item, it.id === on && styles.itemOn]} accessibilityRole="button" accessibilityLabel={it.sub ? `${it.name}, ${it.sub}` : it.name} accessibilityState={{ selected: it.id === on }}>
                <Icon name={it.icon} size={30} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName} numberOfLines={it.sub ? 1 : 3} adjustsFontSizeToFit minimumFontScale={0.8}>{it.name}</Text>
                  {it.sub ? <Text style={styles.itemSub} numberOfLines={1}>{it.sub}</Text> : null}
                </View>
                {it.mark === 'lock' ? <Icon name="lock" size={16} /> : it.mark ? <Text style={[styles.mark, { color: MARK[it.mark][1] }]}>{MARK[it.mark][0]}</Text> : null}
              </Press>
            </Shown>
          </React.Fragment>
        ))}
        {note ? <Text style={[leaf.soft, { paddingHorizontal: 4, paddingTop: 4 }]}>{note}</Text> : null}
      </Scroll>
      <View style={styles.side}>{children}</View>
    </View>
  );
}
/** What's picked: all about it, and what you can do about it along the bottom, wherever the rest's been scrolled to. */
const About = ({ name, over, id, foot, back, children }: { id: string; name: string; over: string; foot?: React.ReactNode; /** It's a page to itself: the way back. */ back?: () => void; children: React.ReactNode }) => (
  <>
    <Scroll key={id} style={{ flex: 1 }} contentContainerStyle={styles.about}>
      <Text style={styles.name}>{name}</Text>
      <Text style={leaf.link}>{over}</Text>
      {children}
    </Scroll>
    {foot || back ? (
      <View style={styles.foot}>
        {back && <Button label="Back" says="Back to all of them" size={38} back onPress={back} />}
        {back && <View style={{ flex: 1 }} />}
        {foot}
      </View>
    ) : null}
  </>
);

// ---------------------------------------------------------------------------------------------------------------------
// Contracts.

/** Nobody's at war any more. (The armies still turn out for a mage who wants the practice, though.) */
const peaceful = (hero: Hero) => {
  const s = storyOf(hero);
  return (!!s.settled && s.choice === 'overthrow') || (!!s.ending && s.ending !== 'sit');
};
/** What sort of a fight it is. */
function sortOf(hero: Hero, c: ContractDef): string {
  if (NIGHT_IDS.includes(c.id)) return nightKind(c.id, storyOf(hero).choice);
  if (c.id === LANTERN_ID) return 'On your own, at night';
  if (c.hunt) return 'A hunt, on your own';
  if (c.kind !== 'front') return 'A raid, with a small warband';
  return peaceful(hero) ? 'A practice battle. Both armies use blunted swords.' : 'A battle, with an army';
}
const wordsFor = (hero: Hero, c: ContractDef) => {
  const s = storyOf(hero);
  const picked = !s.helped && jobOf(s.choice, s.pick);
  if (picked && c.id === picked.id) return picked.means;
  if (c.id === LANTERN_ID && s.rime) return 'Speaker Rime goes up to Eskerfell once a month, to clean the stone. She says you’re welcome to come and fight her again.';
  if (c.id !== SUNDERING || !s.revealed) return c.description;
  return s.settled ? CHOICE[s.choice!].settled.text : s.caused ? CHOICE[s.choice!].posted : 'This went up this morning, for a war nobody’s started yet. You’ve seen the other copy.';
};
/** What's to be said for it and against it. */
function Particulars({ hero, c, lock }: { hero: Hero; c: ContractDef; lock: string | null }) {
  const clue = clueOn(hero, c);
  return (
    <>
      <Text style={leaf.body}>{wordsFor(hero, c)}</Text>
      <FoeMarks c={c} />
      {clue && !lock && <Text style={[styles.say, { color: clue.todo ? paper.gold : paper.good }]}>{clue.text}</Text>}
      {c.id === GATE && gateReady(hero) && <Text style={styles.say}>Perrin’s waiting for you there.</Text>}
      {!lock && c.level > hero.level + 5 && <Text style={[styles.say, { color: paper.bad }]}>{`You’re level ${hero.level}. Everybody here is level ${c.level}, so this will hurt.`}</Text>}
    </>
  );
}
const payOf = (c: ContractDef) => `${c.pay ? `${c.pay} gold` : 'No pay'} · ${c.xp.toLocaleString('en-US')} XP`;

function Contract({ hero, c: listed, onAccept }: { hero: Hero; c: ContractDef; onAccept: Accept }) {
  const posted = asPosted(hero, listed);
  // (At its own level, or one of the harder ones once it's been won: see harder.ts.)
  const rungs = rungsOf(hero, posted.id);
  const [level, setLevel] = useState<number>();
  const c = atLevel(posted, level);
  const lock = contractLock(hero, c);
  const wins = hero.completed[c.id] ?? 0;
  const best = hero.grades?.[c.id];
  const plain = c.id === RECORDS;
  const who = c.from ?? (c.enemy ? `${NATIONS[c.employer].name} vs ${NATIONS[c.enemy].name}` : `For the ${NATIONS[c.employer].name}`);
  return (
    <About
      id={c.id}
      name={c.name}
      over={[!plain && `Level ${c.level}`, !plain && who, wins && `won ×${wins}`, best && `best grade ${best}`].filter(Boolean).join(' · ') || who}
      foot={
        <>
          <Text style={styles.pay}>{payOf(c)}</Text>
          {lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : <Button label={wins ? 'Go again' : 'Accept'} kind="primary" size={38} onPress={() => onAccept(c, false, undefined, undefined, level)} />}
        </>
      }
    >
      <Text style={styles.sort}>{sortOf(hero, c)}</Text>
      <Particulars hero={hero} c={c} lock={lock} />
      {rungs.length > 0 && !lock && (
        <>
          <Text style={[leaf.over, { marginTop: 2 }]}>HOW HARD</Text>
          <View style={styles.rungs}>
            {[undefined, ...rungs].map((l) => <Button key={l ?? 0} label={`Level ${l ?? posted.level}${l && l <= (hero.harder?.[c.id] ?? 0) ? ' ✓' : ''}`} kind={l === level ? 'on' : 'plain'} size={30} onPress={() => setLevel(l)} />)}
          </View>
        </>
      )}
    </About>
  );
}

/** Paid work, in the order it opens. */
export function ContractsPage({ hero, onAccept }: { hero: Hero; onAccept: Accept }) {
  const all = openContracts(hero);
  const up = nextUp(hero);
  const [on, setOn] = useState((up ?? all.find((c) => !contractLock(hero, c)) ?? all[0]).id);
  const items = all.map((c): Item => {
    const lock = contractLock(hero, c);
    const wins = hero.completed[c.id];
    const clue = !lock && !!clueOn(hero, c)?.todo;
    return { id: c.id, icon: contractIcon(c), name: c.name, sub: lock ?? `Level ${c.level}${c === up ? ' · do this next' : clue ? ' · for the story' : wins ? ` · won ×${wins}` : ''}`, mark: lock ? 'lock' : clue || c === up ? 'new' : wins ? 'done' : undefined };
  });
  return (
    <Split items={items} on={on} onPick={setOn} note={up ? 'Win one and the next one opens. You can do the old ones again for more gold and XP.' : 'You’ve won them all. You can do them again, or pick a harder level.'}>
      <Contract key={on} hero={hero} c={CONTRACT_BY_ID[on]} onAccept={onAccept} />
    </Split>
  );
}

/** Everything that's been done once: the story's own fights, the hunts, and the exam. */
export function AgainPage({ hero, onAccept, onExam }: { hero: Hero; onAccept: Accept; onExam: () => void }) {
  const row = (c: ContractDef): Item => ({ id: c.id, icon: contractIcon(c), name: c.name, sub: c.id === RECORDS ? 'From the story' : `Level ${c.level}` });
  const items = [
    ...againContracts(hero).map((c, i) => ({ ...row(c), head: i ? undefined : 'FROM THE STORY' })),
    ...oldHunts(hero).map((c, i) => ({ ...row(c), head: i ? undefined : 'HUNTS' })),
    { id: 'exam', icon: 'exam', name: EXAM.name, sub: 'For practice', head: 'PRACTICE' },
  ];
  const [on, setOn] = useState(items[0].id);
  return (
    <Split items={items} on={on} onPick={setOn}>
      {on === 'exam' ? (
        <About id="exam" name={EXAM.name} over="You’ve got your license already" foot={<Button label="Practice" kind="primary" size={38} onPress={onExam} />}>
          <Text style={leaf.body}>{EXAM.description}</Text>
        </About>
      ) : (
        <Contract key={on} hero={hero} c={CONTRACT_BY_ID[on]} onAccept={onAccept} />
      )}
    </Split>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// The story.

/** What the story wants of you now, with the way to go and do it; and then how it got there. */
export function StoryPage({ hero, dispatch, onAccept, onJobs, onExam }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: Accept; onJobs?: () => void; onExam?: () => void }) {
  const main = storyGoal(hero);
  const now = trackedGoal(hero);
  const lesson = lessonGoal(hero) ?? tuckGoal(hero);
  const c = main?.contract ? CONTRACT_BY_ID[main.contract] : undefined;
  const lock = c ? contractLock(hero, c) : null;
  const next = main ?? (storyOf(hero).ending && !hero.stair && now && !now.side ? now : null);
  return (
    <Scroll contentContainerStyle={leaf.roll}>
      {lesson && (
        <View style={[leaf.card, leaf.cardOn]}>
          <Text style={leaf.over}>FIRST</Text>
          <Text style={styles.name}>{lesson.title}</Text>
          <Text style={styles.now}>{lesson.goal}</Text>
        </View>
      )}
      {next ? (
        <View style={[leaf.card, !lesson && leaf.cardOn, { gap: 4 }]}>
          <View style={styles.bar}>
            <View style={{ flex: 1 }}>
              <Text style={leaf.over}>{lesson ? 'AND THEN' : 'WHAT TO DO NOW'}</Text>
              <Text style={styles.name}>{next.title}</Text>
            </View>
            {main && (now?.side || now?.ask) && <Button label="Follow" says={`Follow ${next.title}`} size={38} onPress={() => dispatch({ type: 'track', id: 'story' })} />}
            {main?.job && onJobs && <Button label="See contracts" kind="primary" size={38} onPress={onJobs} />}
            {hero.licensed === false && onExam && <Button label="Begin" says="Begin the License Exam" kind="primary" size={38} onPress={onExam} />}
            {c && onAccept && (lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : <Button label={hero.completed[c.id] ? 'Go again' : 'Set out'} says={`Set out for ${c.name}`} kind="primary" size={38} onPress={() => onAccept(c)} />)}
          </View>
          <Text style={styles.now}>{next.goal}</Text>
          {hero.licensed === false && <Text style={leaf.body}>{EXAM.description}</Text>}
          {c && (
            <>
              <Text style={leaf.link}>{[c.name, c.id !== RECORDS && `Level ${c.level}`, sortOf(hero, c)].filter(Boolean).join(' · ')}</Text>
              <Particulars hero={hero} c={c} lock={lock} />
            </>
          )}
        </View>
      ) : (
        <View style={[leaf.card, leaf.cardOn]}>
          <Text style={styles.name}>You’ve finished Arc 1!</Text>
          <Text style={leaf.body}>Its last fights are on the Contract Board, under Play again.</Text>
        </View>
      )}
      <View style={[leaf.card, { gap: 5 }]}>
        <Text style={leaf.over}>THE STORY SO FAR</Text>
        {storySoFar(hero).map((line) => (
          <Text key={line} style={leaf.body}>{line}</Text>
        ))}
      </View>
    </Scroll>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Side quests.

const Prize = ({ q, had }: { q: QuestDef; had?: boolean }) => (
  <View style={styles.bar}>
    {q.staff ? <Card {...weaponArt(STAFFS[q.staff])} rarity={gearRarity(STAFFS[q.staff])} size={46} /> : had ? <Icon name={`pet_${q.pet!}_baby`} size={50} /> : <Icon name="pets" size={40} />}
    <View style={{ flex: 1 }}>
      <Text style={leaf.over}>{had ? 'YOU GOT' : 'YOU’LL GET'}</Text>
      <Text style={leaf.name}>{q.staff ? STAFFS[q.staff].name : had ? PETS[q.pet!].name : 'A new friend'}</Text>
      <Text style={leaf.soft}>{q.staff ? 'Nobody sells it.' : 'A pet, to come along with you.'}</Text>
    </View>
  </View>
);

/** Which of them's being followed, as the lists have it. */
function followed(hero: Hero): string | null {
  const now = trackedGoal(hero);
  const dock = dockGoal(hero);
  return now?.side ? (underWay(hero)[0]?.id ?? null) : dock && now?.who === dock.who ? 'dock' : now?.ask ? `ask-${now.who}` : null;
}
/** All about one of them, and what can be done about it. (`id`: as in questcards.ts. `back`: it's got the page to itself.) */
export function QuestAbout({ hero, id: on, dispatch, onAccept, onWay, back }: { hero: Hero; id: string; dispatch: (a: Action) => void; onAccept?: Accept; onWay?: () => void; back?: () => void }) {
  const now = trackedGoal(hero);
  const dock = dockGoal(hero);
  const following = followed(hero);
  // (Not till Bim's or Mr. Tuck's done with you: there's nothing else followed till then.)
  const busy = !!lessonGoal(hero) || !!tuckGoal(hero);
  const main = storyGoal(hero);
  if ((on === 'first' || on === 'story') && now) {
    const next = on === 'first' ? now : (main ?? now);
    const c = on === 'story' && main?.contract ? CONTRACT_BY_ID[main.contract] : undefined;
    const lock = c ? contractLock(hero, c) : null;
    return (
      <About
        id={on}
        back={back}
        name={next.title}
        over={on === 'first' ? 'Before anything else' : 'The story'}
        foot={
          <>
            {on === 'story' && main && (now.side || now.ask) && !busy && <Button label="Follow" says={`Follow ${next.title}`} size={38} onPress={() => dispatch({ type: 'track', id: 'story' })} />}
            {c && onAccept && (lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : <Button label={hero.completed[c.id] ? 'Go again' : 'Set out'} says={`Set out for ${c.name}`} kind="primary" size={38} onPress={() => onAccept(c)} />)}
          </>
        }
      >
        <Text style={leaf.over}>WHAT TO DO NOW</Text>
        <Text style={styles.now}>{next.goal}</Text>
        {c && <Text style={leaf.link}>{[c.name, c.id !== RECORDS && `Level ${c.level}`, sortOf(hero, c)].filter(Boolean).join(' · ')}</Text>}
        {c && <Particulars hero={hero} c={c} lock={lock} />}
      </About>
    );
  }
  const follow = (id: string, go: () => void) => (busy ? null : following === id ? <Text style={styles.following}>◆ You’re following this</Text> : <Button label="Follow" says="Follow this quest" size={38} onPress={go} />);
  const q = QUEST_LIST.find((o) => o.id === on);
  const offer = offersOf(hero, rankOf(hero)).find((o) => `ask-${o.who}` === on);
  if (on === 'dock' && dock)
    return (
      <About back={back} id={on} name={dock.title} over="Fishing" foot={follow('dock', () => dispatch({ type: 'track', id: 'dock' }))}>
        <Text style={leaf.over}>WHAT TO DO NOW</Text>
        <Text style={styles.now}>{dock.goal}</Text>
      </About>
    );
  if (offer)
    return (
      <About
        back={back}
        id={on}
        name={offer.quest.name}
        over={`${nameOf(offer.who)}, ${whereIs(offer.quest)}`}
        foot={busy ? null : following === on ? <Text style={styles.following}>◆ Follow the arrow to get there</Text> : <Button label="Show me the way" kind="primary" size={38} onPress={() => (dispatch({ type: 'ask', who: offer.who }), onWay?.())} />}
      >
        <Text style={leaf.body}>{nameOf(offer.who)} has something to ask you. It’ll take a bit of asking around, and perhaps a fight or two.</Text>
        <Prize q={offer.quest} />
      </About>
    );
  if (q && questDone(hero, q.id))
    return (
      <About back={back} id={on} name={q.name} over={`For ${nameOf(asker(q))} · done`}>
        <Text style={leaf.body}>{q.about}</Text>
        <Prize q={q} had />
      </About>
    );
  if (q) {
    const step = nextStep(hero, q.id)!;
    const c = 'contract' in step ? CONTRACT_BY_ID[step.contract] : undefined;
    const lock = c ? contractLock(hero, c) : null;
    return (
      <About
        back={back}
        id={`${on}${stepsDone(hero, q.id)}`}
        name={q.name}
        over={`For ${nameOf(asker(q))}`}
        foot={
          <>
            {follow(q.id, () => dispatch({ type: 'track', id: q.id }))}
            {c && lock ? <Signed name="lock" style={styles.locked}>{lock}</Signed> : c && onAccept ? <Button label="Set out" says={`Set out for ${c.name}`} kind="primary" size={38} onPress={() => onAccept(c)} /> : null}
          </>
        }
      >
        <Text style={leaf.over}>WHAT TO DO NOW</Text>
        <Text style={styles.now}>{step.goal}</Text>
        {c && <Text style={leaf.link}>{`${c.name} · Level ${c.level} · ${sortOf(hero, c)}`}</Text>}
        {c && <FoeMarks c={c} />}
        <Text style={leaf.body}>{q.about}</Text>
        <Prize q={q} />
        {q.steps.slice(1, stepsDone(hero, q.id)).map((s) => (
          <Text key={s.goal} style={styles.past}>✓ {s.goal}</Text>
        ))}
      </About>
    );
  }
  return null;
}

/** What you're on, who's got something to ask, and what you've done. (`onWay`: they'd like to be shown the way to somebody.) */
export function QuestsPage({ hero, dispatch, onAccept, onWay }: { hero: Hero; dispatch: (a: Action) => void; onAccept?: Accept; onWay?: () => void }) {
  const rank = rankOf(hero);
  const active = underWay(hero);
  const dock = dockGoal(hero);
  const offers = offersOf(hero, rank);
  const done = QUEST_LIST.filter((q) => questDone(hero, q.id));
  const following = followed(hero);
  const items: Item[] = [
    ...active.map((q): Item => ({ id: q.id, icon: ELEMENT_ICON[giver(q)], name: q.name, sub: `For ${nameOf(asker(q))}`, mark: following === q.id ? 'on' : undefined })),
    ...(dock ? [{ id: 'dock', icon: 'rod_earth', name: dock.title, sub: 'Fishing', mark: following === 'dock' ? ('on' as const) : undefined }] : []),
  ];
  if (items[0]) items[0].head = 'YOU’RE ON THESE';
  items.push(...offers.map(({ quest, who }, i): Item => ({ id: `ask-${who}`, icon: ELEMENT_ICON[giver(quest)], name: nameOf(who), sub: 'Has something to ask you', head: i ? undefined : 'NEW', mark: following === `ask-${who}` ? 'on' : 'new' })));
  items.push(...done.map((q, i): Item => ({ id: q.id, icon: ELEMENT_ICON[giver(q)], name: q.name, sub: q.staff ? STAFFS[q.staff].name : PETS[q.pet!].name, head: i ? undefined : 'DONE', mark: 'done' })));
  const [picked, setPicked] = useState<string | null>(following);
  const on = items.find((it) => it.id === picked)?.id ?? items[0]?.id;
  // (What's still to come, in a line: it used to be a line to each.)
  const later = QUEST_LIST.filter((q) => stepsDone(hero, q.id) === 0 && !readyFor(hero, rank, q));
  const soon = Math.min(...later.map(askedAt));
  const waits = QUEST_LIST.some((q) => stepsDone(hero, q.id) === 0 && readyFor(hero, rank, q) && held(hero, q));
  const note = [later.length > 0 && `There’ll be more when you reach level ${soon}.`, waits && 'Some people are waiting till later in the story to ask you.'].filter(Boolean).join(' ');
  if (!on) return <Text style={[leaf.body, { padding: 14 }]}>Nobody’s got anything to ask you just now. {note}</Text>;

  return (
    <Split items={items} on={on} onPick={setPicked} note={note}>
      <QuestAbout hero={hero} id={on} dispatch={dispatch} onAccept={onAccept} onWay={onWay} />
    </Split>
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// The King's Stair.

/** Where you'd start from, and what there is to be won. (`onLadder`: all of it.) */
export function StairPage({ hero, onAccept, onTake, onLadder }: { hero: Hero; onAccept: Accept; onTake: () => void; onLadder: () => void }) {
  const { run, rest } = hero;
  const top = Math.max(hero.stair ?? 0, rest?.to ?? 0, run?.to ?? 0);
  // (From the highest that's kept, with what they had there. Before any were kept, it's with things dealt out for it.)
  const from = Math.max(perksOf(hero).key ? (hero.stair ?? 0) + 1 : startFrom(hero.stair ?? 0), (rest?.to ?? 0) + 1);
  const kept = rest && rest.to + 1 >= from ? upAgain(rest) : undefined;
  return (
    <Scroll contentContainerStyle={leaf.roll}>
      <View style={[leaf.card, { gap: 5 }]}>
        <View style={styles.bar}>
          <Icon name="kingsmark" size={46} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{top ? `Your best: step ${top}` : 'Nobody’s tried it yet'}</Text>
            <Text style={leaf.link}>One fight after another, on your own</Text>
          </View>
          <Button label={from > 1 || run ? 'From step 1' : 'Go up'} kind={from > 1 || run ? undefined : 'primary'} size={38} onPress={() => onAccept(STAIRS, false)} />
          {from > 1 && <Button label={`From step ${from}`} kind={run ? undefined : 'primary'} size={38} onPress={() => onAccept(STAIRS, false, from, kept)} />}
          {run && <Button label={`Pick up at step ${run.to + 1}`} kind="primary" size={38} onPress={() => onAccept(STAIRS, false, run.from, run)} />}
        </View>
        <Text style={leaf.body}>{CONTRACT_BY_ID[STAIR].description}</Text>
      </View>
      <GiftStrip hero={hero} take={<Button label="Take them" kind="primary" onPress={onTake} />}>
        <Button label="See all the rewards" onPress={onLadder} />
      </GiftStrip>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  split: { flex: 1, flexDirection: 'row' },
  list: { flex: 1, maxWidth: 290 },
  listIn: { gap: 5, padding: 8, paddingBottom: 14 },
  head: { ...type.over, color: paper.gold, paddingHorizontal: 4, paddingTop: 3 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radius.md, borderWidth: 1.5, borderColor: paper.edge, backgroundColor: 'rgba(255,250,232,0.86)' },
  itemOn: { borderColor: INK, backgroundColor: '#ffd878' },
  itemName: { ...type.name, fontSize: 14, lineHeight: 17, color: paper.text },
  itemSub: { ...type.small, fontSize: 11.5, lineHeight: 14.5, color: paper.soft },
  mark: { fontFamily: fonts.title, fontSize: 17, lineHeight: 21, paddingRight: 2 },
  side: { flex: 1.5, borderLeftWidth: 1.5, borderColor: paper.edge, backgroundColor: 'rgba(255,250,232,0.6)' },
  about: { gap: 5, padding: 11, paddingBottom: 14 },
  name: { ...type.title, fontSize: 18, lineHeight: 22, color: paper.head },
  sort: { ...type.body, fontFamily: fonts.heavy, color: paper.text },
  say: { ...type.small, fontFamily: fonts.heavy, color: paper.gold },
  now: { ...type.body, fontFamily: fonts.heavy, color: paper.gold, fontSize: 14, lineHeight: 18.5 },
  past: { ...type.small, fontSize: 12, color: paper.good },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 10, paddingVertical: 7, borderTopWidth: 1.5, borderColor: paper.edge, backgroundColor: 'rgba(255,250,232,0.86)' },
  pay: { ...type.small, flex: 1, fontFamily: fonts.heavy, color: paper.text },
  following: { ...type.small, flex: 1, fontFamily: fonts.heavy, color: paper.gold },
  locked: { ...type.small, fontFamily: fonts.heavy, color: paper.soft, flexShrink: 1 },
  rungs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 9 },
});
