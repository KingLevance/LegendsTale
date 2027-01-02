This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## This project

LegendsTale is a landscape, real-time 3D game (Expo SDK 57, Expo Router, three.js on expo-gl). You are a mage for hire:
in the hub city of Magacia you buy staffs, spells and robes and take contracts at the Guild Board; a contract teleports
you into a battle (an army front with banners and reinforcements, or a raid of monster waves and a boss); pay, experience
and spoils raise your rank and open harder contracts. The look is rounded, bright and cartoony: keep it light and fun.

- `src/engine/` is the game rules as a pure, deterministic reducer (`reduce(state, action)`). No React or React Native
  imports here except `save.ts`, so everything else runs under Jest. All content (spells, staffs, robes, ranks, nations,
  unit kinds, contracts) lives in `content.ts`: adding a contract or a spell should mostly be a new row there.
- `src/world/` is the real-time world. `sim.ts` (movement, casting, soldier AI, banners, waves) and `arena.ts` (the hub
  and battlefields) are plain TypeScript and tested; `art.ts`, `characters.ts`, `vfx.ts` and `scene.ts` draw them with
  three.js; `runtime.ts` turns
  sim events into reducer actions; `GameCanvas.tsx` runs the frame loop. The sim never imports three.js, and the scene
  never changes the sim.
- `src/world/__tests__/bot.test.ts` has a bot play every contract. If you change combat numbers, run it with
  `BOT_REPORT=1 npx jest bot` to see how long battles take; it also catches battles that can never end.
- Every contract ends with a grade (S to D) from the harm you did a second against a par for the contract, the harm
  you took, falls, and the result: `src/engine/grade.ts`. The sim keeps the figures in `battle.report`. The bot must
  earn a B or better on every contract, so if combat numbers change and that test fails, retune `parDps` there.
- Touch input is a single full-screen layer (`src/components/TouchControls.tsx`) because React Native gives only one
  responder at a time; keyboard and mouse on web are in `src/world/keyboard.ts`. Both write into the shared `Input`.
- Where the fighting buttons are is all in `src/ui/buttons.ts` (its test keeps them on every screen and off each other). There
  are two layouts, `standard` and `ring`, chosen on the title screen and kept on the device (`src/ui/layout.ts`): place
  anything near them by `staffAt` and `footOf`, not by a number.
- When `GameState` changes shape, bump `version` and migrate in `src/engine/saveFormat.ts`, or old saves are dropped.
- Original characters, names and art only: the references are for genre and feel, not things to copy. Third-party
  assets must be CC0 or similarly free, and credited in `assets/models/CREDITS.md` (or `assets/audio/`), the README,
  and the in-game Credits page (`CREDITS` in `src/components/Credits.tsx`, opened from the title panel and the book’s Settings).
- Every spell is a staged script in `src/world/spells.ts` (an "Act": see `cutaway.ts`), run by the sim each step while
  the fight goes on: a cast script, and for missiles a `<spell>.hit` script played where it lands. They share the
  special moves' vocabulary (`card`, `prop`, `bolt`, `sparks`, `shake`...) and deal their damage through the `ActKit`
  (`blast`, `freeze`, `stun`, `pull`, `stop` for hit-stop). Effect pictures are tiles and flipbooks in `fxAtlas.ts` and
  `fxAtlas2.ts`, all drawn instanced by `fxkit.ts` (one draw call a sheet). To check a spell's look, cast it in the
  browser and capture frames; don't judge it from the code.
  The first fifteen spells are in `spells.ts`; the second book (thirty-two more, four to each of the eight elements)
  is in `src/world/spells2.ts`, which also has the helpers for spikes out of the ground, things that fall and stand,
  and strikes shared out over a crowd (`share`). A new spell needs: its id in `SpellId`, a row in `SPELLS`, an Act of
  that id, a `CAST` clip in `scene.ts`, and an icon (`scripts/make-icons.cjs`, registered in `src/ui/Icon.tsx`).
  `spells.test.ts` holds each one to roughly its listed worth, so a retune that doubles a spell fails there.
  A third book (Rend Reality, Genesis, Crescent Gale, Pyre Beast, Skyfall Spiral, Twin Thunderfangs, Hundredfold
  Palms, Tidewyrm, Black Pyre, Gravemoon, Skyfang Drake, Abyss Orbs, Heavenbreak, Whiteout, Stillwind) follows; only Crescent Gale is an Act (`src/world/spells3.ts`). Add new spells after the
  second book's thirty-two (the test slices the books by position). Blood Draw (`spells6.ts`) is eight in one, chosen
  by the roll in `castSpell`; `secret` in its row keeps it out of the teachers' lists and the spoils. The Long Way Down
  and Subjugate are `secret` too: they're won on the King's Stair (steps 40 and 90) and nowhere else.
- Subjugate (`subjugate.ts`) does no damage. `subdue` in `sim.ts` decides what comes of it, by `maxHp` over your power
  (`OUT`, `KNEELS`), and puts people out through `damageUnit` with `faints` set, so nothing is counted as a blow: no
  damage in the report, no menace, no surge, one reserve each. `cowed` on a unit is how long it's kept on a knee. Its sounds are
  mixed by `scripts/mix-look-voice.sh`.
- Great spells (every one of the third book but Crescent Gale) aren't Acts: each is a cutaway (`src/world/spellcuts4.ts` to `spellcuts7.ts`, `tidewyrm.ts`, `whiteout.ts`, `stillwind.ts`, `bladechoir.ts`, `pyrebeast.ts`, `moves7.ts`), registered with
  `defineMove` under the spell's id. `castSpell` looks for `cutDef(spell.id)` first and, finding one, plays it through
  `beginCut(..., spell = true)` like a special move (the banner says GREAT SPELL; the surge meter is untouched). A big
  spell belongs here: seen from the gameplay camera, behind the caster, it reads as small and cheap however much is
  drawn. A quick, cheap spell cast every few seconds (Crescent Gale) stays an Act so it never stops the world.
- Choir of Blades: when each part of it comes, where every ring opens and where every sword lands and when, is `bladeway.ts`
  (nothing in it draws, so the script and the props go by the same tables); its props are in `props37.ts`, the hundreds one
  instanced draw each.
