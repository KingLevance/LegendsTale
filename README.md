# LegendsTale

A mage-for-hire action game for iOS, Android and the web, built with React Native, Expo (SDK 57) and three.js.

You arrive in **Magacia**, the city of mages for hire, with a wand and sixty gold. Buy staffs, grimoires, a mana sword, spells and robes from
the shops around the plaza, then take a contract at the Guild Board. Step into the guild's portal and it pulls you in, then drops you out of the sky into someone else's war:
you fight as one soldier among many, on whichever side is paying. Win, collect your fee and the spoils, rise through
the guild's ranks, and take harder contracts.

## How it plays

| | |
| --- | --- |
| **Magacia (the hub)** | A walkable plaza. Orla sells staves, grimoires and the mana sword, Scribe Pell sells spells, Tailor Bim sells robes, and Guildmaster Venn keeps the contract board. |
| **Army fronts** | Two nations' armies meet on a long field with three banners. Every soldier who falls costs their side a reinforcement, and holding more banners bleeds the other side. The side that runs out loses. Fallen soldiers (and you) come back at your side's forward-most banner. You're always hired by the outnumbered side: it fields seven soldiers to the enemy's ten (hardier ones, and every foe you fell yourself costs their reserves four). Falling is dear: your army loses a tenth of the reserves it came with the first time you go down, and a twentieth more each time after, so the fifth fall at the latest loses the battle. |
| **Raids** | You and a small warband against waves of monsters, with a boss in the last wave. You have three lives. |
| **Magic** | A free staff bolt (hold to fire), three spell slots with mana and cooldowns, and Blink, a short teleport that also dodges. Sixty-two spells to learn across eight elements (fire, frost, storm, arcane, earth, wind, shadow and light), from a firebolt to an eclipse. Fire burns, frost slows, lightning leaps between foes. Aim with the camera: the ring under a foe shows who you'll hit. Or tap a foe to lock on: everything you cast goes to it, and the camera keeps it in view. Elements meet: ice **shatters** under a heavy blow or anything of earth, and the pieces hit whoever is near; fire on ice melts it and leaves them wet; lightning **conducts** through everyone wet (the river does it too); and wind on something burning is a **firestorm** that drags them in. **Stone Rampart** raises a wall that stops them and their arrows but nothing of yours, and ploughs out over them when its time is up; **Dawn Sentinel** calls down a winged knight of light to fight beside you for twenty seconds. |
| **Weapons** | **Staffs** fire a free bolt. **Grimoires** float at your shoulder and throw pages that home in on foes: two, then a fan of three that each seek a different foe, and every fourth cast a Page Storm that slices through everything around you. The **Mana Sword** is a blade of light that runs on your mana: it lights when you swing, drinks mana while lit (none comes back until it's out), costs a little more per swing, and gutters out when you run dry. Three-swing combos end in a spin, it dashes you in to a foe a few steps off, cuts through cover, and turns missiles from the front back at whoever loosed them. |
| **Heavy, air and dash attacks** | Every weapon has three more ways to strike besides its combo. Hold the heavy button (right mouse button or K on a keyboard) to wind up a blow and let go to strike it; full after about a second. Attack in mid-jump for a blow out of the air (weapons that fight close dive on a foe, the rest fire from up there), and attack right after a dash to strike as you arrive. |
| **Portal drop** | Accepting a contract wakes Magacia's portal: it pulls you in. The fight starts without you; a few seconds in, a portal tears open in the sky over the thick of it and you fall out, steering with the stick, and land with a shockwave that flattens the foes around you. |
| **Falling** | Nobody dies on a contract: struck down, you come apart into light and are drawn up a beam into a portal overhead. Five seconds later another opens over your side's muster point and you drop back in, landing with a smaller shockwave and two seconds' grace. On a front each fall costs your side two reinforcements; on a raid it costs one of your three lives, and on the last the portal takes you home in defeat. |
| **Special moves** | Hurting foes charges the 💥 meter; when it's full, unleash your weapon's special move. The world all but stops and it plays as a short cinematic: black bars, the move's name, a camera placed shot by shot, the light going out of the world, speed lines, a white impact frame and slow motion as it lands, with its hits counted and the damage totalled at the side. Everyone near your target (or the foe you're locked on to) is caught, nothing falls until the finisher, and you can't be hurt while it plays. Fire staffs call **Sunfall** (a sun drawn out of the sky and brought down), frost **Absolute Zero** (a field frozen in ice spires, then shattered), storm **Thunderking's Verdict** (a thunderhead's strikes, then one great bolt), arcane **Void Collapse** (a black hole drags them in, then bursts as light), and the mana sword **Mana Severance** (too-fast-to-see cuts, then a blade as tall as a tower). The **Demon Sword** (a black blade with crystal teeth; wings of red crystal open at your back while you carry it, and holding jump flies on them) calls **Blood Eclipse** (12.3 s): you walk forward on the wings, a slit tears open in the air on a great eye, you draw a blade of crystal out of it, raise it straight up over a sigil while it grows taller than the trees, and bring it down in a wall of red that leaves a trench across the field. The scythe's **Crimson Requiem** (10 s) is a duel, against the one you're locked on to or facing and nobody else, and worth three times the damage: a dash with a low sweep, cuts all the way round the foe, a dash through, a red moon bursting, an overhead chop, a beam that lifts them, an aerial spin, a storm of strokes rising to them, and a walk away past a red pillar. The daggers' **Stormfang** (10.2 s): the knives become blades of blue and gold lightning; a cut through each foe leaves an X burning on them, and all of them open at once when the blades are crossed; up through them into the storm, both blades grown huge and brought down across each other; then two rows of lightning teeth rise out of the ground and shut as your arms do. The Worldbreaker's **Mountainfall** (9.6 s): the hammer breaks a burning ring round them, the next blow heaves the whole of that ground into the sky with everyone on it, you go up after it from one flying rock to the next, the hammer grows as broad as the land below and beats it back down, and a mountain rises out of the cracks with you on top. The Titan Gauntlets' **Titans' Applause** (7.2 s): two stone fists as big as houses come down one after the other, box them about the sky between them, and clap. The spear's **Heavenfall** (7.1 s): you throw it up through the clouds, go up after it, and ride it back down grown as long as a tower. The Aether Cannon's **Starbreaker** (7.1 s): one shot through a row of rings carries them all the way to a star, which bursts. The Apprentice Wand's **Beginner's Luck** (8.3 s): the spell goes pop, you look down the end of the wand to see why, and it drags you across the sky spraying stars until it all goes off as fireworks. The Oak Staff's **Elderwood** (7.7 s): roots run out from the planted staff, a great oak comes up under them and holds them in its branches, turns gold and lets go of every leaf at once, and leaves a sapling. Each grimoire has its own. The Worn Grimoire's **Full Stop** (8.3 s): a page slides out under everyone's feet, a red pen as tall as a tower rings them and strikes them out one by one, the caster crumples the page up with them in it, and the pen comes down on that, point first. The Hearthfire Grimoire's **Once Upon a Blaze** (8.2 s): the book lands open, as wide as a village green; a village of cut paper stands up out of it round them; one ember is blown off the caster's palm onto a roof, it all burns, and the book is clapped shut. The Runebound Codex's **The Word Unbound** (8.2 s): the three iron bands that hold it shut burst, fly out as wide as a house and turn about them with lightning leaping across; what they were keeping in is written on the sky in seven strokes, and comes down through all three. The Moonlit Grimoire's **Read by Moonlight** (9 s): silver ink runs out into a still lake, a moon comes up behind it to read by, everyone the words reach turns to silver, the caster walks through them across the water to the end of it, and shuts the book. The Abyssal Grimoire's **The Unwritten** (8.7 s): the book goes by itself, lands open under them with nothing in it but the dark, hands come up and take them in, it shuts, an eye opens on the cover, and it throws them back out at the sky. The Gale Fans' **Dancing Tempest** (9.5 s): one sweep and everyone's adrift; you dance out to each and back, and seen from above the wind you leave is a flower; it folds up round them, two fans as tall as towers open at your back, and they sweep when your arms do. The Spirit Chains' **Heaven's Fetters** (9.3 s): the chains run under the ground, come up in a ring and string everyone up; you throw the last two into the sky, they catch on something, and in three heaves you haul the anchor heaven hangs from down through the clouds onto them, and shut your hand. The Sealing Tags' **Ninefold Seal** (10.1 s): they're wrapped in paper, nine seals as tall as towers come down round them, nine more press down on them from above, and the whole place folds up into one slip of paper, which you catch between two fingers, walking away, and burn. The bow's **Heavenpiercer** (10.1 s): your aura flares, dark fire breaks out on the foe, violet flame rises into a spirit archer as tall as a tower, it draws a bow of light and looses, the arrow's light winds round the foe, and the blast leaves a dome that shrinks to a ring. The **Stoneheart Staff** calls **Colossus** (15.3 s): a blow throws the foe into the sky, tendrils of rock break out of the earth, a stone titan climbs out with you on its brow, one great eye opens, light gathers in its jaws while spikes of light rain round it, and it looses a storm of fire. In a special move nobody but those caught in it stands between the camera and the action. The great moves (all but Crimson Requiem) hit everyone in a wide area: all those caught are taken up together with your target and struck by every blow. Glows (orbs, beams, pillars, domes) have energy flowing through them rather than being flat shapes, and the drakes, wyrms and phoenix are built smooth, with feathers and fins of light. Every great move is cut to a reference clip, beat for beat and at its length, with this game's own characters, creatures and names. More spells: **Rend Reality** (11 s: a cut leaves a slit in the air, two demon hands push out through it and pull it open, and you're taken into another world, a black sea under a burning sky and a black sun, where the foes stand on the horizon and fade one by one, and the world closes behind you), **Heavenbreak** (13.3 s: a sigil, the sword raised under a red moon, lightning from the blade and the sky, a sigil that opens round the moon and comes down, and the world floods red), **Crescent Gale** (two quick crescents of wind wrapped round the target, timed to its reference; the one spell of this book that doesn't stop the world), and these great spells that stop the world and play as cinematics of their own: **Pyre Beast** (14.2 s: a fire dash and a blow, a column of flame carries you high into the sky on the back of a phoenix of fire, a dark ball grows before its beak and is loosed down across the field, and a dome of fire swallows everything), **Hundredfold Palms** (10 s: palms counted 1, 2, 4, 8, 16 and 32, the last lifting the foe, then one final palm that throws them the length of the field), **Genesis** (30 s: everything goes dark but one spark between your hands; it goes up, stops, and the whole sky unfolds from it, stars and clouds of stars; you turn a galaxy with your hands and wind it up into a new star, bring that down over your head and throw it; it takes the foes up to go round it among its worlds, with you leading from a little world of your own, till it grows old and red and is a nova; and it all comes down as gold streamers, then a rain of golden meteors, then the heart of the star; flowers of light grow where it fell), **Skyfall Spiral** (17.8 s: a cloak of wind, a spinning strike, a drill of wind that carries the foe across the land, a sphere of wind pushed into them so high the land curves away, and a dome of fire where they land), **Twin Thunderfangs** (11.2 s: a run in with lightning in both hands, the foe carried off through the dark in a comet of it, the second hand hurled through the web it leaves, and one great bolt down through it all), **Tidewyrm** (11 s: hands slammed down, a wave that throws the foe up, a whirlpool over the field, water lances, and a water wyrm that takes them in its jaws and dives), **Black Pyre** (15.2 s: a black flame, alight only at its edges, let fall from your palm; it runs out round the foes, stands up in a wall and throws them into the sky; the whole field burns black, a mountain of it climbs to them, and then every fire on the field is drawn up into a black sun with them going round in its ring, which you shut your hand on and drag down), **Gravemoon** (17.5 s: rocks rise round the foe and pull together into a moon of stone around them; it burns as it falls, and you leap and split it with lightning), **Skyfang Drake** (18 s: a black blow throws the foe onto a crag, a ball of storm gathers over it, lightning comes down into your hand and becomes two drakes that wind round the ball and dive) and **Abyss Orbs** (14.5 s: black orbs fly out and strike, one becomes a staff, a ridge of black rock runs at the foe, lightning leaves the staff and closes on one point, and the ground is left cracked and burning). For playtesting, `SPECIALS_READY` in `src/engine/content.ts` starts every contract with the meter full and fills it three times as fast. |
| **Foes that think** | Fighters spread across their foes and close in from the sides. Archers and bone mages keep their distance, back off from blades, and step out from behind cover for a clear shot. Most foes hop aside from a missile they see coming. On fronts, some soldiers guard banners under threat, and the badly hurt fall back to regroup. The Bone Warlord charges, and calls up the dead when half beaten. |
| **Swordplay** | Soldiers fight each other in exchanges, not by swinging in turn on a timer: a blow may be the first of two or three, the last a heavy one that puts a man on his back; the one struck at sees it coming and may catch it on his shield and answer at once, or hop back so it cuts air. They step in to strike, give ground, sidestep between blows, and now and then crow over a kill. |
| **Armies** | Each nation fields its own soldiers: Aurelia's knights march behind gold-helmed paladins, Drakmoor sends black knights and orc brutes, Verdane fights with rogues and rangers, Frostmark with barbarians. The crypt's dead are hooded skeletons led by crowned necromancers. Allies still glow blue and foes red. |
| **Loading** | A loading screen (a turning gate, where you're headed, a progress bar and a tip) when the game opens, on the way into Magacia, and after the portal until the battle is ready to be seen; the arrival waits for it. |
| **Light** | Each place has its own time of day: a golden afternoon in Magacia, clear day on the plains, a hot low sun in the desert, a crisp pink morning in the snow, and dusk in the ruins. Gradient skies with the sun in them, warm light with cool sky-coloured shadows, and spells that light up what's round them. Cloud shadows drift across the land, the haze glows warm toward the sun, and the whole picture is graded for contrast and colour, all inside the materials' own shaders, with no extra pass over the screen. |
| **Battlefields** | Eight places, each laid out by hand and lived in: a farming village with a river and its bridge, a drowned marsh with a lantern-lit causeway, temple ruins among the dunes, a walled graveyard, a mountain pass with forts at either end, a stone ring by an ice-locked ship, a city wall to be stormed, and a broken keep under a torn sky. Windmills turn, wheat bends as you walk through it, sheep and crows scatter, lamps and chimneys burn. The rest of the cover is scattered afresh each outing. |
| **Armies with a plan** | Each side has a commander who gives its companies orders every few seconds: take a banner, come round its side, push on, hold, or give ground to a bridge or a gap. Soldiers find their way over bridges, through gates and through the breaches you make; archers shoot from towers; catapults and cannon look for the thickest crowd. In raids some of the dead climb out of the graves near you. |
| **Destructible cover** | On the battlefield, spells knock cover about: trees, columns and towers topple onto whoever is under them (and can take the next one with them), houses fall in on themselves, walls are breached, powder kegs go off in chains, and what's lit burns, spreads and comes down. Rocks shatter, and crystals burst and spill mana. Blasts leave scorch marks. The great spells and every special move's finishing blow break the ground itself: a crater is dug where they land (the bigger the spell, the wider and deeper), whatever stood in it is blown to pieces, the earth and rubble are thrown out, and those caught are hurled over the treetops. Craters stay for the rest of the fight, and low ground that's dug floods. Magacia's buildings are safe. |
| **Gear** | Your weapon (staff, grimoire or sword) sets the power of everything you cast; robes add health, mana and protection; spells go in slots 1 to 3. Carry spells of your weapon's own element and it **resonates**: one level for each (up to three), each level stronger (+10%, +22%, +36% power) and brighter, until at the third light climbs off the ground round your feet. |
| **Wardrobe** | The 🧙 button in Magacia turns the camera round to face your mage and opens the wardrobe: swap weapon, robe and the spells in each slot, and see them on at once. Under Look, hide the hat, cape or weapon (hidden gear still works) dye the robe, hat and cape, pick one of twelve outfits (wizard, plate, hooded cloak, furs, a duelist's tunic, a wayfarer's scarf and quiver, bright or black heavy plate, skeletons, an orc chieftain), and choose a hat for any bare-headed one: wizard hat, hood, straw hat, crown, plumed helm, bear hood, ragged hat, horned helm, or none. Drag the world to turn your mage round. |
| **Rank and unlocks** | Contracts pay gold, renown and experience (a quarter for a defeat). Renown raises your rank from Novice to Archmage, which opens better gear and, with a win in the tier below, harder contracts. Foes drop gold, mana and health on the field, and a victory can turn up a piece of gear in the spoils. |

### Controls

| | Phone | Computer |
| --- | --- | --- |
| Move | Left thumb joystick | WASD |
| Look / aim | Drag anywhere else (also while holding the staff button) | Drag with the mouse, arrow keys |
| Zoom | Pinch with two fingers | Mouse wheel |
| Attack (staff bolt, grimoire pages, sword swing) | 🪄 / 📖 / ⚔️ (hold) | Hold the mouse button, or J |
| Spells | The three buttons around it | 1 2 3, or Q E R |
| Blink | ✨ | Shift |
| Jump (with the Demon Sword's wings: jump, then hold to fly; let go to glide down) | ⤒ | Space |
| Talk | Tap the prompt | F, or click the prompt |
| Wardrobe | 🧙, top right in Magacia | Click 🧙 |
| Lock on | Tap a foe (tap empty ground to let go) | Click a foe, or T / Tab to cycle; X lets go |
| Special move (when charged) | 💥, top of the button fan | G or V |

## Running it

```bash
npm install
npx expo start          # then scan the QR code with Expo Go, or press a / i / w
```

Other commands:

```bash
npm test                # engine, simulation and bot tests (Jest + ts-jest)
npm run typecheck       # tsc --noEmit
npx expo lint           # ESLint
BOT_REPORT=1 npx jest bot   # how a bot fares on every contract, for tuning balance
```

## Project layout

```
src/app/                Routes (Expo Router): every file is a screen
  _layout.tsx           Root: game store, error and update banners
  index.tsx             Title screen: continue, or a new mage and school of magic
  play.tsx              The game: Magacia or a battle, HUD, panels, wardrobe, controls
src/engine/             Game rules as a pure reducer (no rendering)
  types.ts              Game types and the Action union
  content.ts            Spells, staffs, robes, ranks, nations, unit kinds, contracts
  game.ts               newGame(), reduce(), stats, ranks, contract pay and spoils
  saveFormat.ts / save.ts   Save format (tested) and on-device storage
src/world/              The real-time 3D world
  arena.ts              Magacia and the battlefields: ground, cover, banners, stations
  sim.ts                Movement, casting, weapons, portal travel, soldier and monster AI, banners, waves (no three.js)
  art.ts                The cartoon look: props, palettes, stand-in figures
  models.ts             Loads the character models (.glb) on phones and the web
  characters.ts         Animated characters: toon shading, dyed cloth, weapons, two-half animation
  gear.ts               The floating grimoire, the mana sword's hilt, blade and swing trail, portals
  vfx.ts                Spell effects: glowing particles, lightning
  cutaway.ts / moves.ts Special moves: the cutaway stage and its vocabulary; the six moves' scripts (no three.js)
  cutscene.ts           Shows a cutaway: its camera, darkness, flash, speed lines and props
  fxkit.ts / fxAtlas.ts Textured effect cards: the effects atlas and flipbooks (hit sparks, explosions)
  places.ts             The eight battlefields, piece by piece
  scenery.ts, terrain.ts, backdrop.ts, life.ts   What stands there, the ground and grass, the horizon, what lives there
  nav.ts, command.ts    How soldiers find their way, and the orders each side's commander gives
  rubble.ts             Breaking cover: shudders, toppling trees, flying chunks, scorch marks, crater debris
  arms.ts, arms2.ts     Each weapon's combo, and its heavy, air and dash attacks
  scene.ts              three.js scene: draws the sim, camera, effects
  runtime.ts            Turns simulation events into reducer actions; HUD snapshot
  GameCanvas.tsx        expo-gl view running the frame loop
  renderer.ts           three.js on expo-gl, for phones and the web
  input.ts / keyboard.ts    Shared input state; keyboard and mouse on web
src/components/         HUDs, shop and contract panels, touch controls
src/store/              React context around the reducer, with autosave
src/errors.ts           Shows errors on screen instead of crashing
src/updates.ts          Over-the-air update checks (expo-updates)
```

## Building and publishing

GitHub Actions (Actions tab, "Run workflow"):

- **CI** runs typecheck, lint and tests on every push.
- **iOS sideload IPA** builds an unsigned `.ipa` and attaches it to a GitHub Release, for Sideloadly or AltStore.
- **Publish update** ships game code over the air to installed apps (needs the `EXPO_TOKEN` secret).
- **Publish web** deploys the web version to EAS Hosting.
- **Expo update setup** was the one-time link to the Expo project; it has been run.

## Credits

Characters, animations and weapons: KayKit Character Packs (Adventurers, Skeletons), KayKit Mystery Monthly characters (Paladin, Black Knight, Orc Brute), KayKit Character Animations and KayKit Fantasy Weapons Bits by Kay Lousberg, CC0. What stands on the battlefields: KayKit Medieval Hexagon Pack, Forest Nature Pack, Dungeon Remastered and Halloween Bits, also by Kay Lousberg, CC0. See `assets/models/CREDITS.md`.

The great summons (colossus, storm drake, water wyrm, archer of light, phoenix): original to this game, made with Meshy AI and finished in Blender. See `assets/models/CREDITS.md`.

Icons: the glyphs on the badges are from [game-icons.net](https://game-icons.net) by Lorc, Delapouite and the other contributors (CC BY 3.0), set in badges drawn by `scripts/make-icons.cjs` (each icon's glyph is named in `scripts/icon-glyphs.json`).

Effects: Kenney's Particle Pack (CC0), and Sinestesia's "Hit Animation" and "2D Explosion Animations #2" from OpenGameArt (CC0), packed into `src/world/fxAtlas.ts`. More of Kenney's Particle Pack (CC0), and the "FlameBlast" and "Fire" sprite sheets from [Babylon.js Assets](https://github.com/BabylonJS/Assets) (CC BY 4.0; turned to greyscale and resized), packed into `src/world/fxAtlas2.ts` by `scripts/pack-fx.py`. The thrown slash is from "[Slash Effect Collection](https://opengameart.org/content/slash-effect-collection)" by MetaShinryu (OpenGameArt, CC0), packed into `src/world/fxAtlas3.ts` by `scripts/pack-slash.py`.

Music: "Battle Theme A" and "Town Theme RPG" by cynicmusic (cynicmusic.com, pixelsphere.org), and "The Final Battle" by skrjablin, all CC0, from OpenGameArt. Sound effects: SFX Kit by Wyzowl (CC0). Details in `assets/audio/CREDITS.md`.

## Where to go next

- Real models for Magacia's buildings and props (the characters already use them).
- Sound and music (`npx expo install expo-audio`).
- More contracts, nations and biomes; enemy mages; named bosses with their own attacks.
- More to do in Magacia: a training yard, rival mages, a guild hall that grows with your rank.
