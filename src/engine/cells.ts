/* Under the castle: the Concord's cells, and who ends up in them. If you bring the Concord down, Speaker Rime and Aurelia's
   adviser are down there from the Sundering on, and that's where you have it out with her about the plan. Once it's all
   over there are five of them, on either road: the four who sat at the table, and Selwyn, who walked in by herself. They
   aren't all kept the same way. Hers is the only door that's locked in the daytime, because she's the only one who'd do it
   again. (On the one ending where nothing's changed there's nobody in there at all.) The room's in world/cells.ts. */
import { free } from './after';
import type { Adviser } from './heir';
import { cellsWaiting, storyOf, type Voice } from './story';
import type { Hero } from './types';

export type Inmate = Adviser | 'arbiter';
/** Which cell's whose, for the scene to put them in: rime's is the one facing you. */
export const INMATES: Inmate[] = ['loom', 'vale', 'rime', 'krane', 'arbiter'];

export const SPEAKER_OF: Record<Inmate, string> = { loom: 'The League’s Adviser', vale: 'Aurelia’s Adviser', rime: 'Speaker Rime', krane: 'Drakmoor’s Adviser', arbiter: 'Arbiter Selwyn' };

export function inCells(hero: Hero): Inmate[] {
  const { ending, choice, settled } = storyOf(hero);
  if (ending) return free(ending) ? INMATES : [];
  return choice === 'overthrow' && settled ? ['vale', 'rime'] : [];
}
/** They'll let you down there: Venn's got a question for one of them, or you've asked it. */
export const cellsOpen = (hero: Hero) => {
  const s = storyOf(hero);
  return inCells(hero).length > 0 && (cellsWaiting(hero) || !!s.rime || !!s.pick || !!s.ending);
};
/** How far each door stands open, in turns: locked, left on the latch, or wide. */
export const ajar = (who: Inmate | null, over: boolean) => (who === 'rime' || (who && !over) ? 0 : who === 'arbiter' ? 0.3 : who ? 0.05 : 0.22);

type Talk = [Voice, string][];
/** While it's still going on. */
const BEFORE: Partial<Record<Inmate, Talk[]>> = {
  rime: [
    [['you', 'Are you sorry about any of it?'], ['rime', 'Every day, dear. I’d still do it again.'], ['you', 'Then you’re not sorry.']],
    [['rime', 'I still don’t know who he is, you know. I did everything he asked for forty years, and I never saw his face.']],
  ],
  vale: [
    [['vale', 'I’ve advised the King of Aurelia for thirty-four years. This is the smallest room I’ve ever been in, and nobody will tell me what time lunch is.'], ['you', 'It’s when they bring it.']],
    [['vale', 'I expect the King will send for me soon. He’s always been very fond of me.']],
  ],
};
/** And after. Each has a few things to say, and goes round them. */
const AFTER: Record<Inmate, Talk[]> = {
  rime: [
    [['rime', 'Mine’s the only door they lock in the daytime, dear. I don’t think that’s very fair.'], ['you', 'You’re the only one who’d do it again.'], ['rime', 'Well, somebody would have to.']],
    [['rime', 'I’m allowed visitors from the Clans. I thought somebody would have come by now.'], ['you', 'You burned down their villages.'], ['rime', 'Yes. But I never forgot a birthday.']],
    [['rime', 'I’m knitting mittens for the children in the Clans. I still know all their sizes.'], ['you', 'Nobody’s going to give them to anybody.'], ['rime', 'No. But it’s nearly winter.']],
  ],
  vale: [
    [['vale', 'I stood next to him for thirty-four years. He wrote those orders at night, and asked me about the weather in the morning. I never noticed it was the same handwriting.'], ['you', 'Didn’t you ever ask?'], ['vale', 'Nobody asks a king about his handwriting.']],
    [['vale', 'I was the one who said we should have you killed. I wanted it done before lunch.'], ['you', 'Thanks for telling me.'], ['vale', 'I’m trying to be honest now. It’s much harder than giving advice.']],
  ],
  krane: [
    [['krane', 'They let me out in the mornings, to show people around the crypt and tell them what I did. The children ask the worst questions.'], ['you', 'What do they ask?'], ['krane', '“Why?” That’s all. Every single time.']],
    [['krane', 'We always worked out how many people would die. We were usually right, and I was proud of that.'], ['you', 'And now?'], ['krane', 'Now I’m writing down their names. It takes a lot longer.']],
  ],
  loom: [
    [['loom', 'I still do the League’s books from in here. Somebody checks every page.'], ['you', 'Have they found any mistakes?'], ['loom', 'Not one. It seems to worry them more.']],
    [['loom', 'I could always tell you what a war would cost, down to the last coin.'], ['you', 'And how many people?'], ['loom', 'That was on a different page. I never turned it over.']],
  ],
  arbiter: [
    [['arbiter', 'The door isn’t locked. They told me it’s up to me.'], ['you', 'So you could just leave?'], ['arbiter', 'Yes. I followed orders my whole life. Staying in here is the first thing I ever decided for myself.']],
    [['arbiter', 'I’m writing my list out again. I’d forgotten some things. Please don’t step on it.'], ['you', 'How long is it now?'], ['arbiter', 'It goes around the room twice.']],
    [['arbiter', 'I wondered for years why he never sent for me. I worked harder than anybody.'], ['you', 'Do you still wonder?'], ['arbiter', 'No. I was very good at doing what I was told. I never once asked if I should.']],
  ],
};
/** What they've got to say for themselves, the `n`th time you've been up to them. */
export function cellTalk(hero: Hero, who: Inmate, n = 0): Talk {
  const all = (storyOf(hero).ending ? undefined : BEFORE[who]) ?? AFTER[who];
  return all[n % all.length];
}