- Whiteout counts who's standing in its snow and sends a creature to suit: the thresholds, what a boss counts for and
  each one's share of the damage are the tables in `src/world/snowfield.ts`; when each creature does what is in
  `snowway.ts` (timetables and poses), how its bones follow in `snowkin.ts`, its props in `props24.ts`, and the script
  in `whiteout.ts`. The snow lying about is `Sim.snow`, drawn by `snow.ts`: any new material that stands outdoors gets
  it by calling `snowy(shader)` in its `onBeforeCompile` (those made with `paint` and `plastic` have it already).
- Tidewyrm leaves water lying (`Sim.flood`) for as long as that snow lies: where, how deep, how long and what wading does
  are in `src/world/floodwater.ts` (no drawing, tested); how it looks, and the wakes, rings, spray and floating, are in
  `flood.ts`. Foes are slowed by how far up them it comes and stay wet (so lightning goes from one to the next); you and
  your own side aren't slowed. Anything new that moves a foe about on foot should go at `wades(sim, u)` of its pace.
- The magical pets: what there are is in `src/engine/pets.ts`, how they look in `src/world/petlook.ts` (`makePet`): the
  light in each is found by the colours it's painted in, so it goes on working once they've bones. Their models carry
  three numbers a point (red: thin, green: wing, blue: sky seen) put there by `scripts/prep-pets.py`. Nobody's given one
  yet. In a test page, `__makePet(kind, age)` makes one. The ice the hare leaves is the ground's, not
  hers: `src/world/petfrost.ts`, in the scene by itself (`PetView.frost`), laid where she lands, stops or thumps.
