# Model credits

The characters (`a_*.glb`) are from **KayKit Character Pack: Adventurers** and **KayKit Character Pack: Skeletons** by
Kay Lousberg (https://kaylousberg.com), released under CC0 1.0 (public domain). They were trimmed for the game (only the
animations it plays are kept, held items removed, textures converted to JPEG) by the Godwars model pipeline.

The nations' own soldiers are from "The Complete KayKit Collection" by Kay Lousberg, CC0 1.0, packed by
`scripts/pack-models.mjs` (animations dropped, one material each, textures converted to JPEG): the Ranger and Rogue
(`a_ranger.glb`, `a_rogue.glb`) from **KayKit Character Pack: Adventurers 2.0**; the Skeleton Rogue and Necromancer
(`a_skeleton_rogue.glb`, `a_necromancer.glb`) from **KayKit Character Pack: Skeletons 1.1**; and the Paladin, Black
Knight and Orc Brute (`a_paladin.glb`, `a_black_knight.glb`, `a_orc_brute.glb`) from the **KayKit Mystery Monthly**
series (April 2024, September 2024 and August 2025).

The hero's outfits and the quests' golems are from the same collection, CC0 1.0: Ninja, Vampire, Witch, Tiefling, Cleric,
Plant Warrior, Avian and Toy Soldier (`a_ninja.glb` … `a_toy_soldier.glb`) from **KayKit Mystery Monthly**, the Druid
(`a_druid.glb`) from **Adventurers 2.0**, and the golems (`a_bone_golem.glb`, `a_frost_golem.glb`) from **Skeletons 1.1**.

The forms put together out of more than one character, or in other colors (`a_thunderguard.glb`, `a_galerunner.glb`,
`a_bearlord.glb`, `a_forgehand.glb`, `a_frostwolf.glb`, `a_lorekeeper.glb`, `a_firstfire.glb`, `a_morningstar.glb`,
`a_stitched.glb`, `a_thicket.glb`, `a_magpie.glb`, `a_seraph.glb`, `a_pixie.glb`, `a_hartknight.glb`, `a_cinderhelm.glb`,
`a_tidecaller.glb`, `a_stormwitch.glb`, `a_sandblade.glb`, `a_whitebishop.glb`, `a_corsair.glb`, `a_moondancer.glb`,
`a_roseknight.glb`, `a_paleking.glb`, `a_highwayman.glb`, `a_starhorn.glb`, `a_stormskald.glb`, `a_snowchief.glb`, `a_karrow.glb`) are made by `scripts/mix-models.mjs`, which says whose parts each is,
from characters in the same collection by Kay Lousberg, CC0 1.0.

