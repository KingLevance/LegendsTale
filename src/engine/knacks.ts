/* Every form's knack: the one thing it does that no other form does. (Its numbers are in outfits.ts, and what the knack
   does in a fight is in world/knack.ts. If a number's written here, it's the same one there: see its test.)
   It goes with the form you're holding, not the look you've got on over it. */
import type { OutfitId } from './types';

export interface Knack {
  name: string;
  /** What it does, in a line, for whoever's choosing. */
  does: string;
}

export const KNACKS: Record<OutfitId, Knack> = {
  // Small ones, for the forms you start with.
  wizard: { name: 'Good Guess', does: 'One spell in eight costs you no mana. You don’t know why either.' },
  duelist: { name: 'First Touch', does: 'You hit 25% harder if they haven’t got a scratch on them yet.' },
  wayfarer: { name: 'Packed Lunch', does: 'Health and mana you pick up do you half as much good again.' },
  witch: { name: 'Something in a Pocket', does: 'Once a fight, when you’re badly hurt, you find a potion: 25% of your health back.' },
  knight: { name: 'Spell, Then Sword', does: 'Cast a spell, and your next weapon attack hits 50% harder.' },
  ninja: { name: 'Over Here', does: 'When you dash, soldiers lose sight of you for a moment.' },
  cleric: { name: 'Bedside Manner', does: 'Every 8 seconds, you and any soldiers close by get 4% of your health back.' },
  thicket: { name: 'Just a Bush', does: 'Stand still and you take 30% less damage.' },
  stormwitch: { name: 'Spare Spark', does: 'Every spell you cast also throws lightning at somebody close by.' },
  sandblade: { name: 'Sand in Your Eyes', does: 'Dashing kicks sand up behind you, and whoever was close to you can’t see for a second.' },
  ranger: { name: 'On the Move', does: 'You hit 12% harder while you’re running.' },
  toysoldier: { name: 'Keeping Time', does: 'Keep attacking and you get faster, up to 20%. Stop for 2 seconds and you lose the beat.' },
  corsair: { name: 'Finders Keepers', does: 'Gold you pick up in a fight is worth half as much again.' },
  // The second rank.
  paladin: { name: 'Not Today', does: 'Every 12 seconds, your shield takes a whole hit for you.' },
  lorekeeper: { name: 'Knows It by Heart', does: 'One spell in six is ready again at once.' },
  forgehand: { name: 'Hot Iron', does: 'Every third weapon attack throws sparks over everybody near whoever you hit.' },
  tidecaller: { name: 'High Tide', does: 'Your spells hit harder the more mana you’ve got left, up to 25%.' },
  hartknight: { name: 'Head Down', does: 'Dash into people and you knock them out of the way.' },
  wildheart: { name: 'Now It’s Angry', does: 'The more you’re hurt, the harder you hit, up to 35%.' },
  druid: { name: 'Wildflowers', does: 'One in three enemies you beat leaves something behind to heal you.' },
  vampire: { name: 'A Quick Drink', does: 'Every enemy you beat gives you 5% of your health back.' },
  magpie: { name: 'Shiny Things', does: 'Whatever enemies drop flies to you, and each thing you catch takes a second off your spells.' },
  stitched: { name: 'Up You Get', does: 'Once a fight, when you should have fallen, you don’t. You’re left with 30% of your health.' },
  highwayman: { name: 'Behind You', does: 'You hit 30% harder from behind.' },
  stormskald: { name: 'Big Finish', does: 'Every eighth hit brings lightning down on whoever you hit.' },
  // The third.
  pixie: { name: 'Feet Off the Floor', does: 'Spells cost half as much while you’re in the air.' },
  roseknight: { name: 'Caught Your Sleeve', does: 'Whoever hits you up close is stuck on your thorns for a second and a half.' },
  thornling: { name: 'Burst Seedpod', does: 'Take enough damage and your thorns go off in every direction.' },
  skywarden: { name: 'From Above', does: 'You hit 25% harder while you’re in the air.' },
  blackiron: { name: 'Heavy Landing', does: 'When you land from a jump, it throws everybody near you off their feet.' },
  lich: { name: 'On Credit', does: 'If you’re out of mana, you can pay for a spell with your health.' },
  dread: { name: 'Remembers Faces', does: 'You hit whoever hurt you last 25% harder.' },
  firstfire: { name: 'It Spreads', does: 'Everybody you hit catches fire, whatever you hit them with.' },
  morningstar: { name: 'One After Another', does: 'Every spell you cast takes a second off your other spells.' },
  cinderhelm: { name: 'Mind the Heat', does: 'Whoever stands close to you burns.' },
  whitebishop: { name: 'Spotless', does: 'If nobody’s hit you for 5 seconds, your spells hit 25% harder.' },
  moondancer: { name: 'Next Dance', does: 'You attack 20% faster for 3 seconds after a dash.' },
  snowchief: { name: 'Snowed In', does: 'When something hits you hard, everybody close to you is frozen. It needs 8 seconds to do it again.' },
  hellkin: { name: 'Another One', does: 'You hit 2% harder for every enemy you beat, up to 20%. Go 10 seconds without one and it’s gone.' },
  // The fourth.
  regalia: { name: 'Make an Entrance', does: 'Your special move fills up 35% faster.' },
  gravecrown: { name: 'You Work for Me Now', does: 'Every fourth enemy you beat gets back up, and fights for you for a while.' },
  warchief: { name: 'All of You, Then', does: 'You take 4% less damage for every enemy near you, up to 32%.' },
  thunderguard: { name: 'Pass It On', does: 'Your hits jump to somebody else close by. If there’s nobody, they get some of it twice.' },
  galerunner: { name: 'Out of Nowhere', does: 'Your first weapon attack after a dash hits 50% harder.' },
  bearlord: { name: 'Bear With Me', does: 'When you’re badly hurt, you get 30% of your health back over 5 seconds. It needs 40 seconds to do it again.' },
  frostwolf: { name: 'Cold Nose', does: 'Whoever you dash through is frozen where they stand.' },
  seraph: { name: 'Wings Over Them', does: 'While you’re flying, you heal, and so do soldiers under you.' },
  paleking: { name: 'Paid in Full', does: 'Every enemy you beat gives you a shield worth 5% of your health, up to 25%.' },
  starhorn: { name: 'Make a Wish', does: 'Every fourth spell is free, and hits 40% harder.' },
  // And the ones off the King's Stair.
  coldwarden: { name: 'It Follows You In', does: 'Every enemy close to you is slowed by the cold.' },
  karrow: { name: 'Never Full', does: 'Drink more than you can hold, and it’s a shield instead, up to 30% of your health.' },
  oldking: { name: 'All Eight', does: 'No enemy is strong against your magic, whatever they’re made of.' },
  starself: { name: 'Both of You', does: 'Every hit lands again half a second later, for 20%.' },
  kingsfear: { name: 'They Heard About You', does: 'Soldiers who come near you lose their nerve.' },
};