- The Pet Room (Lantern House): `src/world/petroom.ts` has where things are and what the pets that aren't with you do
  (`sim.den`; no three in it, so it's tested), `src/world/petden.ts` draws it, `src/engine/petroom.ts` is Mr. Tuck's talk.
  Their models are loaded for that room only, and let go of on the way out (`forgetModel`). The world doesn't stop in there
  while a panel's up, as it does everywhere else.
- Sky fishing (the Sky Dock, off the southwest edge of the plaza, kept by Reed): `src/engine/fishing.ts` has the rods,
  the baits, what comes up and how often, `hero.fishing`, and Reed's words. `src/world/fishing.ts` has where the dock is,
  the walkable strips and a cast moment by moment (`sim.fish`, one button for all of it: `press`, `stepFish`). Neither has
  three in it, and both are tested. `src/world/dock.ts` draws it all, and `src/components/Dock.tsx` is the talk, the
  shop and what's on the screen while you fish. What to keep true:
  - Everything on the dock is placed by `dockAt(along, side)`. The bay is cut out of the ground by `shoreline`, after
    everything else in Magacia has been placed, so moving the dock doesn't move the rest of the city.
  - `rollCatch` is rolled and saved the moment it's hooked (the `hooked` event), not when it lands in your hands.
  - A bottle only has a spell a teacher sells for gold, and one you haven't got (`bottled`). In testing mode it goes by
    `hero.kept.spells`. With none left, there are coins in it.
  - What it's worth: with the free rod, ten minutes' steady fishing is about 13 worth of snacks (an ordinary baby needs 10
    to be a teen) and a scroll every 12 or 13 minutes; with the best rod and bait, about 2.4 times that. Bait costs more
    than the gold that comes up, so it's never a way to earn. Work it out again if you change `odds` or `waitFor`.
  - Fishing has a level of its own (`skillOf`, 1 to 10, `hero.fishing.skill`), and only catching things raises it. Rods and
    bait each want a level as well as gold (`skill`): the best rod is about an hour's fishing off, however rich they are. A
    catch gives ordinary XP too (`xpOf`), more as that level goes up, and always well under what fighting pays for the time.
  - Reed never says where the animals come from, and nobody in the city knows.
  - Magacia's sea is clouds (`GroundLook.cloud`, `cloudPaint` in terrain.ts): the same one flat piece the water was.
- Pyre Beast's times, its phoenix's path and how it holds itself are tables in `src/world/phoenixway.ts`; the phoenix is
  drawn in `phoenix.ts` (one model, bent in the vertex shader: the one ridden, the vast one and the little one), its
  other props are in `props25.ts` and the script in `pyrebeast.ts`. Upright, its wings go up and down with `sweep`.
- The Long Way Down (`longwaydown`) is the King's Stair, built under whoever's caught and brought down on them. When
  everything in it happens, who's waiting at which height and how the caught go up are the tables in
  `src/world/stairway.ts`; the stones, the steps, the top and the sky are in `tower.ts` (the stones are one instanced
  mesh, moved in the vertex shader: `lift`, `sink` and a scatter worked out once at the blow), the six stone figures at
  the doors in `stonekin.ts`, the script in `longwaydown.ts`. The figures are the game's own foes, simplified, with light
  and dark in the vertices and no textures: `scripts/pack-echoes.mjs` takes them out of the running game. Its sounds are
  mixed from the ones already in `assets/audio/voices` by `scripts/mix-tower-voice.sh`. A boss isn't put inside the
  tower: it goes up a little to one side, so it can be set down where it stood.
- Reference clips are the script. When the user gives a clip for a move, match it frame by frame: the same length, the
  same beats in the same order and timing, the same choreography and camera cuts. Pull a 3–4 fps sheet of the clip, write
  the beat list with times, and code to it. Use this game's own characters, creatures, effects and names: never a
  borrowed name, and no copied characters (no fox beast or anything like it; use the lion, titan, giant, serpent and
  other props here). `camAt`'s 7th argument is a field-of-view offset added to the base 62°, not degrees. Capture every new scene (see below) and look at
  the sheet before shipping: props near the lens fill the frame, and every per-frame `light` competes with `key`.
  The scenes live in `moves5.ts` to `moves7.ts` (weapons) and `spellcuts3.ts` to `spellcuts6.ts` (spells).
- What those scripts lean on (cutaway.ts): the caster is moved every frame with `stand` and can be tipped with
  `tumble(tilt, roll)` (a somersault); `ribbon(...)` is the stroke a blade leaves, an arc that follows the swing (flat
  ring, helix with `k`, coil with `m`); `solo(v)` keeps everyone but one victim from standing in front of the lens;
  `apart()` hides everybody but the caster and those caught (call it for the middle of the move, not the first and
  last quarter second); `key()` after the shot is set puts a light on the lens's side, without which a face in a
  darkened world is a black shape (a `light` at the caster's own middle lights nothing that faces the lens).
- Their props are in `props4.ts` and `props5.ts`: `ribbon`, `echo` (an afterimage figure; `.h` its pose), `lion`
  (Pyre Beast's maned beast on all fours; `.h` jaws, `.k` rears its head), `moon` (a cracked burning ball; `.h` heat,
  `.k` how much is still black), `tear` (a rip in the air facing the lens: `.h` shut to open, `.k` lean, `.m` ragged;
  made enormous and set behind everything, it's a black backdrop for a place outside the world), `eclipse` (a black
  sun and a horizon line; `.m` hides the sun), `claw` (a hand of shadow on a rope of strands; `.n*` its palm's
  facing), `greatblade` (`.h` its roll: yaw for flat-on to a lens behind the caster, yaw + π/2 seen from the side) and
  `shards`. The camera's far plane is short: something 80 away isn't drawn, so keep a sky object within about 50.
- A cutaway's camera is lifted (`CutStage.aim`) until its line to what it's on clears the ground between, so low
  shots on rolling ground aren't all hillside. Flat `floor` cards still get buried in dips: for anything wide on the
  ground use the `pool` prop (it follows `terrain.at`, set each frame in `cutscene.ts`) or many small cards. A `bolt`
  is one ribbon turned to the eye, mitred at its bends (`Bolts` in `vfx.ts`): still, shoot along-the-beam moments from
  the side.
- Giant props are in `src/world/props3.ts`: `giant` (a spirit warrior, the knight model in a ghost shader; `.h` picks
  its deed: 0 stand, 1 draw, 2 loose, 3 raise, 4 chop, 5 thrust), `eye` (`.h` 0 shut to 1 open), `behemoth` (`.h` fans
  its tails), `serpent` (a dragon along a Bezier from the prop's start to its head; the head is about 7 × r long, so
  keep the lens 15 or more away) and `pool`. Don't put the camera inside a `cloud` prop: the frame goes white.
- Flight (the Demon Sword): `src/world/wings.ts` has the button and the flying (`Player.wings`, null on the ground); the
  stoop, the dash and roofs are in `stepPlayer`. While it isn't null, `moveBody` is given a height (`over`) and lets you
  past whatever's lower. The body's lean is `leanInto` in `scene.ts`; the wings' beat and the pose, `ch.wing` in
  `characters.ts`. Its test is `wings.test.ts`.
- A weapon can name its own special move with `StaffDef.special` (the Demon Sword's `bloodeclipse`), over the one its
  kind and element would give. The Demon Sword's wings are `crystalWings` in `characters.ts` (`opts.demon`), on the
  chest bone; a +x half is swept back by a positive turn about y. A dark chain prop (lightness under 0.2) is drawn as a
  claw of shadow in a glow of its own hue, not paled to white. The `beast` prop (props2.ts) is Pyre Beast's flame
  creature; a spell's camera is the player's, behind them, so anything big a spell raises beside the caster should
  stand well out to the side and a little ahead, or only its back is seen. Other big props: `titan` (Colossus) and `bow`
  (Heavenpiercer); `planet`, `giant`, `behemoth` and `eye` are no longer used by any script. Each prop is its own draw calls: keep a spell under ~130 at its peak.
- Soldiers' fights are exchanges (see `openAttack`, `foresee`, `strike` and `answer` in `sim.ts`): what the one struck
  at will do (take it, parry, hop back) is settled as the blow starts (`fate`), so both can act it out; blows chain
  (`chain`, `swing`), a heavy one floors (`down`), and nobody starts a swing into one already coming at him. The
  scene picks clips from those fields in `drawUnit` (`HEAVY`, `RIPOSTE`, `ON_GUARD`...). `MELEE_PACE` scales the harm
  so armies still wear each other down at the old rate: if the rhythm changes, check an unattended battle and the bot
  test still come out about the same. To judge a change, film a pair in the browser and look at the frames.
- Characters are KayKit models (`assets/models/a_*.glb`): JPEG textures only (decoded in JS by `models.ts`, since a
  phone's GL view has no image decoder), loaded before the world starts. If one fails, `scene.ts` falls back to the
  simple figures in `art.ts`. Cloth colour comes from swatches in the texture (`DYE_AREAS` in `characters.ts`).
  The bodies carry no animation of their own: every clip is in `assets/models/anims.glb`, one library for all of them
  (the packs share a skeleton), and the hero's weapon models are in `w_weapons.glb`. Both are built by
  `node scripts/pack-models.mjs` from the KayKit packs (paths at the top of the script): to add a clip or a weapon, add
  its name there and re-run it. Don't quantize the weapons (the game takes their geometry as it is).
- Each nation fields its own army: `ROSTERS` in `characters.ts` says which model a nation (or a raid's monsters, by
  contract id) uses for a soldier, archer or champion, and `scene.ts` asks `rosterModel` for both the near figures and
  the crowd's stamps (`GameCanvas` preloads just the battle's rosters). To add one: put its file in `RECRUITS` in the
  pack script (it gives the model one material, so the game can fold the whole figure into a single draw: check with a
  capture that a new figure is one mesh, or two with glowing eyes), name it in `MODEL_FILES`, give it a `WHITE` texel
  (a near-white spot of its texture, for folding in what it holds) and, if it is built on the pack's larger rig, a
  `MODEL_FIT` scale.
- The ten weapons that aren't a staff ("the arms": chains, scythe, gauntlets, bow, spear, daggers, hammer, fans,
  talismans, cannon) each have a chain of basic blows, scripted in `src/world/arms.ts` as Acts named
  `arm.<kind><step>` (the sim's `ARMS` keeps only timing and footwork), and a special move in `src/world/moves2.ts`
  (`MOVE_OF` in `moves.ts` says which). Their stage props (chains, great weapons of light, crescents, seals,
  whirlwinds, crags) are in `src/world/props2.ts`. The camera sits behind the hero, so an effect in front of them
  has to be big or set wide to be seen at all.
  The spirit chains in hand aren't a model but alive (`liveChains` in `characters.ts`): a string of points drawn each
  frame toward a slithering curve, raised like a snake at rest and streaming out behind on the move. To change how
  they're carried, change `CHAIN_REST` or the wave there, and film the hero standing, running and stopping.
  A blow with a long weapon has to be played on the whole body (`whole: true` in the scene's `CAST`): the arms alone
  drop the hips' turn and the lunge, and the weapon hardly moves. `from` joins a clip part-way (skipping a slow
  wind-up) and `then` follows one gesture with another (the bow: draw, then release).
  The scythe at rest isn't in the fists: `backCarry` in `characters.ts` lays it across the back of the shoulders and
  bends the right arm to its shaft after the clips have run (`CARRY_GRIP`, `CARRY_RUN`, `CARRY_SLIP`), brings it down
  into the hands while a blow or cast plays, and the scene lights flame along its blade (`Character.aura`). The bow
  is turned in the hand between `BOW_REST` and `BOW_AIM` while a bow clip plays, and a thrown seal is the `'tag'`
  prop (flat, lengthwise), not the standing `'seal'`. The carry's arm is solved twice a frame (closing the fist
  moves the palm): solved once, the shaft sat forward of its mark, through the back of the neck.
  A giant weapon of light (`great()` in `props2.ts`) is turned about its own length by the prop's `.h`, which is a
  heading in the world: add the caster's `c.yaw` to it, or the blade faces wherever the map happens to point.
- Two more arms are won on the King's Stair (`from: 'stair'`: never sold, never in the spoils): the Tenth Step (a spear) and
  the Long Shadow (a scythe). Their models are built in code to the pack's own sizes (`stairarms.ts`; `armsFor` picks them
  by `opts.staff`), they fight with their kind's blows, and what each does besides is in `stairblows.ts`. The glaive
  counts blows that land (`kit.landed`, called by `struck` and `quake`: a script that hurts any other way has to call it
  itself) on `player.steps`; the scythe starts a second Act, `shade.<blow>`, beside every blow. Their specials are
  `mindthestep.ts` and `afraid.ts`. In each the timetable is a module of its own that draws nothing (`stairfall.ts`,
  `shadeway.ts`), which the script puts people by and the props (`lightstair.ts`, `shadeprops.ts`) put light and shadow by,
  so a beat's moved in one place. The sim imports those two, so they mustn't import three. The `shade` is drawn as shapes
  in its shader (crisp at any size), on a sheet that follows the ground and hinges up off it.
  Their shots go through `shot` in `clearshot.ts`, which tries each from the other side and from higher up as well and keeps
  the one with least standing in the way: use it for any shot that has to work on every map.
- Battlefields aren't flat (`makeBattlefield` in `arena.ts`). Each contract has its own lie of the land (`LAND_OF`
  by biome, `LANDS` by contract id: shelves and banks, swells, dunes, a valley, a climb, knolls, hollows that hold
  water), with level ground kept round each muster and banner. The heights are measured once into `arena.grid` (2-unit
  squares) and `heightAt` reads that mesh, the same one `buildGround` draws, so what's stood on is what's seen;
  `slopeAt` gives the tilt (blob shadows lie to it). Don't assume level ground anywhere: put things at
  `heightAt(x, z)`, keep a camera above it (the scene does, after the cutaway and the opening shot have placed it),
  and remember a flat ring on a bank is half buried, which is why the banners and musters have pads. Cover is
  gathered into places of one kind, `crag`s are unbreakable landmarks, `tent`s are the camps, and `buildDressing` in
  `art.ts` scatters grass, stones and flowers that nothing collides with (three instanced meshes). To see a map:
  the overhead-and-ground captures with the mist off. A new contract needs a `LANDS` entry or it gets its biome's.
