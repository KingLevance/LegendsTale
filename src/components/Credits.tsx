/* The credits: on the title screen, and in the book, under Settings. */
import React from 'react';
import { Text, View } from 'react-native';
import { Button, page } from '../ui/kit';
import { paper } from '../ui/theme';

/** Who made the art and sound the game is built from (every third-party asset belongs here, as well as in the
    CREDITS.md files and the README). */
export const CREDITS: { what: string; who: string; license?: string }[] = [
  { what: 'Characters', who: 'KayKit Character Packs: Adventurers and Skeletons, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Nation armies', who: 'Paladin, Black Knight and Orc Brute from KayKit Mystery Monthly; Ranger, Rogue, Skeleton Rogue and Necromancer from the KayKit Character Packs, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Forms', who: 'Ninja, Vampire, Witch, Tiefling, Cleric, Plant Warrior, Avian, Toy Soldier, Werewolf, Superhero, Lorekeeper, Hoarder, Magical Girl, Caveman, Monstrosity, Marksman, Paladin, Black Knight and Orc Brute from KayKit Mystery Monthly, everyone in KayKit Adventurers 2.0 and KayKit Skeletons 1.1, a lot of them mixed together, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'The new look', who: 'Made for this game on VRoid Studio sample models by pixiv (the base man, woman and hair, CC0 1.0; some hair from their sample characters, free to use and change). How they move: Universal Animation Library 1 and 2 by Quaternius (quaternius.com)', license: 'CC0 1.0' },
  { what: 'Battlefields', who: 'KayKit Medieval Hexagon Pack, Forest Nature Pack, Dungeon Remastered and Halloween Bits, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Animations', who: 'KayKit Character Animations, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Animals', who: 'The cats, horses, sheep, hares, frogs and birds of every map: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'The King’s Stair', who: 'Ten of the people on it, the nurse, the stove, the toad and the rest: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'Great summons', who: 'The colossus, storm drake, water wyrm, archer of light, phoenix, winged judge, reaper, snowman, snow wolf, yeti, mammoth and Krampus: made for this game with Meshy AI (meshy.ai) and finished in Blender', license: 'Original' },
  { what: 'Icons', who: 'Glyphs from game-icons.net, by Lorc, Delapouite and the other contributors (set in the game\'s badges)', license: 'CC BY 3.0' },
  { what: 'Typefaces', who: 'Sansita by The Sansita Project Authors (Omnibus-Type) and Nunito by The Nunito Project Authors. Changed: cut down to the letters the game uses.', license: 'SIL Open Font License 1.1' },
  { what: 'Weapons', who: 'KayKit Fantasy Weapons Bits, by Kay Lousberg (kaylousberg.com)', license: 'CC0 1.0' },
  { what: 'Spell effects', who: 'Particle Pack by Kenney (kenney.nl)', license: 'CC0 1.0' },
  { what: 'Fire and blast effects', who: '"FlameBlast" and "Fire" sprite sheets from Babylon.js Assets by the Babylon.js team (github.com/BabylonJS/Assets). Changed: turned to greyscale and resized.', license: 'CC BY 4.0 (creativecommons.org/licenses/by/4.0)' },
  { what: 'Hit and explosion animations', who: '"Hit Animation" and "2D Explosion Animations #2" by Sinestesia (OpenGameArt)', license: 'CC0 1.0' },
  { what: 'Slash effects', who: '"Slash Effect Collection" by MetaShinryu (OpenGameArt)', license: 'CC0 1.0' },
  { what: 'Sound effects', who: 'SFX Kit by Wyzowl', license: 'CC0 1.0' },
  { what: 'Great spells, heard', who: 'Mixed for the game from recordings on OpenGameArt by rubberduck, artisticdude, StarNinjas, NenadSimic, Joth, EZduzziteh, WuxiaScrub, qubodup and Zodik', license: 'CC0 1.0' },
  { what: 'Music', who: '"Battle Theme A" and "Town Theme RPG" by cynicmusic (cynicmusic.com, pixelsphere.org); "The Final Battle" by skrjablin; "Determined Pursuit" by Emma_MA; "Final Stand" by Centurion_of_war; "Lament for a Warrior’s Soul" by RandomMind; "Epic Endgame Cinematic" by cynicmusic; "Deliberate Concealment" by Ivan Stanton (northivanastan). From OpenGameArt.', license: 'CC0 1.0' },
  { what: 'Spell sounds', who: 'Made for the game' },
];

export function Credits({ onBack }: { onBack: () => void }) {
  return (
    <>
      <Text style={page.body}>LegendsTale is built with art and sound shared freely by these creators. Thank you!</Text>
      {CREDITS.map((c) => (
        <View key={c.what} style={page.card}>
          <Text style={[page.name, { color: paper.head }]}>{c.what}</Text>
          <Text style={page.body}>{c.who}</Text>
          {c.license ? <Text style={page.link}>{c.license}</Text> : null}
        </View>
      ))}
      <Button label="Back" kind="primary" size={44} back onPress={onBack} />
    </>
  );
}