The animations (`anims.glb`, one library shared by every character) are from the same Adventurers pack and from
**KayKit Character Animations** by Kay Lousberg, CC0 1.0. The hero's weapons (`w_weapons.glb`: scythe, gauntlets, bow,
arrow, spear, halberd, daggers, hammers) are from **KayKit Fantasy Weapons Bits** by Kay Lousberg, CC0 1.0 (part of
"The Complete KayKit Collection"). Both are packed by `scripts/pack-models.mjs`, which says what is kept and changed
(clips cut down to the body's bones, textures converted to JPEG).

The heads to choose between (`h_heads.glb`) are cut from the same characters, CC0 1.0, by `scripts/pack-heads.py`; the
curls, the buns and the glasses are made in the game (`src/world/hair.ts`).

## The battlefields

`p_places.glb` (houses, walls, towers, trees, rocks, graves, fences, siege engines and the rest of what stands on the
battlefields) is from **KayKit Medieval Hexagon Pack**, **KayKit Forest Nature Pack**, **KayKit Dungeon Remastered** and
**KayKit Halloween Bits** by Kay Lousberg (https://kaylousberg.com), CC0 1.0. Packed by `scripts/pack-places.mjs`, which
says what is kept and changed (textures baked to vertex colours); each map repaints them in its own colours.

## The great summons

`m_colossus.glb`, `m_stormdrake.glb`, `m_waterwyrm.glb`, `m_spiritarcher.glb`, `m_phoenix.glb`, `m_judge.glb`, `m_reaper.glb`, `m_snowman.glb`, `m_snowwolf.glb`,
`m_yeti.glb`, `m_mammoth.glb` and `m_krampus.glb` are original to this game: generated for it
with [Meshy AI](https://www.meshy.ai) from our own prompts and concept images (the archer and the colossus rigged there too), then cleaned
in Blender: stray parts dropped, decimated, textures to 1024 JPEG, the archer's bow bound rigidly to its hand, and the
drake and the wyrm given their spine coordinates (see `src/world/meshy.ts`). The judge was given its bones by
`scripts/rig-judge.py`; the scales and the sword it holds are made in the game (`src/world/props17.ts`). The reaper was given its joints by
`scripts/rig-reaper.py` and packed by `scripts/pack-reaper.mjs`; how it moves, and its scythe, are made in the game. The four that get
up out of the snow, and Krampus, were given their bones by `scripts/rig-snow.py` and packed by `scripts/pack-snow.mjs`.

`m_echoes.glb` (the six stone figures in The Long Way Down) is nobody new: it's six of the characters credited above, as the
game dresses them, cut down and with their pictures left off (`scripts/pack-echoes.mjs`).

## The animals

`m_animals.glb` (two cats, one of them asleep, a sheep, a hare, a frog, a horse, a crow, a dove, a gull, a vulture and a bat) is original to this
game too: generated for it with [Meshy AI](https://www.meshy.ai) from our own prompts and concept images, then cut down in Blender and given one
picture between them (`scripts/pack-animals.py`, `scripts/pack-snow.mjs`). They're moved by the game (`src/world/animals.ts`).

## Icons

The glyphs on the game's icon badges (`assets/icons`) are from [game-icons.net](https://game-icons.net), by Lorc, Delapouite and the other contributors listed at https://github.com/game-icons/icons, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Coloured and set in badges by `scripts/make-icons.cjs`; which glyph each icon uses is in `scripts/icon-glyphs.json`.

The magical pets (`pet_<kind>_<age>.glb`: eight kinds, three ages each) were made for the game with
[Meshy AI](https://www.meshy.ai) from our own prompts and concept images, then cut down in Blender, which also worked out
where each is thin, how much sky each part of it sees and which parts are wings (`scripts/prep-pets.py`; run them all with
`scripts/pack-pets.sh`). Everything about them that glows or moves is drawn by the game (`src/world/petlook.ts`).

Ten of those on the King's Stair (`b_<name>.glb`: the nurse, the stove, the tailor, the bridge, the admiral, the moth, the toad,
the bell, the boar and the King's Keeper) were made for the game with [Meshy AI](https://www.meshy.ai) from our own prompts and
concept images, then cut down in Blender and put on the same skeleton as the rest of the cast, so they move by the same
clips (`scripts/rig-boss.py`, then `scripts/pack-snow.mjs`).

## The new look (being tried out: see the Settings page)

The base man (`a_mannequin.glb`) and woman (`a_mannequin_f.glb`), the lighter copies of both (`*_lite.glb`) and everybody in clothes of
their own (`o_*.glb`) are built on the **VRoid Studio sample models** by pixiv, CC0 1.0
(https://opengameart.org/content/vroid-studio-cc0-models), fitted to the characters' skeleton here. The clothes, the armour, the beards
and the older faces are original to this game, made in Blender. The heads of hair (`h_manhair.glb`, `h_herhair.glb`) are from the VRoid
Studio sample hair (CC0 1.0) and pixiv's sample characters Sakurada Fumiriya, Sendagaya Shino and AvatarSample E, F and G, whose own
terms allow anyone to use, change and pass them on, for money or not, with no credit needed. Their standing, walking, running, jumping
and some of their sword performances are from the **Universal Animation Library** 1 and 2 by Quaternius, CC0 1.0
(https://opengameart.org/content/universal-animation-library), fitted to their skeleton.