- Holdfast (`flailblows.ts` its blows, `holdfast.ts` its look and its chain, `ironremembers.ts` and `ironprops.ts` its special
  move) counts who it fells in `Player.iron`, and `TAKES` says which blows count. Its chain hangs and drags by itself
  (`liveFlail`) unless a script says where the ball is with `ballAt`, every step it has it: `step` forgets it each time.
- Commonwood (`ringblows.ts` its blows, `commonwood.ts` its look, `rootties.ts` who's tied to whom, `tieview.ts` how that's
  drawn, `manyroots.ts` and `woodprops.ts` its special move) is out of the hand while `Player.disc` is set, and `step` forgets
  that each time: whatever's got it says where it is with `fly`, every step. A new blow of yours ends the one before, so
  there's only ever one ring. `tieUp` ties two together (at most `TIES_MOST`), and `shareOut` is the only place a blow
  crosses a tie, once, so it can't go round in circles. A stance with the ring in it wants its own `rt` and `rk`. A cut that
  leaves something growing on the field sets `Cut.after` to an act. Elderhay's stump (`Battle.stump`) is `oldStump`.
- Winterkeep (`axeblows.ts` its blows, `frostaxe.ts` its look, `winterkeeps.ts` and `frostprops.ts` its special move)
  leaves whoever it fells standing: `Unit.kept` is how long they've left (less than 0: broken, and not drawn). They're
  dead all the same, and have been paid for; `stillKept` in `sim.ts` only puts off their falling over. `KEEPS` says which
  blows do it, and `ActKit.breakKept` breaks them. A quest that isn't the first of the teacher who gives it has `from`
  and `after` in `quests.ts`: use `giver(q)`, not `q.id`, for whose it is.
