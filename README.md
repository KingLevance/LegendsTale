# LegendsTale

An open-world action RPG for iOS, Android and the web, built with React Native, Expo (SDK 57) and three.js.

Name a hero, pick a class (Warrior, Mage or Ranger) and set out from the campfire into a 3D world of rolling hills
and forests. Creatures wander the land, notice you, and attack with a visible wind-up you can dash out of. Defeat them
for experience and gold; the further from camp, the tougher they get. Rest by the campfire to heal. Days pass, and
your progress autosaves on the device.

This is a starting point built on the same architecture as Godwars: a pure game-rules reducer, a testable real-time
simulation, and a three.js scene drawing it. The art is placeholder shapes, ready to be swapped for real models.

### Controls

| | Phone | Computer |
| --- | --- | --- |
| Move | Left thumb joystick | WASD |
| Look | Drag anywhere else | Drag with the mouse, arrow keys, wheel to zoom |
| Attack | ⚔️ (hold to keep swinging) | Click or J |
| Dash | 💨 | Shift |
| Jump | ⤒ | Space |

## Running it

```bash
npm install
npx expo start          # then scan the QR code with Expo Go, or press a / i / w
```

Other commands:

```bash
npm test                # engine and simulation tests (Jest + ts-jest)
npm run typecheck       # tsc --noEmit
npx expo lint           # ESLint
```

## Project layout

```
src/app/                Routes (Expo Router): every file is a screen
  _layout.tsx           Root: game store, error and update banners
  index.tsx             Title screen: continue, or a new hero and class
  play.tsx              The game: 3D world, HUD, controls
src/engine/             Game rules as a pure reducer (no rendering)
  types.ts              Game types and the Action union
  content.ts            Classes and creatures
  game.ts               newGame(), reduce(), stats and levelling
  saveFormat.ts / save.ts   Save format (tested) and on-device storage
src/world/              The real-time 3D world
  terrain.ts            Seeded height field, trees, the camp
  sim.ts                Movement, creature AI, combat, day cycle (no three.js)
  scene.ts              three.js scene: sky, sun, ground, trees, hero, creatures, camera
  runtime.ts            Turns simulation events into reducer actions
  GameCanvas.tsx        expo-gl view running the frame loop
  renderer.ts           three.js on expo-gl, for phones and the web
  input.ts / keyboard.ts    Shared input state; keyboard and mouse on web
src/components/         HUD and touch controls
src/store/              React context around the reducer, with autosave
src/errors.ts           Shows errors on screen instead of crashing
src/updates.ts          Over-the-air update checks (expo-updates)
```

## Building and publishing

Same GitHub Actions as Godwars (Actions tab, "Run workflow"):

- **CI** runs typecheck, lint and tests on every push.
- **iOS sideload IPA** builds an unsigned `.ipa` and attaches it to a GitHub Release, for Sideloadly or AltStore.
- **Expo update setup** (one time): add an Expo access token as the repository secret `EXPO_TOKEN`, then run this. It
  registers LegendsTale as an Expo project and links the app to its update server. Build a new .ipa afterwards.
- **Publish update** ships game code over the air to installed apps.
- **Publish web** deploys the web version to EAS Hosting.

## Where to go next

- Real models: Godwars' Meshy/Tripo + Blender pipeline (`scripts/models` there) can be ported, and `metro.config.js`
  already bundles `.glb` files.
- More creatures and classes in `src/engine/content.ts`; skills and items in the reducer.
- Towns, NPCs and quests; sound and music (`npx expo install expo-audio`).
