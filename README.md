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
| **Magic** | A free staff bolt (hold to fire), three spell slots with mana and cooldowns, and Blink, a short teleport that also dodges. Forty-seven spells to learn across eight elements (fire, frost, storm, arcane, earth, wind, shadow and light), from a firebolt to an eclipse. Fire burns, frost slows, lightning leaps between foes. Aim with the camera: the ring under a foe shows who you'll hit. Or tap a foe to lock on: everything you cast goes to it, and the camera keeps it in view. |
| **Weapons** | **Staffs** fire a free bolt. **Grimoires** float at your shoulder and throw pages that home in on foes: two, then a fan of three that each seek a different foe, and every fourth cast a Page Storm that slices through everything around you. The **Mana Sword** is a blade of light that runs on your mana: it lights when you swing, drinks mana while lit (none comes back until it's out), costs a little more per swing, and gutters out when you run dry. Three-swing combos end in a spin, it dashes you in to a foe a few steps off, cuts through cover, and turns missiles from the front back at whoever loosed them. |
| **Portal drop** | Accepting a contract wakes Magacia's portal: it pulls you in. The fight starts without you; a few seconds in, a portal tears open in the sky over the thick of it and you fall out, steering with the stick, and land with a shockwave that flattens the foes around you. |
| **Falling** | Nobody dies on a contract: struck down, you come apart into light and are drawn up a beam into a portal overhead. Five seconds later another opens over your side's muster point and you drop back in, landing with a smaller shockwave and two seconds' grace. On a front each fall costs your side two reinforcements; on a raid it costs one of your three lives, and on the last the portal takes you home in defeat. |
| **Special moves** | Hurting foes charges the 💥 meter; when it's full, unleash your weapon's special move. The world all but stops and it plays as a short cinematic: black bars, the move's name, a camera placed shot by shot, the light going out of the world, speed lines, a white impact frame and slow motion as it lands, with its hits counted and the damage totalled at the side. Everyone near your target (or the foe you're locked on to) is caught, nothing falls until the finisher, and you can't be hurt while it plays. Fire staffs call **Sunfall** (a sun drawn out of the sky and brought down), frost **Absolute Zero** (a field frozen in ice spires, then shattered), storm **Thunderking's Verdict** (a thunderhead's strikes, then one great bolt), arcane **Void Collapse** (a black hole drags them in, then bursts as light), grimoires **Thousand Pages** (a storm of cutting pages, and a giant book clapping shut), and the mana sword **Mana Severance** (too-fast-to-see cuts, then a blade as tall as a tower). The **Demon Sword** (a black blade with crystal teeth; wings of red crystal open at your back while you carry it) calls **Blood Eclipse** (about 7 seconds): the wings open and carry you up in front of a black sun, a great blade of crystal grows out of the sword held over your head, and you come down with it point first and end crouched on its hilt before it breaks apart. The scythe's **Crimson Requiem** (about 8 seconds): you draw the point of the scythe along the ground, stand it upright and let it toll three times; on each toll you are beside another foe, and the stroke you leave stays hanging in the air with them held in it. Then you go up turning like a wheel, come down through the middle, and all the strokes open at once. The daggers' **Stormfang** throws both knives up to catch the lightning, then makes six cuts through the foe too fast to follow, each leaving an afterimage where it began and a line of light where it went, until the lines make a star; you stop outside it with your back turned, cross the blades, and the star goes off. The bow's **Heavenpiercer** looses one arrow straight up that opens three rings of light in the sky, one under another; you run, leap, and at the top of the leap a bow of light as tall as a house draws with yours and sends a second arrow over the rings and down through them, each one breaking as it passes and making the arrow more. The **Stoneheart Staff** calls **Colossus**: the ground under your own feet stands up as a titan of stone and lifts you on its brow to the height of a tower; crags pen the foe, the field's loose rock flies together overhead into a fist the size of a house, and it comes down with your swing of the staff; then the titan sinks back and sets you down. In a special move nobody but those caught in it stands between the camera and the action. More spells: **Rend Reality** (three cuts, stepping round the foe, each left open as a slit in the air; you let go of the sword and it hangs point down; the slits open on a black sun and a hand comes out of each to draw in what it holds; you take the sword back and they shut), **Heavenbreak** (the blade driven into the ground, red cracks running out along it and then up into the air; pulled free, the world hangs in loose pieces with the foes tilted in them; you walk through, touch one piece with the point, and it all falls), **Genesis** (a mote of night in one hand and a mote of day in the other, let go; they rise turning about each other while the sky goes out and the stars come up; they touch, there's a held breath of nothing, a seed of white, and then the first morning crosses the field as a line of light, carrying up everyone it catches and leaving the ground green and gold), **Crescent Gale** (two quick crescents of wind wrapped round the target; the one spell of this book that doesn't stop the world), **Pyre Beast** (a hand to the ground, a ring of fire, and a lion of flame stands up behind you; you ride it across the field, every bound leaving the ground burning; it leaps the foe, raking them, and you leave its back at the top of the leap while it circles below and its fire is drawn up into a whirl; you come down the eye of the whirl staff first, and afterward what's left of the lion is small enough to put its head under your hand), **Skyfall Spiral** (you run a tightening ring round the foe until your wake is a whirlwind, then run up its wall and off the top; the whole column follows you into the sky with the foe strung along it, and comes down behind you like a lash, cracking them against the ground one after another), **Twin Thunderfangs** (two bolts come down into your open hands and stay as hooked blades of lightning; you throw them wide, they close round the foe like jaws, cross behind them and come back through them into your hands, and brought together overhead they call the bolt) and **Hundredfold Palms** (one palm, then two, four, eight, each leaving its print of light hanging in the air where it landed, until the foe stand inside a shell of a hundred lit hands; you step out, turn away, bring your own hands together, and every print lands again at once); and five **great spells** that stop the world and play as cinematics of their own, like a special move, each about eight or nine seconds with you in it from first to last: **Tidewyrm** (you turn once trailing a ribbon of water and plant the staff; the ground under the foe goes to deep water; you run the rim of the whirlpool against the current, leap, and the wyrm comes up under you and carries you up on its crown; those caught rise in a ball of water, and you step off into the air as it dives through them), **Black Pyre** (a black flame on your open hand, let fall; it runs along the ground to the foe and closes round them in a ring; you walk the burning line, raise both hands and the ring climbs into a pyre taller than the trees; a closed fist folds it to one point of dark, and the point goes off), **Gravemoon** (slabs of stone stand up round the foe and lean together into a cairn; you walk to it under a rising moon and lay a hand on the stone, then turn your back and walk away while the moon comes down and sits on the grave), **Skyfang Drake** (lightning comes down your staff and winds up round you as a drake; you run at the foe with it flying over your shoulder, throw it forward, and it takes them up in its jaws, turns a loop over the field and comes down nose first) and **Abyss Orbs** (your shadow runs out like ink and six black orbs rise from it about your knees; as you walk they drop into the ground one by one and come up under the foe as spikes of black rock; a raised hand calls them together overhead into one, and a closed hand makes it drink everything in and give it back). For playtesting, `SPECIALS_READY` in `src/engine/content.ts` starts every contract with the meter full and fills it three times as fast. |
| **Foes that think** | Fighters spread across their foes and close in from the sides. Archers and bone mages keep their distance, back off from blades, and step out from behind cover for a clear shot. Most foes hop aside from a missile they see coming. On fronts, some soldiers guard banners under threat, and the badly hurt fall back to regroup. The Bone Warlord charges, and calls up the dead when half beaten. |
| **Swordplay** | Soldiers fight each other in exchanges, not by swinging in turn on a timer: a blow may be the first of two or three, the last a heavy one that puts a man on his back; the one struck at sees it coming and may catch it on his shield and answer at once, or hop back so it cuts air. They step in to strike, give ground, sidestep between blows, and now and then crow over a kill. |
| **Armies** | Each nation fields its own soldiers: Aurelia's knights march behind gold-helmed paladins, Drakmoor sends black knights and orc brutes, Verdane fights with rogues and rangers, Frostmark with barbarians. The crypt's dead are hooded skeletons led by crowned necromancers. Allies still glow blue and foes red. |
| **Loading** | A loading screen (a turning gate, where you're headed, a progress bar and a tip) when the game opens, on the way into Magacia, and after the portal until the battle is ready to be seen; the arrival waits for it. |
| **Light** | Each place has its own time of day: a golden afternoon in Magacia, clear day on the plains, a hot low sun in the desert, a crisp pink morning in the snow, and dusk in the ruins. Gradient skies with the sun in them, warm light with cool sky-coloured shadows, and spells that light up what's round them. Cloud shadows drift across the land, the haze glows warm toward the sun, and the whole picture is graded for contrast and colour, all inside the materials' own shaders, with no extra pass over the screen. |
| **Battlefields** | No two contracts are fought over the same country: rolling downs, a marsh of pools to wade, dune ridges, terraced ruins, a snowbound pass between high sides, a field of barrows, a siege fought uphill, and desert split by cracks the sea has come into. Cover stands in woods and boulder fields with open ground between, great crags mark the way, and each army has its camp. The ground is laid out afresh each outing. |
| **Destructible cover** | On the battlefield, spells knock cover about: trees topple, rocks and walls shatter into rubble, and crystals burst and spill mana. Blasts leave scorch marks. The great spells and every special move's finishing blow break the ground itself: a crater is dug where they land (the bigger the spell, the wider and deeper), whatever stood in it is blown to pieces, the earth and rubble are thrown out, and those caught are hurled over the treetops. Craters stay for the rest of the fight, and low ground that's dug floods. Magacia's buildings are safe. |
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
  rubble.ts             Breaking cover: shudders, toppling trees, flying chunks, scorch marks, crater debris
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

Characters, animations and weapons: KayKit Character Packs (Adventurers, Skeletons), KayKit Mystery Monthly characters (Paladin, Black Knight, Orc Brute), KayKit Character Animations and KayKit Fantasy Weapons Bits by Kay Lousberg, CC0. See `assets/models/CREDITS.md`.

Effects: Kenney's Particle Pack (CC0), and Sinestesia's "Hit Animation" and "2D Explosion Animations #2" from OpenGameArt (CC0), packed into `src/world/fxAtlas.ts`. More of Kenney's Particle Pack (CC0), and the "FlameBlast" and "Fire" sprite sheets from [Babylon.js Assets](https://github.com/BabylonJS/Assets) (CC BY 4.0; turned to greyscale and resized), packed into `src/world/fxAtlas2.ts` by `scripts/pack-fx.py`.

Music: "Battle Theme A" and "Town Theme RPG" by cynicmusic (cynicmusic.com, pixelsphere.org), and "The Final Battle" by skrjablin, all CC0, from OpenGameArt. Sound effects: SFX Kit by Wyzowl (CC0). Details in `assets/audio/CREDITS.md`.

## Where to go next

- Real models for Magacia's buildings and props (the characters already use them).
- Sound and music (`npx expo install expo-audio`).
- More contracts, nations and biomes; enemy mages; sieges with gates and walls; named bosses with their own attacks.
- More to do in Magacia: a training yard, rival mages, a guild hall that grows with your rank.