- How bodies move. The clips are only the bottom of it. Blows are lines of poses worked out in code (`cuts.ts` reads them; the
  sword's and the ring's are there, every other weapon's in `swings.ts`, the staff's shots and every spell in `casts.ts`):
  `hit` is when the blow's script does its harm, and may not be moved to suit the look. A pose is a `Stance` (`stance.ts`: x to
  the figure's left, y up, z ahead; hands in arm's lengths from the shoulder, feet in leg's lengths), put on by `poser.ts`;
  `both` and `grip` lay the left hand on what the right is holding. A new weapon wants its chain, `charge`, `heavy`, `air` and
  `dash` in `swings.ts`; a new spell wants a line in `SPELLS` in `casts.ts`. Each begins where the last was left. The jog and
  the walk backward are clips made in `gait.ts` as a model's got ready. `footwork.ts` is what the feet do between one way of
  going and the next (pulling up, turning about, taking off, landing, the plain dash).
  A soldier's blows, and how anybody's rocked by one, are in `foeblows.ts`: cut with `tell`, a blow is drawn right back early,
  held, and let go at the last moment, to land on the same beat. Going down and getting up is `falls.ts` (the body tipped about
  its feet, a stance on top). All of these are for whoever's within `WATCHED` metres (`scene.ts`); further off it's the clips.
  What a body does outside a fight (slipping a note under a door, writing, reading, going through a box, creeping, trying on a
  coat, fidgeting, listening) is a row in `deeds.ts`, laid over however they're standing through `aside`; `deedOf` says which is
  yours just now, from what the game or the story's doing. If the words say somebody does something, give them one.
  `poser.ts` works on a small copy of the bones and puts it to the figure once: turning real ones one by one is a third of a
  phone's frame (and it sets their four numbers without telling three.js, which would work three angles out of them each time). To
  compare what two builds cost, see to it that both fight the same battle: a spark more in the drawing takes a number out of the
  same hat as the sim, and it goes another way.
- Resonance (`resonanceOf` in `engine/game.ts`): each of the three carried spells that is of the weapon's own element
  is a level. `battleStats` multiplies the weapon's power by `RESONANCE_POWER[level]` (so everything cast is
  stronger), and the screens hand the level to the scene in `Look.resonance`: `resonate()` in `scene.ts` hangs a haze
  and motes of the element's colour along whatever is in each hand (or on the grimoire), turns up the glow of the
  pack weapons' own material, adds a flare on a beat at level 2, and light climbing off the ground with a ring on
  each beat at level 3. It is all drawn with the shared particle pool: no new draw calls. The wardrobe, the spell
  shop and the battle HUD say what level you're at and mark matching spells with ✦.
- Pell's feather is part of the main story, not one of `QUESTS`: when it's asked for, and every word of it, is in
  `src/engine/feather.ts` (`pellWaiting` is what's next), saved as `story.feather`. On the field it's `battle.feather`
  (`world/featherpost.ts`, drawn by `featherview.ts`). Nobody who's already got the six clues is sent back for it.
- A weapon's badge is `weaponIcon(staff)`: the kinds that come in more than one element (`staff`, `grimoire`, `sword`,
  `spear`) have a badge for each (`staff_fire`). A badge is always the color of its element. A new one of those kinds, in an
  element it hasn't come in before, needs its badge made (`scripts/make-icons.cjs`) and registered in `Icon.tsx`.
- What beats what is the `WHEEL` in `src/engine/affinity.ts`, and so is which nation's soldiers, and which of the dead, are
  what. A form's element is in its row in `outfits.ts`, a hunt's or a step's in theirs. It's all worked out in `damageUnit`
  and `damagePlayer`, so a new spell needs nothing done; a new form or foe wants an `element`. A test that measures what a
  spell does should give its foes `element: undefined`.
- A soldier's blow is played with `ch.strike(clip, windup, hitAt, body)`: the clip is paced so its blade meets its
  mark exactly when the sim lands the blow, then runs on at its own speed, so the swing carries through. Each clip's
  contact point is its own (`HIT_AT` in `scene.ts`: a cut across lands at 27% of its clip, a chop at 55%); a new
  clip needs its own, measured (the end of the blade tip's fastest stretch), never a shared guess. A guard isn't
  raised until the fighter's own swing has gone through (`FOLLOW_THROUGH`), and a blade swung near you leaves a
  streak of light along its way.
- Front battles are sized by reserves, not by time, and three things in `sim.ts` set how long one lasts: `TICKETS`,
  `HERO_KILL` (a foe you fell yourself costs their side that many) and `BANNER_BLEED` (each banner held more than
  the other side bleeds their reserves every second). `BOT_REPORT=1 npx jest src/world/__tests__/bot.test.ts` prints
  how long each contract takes a bot (fronts about two and a half minutes, raids about two).
- What's destroyed in a fight stays destroyed (`rubble.ts`): felled trunks, rubble and scorch marks lie where they
  fell until the fight ends. They are each one instanced drawing with a cap (the oldest gives way), so the wreckage
  costs three draw calls however much of it there is. Keep it that way.
- Craters: `dig(sim, x, z, r)` in `sim.ts` lowers the battlefield's own height grid (`crater` in `arena.ts`; the
  grid is what's stood on and what's drawn), breaks all cover in the bowl (`blown`: it bursts, no trunk left) and
  queues the spot in `arena.dug`; `scene.ts` `redig` then updates only that patch of the ground mesh (heights,
  burnt colours, normals), hides the grass there, re-seats banners, and `rubble.dig` throws the debris. No new
  draw calls. Scripts reach it through `scorch()` (2.4 and wider digs, at 1.25 times the width) or `crater()` in
  `cutaway.ts`; a special move's kit digs half as wide again and hurls and hurts bystanders. Camps and unbreakable
  things are left alone; one blast digs at most 3.4 deep and the ground never goes more than 5.5 below where it
  began, nor under a pool's bed. Spell `radius` in `content.ts` is the size of everything a spell shows and hits:
  the rank 3 and 4 spells are meant to be enormous (16 to 22), so keep new great spells in that range.
- Mind the Step lets the ground down in ten rings of steps instead: `tiers()` in `cutaway.ts`, over `tiersAt` in `arena.ts`,
  which finds the grid corner nearest and how deep it'll go there. The grid's cells are 2 m and the rings are one, so what's
  dug is a plain cone, and `stonerings.ts` lays the stone over it (one draw call each, at most four), with the ground's own
  mesh drawn a little lower under it (`land.under` in `scene.ts`). Where the ground won't give, they're only drawn on it.
  A later crater takes out the rings it reaches, and the yard's go as it mends.
