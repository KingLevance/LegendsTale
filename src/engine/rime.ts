/* Speaker Rime, when it comes to a fight. She's who else he'd have in his chair: nobody but Emeric's a better mage, and he
   takes not quite twice what she does to beat (`hp`, in blows of your weapon, as everybody's are). */
import type { HuntDef } from './types';

/** At Eskerfell, by the stone, with nobody else there (see world/stalk.ts). */
export const RIME_ALONE: HuntDef = {
  name: 'Speaker Rime', element: 'frost', model: 'necromancer', as: 'boneMage', scale: 1.15, hp: 384, moves: ['marks', 'toll', 'grasp', 'lines', 'bars'], at: [0, 0], seek: '', sign: '#5f8fb8',
  hello: ['Do wrap up warm, dear.'],
  half: ['Oh, you’re good. The order said you were.'],
  end: ['That’s enough, dear. I’m too old to be hit that hard.'],
};
/** At the Sundering, with the Clans' own guards round her (on the road that's been put away). */
export const RIME_FIGHT: HuntDef = {
  ...RIME_ALONE,
  hp: 210,
  moves: ['marks', 'toll', 'grasp', 'lines'],
  guards: { name: 'Clan Guard', say: 'Come along, dears. Stand in front of me.', tell: 'The guards take your hits for Rime! Big hits go through.' },
  hello: ['Hello, dear. I know what’s in those letters. I helped to write them.', 'I can’t let you read them out. I’m so sorry about this.'],
  half: ['Oh, you’re good. He said you were.'],
};