- Falling on a front costs your army `fallCost` reserves (`sim.ts`): a quarter of what it came
  with, plus 15% more for each earlier fall, so the third loses the battle and the second can. (Up to `FIRST_JOBS`, a
  tenth, plus a twentieth, so the fifth.) Raids keep their three lives. A fall is also ten marks
  off the grade.
- The camera is the player's first: `Input.lookAge` is zeroed by any drag, and nothing else steers the camera (lock
  on, the swing after a dash) until `LOOK_HOLD` seconds after. Drag feel is `LOOK_YAW`, `LOOK_PITCH` and
  `LOOK_FLICK` in `TouchControls.tsx`.
- What a spell button says about itself (name, rarity, what it would do) comes from `tagOf` in `src/engine/rarity.ts` and is
  drawn by `SpellTags.tsx`: names for a moment when the wheel turns, a card when one's held. A new spell whose number isn't
  plain damage needs a line in `amountOf`. Anything new `TouchControls` goes by has to be in its `memo` comparison.
- Before the app reloads itself into an update, `silenceForRestart()` lets go of every sound player: they belong to
  the phone, and a song left playing carries on under the restarted app's.
- Run `npm test`, `npx tsc --noEmit` and `npx expo lint` before declaring a task done.

## Standing permission: push and publish

The owner has given standing permission (no need to ask each time) to, once tests, typecheck and lint pass:

- commit and push to `main` on GitHub (KingLevance/LegendsTale), and
- publish: run the **Publish update** workflow (over-the-air update for phones) and the **Publish web** workflow
  (https://legendstale.expo.app), e.g. `gh api -X POST repos/KingLevance/LegendsTale/actions/workflows/<id>/dispatches -f ref=main`
  (Publish update also takes `-f "inputs[message]=..."`).

This does not cover building or releasing a new iOS IPA, force-pushing, or deleting anything: ask first for those.

## Standing rule: look at the live game before answering

The owner's words: "review the live game before answering about things like this I shouldn't have to catch everything like
this". So, before saying anything about how the game looks, plays or works now, and before showing a "now" beside a "new":

1. **Run the real game and look** (a web build of what's on `main`, in the browser): the thing itself, on the screen it's
   on. If the owner sent a screenshot, it has to match that.
2. **Read the code that changes it on the way to the screen.** A raw file isn't what the player sees. The characters'
   GLBs, for one, are chibi, and `rebuild` (src/world/rig.ts) draws them out as they load, by `PROPORTIONS`, `OWN_BUILD`
   and `HERO_BUILD` in src/world/characters.ts; paint, size, hats and capes are changed after loading too.
3. **"Now" pictures come out of the running game**, never out of Blender or the asset folder. A mock-up made anywhere else
   is called a mock-up.
4. **Say what wasn't checked.** Not looked at means not known: say so, rather than answer from memory.

## Standing rule: the budget is for Fable; Opus may use agents as needed

The owner's words: "fable is gated by the budget request but opus can use agents as needed to speed up the pipeline".

**On Fable** the owner pays out of a fixed usage budget ("the Fable budget" / "Fable cap"). Treat it as a hard constraint:

- Do the smallest thing that settles the question, and re-use the scratch scripts and earlier findings.
- One build, one browser check and one publish per change, not several.
- No agents unless the owner asks for them.
- If a task can't be finished well inside the budget, say so up front and offer the cheaper cut, instead of spending it.

**On Opus** that budget doesn't hold the work back:

- Start agents as needed, without asking first, wherever a job splits into parts that don't depend on each other. Say
  so when you do. Run them on Opus too: an agent on Fable comes under the budget above.
- Get on with the next thing while tests and publishes run. The owner's quick fixes go first, with the big jobs carrying
  on behind them.
- Each agent has a worktree and a branch of its own, and doesn't push to `main` or publish: its work is looked at in the
  running game before it goes in. (Three at once is about what the cloud machine has room for.)

**On either**:

- Find the cause before changing code. No guess-and-ship rounds: each one costs the owner a publish, a test on the
  phone and another message. If the evidence doesn't settle it, say what is known and what isn't rather than guessing.
- Read the source (ours and the library's in `node_modules`) before building experiments.
- Don't ask the owner for another recording or screenshot unless nothing already in hand can answer the question.
- Keep replies short.
- Every test and check still runs before a publish.
- This is about usage only. Paid services (Meshy, Tripo, OpenAI) still need a yes each time, with the cost stated.

## The 3D view on iPhone (expo-gl) is patched

`scripts/patch-expo-gl.cjs` runs on `postinstall` and changes `node_modules/expo-gl/ios/GLView.swift` so each finished
frame is put on the screen by the graphics thread itself, not by a timer on the app's main thread (which stalls for a
second or two at a time on the phone, freezing the picture while the game runs on). It is native code: it only reaches
the phone through a new IPA build, never through an over-the-air update. If expo-gl is upgraded and the script reports
that it no longer fits, update the script; don't just delete it.

- Soldiers are animated at the pace their fight runs at: `fightPace(sim)` (sim.ts) scales both the sim's step and the
  figures' animation, and only the hang in the air on the first drop slows it. (For a long time the whole opening shot
  animated them at 12% speed while the fight ran at full speed: swings in slow motion at blows long since landed.)
  A test rig that films a fight must feed `runtime.frame` and `scene.update` the same `dt` (see `BOTH=1` in the
  scratch `intro.cjs` pattern): clamp one and not the other and what it films is not what a phone shows.
- The opening shot is filmed from behind the watched soldier's sword arm. From his shield side the shield hides his
  blows and half his foe. In that staged fight a blow that will be caught is braced for (`brace`) before it lands.
- The Aether Cannon is not in a hand: it lies on the right shoulder (`shoulderGun` in characters.ts, parented to the
  figure's root and following the shoulder joint), level and pointing the way he faces, with the right arm bent to its
  grip every frame. Its mouth, for effects and shots, is at `GUN_SIDE`/`GUN_UP` (cutaway.ts).
- New models go through `node scripts/squeeze-models.mjs` last of all, whatever made them: it keeps their numbers small (a fifth
  off the file), checks its own work and leaves alone what's done already. `src/world/widen.ts` puts the numbers back in
  full as each is loaded, so nothing that works on a body need know. Where a corner is and how a joint turns stay in full:
  rounded by next to nothing, hair and coats came out another shape, and a staff shrank in the hand. (Not meshopt's own
  compression: the phone's engine has no WebAssembly, and the plain JavaScript decoder costs a tenth to a third of a second
  for every model.)
- The wardrobe's outfits are whole figures from `assets/models` (`OUTFIT_MODEL` in scene.ts); a hat (`Appearance.headwear`,
  `HATS` in content.ts) is the rigid hat mesh off another figure's head, or one of two made in characters.ts (crown,
  straw hat), set on the same `head` bone. Only outfits marked `hats` in `OUTFITS` take one (the others' headgear is
  their head). A model the hero needs that isn't loaded yet is fetched before the hero is rebuilt (`heroModels`).
- Magacia's castle (the Concord's tower) stands level with the plaza at the end of a straight road from the fountain, and
  you go in at its front: where it is, its face and where you stand are `CASTLE` in `places.ts`, and its door's built in
  `castledoor.ts`. The Contract Board and portal are to the left of that road (`BOARD`): keep the road clear.
- The King and the King's Stair are meant to be hard, and to be won by getting out of the way: neither gives much away
  while they're on their feet (`SHUT` in `king.ts` and `hunt.ts`), and whoever isn't caught by any of what they've just
  done gets an opening (`spent`, `open`), when a blow's worth about three of the others and a special move two to three (`WIDE`,
  `RIDE`). To check a change there, play it twice with the bot: `play(..., careful = true)` and `goUp(..., careful = true)`
  read what's written on the ground and keep their special for an opening; without it nobody dodges. The first should
  come through with hardly a fall, the second should pay for it.
- What there is to win on the King's Stair is the `LADDER` in `src/engine/stairgifts.ts`, one thing for each of a hundred
  steps: a form, a weapon or spell (the first on its list they haven't got; if they've got them all, or the form, it's gold,
  and every preview says so), a weapon to be kingforged, a small gain, help for the climb, a trail, a title or a purse; past
  that a purse or a mark every fifth. It's given the moment the step is won (`stepWon`, sent by the runtime) and written in
  `hero.gifts`, and nothing is worked out from where a climb started. A save from before gets what it's owed at the board
  (`claimStair`), or with the next step won. Gains, perks, trails and titles aren't saved: they're read off `hero.gifts`
  and the ladder (`gainsOf`, `perksOf`, ...), so moving a row moves what old saves have. Gains stop at `GAINS[..].most`.
- A kingforged weapon is not another entry in `STAFFS`: it's an id in `hero.forged` (or 'all'), a power from `FORGED` read
  by `powerOf`, and gold laid over the weapon's own paint by `gild` (`src/world/finery.ts`; it clones the materials). Show
  a weapon's power with `powerOf(hero, id)`, never `STAFFS[id].power`. Trails are in finery.ts too, out of the shared sparks.
- A form won there is `from: 'stair'`; what hangs about it is in `src/world/aura.ts` (one mesh, two for the last, and the
  shared sparks, hidden in special moves), and `HERO_BUILD` (characters.ts) is a golem's build for when it's the hero.
- How a form moves is its row in `MANNERS` (`src/world/manners.ts`: dash, run, idle, carry), numbers only; `bear` lays the
  run and the idle over the clips in characters.ts, and `src/world/dashes.ts` draws the dash. A new form needs a row there
  (`manners.test.ts` fails without one) and a dash nobody else has: a row in `DASHES` and a script of the same name in
  dashes.ts. Looks only: how far, how long and how safe is sim.ts, the same for all. Say where a sword's to point with
  `gripped` (its hilt's set in the hand at a slant). Anything a dash draws comes out of what `Dashes` already has (one lot
  of small things, one big one, three shapes of the figure), so nothing's compiled in a fight.
- Who's on the Stair past the tenth step is `STEPS` told again by `ROUNDS` (`src/engine/climb.ts`); how hard, `hardAt`
  (`src/world/climb.ts`). To retune it, send the bot up with `goUp(from, steps, climber(from), seed)` (botPlay.ts:
  `climber` has everything there was to win on the way): it says how long each step took and what it cost.
- On a front your side is outnumbered on purpose: `UNDERDOG` (sim.ts) is its share of the enemy's field strength, made
  up for by `VETERANS` (each ally tougher) and `HERO_KILL` (what a foe you fell costs their reserves). The three are
  set together against `bot.test.ts`; the reserves are even. Raids were already outnumbered and are unchanged.
- What a loading screen waits for (`GameCanvas`): the title and Magacia only what's seen as they open (`TOWN_MODELS`, the
  hero's own form); a battle also its rosters and what the hero's spells call up. Everything else comes in behind the
  game (`preloadModels(…, true)`, `warmFxQuietly`), a sliver to a frame. Nothing heavy may be worked out as a module is
  read: that holds up the opening for everybody. Phones run JavaScript without a compiler, so time it that way
  (Chrome with `--js-flags=--jitless`), with great spells equipped.
- Anything on the glass is made of `src/ui/kit.tsx` and the tokens in `src/ui/theme.ts`; don't style a screen from
  scratch. Over the world while it's moving: small night enamel (`Plate`, `Pill`, `Bar`, `Say`). Once it's stopped to be
  read: parchment (`Book` with `Tabs` and `page.card`s, `Sheet`, `Speech` for anybody talking, `Ribbon`), with `paper`'s
  colours, and `onPaper(color)` for a colour that was meant for the dark. To press: `Button`, `Choice`, or a `Press` (with
  `ring` if its own corners don't say how round the controller's ring should be). Text takes a style from `type`, or a
  family from `fonts`, and never a `fontWeight` or `fontStyle` beside it. `Outlined` is for a few words that hardly ever
  change. The art's in `assets/ui`, drawn by `scripts/make-ui.cjs`.
- Loading screens are one component, `src/ui/LoadingScreen.tsx`, shown by whoever hosts a `GameCanvas` (the title at
  launch, `play.tsx` for Magacia and for a battle after the portal). The canvas shows nothing of its own while loading:
  it reports progress through `onLoad` and calls `onReady` after its first drawn frame (or on failing to start). In
  `play.tsx` the world is paused while its cover is up (`held`), so the arrival's opening shot starts as the cover
  begins to fade, and the cover stays up at least `COVER_LEAST`. Tips on it must be true of the game as it is.
- The look of the light is in `src/world/look.ts`: it rewrites three's shared shader text once (`installLook`, called
  when the renderer is made), so there is no pass over the screen. It gives every lit material drifting cloud shadows
  on the sun, haze mixed in before tone mapping (so far ground and the sky's horizon are one colour) that glows warm
  toward the sun, and a grade (contrast, colour, cool shadows). Things to know before touching lights:
  the shaders take directional lights by their order: sun, fill, then two in `Lighting` that light nothing and only
  carry numbers (cloud drift and shade; haze glow). Don't add a `DirectionalLight` to the scene ahead of them. The
  fog's colour is stored so that the shader receives the plain working-space number (`hazeTo`): set it through that.
  Per place, the light is the `PALETTES` entry in art.ts (`clouds` is how deep the cloud shade is; `mist.near` is
  where the haze begins: close in, it flattens everything). If three is upgraded and its shader text no longer
  matches, `installLook` returns false and the game falls back to the old plain look: check that it still returns true.
- Three things are done inside the materials to seat the world and give it a surface, with no pass and no extra draw:
  - Shade at the foot (`src/world/contact.ts`): one picture of the field from above that the ground looks up once. It's
    laid from `Scenery.feet` and follows what's broken, rebuilt, raised or dug up, so anything new that stands on the
    ground must have a `Foot` there. The pieces' own shade is worked out beforehand into `p_places.glb` by
    `scripts/shade-places.mjs`: run it after `pack-places.mjs` (a test fails if a piece has none). It keeps each corner's
    openness in the alpha of its colour, and a nation's colour is an alpha under a half.
  - Bumps (`groundPaint` in terrain.ts) are the slope of the noise that colours the ground already. A place's
    `GroundLook.lies` says sand, snow or (by default) turf. They're weaker under a low sun, which exaggerates them, fade
    out with distance, and stop at the lowest `QUALITY` (`bumps`).
  - Shine (`src/world/shine.ts`) is for metal, ice and water only: a painter's sky and ground, not a reflection. `paint()`
    with a shininess of 90 or more is taken for metal; on figures it's told by its colour (cool grey, or gold).
- Nothing in a fight is measured against the player. A boss's health is `BOSS_PAR` (sim.ts) for its tier times its own
  number; what its blows cost is a share of `PAR_HEALTH`, never of more health than that; how sharp foes are is
  `keenness(tier)`; and there's no most that one spell can take off anybody. The owner wants getting stronger to be felt:
  a maxed special should wipe the early bosses. If a boss is too easy, give that boss more, don't make it follow the
  player. (Perrin gets better each time he's beaten, and only by that.)
- No hidden limits on what the player does, either: no share of a blow quietly taken off, no health a boss can't be put
  below till the next part, nobody who can't be hurt while somebody else is up (guards take the blow, and what's too much
  for them goes through), no meter that fills slower the further you've got. In the owner's words, a loss should say "I need
  better gear or spells or maybe a pet and possibly a strategy", never "no matter what I have there's a cap". Make a boss
  hard with real health and with how they fight (see `pick` in king.ts, `strings` in hunt.ts). A guard you can see and get
  round, or more for hitting somebody who's open, is fine.
- A cutscene never plays for nothing: in a fight, a special move or great spell that nobody would feel isn't begun (`wasted`
  in sim.ts). It says NULLIFIED! (they can't be touched just now) or TOO FAR!, and keeps its meter, mana and cooldown. If
  you give somebody a moment when nothing can hurt them, see that `beyond` knows about it.
- The testing switch fights at full strength (`BEST` in game.ts), unless `kept.own`.
- Circles and rings on the ground (`face: 'ground'`, the `circle` prop, a pillar's foot) are bent over it as it lies (`lie.ts`):
  give them a height just off it. Anything that outlasts one move (Scales of Truth) must ask for `ground(x, z)` each
  frame, not keep the height it began at: craters come after it.
- A press is never lost: a quick tap on a spell is a cast however far the thumb slid, the nearest button has it, and a great
  move pressed up to 0.6 s early is kept (`early.great`). If something can't be done, the button says so.
- Loading: three's own sums on shapes are replaced by quicker ones that come out the same (`quick.ts`: check it whenever three's
  upgraded). Magacia's streets, dock and boards, and soldiers' stamps, are built once and kept. On a phone, a model's
  unpacked picture is put away in the cache folder (`shelf.ts`, `phoneShelf` in models.ts; the owner said yes to about 200 MB)
  and read back after that: if `jpeg.ts` ever comes to unpack them differently, put the number in `pictures-1` up.
- Light and arcane, and the line between them (the owner's choice): light is the sun, mending, judgment and holy blades, and
  it's pale gold; arcane is the stars, space, time, force and the mind, and it's indigo (`ELEMENT_COLOR`). A new spell goes
  by what it's of, not by how much it glows. Gold in the menus that isn't magic (coins, keys, titles) is `gold` in make-icons.cjs.
- After changing the figures' build (`PROPORTIONS`) or an element's colour, take the pictures of them again: scripts/portraits.cjs,
  scripts/cutouts.cjs and scripts/heads.cjs.
- People's pictures in the new look: everybody's card and head is in `assets/icons/new`, taken by `node scripts/faces.cjs <address> [names]`
  (it also writes `src/ui/newfaces.ts`, which `Icon` and `Card` look in first while the new look's on; whoever isn't in there shows
  their old one). Run it with a name once they've a new body, or a change of clothes. Your own isn't a file: `world/sitting.ts` has
  it taken of you in the running game (`world/portrait.ts`) whenever you look like somebody new, and `ui/faces.ts` keeps it.
- The pets' pictures in the menus are taken by `scripts/pet-portraits.cjs`: glow and smoke fade out before the edge, and
  nothing goes in front of a face. They're kept in full colour.
