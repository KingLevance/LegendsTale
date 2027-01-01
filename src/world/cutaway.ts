/* Special moves: each plays as a cutaway, a short scripted scene from the moment it's cast (after Godwars' great
   moves). The world all but stops; the camera is placed shot by shot; the caster gathers power, the move does what
   it is (a sun pulled down out of the sky, a field frozen and shattered, a storm's verdict), and its blows land
   inside it, a chip at a time and then the finisher, so nothing falls before the last beat.

   A script is a function run every frame of its cutaway with the clock (real seconds): it stands the caster, holds
   or throws whoever is caught, places the props and the camera, and asks for effects and damage as its beats pass.
   Scripts are plain functions of time, so the same cast always plays the same way.

   This file is the stage they play on and the words they're written in (`on`, `seg`, `beats`, `cam`, `card`, `chip`,
   `finish`, `hold`, `prop`...). The scripts themselves are in moves.ts. Nothing here touches three.js: what's to be
   seen goes out as cues (cards, sparks, lights, bolts, animations) that the scene picks up. */
import type { Duet } from './duets';
import type { Gather } from './gather';
import type { Fate } from './subjugate';
import type { Element, GatherDef } from '../engine/types';
import type { WeatherId } from '../engine/weather';
import type { Card } from './fxkit';
import type { Emit } from './vfx';
import type { Obstacle } from './arena';
import type { FoeSide } from './foecut';
import type { Player, Sim, Unit } from './sim';
import { flow, type Stance } from './stance';

/** What a script can put in the world besides effects: things that last and move as it says. */
export type PropKind =
  // A ball of power (a bright heart in a halo), `r` across.
  | 'orb'
  // A black heart that swallows light, ringed by matter spinning into it.
  | 'void'
  // A shaft of light from (x,y,z) to (tx,ty,tz), `r` across, with a flare at each end (`m` 1: only where it lands, 2:
  // at neither, for a thread).
  | 'beam'
  // A falling star: a burning head, its tail streaming back from where it's going (toward tx,ty,tz).
  | 'comet'
  // A magic circle drawn flat (on the ground, or in the sky), `r` across, turning.
  | 'circle'
  // A great blade of light from its hilt at (x,y,z) to its point at (tx,ty,tz), `r` wide.
  | 'blade'
  // (props12.ts.) A clump of ice out of the ground, `h` tall, `r` wide, leaning away from (tx,tz).
  | 'spire'
  // (portals.ts.) A portal about (x,y,z), `r` out to its edge, facing (tx,ty,tz), `h` of it open (0..1), working this hard
  // (`k`), with the other end of it seen this clearly (`m`: at 0, only a tunnel of light).
  | 'portal'
  // A shell of light, `r` across.
  | 'dome'
  // A dark thunderhead, `r` across.
  | 'cloud'
  // An open book, `r` across, its pages turning (shut when `h` is 0).
  | 'tome'
  // (props13.ts.) An oak on (x,y,z), `r` tall, `h` of it grown (0..1). `k`: how gold its leaves have turned, `m`: how
  // many have gone, `nx`: how far up it light has run from the root (0..1), `ny`: turned about.
  | 'oak'
  // A root from (x,y,z) to (tx,ty,tz), `r` thick where it starts, `h` of it grown (0..1), its back arched up `k`, winding
  // its own way (`m`: which).
  | 'root'
  // (props14.ts.) A great drum, its skin's edge at (x,y,z): `r` across, `h` deep, its middle pushed up (or down) by `k`.
  // `m` 1: its skin split. Its marks and its glow are `color`.
  | 'kettle'
  // A round standing mirror about (x,y,z), `r` across, its face turned to (tx,ty,tz), a dawn in it. `k`: how full of
  // light it is (0..1).
  | 'glass'
  // A puppeteer's cross, `r` from end to end, facing (tx,tz), rocked from side to side by `h` and nodded by `k` (radians).
  | 'cross'
  // The Sword of Nine Kings: its pommel at (x,y,z), its point at (tx,ty,tz), turned about its length by `h`, `r` broad for
  // its length (1: as made). `k`: how many of its nine names are lit, and `m`: how it shines (0..1).
  | 'crownblade'
  // A swarm of pages whirling round (x,y,z): `r` out, `h` tall, `a` of them shown.
  | 'pages'
  // A burning rock, `r` across, tumbling, its fire streaming back from where it's going (toward tx,ty,tz).
  | 'rock'
  // A spear of ice, `r` thick and `h` long, its point toward (tx,ty,tz).
  | 'shard'
  // A column of fire (or light) standing on (x,y,z): `r` across, `h` tall.
  | 'pillar'
  // (These are in props2.ts.) A chain of light from (x,y,z) to (tx,ty,tz): links `r` long, hanging slack by `h`.
  | 'chain'
  | 'shackles'
  // An arrow of light, its point at (x,y,z), flying toward (tx,ty,tz): `h` long, `r` thick.
  | 'arrow'
  // A blade of force flying toward (tx,ty,tz): `r` from horn to horn, lying flat (`h` 0) or on edge (`h` 1).
  | 'crescent'
  // A paper seal: `r` tall, turned to face (tx,tz), its ink lit by `h` (0..1).
  | 'seal'
  // The same seal thrown: lying flat, its length along the way it flies (toward (tx,ty,tz)).
  | 'tag'
  // A whirlwind standing on (x,y,z): `r` across at the top, `h` tall.
  | 'twister'
  // (props12.ts.) A clump of rock broken out of the ground at (x,y,z): `h` tall, `r` wide, leaning toward (tx,tz), what
  // raised it (`color`) alight in its cracks, the more by `k`. `m` 1: black glass.
  | 'crag'
  // (props12.ts.) Fire breathed from (x,y,z) to (tx,ty,tz), `r` across at its end: `h` of the way there (0..1), and burnt
  // out from its root by `k` (0..1).
  | 'breath'
  // A weapon grown huge and made of light: its grip at (x,y,z), its length toward (tx,ty,tz), `r` long, turned about
  // its own length by `h` radians. (A fist with `m` 2: of stone, with a fire in it.)
  | 'scythe'
  | 'fist'
  | 'spear'
  | 'hammer'
  | 'dagger'
  // A great beast of flame risen out of the ground at (x,y,z) to the waist: `r` tall, looking toward (tx,tz), its jaws
  // open by `h` (0..1).
  | 'beast'
  // The same shape in stone: a titan risen out of the earth, its eyes and cracks lit by `color`. It leans to look down
  // at (tx,ty,tz).
  | 'titan'
  // A dragon of water or lightning (props3.ts): its tail at (x,y,z), its head at (tx,ty,tz), its body thrown up in an
  // arc `h` high and winding along it, `r` thick at the shoulders.
  | 'serpent'
  // A bow grown huge and made of light: its grip at (x,y,z), standing upright, its belly toward (tx,tz), `r` tall.
  | 'bow'
  // A moon of rock being pulled together round (x,y,z), `r` across: `h` of it gathered (0..1), its pieces flying up
  // from the ground at height `ty`; its cracks lit by `color`.
  | 'planet'
  // (These are in props3.ts.) A spirit warrior of light, `r` tall, standing on (x,y,z) and facing (tx,tz). `h` is what
  // it does: 0 stands, 1 draws its bow, 2 looses, 3 raises an arm, 4 brings both down, 5 thrusts a hand out.
  | 'giant'
  // A great eye in the air, `r` across, turned to the camera: a slit at `h` 0, wide open at 1.
  | 'eye'
  // A beast of many tails, `r` tall, standing on (x,y,z) and looking toward (tx,tz): dark, with one eye lit by `color`;
  // `h` fans its tails (0 folded, 1 thrown wide).
  | 'behemoth'
  // Water (or fire) turning on the ground round (x,z), `r` out, following the land. `h`: how fast (negative: inward).
  | 'pool'
  // (These are in props4.ts.) The stroke a blade leaves: an arc round (x,y,z) whose head is at (tx,ty,tz), trailing
  // back `h` radians (its sign: which way it's going), `r` wide, in the plane whose normal is (nx,ny,nz). `k`: how far
  // the tail drops along that normal for each radian (a helix); `m`: how much the arc widens (or, negative, winds in)
  // for each radian back.
  | 'ribbon'
  // An afterimage: a figure of light `r` tall standing on (x,y,z), facing (tx,tz). `h` is its pose: 0 stands, 1 and 2
  // strike with a palm, 3 kicks, 4 spins, 5 lunges.
  | 'echo'
  // The same, but a king with a crown on and a sword in his hand. `h`: 0 stands, 1 to 4 cut, 6 holds it up. `m`, from 1:
  // the great one instead, 1 getting up, 2 his sword over his head, 3 drawn back, 4 brought down, 5 on one knee with it (and between); `k`: how
  // solid his sword is (0..1).
  | 'kingecho'
  // A great maned beast of fire on all fours, `r` tall at the shoulder, standing on (x,y,z) and looking toward
  // (tx,tz); its jaws open by `h` (0..1), `k` rears its head back (0..1).
  | 'lion'
  // A burning moon, `r` across: mottled, cracked with dark, a corona round it. `h` is its heat: 0 a dull red, 1
  // white-hot. `k`: how much of it is still black (1: a ball of night with fire only at its heart; 0: all fire).
  | 'moon'
  // (These are in props5.ts.) A hand of shadow on an arm of black strands, from its root at (x,y,z) to what it takes hold of at (tx,ty,tz): the
  // hand `r` long, the arm arched `h` high, its palm toward (nx,ny,nz); `m`: which hand (1 or -1); `k`: how the grip
  // glows.
  | 'claw'
  // A soul torn out of its body: its head at (x,y,z), streaming away behind to (tx,ty,tz); `r` its size (a man's: 1.7),
  // `h` how far it's drawn out thin (0..1), looking toward (nx,nz).
  | 'soul'
  // (props21.ts.) Another world: a sky of torn red cloth, a black sun low in it toward `k` (radians), over a still black sea
  // at the height `ty`. `m` 0: all round, the sun swollen by `h` (0..1), a wave `r` out over the sea from (tx,tz). `m` 1: seen
  // through a tear in this one, its middle at (x,y,z), facing (nx,nz), `r` from there to either end, open by `h`, `tz` from
  // the middle to a lip when that's 1. `m` 2: it's the other world the tear's in, and this one that's seen through it.
  // (`m` 0, with `ny` over 1: a line drawn across it, that much of the way (0..1), through the sun; `nx`: the two halves of it slid
  // along that, radians; `nz`: and drawn apart.)
  | 'rend'
  // (props21.ts.) A giant's clawed hand on its arm: the elbow at (x,y,z), the wrist at (tx,ty,tz), the palm turned to
  // (nx,ny,nz), the hand `r` long, its fingers closed by `h` (0 flat, 1 a fist); `k` its heat; `m` below zero for the other
  // hand, and 2 for one that's only seen where the tear is open.
  | 'titanhand'
  // (props22.ts.) The sun going out, the way (nx,nz) lies: `h` of it still to be covered (1..0), the night come by `k`; `m`: its
  // ring gone red; `tx`: that running down the sky; `ty`: what covers it broken up; `tz`: day come back, this far out from it
  // (radians).
  | 'totality'
  // What came down out of it, from (x,y,z) to (tx,ty,tz), `h` of the way there. `m` 0: a sword, `r` from its middle to its
  // edge, white-hot by `k`; 1: a rope of it, pouring; 2: a wall of it standing on that line, `r` tall (`h`: how far up).
  | 'sunsword'
  // (props23.ts.) A night sky, `a` of it come, with a great moon the way (nx,nz) lies; `h`: day come back this far out from it
  // (radians).
  | 'nightsky'
  // A sea about (x,z), its level `y`, as far as it's come (`r`) from where it began (tx,tz); the moon the way (nx,nz) lies.
  // `h`: how far it's sunk in the middle, turning; `k`, `m`: how far out a wave on it has got, and how tall it is; `ny`: how
  // plain to see something under it is (0..1), going round, and `ty`: where it's got to (radians).
  | 'sea'
  // The same with lightning in it, out to `ny` from its middle, as bright as `ty`; and frozen over, that far from
  // where it began, broken by `ty` (0..1).
  | 'voltsea'
  | 'icesea'
  // The Tidewyrm, going its way (`m`: which; see wyrmway.ts) about (x,y,z), faced (nx,nz): its head `h` along it, the rest of
  // it `tx` long, `r` thick; `ty`: lit from inside; `k`: gone back to water (0..1);
  // `ny`: frozen, one over however far up from (y) the ice has got; `tz`: cracked (0..1).
  | 'wyrm'
  // Water thrown up in a wall round (x,y,z): `r` out, `h` tall, leaning out by `k` at the top, turning by `nx`; `m`: how torn.
  | 'surge'
  // A ball of water, `r` from its middle to its edge; `h`: how wild it is (0: hardly; 0.1: very); `k`: frozen (0..1).
  | 'waterball'
  // (props33.ts.) What the wyrm's in when it's broken: ice, lying along its way about (x,y,z), faced (nx,nz), `h` seconds after it's
  // let go, `r` big; the ground (or the sea's ice) at `ty`.
  | 'icebreak'
  // (props33.ts.) A whirlwind up from (x,y,z): `r` out at the foot, `nx` at the top, `h` tall, turned by `m`; on fire from the top down
  // by `k` (0..1), and white-hot by `ny` (0..1); `nz`: how far its middle strays.
  | 'pyrespire'
  // (props33.ts.) The sky as eight cuts leave it, the way (nx,nz) lies: `h` of them made (0..8), the pieces slid along them by `k`,
  // and `m` of them fallen (0..1), out of what's behind.
  | 'cutsky'
  // (props34.ts.) A scythe as tall as a tower, black, `color` along its edge: its foot at (x,y,z), its head toward (tx,ty,tz), `r`
  // long, the blade going the way (nx,ny,nz) lies; standing in water at the height `h`; `k`: how its edge burns; `m`: how wet it is.
  | 'tollscythe'
  // (props35.ts.) Lightning that's stopped, from (x,y,z) to its point at (tx,ty,tz), straying about `r` to either side; `k`: how it's
  // lit; `m`: which one it is.
  | 'stillbolt'
  // The ring round a sun with something in front of it, about (x,y,z), `r` out, facing (nx,ny,nz): `h` its light, `m` of it drawn yet
  // (0..1, from its foot up both sides), `k` the black in it; and at its foot a gem of light, as bright as `ty` is over `y`.
  | 'corona'
  // Flakes hung over a whole field from (x,y,z) up `h`, `r` out: lit by `m` (0..1), one after another out from (tx,tz), each a star; fallen
  // by `k` metres; and `nx` seconds on their way back up, `ny` of the way (0..1) in to one place: (tx,ty,tz), then.
  | 'starflakes'
  // One star, made of all of those: its middle at (x,y,z), `r` from there to its points; `h` of it made (0..1); `k`: how hot; turned by `m`;
  // its tail streaming off it toward (tx,ty,tz), if `nx`.
  | 'greatstar'
  // A giant heaped up out of the field, between its feet (x,y,z), `r` tall, facing (nx,nz): `h` into its timetable (giantway.ts), `k` of it
  // got up (0..1), `m` of it gone back (0..1); the light of something burning at (tx,ty,tz) on it; `ny`, over 1: what's alight in it.
  | 'fieldgiant'
  // (reaperprops.ts.) Who carries it: hooded, the middle of it on the ground at (x,y,z), facing (nx,nz), `r` tall, bent over by `ny`
  // (0 upright), standing in water at the height `h`; `k`: what's in the hood lit; `m`: how wet it is;
  // `tx`: how far open its jaw is; `ty`: 1 if it's not in that red place. (What it's got hold of's in quietharvest.ts: REACH.)
  | 'reaper'
  // (props36.ts.) A dragon cut out of card, `r` tall, looking the way (nx,nz) lies: `h`: how far it's stood up off the page (0..1); `tx`:
  // its jaw (0 shut .. 1); `ty`: how far its neck's stretched; `tz`: its wings beating; `m`: its head to one side (-1..1); `ny`: nodded;
  // `k`: burnt; `a` over 1: lit from inside.
  | 'paperdragon'
  // Flames cut out of card, from (x,y,z) to (tx,ty,tz), `h` of the way let out, `r` as broad as made (1); `k`: burnt.
  | 'paperfire'
  // A letter of thick card, `r` tall, its foot at (x,y,z), facing the way (nx,nz) lies: which (`m`: 0 T, 1 H, 2 E, 3 N, 4 D); tipped
  // forward by `h`, and to the side by `ny`; `k`: burnt.
  | 'cardletter'
  // A globe of snow, `r` its glass, about (x,y,z), its top the way (nx,ny,nz) lies, turned about that by `ty`: `k`: how wild the snow in
  // it is; `tz`: how far it's come down; `m`: cracked; `h`: the light on it; `tx` 1: you're inside (no stand, no window in the glass).
  | 'snowglobe'
  // A paper screen, `r` tall, its foot at (x,y,z), its face the way (nx,nz) lies: `h`: how far it's let down; `a`: the lamp behind it;
  // `k`: when it is in the show (shadowhands.ts: whose hands, where); `m`: torn; `ny` 1: whatever's in front of it is black against it.
  | 'shadowscreen'
  // `h` bulls of rock (1..18), the first at (x,y,z), `r` to the shoulder, going the way (nx,nz) lies, `tx` between one and the next: `k`
  // strides gone, `ty` how hard they run; `ny`: how far they're up out of the ground (0..1); `m`: heads down; `tz`: the slope one's on.
  // `a` over .5: `color` in the cracks of them.
  | 'herd'
  // A hole lying flat at (x,y,z), `r` across half of it, `color` round it: this same place again down it every `h`, for ever; `m`: how far
  // you've gone down it; `k`: so fast it's one light.
  | 'well'
  // A ballroom made of storm, `r` out to its wall, `h` high: `m` how far round it's gone; `k`: 1 only a storm again; `nx`: the light in it
  // on the beat; `ny` 1: no floor.
  | 'ballroom'
  // Rain, `a` of it, down to `y`.
  | 'downpour'
  // A great barbed blade of crystal from its pommel at (x,y,z) to its point at (tx,ty,tz): `r` how broad for its
  // length (1: as made), turned about its length by `h` radians.
  | 'greatblade'
  // The world breaking like glass: shards thrown out from (x,y,z), `r` the size of the break, `h` how far they've
  // flown (0..1).
  | 'shards'
  // (props6.ts.) Air driven out ahead of a blow: ring behind ring of it turning about the line from (x,y,z) to
  // (tx,ty,tz), the widest `r` across. `h` is how far it has opened (0..1), `k` how full its middle is (0: a hole).
  | 'gale'
  // A slash let go to fly on toward (tx,ty,tz): `r` from horn to horn, lying flat (`h` 0) or on edge (`h` 1), its leading
  // edge tipped up by `m`.
  | 'slash'
  // A wall of burning light filling the picture behind (x,y,z), rays streaming out from a white sun there.
  | 'sunburst'
  // (current.ts.) Lightning running straight from (x,y,z) to (tx,ty,tz), `r` from its line to the edge of its glow.
  // `h`: 1 a comet with its head at the far end, 0 the same all along; `k`: how solid it is (0 fine strands, 1 a bolt);
  // `m`: how far the strands stray; `nx`: any number, to tell one from the next;
  // `nz`: 1 a thread of its own colour that sways (blood), 0 white-hot and jumping; `ny`: 1 over whatever's in front of it.
  | 'wire'
  // A fang of lightning, its root at (x,y,z) and its point at (tx,ty,tz), `r` thick at the root, bulging toward
  // (nx,ny,nz) by `h` (0 straight). `k`: 0 a blade, white-hot; 1 a great tooth, its own colour with veins of light.
  // `m`: any number, to tell one from the next.
  | 'fang'
  // The sheet a blade leaves in the air, the blade's root now at (x,y,z) and its point at (tx,ty,tz): what's been swept
  // in the last `h` seconds by the outer `m` of it (0..1). `k`: the move's clock. Say so every frame it's to follow.
  | 'wake'
  // (props7.ts.) A piece of the land torn out whole, the middle of its turf at (x,y,z), `r` from there to its edge, its
  // turf facing (nx,ny,nz), turned by `m`. `h`: how hot the cracks in it are (0..1); `k`: how far it's come apart.
  | 'island'
  // A spike of rock, its foot at (x,y,z), leaning toward (tx,ty,tz), `r` round, `h` tall, turned by `m`; `k`: its heat.
  | 'spike'
  // A veil of light standing round someone at (x,y,z), `r` out and `h` tall, thinning away upward: they're seen through it.
  | 'veil'
  // (props8.ts.) White light split: a shaft of every colour from (x,y,z) to (tx,ty,tz), winding, opening to `r` across,
  // and fanned out flat to either side of it, `h` out at the far end.
  | 'spectrum'
  // A cut crystal hanging at (x,y,z), `r` tall, turned by `m`.
  | 'gem'
  // A clock's face laid on the ground about (x,z), `r` out, `h` of it drawn (0..1); its hands at `m` and `k` (radians).
  | 'clock'
  // A golden cog at (x,y,z), `r` out, its face toward (nx,ny,nz), turned by `m`.
  | 'cog'
  // A star falling (or fallen) at (x,y,z), `r` across, its tail streaming back `h` long from the way it goes (toward
  // tx,ty,tz), turning over by `m`.
  | 'fallstar'
  // (props9.ts.) A chain by the link, from (x,y,z) to (tx,ty,tz), thrown out by (nx,ny,nz) in the middle: links `r`
  // long, `h` of it out (0..1), slid along by `m`. `k`: how hot (0..0.5); from 1 up the same, with a spear's head on it.
  | 'links'
  // An anchor of old iron, `r` tall, its foot at (x,y,z) and its ring toward (tx,ty,tz), turned by `m`; its letters lit
  // from the foot up by `k` (0..1), all of it white-hot by `h`.
  | 'anchor'
  // A hole in the clouds seen from under it, the clouds `r` out; `h`: how open.
  | 'skyhole'
  // A paper seal `r` tall standing on (x,y,z), its top toward (tx,ty,tz), its face to (nx,ny,nz): `h` of it written,
  // `k` how the ink burns, `m` which one it is; it burns away as `a` goes.
  | 'ofuda'
  // A flight of small ones about (x,y,z), `r` out, `h` tall, `ty` long: `a` of them, whirled round by `m`; `k` 1 wound
  // tight round whoever's there; `nx` how their ink burns.
  | 'papers'
  // The great seal: `r` out, `k` of it written, its rings turned by `m`. `h` 1: on the ground; 0: hung facing (nx,ny,nz).
  | 'mandala'
  // (props10.ts.) A grimoire: its spine at (x,y,z), the head of its pages toward (tx,ty,tz), its open face to
  // (nx,ny,nz); `r` tall, open by `h` (0..1), its ink alight by `k`. `m`: whose it is (0 worn, 1 hearthfire, 2 runebound,
  // 3 moonlit, 4 abyssal), and past the point how far over a leaf of it has turned.
  | 'grimoire'
  // A page laid on the ground about (x,z), `r` to its corners, turned by `m`: `k` of it written, `h` of a red ring drawn
  // round the middle, creased by `nx`.
  | 'leaf'
  // A great pen, its nib at (x,y,z) and its feather toward (tx,ty,tz), `r` long, turned by `m`.
  | 'quill'
  // One stroke of ink in the air from (x,y,z) to (tx,ty,tz), `r` broad, `h` of it made (0..1); `m`: which one it is.
  | 'brush'
  // A page crumpled to a ball at (x,y,z), `r` across the middle, squashed to `h`, turned by `m`.
  | 'crumple'
  // Something cut out of card, its foot at (x,y,z), `r` tall, facing (nx,nz), stood up by `h` (0 flat, 1 upright). `m`:
  // 0 a pine, 1 a cottage, 2 a tower, 3 a church (past the point: which one); `a`: its windows lit; `k`: burnt.
  | 'popup'
  // A band of iron about (x,y,z), `r` out, its axis (nx,ny,nz), turned by `m`; `k`: its letters lit.
  | 'ironring'
  // A word of lightning, `r` out, `k` of it written: hung with its head toward (tx,ty,tz), facing (nx,ny,nz), or (`h` 1)
  // on the ground.
  | 'rune'
  // Silver ink lying still on the ground about (x,z), `r` out, `h` of it come; `k` of its writing showing; the light of
  // something at (tx,tz) in it by `m`; the last step on it at (nx,nz), its ring gone out `ny` (0..1).
  | 'stillwater'
  // The moon, `r` across the middle, turned by `m`, cracked by `k`.
  | 'silvermoon'
  // (props19.ts.) Black fire, alight only along its edges, standing on (x,y,z): `r` wide, `h` tall, drawn up thin by `k`;
  // `m`: which one it is; `nx`: off the ground, and closed underneath (0..1).
  | 'blackfire'
  // A field of it, out to `r` round (x,y,z): `h` of the way there (0..1), drawn up thin by `k`; `m`: how it's strewn;
  // `ny`: how big each is.
  | 'wildfire'
  // The sky burning like paper, from the way (tx,ty,tz) lies: `h` of it gone (0..1); `k`: how bright what's behind it is;
  // `m`: and how brightly it blazes about the middle.
  | 'skyfire'
  // Burning scraps of it coming down round (x,y,z), out to `r`.
  | 'skyash'
  // (props20.ts.) The sky as a sheet of glass, the moon in it the way (tx,ty,tz) lies (if `ny`): `r` of a cut across it (0..1),
  // the two sides slid by `m`; cracked by `h`, out from there; `k` of it fallen; `nz`: how bright what's behind it is.
  | 'glasssky'
  // Panes of it coming down about (x,y,z), out to `r`: `h` seconds since the first let go, over `nx` seconds; `k`: broken;
  // `m`: only one of them, this big; `nz`: of a grey sky, not a red one (0..1).
  | 'panes'
  // That moon, a plate `r` out facing (nx,ny,nz), the cut in it lying toward (tx,ty,tz); `h`: all of it (0), the upper half (1)
  // or the lower (-1); `k`: cracked and alight; `m`: gone to dust.
  | 'flatmoon'
  // (props11.ts.) The land burnt black about (x,z), `r` out, `h` of it so far (0..1), a line of fire at its edge; `k`: the fire in its
  // cracks.
  | 'blackland'
  // A black sun at (x,y,z), `r` across the middle, turned to the lens: `h` its glow, `k` the disc of fire about it, tipped
  // by `m`.
  | 'blacksun'
  // The sky full of stars and their clouds, all round the lens: `h` of it unfolded (0..1) from the way (tx,ty,tz) lies;
  // `k`: turned to gold; `m`: turned about.
  | 'cosmos'
  // A galaxy, `r` out, its face to (nx,ny,nz), turned by `m`, wound up by `k` (0..1), turned to gold by `h`.
  | 'galaxy'
  // A star at (x,y,z), `r` across the middle: `h` its glow, `k` how old it is (0 gold, 1 red and dying).
  | 'newstar'
  // A small world, `r` across the middle, turned by `k`, lit from (tx,ty,tz). `m`: 0 seas and land, 1 banded, with a ring,
  // 2 ice, 3 embers, 4 violet.
  | 'world'
  // The way round of a world: a line about (x,y,z), `r` out, lying flat, brightest behind the one at `m` (radians).
  | 'orbit'
  // A star's end, `r` out, `h` of it over (0..1); its ring in the plane whose normal is (nx,ny,nz).
  | 'nova'
  // A rain of meteors on the ground about (x,z), `r` out, falling the way of (nx,ny,nz) for `h` seconds, `k` of them gone.
  | 'meteors'
  // Streamers thrown out from (x,y,z), `r` out, falling `k` while `h` goes from 0 to 1.
  | 'willow'
  // Burning cracks laid over the ground about (x,z), `r` out, `k` of them there yet (0..1). `h`=1: a ring, and slabs in
  // it, broken from its edge at `m` (radians); 0: out from the middle.
  | 'rift'
  // The caster's great hammer, the foot of its haft at (x,y,z), its head toward (tx,ty,tz), `r` long, its face toward
  // (nx,ny,nz); `k`: the fire in it (0..1).
  | 'maul'
  // A folding fan, its pin at (x,y,z), opening toward (tx,ty,tz), its face toward (nx,ny,nz), `r` long; `h`: how far open
  // (0..1); `k`: how it shines; `m`: how low it's drawn (the ground).
  | 'greatfan'
  // A flower drawn in wind round (x,y,z), `r` to the tips of its `h` petals (5 or 7), turned by `nx`, its line `nz` wide.
  // `k`: how much of it is drawn (0..1); `m`: how far it's folded shut (0..1).
  | 'bloom'
  // Blossom on the air, from (x,y,z) up `h`, `r` out, turned about by `m` (radians), blown `k` along (nx,ny,nz).
  | 'blossom'
  // The same of oak leaves, of `color` and its neighbours.
  | 'foliage'
  // (props15.ts.) Drops of blood standing in the air about (x,y,z), `r` out: `h` of them up out of the ground (0..1), turned
  // to (tx,ty,tz) and drawn out to needles by `k`, and gone in there by `m`.
  | 'drops'
  // A spider lily cut out of it, its foot at (x,y,z), `r` tall and broad: open by `h` (0..1), broken and flown by `k`,
  // on a stalk `m` of its height.
  | 'lily'
  // A ball of it, `r` out from its middle, heaving by `k`; `m`: how far you can see into it.
  | 'bloodball'
  // The wall it throws up round where it's struck, its foot at (x,y,z), `r` out and `h` high, its rim drawn up into points
  // by `k`; `m`: closed over into a ball (whose foot is at (x,y,z)). With `nx`, only a ripple, that wide.
  | 'splashcrown'
  // A blade of it from (x,y,z) out toward (tx,ty,tz), `r` long, its edge toward (nx,ny,nz).
  | 'sickle'
  // The dark of nowhere, filling the picture behind (x,y,z), `color` at the top of it; `k`: streaks of light down it.
  | 'murk'
  // (props17.ts.) The judge of Scales of Truth, its feet (if it had any) at (x,y,z), `r` tall, turned toward (tx,tz), the ground
  // under it at `h`. `k`: what it's about (0 weighing you, 1 coming, 2 finding for you, 3 against), and `m`: how many seconds
  // into that (see judgement.ts). Weighing: leaning by `nx` (-1: against you, to 1), with `ny` in the pan of what you've done and
  // `nz` in the other. Finding: its sword, of `color`: `nz` of it there yet, `ny` long; brought down on (tx,ty,tz).
  | 'judge'
  // (props18.ts.) `h` locusts, each `ny` long, `r` round (x,y,z); on their way there from (tx,ty,tz) by `k` (0..1), and
  // off and away by `m` (0..1). `nx`: which cloud of them it is.
  | 'locusts'
  // (parasiteview.ts.) Something with too many teeth, `r` long, on its way to (tx,ty,tz); curled up by `k` (0..1), and
  // squirming by `m` (0..1).
  | 'parasite'
  // (props26.ts.) Black lightning from (x,y,z) to (tx,ty,tz), its edges lit by `color`: `r` how far it strays to either side,
  // `h` how thick it is (of that), `k` how much of it has come (0..1). `m`: any number, to tell one from the next;
  // `nx` 1: it's going along the ground, and only strays up from it.
  | 'blackbolt'
  // A dark weight going out from (x,y,z), `r` out so far: a shell you see through, black veins in its skin and a line of
  // `color` where it meets the ground.
  | 'pall'
  // A thin dome of `color`, `r` across, that stops sound: rings spread in it where a voice meets it, and `k` (0..1) is how
  // much brighter than usual it is.
  | 'hush'
  // (props28.ts.) Black on the ground at (x,z), up to `r` out, open by `k` (0..1), its rim alight by `h`: a splash of it, `m` which
  // way round; cracked outward in eight by `ty` (0..1); or, `ny` over nought, you in your shadow, that being how far open your
  // eyes are, going the way (nx,nz) and drawn out behind by `tx`.
  | 'ink'
  // A snake up out of a hole at (x,y,z), `r` thick and `h` high at the bend, the back of its head at (tx,ty,tz), looking along
  // (nx,ny,nz), its mouth open by `m` (radians); gone to pieces by `k` (0..1).
  | 'nightsnake'
  // (props32.ts.) The black sun at (x,y,z), `r` from its middle to its edge, for the eye it is by `h` (0..1), its lids open by
  // `k` (0..1), looking off to (nx,ny) (in its own measure; 0: at you).
  | 'greateye'
  // Eight pairs of eyes in the dark, all within `r` of (x,y,z): `h` of them open (0..8), all shut again by `k` (0..1).
  | 'manyeyes'
  // (props27.ts.) Leaves on the air about (x,z), up from `y` to `ny` over it and `r` out, blown the way (nx,nz) lies by however
  // much `k` has come to (leave it alone, and they hang where they are); `h` (0..1): swept up and away, wound round by `m`.
  | 'adrift'
  // A grey sky at the height `y`, `r` out from (x,z): cut across along (nx,nz), the line of it alight by `k` and drawn open
  // by `h` (0..1); `m`: how much of the day's coming down through it, as far as the height `ty`.
  | 'cleft'
  // (props24.ts.) What got up out of the snow, its feet at (x,y,z), `r` tall, faced (nx,nz): `m`, which of them (see SNOW_TIERS
  // in snowfield.ts); `h`, how far into its timetable (see snowway.ts); `ny`, how far it's gone on its feet, in its own
  // heights; `k`: gone back to snow (0..1). The snowman's head, once it's off, at (tx,ty,tz), turned over by `ny`. The wolf:
  // `ty`, how much of the northern lights is in it (0..1); `tx`, 1 if it's only the ghost of one, `a` of it there.
  | 'snowkin'
  // (props29.ts.) The northern lights, hung `r` out all round (x,y,z): `h` of them come (0..1); `m`: come down to (tx,ty,tz)
  // (0..1); `k`: how much they flare.
  | 'northlight'
  // (props29.ts.) The way something's come, in the northern lights: it's at (x,y,z) now, and they hang in the air behind it for
  // `h` seconds, `r` wide.
  | 'northtrail'
  // (blowfx.ts.) What a blow of Krampus's leaves after it: where his hand's come from (`k`: 0 his right, 1 his left), `r` wide; and what's
  // thrown out of the other side of whoever it landed on, the way (nx,ny,nz) lies, `r` the size of it, `h` seconds since, `k` how hard.
  | 'swipe'
  | 'gust'
  // (props30.ts.) A pit of sand on the ground at (x,z), up to `r` out, open by `h` (0..1), turned so far (`m`), gone to
  // stone by `k`; `ny`: how much of `color` there is down in it.
  | 'quicksand'
  // (props31.ts.) Krampus's sack, its foot at (x,y,z), `r` tall; over his shoulder by `k` (0: stood on the ground); `m`: how much
  // there is moving about in it.
  | 'sack'
  | 'coal'
  // Snow that's alive, an arm of it, from (x,y,z) to (tx,ty,tz), `r` thick, bowed by (nx,ny,nz): `h` of it there yet. `k`, over 0:
  // wound that many times round (x,z) instead, `nx` out at the foot of it and `nz` at the top, `ny` high. `m`: which one it is.
  | 'snowarm'
  // Snow heaped up on (x,y,z): `r` out (`ny` of that the way (nx,nz) lies), `h` tall, broken open by `k`; `m`: which one it is.
  | 'drift'
  // A ball of it, `r` from its middle to its edge, rolled by `m` (radians) the way (nx,nz) lies.
  | 'snowball'
  // A star of ice, `r` out, grown by `h` (0..4: each whole one a finer kind), `k` lights round it, turned by `m`, burning by `ny`.
  | 'snowstar'
  // Snow thrown up from (x,y,z), `h` seconds ago, to `r` out: along the ground (`k` 0) to straight up (1), blown (nx,nz) metres a
  // second; `m`: which one it is.
  | 'snowburst'
  // (phoenix.ts.) The phoenix of Pyre Beast, four of `r` across its wings, its middle at (x,y,z), its beak toward (tx,ty,tz) and
  // leaned over by `m`: `nx` 0 the one that's ridden, 1 the little one; `h`: how far into the spell's timetable (see
  // phoenixway.ts); `k`: hotter by this; `ny`, `nz`: how fast it's going, that way and up (which blows the fire off it).
  | 'phoenix'
  // The same of nothing but fire, and vast; `k`: burnt away, from the tips in (0..1).
  | 'firebird'
  // (props25.ts.) The end of the day, `a` of it come, the sun low the way (nx,nz) lies. `m`: seen from over the clouds (1), or
  // under them (0); and `k`: something bright over them the way (tx,ty,tz) lies, burning through (from 0.25 on).
  | 'emberdusk'
  // A sea of cloud about (x,z), its level `y`, that sun on it; lit from beneath at (tx,tz) by `k`, and open there `h` wide.
  // `m`: the lens is in it (0..1).
  | 'cloudsea'
  // Burning feathers come down round (x,y,z) and stood there on their points, `r` out, as tall as from `y` to `ty`: `h`
  // seconds since the first; `k`: burnt away (0..1); `m`: how much hotter.
  | 'quills'
  // The fire round something falling very fast, its nose at (x,y,z), drawn out to (tx,ty,tz), `r` round; `k`: hotter by this.
  | 'stoop'
  // A wall of fire round (x,y,z), `r` out and `h` tall, on the ground wherever that goes; `k`: dying down (0..1).
  | 'firewall'
  // (tower.ts; stairway.ts for its sums.) The tower of The Long Way Down, its foot at (x,y,z), its front the way (nx,nz) lies: `h`
  // seconds into the spell, picked up off the ground by `k` (0..1), its gold lit by `a`; `m`: its stones gone into the
  // ground (0..1), the lowest of which is at `ty`; `ny`: which cast it is.
  | 'kingtower'
  // Steps from (x,y,z) on the way (nx,nz) lies, `tx` of them, `r` from one to the next and `m` up all told, the steepest first by
  // `ny` (1: all alike): `h` of them come, `k` of those gone again.
  | 'kingsteps'
  // The floor at the top of it, its middle at (x,y,z), and the King's chair on that, facing (nx,nz): the trapdoor open by
  // `h`; gone to bits by `k`, into the ground at `ty`.
  | 'kingtop'
  // The sky it goes up through, `a` of it come: `k` from day to midnight; the chair, and its stars, the way (nx,nz) lies; the
  // clouds that far over `y`.
  | 'stairsky'
  // (stonekin.ts.) One of those waiting on it (`m`: see WAITING in stairway.ts), its feet at (x,y,z), `r` tall, faced (nx,nz),
  // awake by `a`: `h` seconds since they came within its reach. `k` 1: looking in at the door.
  | 'echostone'
  // (props16.ts.) A black star, `r` from its heart to its skin, lightning running under it; `k`: how big it's grown (0..1).
  | 'grudge'
  // (lightstair.ts.) Ten steps of light, going up from (x,y,z) the way (nx,nz) lies: `r` how far off what they go over is, the
  // ground there at `ty`, bowed out to one side by `k`; `h` seconds into the move they're in (see stairfall.ts). What's left of
  // one, once it's broken, goes to (tx,tz), at the height `m`.
  | 'lightstair'
  // The Tenth Step itself, out of anybody's hand: its grip at (x,y,z), its blade toward (tx,ty,tz), turned about its length by
  // `h`; `k` of its steps lit.
  | 'loosestep'
  // Its blade in light: from its point at (x,y,z) up to (tx,ty,tz), `r` broad, `h` steps up the back of it; `k`: how bright.
  | 'steplance'
  // (stairprops.ts.) An echo of whoever holds the Tenth Step, its feet at (x,y,z), `r` tall, facing (tx,tz): `h` 0 drawn back .. 1 struck
  // upward, 2 run through.
  | 'stairecho'
  // (shadeprops.ts.) Somebody's shadow, with a scythe: its feet at (x,y,z), its head the way (nx,nz) lies, `h` long and `r` broad
  // (for each of its own height); `k`: how far it's got up off the ground (radians), and `ny` how far its head lags behind that;
  // doing what it does `m` seconds into the `ty`th thing it can do (see shadeway.ts); `tz`: how its edge burns.
  | 'shade'
  // The whole sky as the sun goes down the way (nx,nz) lies: `h` how high it stands (radians), `k` how late it's got.
  | 'lowsun'
  // (frostprops.ts.) One of the Clans' dead with their axe, his feet at (x,y,z), `r` tall, facing (nx,nz). `h`: 0 it's on his
  // shoulder, 1 stood before him, 2 held up, 3 drawn back, 4 brought through. `m`: walking (1) or running (2), `k` metres so
  // far; `ty`: his head bowed.
  | 'clansman'
  // Rank on rank of them, the middle of the first at (x,z), facing (nx,nz), `r` apart. `m`: 0 stood, 1 marching, 2 axes up,
  // 3 running, `k` metres so far; `h`: how many ranks have come out of the white (0..1), `ty` how bright their eyes are; `tx`:
  // how many metres on they're gone again (0: they aren't).
  | 'clanranks'
  // Winterkeep made of nothing but ice, the hand's place on it back from (x,y,z), its foot, toward (tx,ty,tz); `r` long; its
  // edge toward (nx,ny,nz); `h` of it made, from the foot up.
  | 'iceaxe'
  // (ironprops.ts.) Holdfast's ball as big as it likes, `r` round, turned `k` about (nx,ny,nz); `h`: how much it's got on it
  // (0..1); `m`: how many of the helmets have opened their eyes, those toward (tx,ty,tz) first; `a`, over 1: how hot it is.
  | 'ironball'
  // Every sword and helmet within `r` of (x,y,z). `m` 0: `h` of the way (0..1) from lying there to being at (tx,ty,tz). `m` 1:
  // thrown out of there `h` seconds ago, and stood where they've come down; `k`: sunk into the ground (0..1).
  | 'irontide'
  // A chain from (x,y,z) to (tx,ty,tz), `r` to a link, bowed by `h` metres the way (nx,ny,nz) goes; and a kink of `m` metres in
  // it, `k` of the way along.
  | 'ironchain'
  // One sword (`m` 0) or one helmet (1), `r` long, turned over by `k`.
  | 'irontake'
  // (woodprops.ts.) A tree on (x,y,z), `r` tall, `h` of it grown (0..1) and `nx` as thick as it'll be. `m`: what time of year it is
  // (each whole number's a spring: blossom, leaf, gold, bare). `ny`: cut through, and how far out the light's got in the cut (0:
  // it isn't); `k`: how far over it's gone (radians), toward (tx,tz); `nz`: how many of its leaves it's lost; `ty`: how far the
  // moss has got; `color`: the light it's in.
  | 'greatwood'
  // (props37.ts; bladeway.ts for when and where.) A storm over everything, `a` of it come, and one hole in it, `h` wide (radians),
  // the way (tx,ty,tz) is from the lens; `k`: turned to gold (0..1); `m`: seen from up in it (1), with a floor of cloud at `y`; the choir the way (nx,nz) lies;
  // `ny`: day come back through it, from the hole out (0..1).
  | 'choirsky'
  // Every ring of the choir, tier on tier out from (x,y,z) the way (nx,nz) lies: `h` of them open (0..1), and a sword come this
  // far out of each (`k`, 0..1), let go of `m` seconds ago (0: not yet); `ny`: how gold the haze is.
  | 'choir'
  // One ring of it, close to: `r` out to its edge, its back toward (nx,ny,nz), `h` of it open (0..1).
  | 'songring'
  // One sword of glass from its point at (x,y,z) to its pommel at (tx,ty,tz), its flat toward (nx,ny,nz), `r` as broad as it was
  // made (1): `h` of it there, from the point up; `k` of it gone to dust; `m`: its own light.
  | 'glassblade'
  // All the swords coming down round (x,z), and stood where they land: `h` seconds since the first; they come from the way
  // (nx,ny,nz) lies; `k`: seconds since they began to go up as dust, the outermost first; `m`: their own light.
  | 'bladerain'
  // Swords going past on their way from (x,y,z) to (tx,ty,tz), closing on that line: `r` out from it where they begin and none
  // nearer than `k`; `h`: how far on they are (each whole one, all the way).
  | 'bladestream'
  // Gold dust, `h` seconds on. `m` 0: up out of every one of those round (x,z), and together into one that's `r` long, from its
  // point at (tx,ty,tz) toward (nx,ny,nz). `m` 1: off that one, from (x,y,z) to (tx,ty,tz), `r` across, on a wind blowing (nx,ny,nz).
  | 'golddust'
  // Ferns and young trees from (x,z) to (tx,tz) and all round there, `r` out to either side, `h` of them up (0..1).
  | 'undergrowth';

/** Whose props are being drawn: which way they face, and what drawing them tells the script back. */
export interface PropOwner {
  yaw: number;
  aim?: { x: number; y: number; z: number; dx: number; dy: number; dz: number };
}
export interface CutProp {
  on: boolean;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  r: number;
  h: number;
  /** How strongly it shows (0..1). */
  a: number;
  color: string;
  /** A second direction (a ribbon's plane), and two more numbers, for the kinds that say they use them. */
  nx: number;
  ny: number;
  nz: number;
  k: number;
  m: number;
}

/** Where the camera is put: looking at a point from `d` away, round it at `yaw` (where the camera stands from the
 *  point), `pitch` above the level, the lens widened by `fov` degrees (narrowed when negative), tipped by `roll`. */
export interface CutShot {
  x: number;
  y: number;
  z: number;
  d: number;
  yaw: number;
  pitch: number;
  fov: number;
  roll: number;
}

/** Somebody stood in the move that it hasn't hold of: what it's worth against them, how much of that they've had, how many of
 *  its blows, and how long after everybody else they have each of them. */
export interface CutRest {
  full: number;
  dealt: number;
  had: number;
  lag: number;
}

/** Someone caught in the move: what the whole of it is worth against them, how much has landed, where they stood, and
 *  (while the script holds them) where it has put them, turned and laid out. */
export interface CutVictim {
  u: Unit;
  full: number;
  /** What part of that is who they are, and what you were wearing (see `worthOn` in sim.ts), as it was when it began. */
  fits?: number;
  dealt: number;
  hx: number;
  hy: number;
  hz: number;
  /** Too great to be thrown about (the Warlord): struck where it stands. */
  big: boolean;
  held: boolean;
  x: number;
  y: number;
  z: number;
  /** Turned head over heels (radians), laid flat, shrunk (a share of their size). */
  spin: number;
  flat: boolean;
  scale: number;
  /** Frozen solid (drawn in ice). */
  iced: boolean;
  /** One of the great, thrown off its feet: from where (see `fell`). */
  off?: [number, number, number];
  /** Turned to silver (drawn pale and shining). */
  silver?: boolean;
  /** The head turned from where the body faces (radians, to the left). */
  look?: number;
  /** Tipped over sideways (radians, to their right) about their middle; and the stance they're held in. */
  roll?: number;
  stance?: Stance | null;
  /** Just struck: one flat hot color all over, by so much (0..1). */
  struck?: number;
  /** What a flurry of taps has come to that's too little yet to be a point of damage (see `tap`). */
  owed?: number;
  /** What they were holding is gone from their hands. */
  bare?: boolean;
  /** Dead, but not to sink away yet: the move's not finished with them. */
  keeps?: boolean;
}

/** Whoever's in it beside you (see backtoback.ts): where the script has him, just as it has those caught; only, nothing's done to him. */
export interface CutFriend extends CutVictim {
  /** Out of sight (high up, or too fast to see); and on the move, as the caster's `gait` is. */
  hidden: boolean;
  gait: { clip: string; metres: number } | null;
  /** Which side of the line there's room to see it from (1: the caster's left). */
  side: 1 | -1;
  /** Set, for a frame: no rubble's to be left lying where the two of them are going to stand, round about here. */
  tidy?: { x: number; z: number };
}

/** Things for the scene to show, queued by scripts and taken by the scene each frame. */
export type Cue =
  | { type: 'card'; card: Card }
  | { type: 'sparks'; x: number; y: number; z: number; count: number; speed: number; emit: Omit<Emit, 'x' | 'y' | 'z'>; ring?: boolean }
  | { type: 'light'; x: number; y: number; z: number; color: string; power: number; reach: number; life: number }
  | { type: 'vein'; at: number; pts: number[]; closed: boolean; color: string; width: number; fade: number; seed: number; rough: number; end: number; forks: number }
  | { type: 'bolt'; x: number; y: number; z: number; x2: number; y2: number; z2: number; color: string; width: number; life: number }
  | { type: 'anim'; who: 'hero' | number; clip: string; dur: number; hold: boolean }
  | { type: 'scorch'; x: number; z: number; r: number }
  | { type: 'streak'; x: number; y: number; z: number; x2: number; y2: number; z2: number; color: string; width: number; life: number }
  | { type: 'sound'; id: string; x: number; z: number; reach: number; vol: number };

export interface Cut {
  /** The move, its name on the banner, its element and colours. */
  id: string;
  name: string;
  /** How far this one's blast reaches, where that's not always the same (see CutDef). */
  blast?: number;
  /** Something more to say, once it's known (under the banner's count). */
  note?: string;
  /** What it leaves going when it's over: a blow's script (see `defineAct`), begun where the move was. */
  after?: string;
  /** Whose sounds it has, when it isn't the same every time (see voices.ts). */
  voice?: string;
  /** A great spell's cutaway (not a weapon's special move). */
  spell?: boolean;
  /** The weapon in the caster's hand (its id). */
  blade?: string;
  element: Element;
  color: string;
  core: string;
  /** Different every cast (varies the little things). */
  key: number;
  /** Seconds in, the frame before, and the whole length: by its own clock, which goes at `pace` (1: a real second a second). */
  t: number;
  prev: number;
  dur: number;
  pace?: number;
  /** How long it is really, where that isn't what `dur` and `pace` come to. */
  lasts?: number;
  /** Where its clock stands still a moment (when, by that clock; and for how long, really): a blow that's gone home. How long there is to
   *  go of the one it's at; and how much of this frame went by in it (0..1). */
  holds?: readonly (readonly [at: number, sec: number])[];
  still?: number;
  held?: number;
  /** How fast the world runs this frame (1: as ever; near 0: held). */
  scale: number;
  /** The caster when it began, and how tall they stand. */
  px: number;
  py: number;
  pz: number;
  ph: number;
  /** The line of the move: from the caster toward its heart (the main foe's feet, or the spot ahead). */
  yaw: number;
  ax: number;
  ay: number;
  az: number;
  dist: number;
  victims: CutVictim[];
  shot: CutShot;
  props: CutProp[];
  /** The caster: raised off the ground by `lift`, out of sight when `hidden` (moving too fast to see), their weapon
   *  blazing (0..1). */
  lift: number;
  hidden: boolean;
  /** The caster's weapon put away for now (a move fought with bare hands). */
  bare: boolean;
  blaze: number;
  /** Where a spirit archer's arrow is nocked, and which way it points, as last drawn. */
  aim?: PropOwner['aim'];
  /** Where the caster's right hand really is, as last drawn, from their feet (see `grip`). */
  hand?: { x: number; y: number; z: number };
  /** The left, the same. */
  left?: { x: number; y: number; z: number };
  /** Each of their eyes, the same (see `eyes`): the right, and the left. */
  eyes?: { x: number; y: number; z: number }[];
  /** The point of the blade in it (a sword that's lit), the same way (see `bladeTip`). */
  tip?: { x: number; y: number; z: number };
  /** The caster tipped forward (`tilt`, radians: a whole turn is a somersault) and over to the side (`roll`), about
   *  their middle. */
  tilt: number;
  roll: number;
  /** The caster held in this stance, over whatever clip plays. */
  stance?: Stance | null;
  /** The caster on the move: which gait, and how far they've gone. */
  gait?: { clip: string; metres: number } | null;
  /** The one the shots are about (a uid; -1 for none): the others caught in the move are kept out of the lens's way
   *  like any bystander. */
  star: number;
  /** Everyone caught is kept in sight, even one between the lens and the mark (they're what the shot shows). */
  shown?: boolean;
  /** Everyone caught is kept out of it (a shot of the caster, from in front). */
  aside?: boolean;
  /** Nobody in the world but the caster and those caught (a place apart from the battle). */
  alone: boolean;
  /** The light going out of the world (0..1) and the colour it turns. */
  dark: number;
  tint: string;
  /** How far the colour's gone out of the world, all but the red (0..1). */
  drained: number;
  /** Blows landed and damage done so far; `total` once the finisher has landed (the count's card comes up). */
  hits: number;
  dealt: number;
  total: boolean;
  /** What it's worth against a boss, over what it is against anybody else (`full` has it in). */
  grudge?: number;
  /** What it's worth over what's in its row in SPELLS, for how many are in it (`full` has it in). */
  swell?: number;
  /** Its blast has gone through everyone else in reach (see the sim's aftershock). */
  swept?: boolean;
  /** Everyone else of theirs stood in it: it takes hold of those round its heart, and these are further out, but they're in
   *  it all the same. They're seen all through it, and every blow that lands on its mark lands on them. */
  rest?: Map<Unit, CutRest>;
  /** When that was; and whether how many it took has been said. */
  sweptAt?: number;
  said?: boolean;
  /** The blows they've coming (when, and what part of the move), for each of them to have a moment after the last. */
  blows?: [at: number, frac: number][];
  /** Where it has blown its widest crater (or tried to): the heart of its blast. */
  pit?: { x: number; z: number; r: number };
  /** Any others that can come in on this one (see duets.ts): what it costs, how long till it's ready again, what it's worth, which
   *  button it's on (-1: it's round the wheel); whether you're being asked just now, and whether you've said so. (`press`: which button
   *  says so, for one that isn't a spell.) */
  duet?: { of: Duet; cost: number; cool: number; pow: number; slot: number; open: boolean; taken: boolean; said?: boolean; press?: number }[] | null;
  /** It's not yours: a boss's, and you're who it's thrown at (see foecut.ts). */
  foe?: FoeSide;
  /** There are two of you in it. */
  friend?: CutFriend;
  /** Scratch for scripts. */
  mem: number[];
  /** A spell (see Act): what it's worth in damage, how wide it reaches, and how many it leaps to or looses. */
  pow?: number;
  rad?: number;
  count?: number;
}

/** A spell under way: a script like a special move's, but the fight goes on round it (it places no camera, holds
 *  nobody and stops nothing). It has the caster's place when it began, a heart (where it's aimed or where it landed),
 *  those it's thrown at, its props and its clock. The scripts are in spells.ts. */
export interface Act {
  id: string;
  c: Cut;
  /** Not one of yours: whose it is, how wide its ring was, and what it's worth of all your health (and how much of that it's had). */
  foe?: { by: Unit; actor: Player; you: Unit; stage: Sim; wide: number; worth: number; took: number };
}
export interface ActDef {
  run: () => void;
  dur: number;
}

/** A missile a spell looses. */
export interface ShotOpts {
  /** The spell it belongs to: how it's drawn in flight, and the script (`<spell>.hit`) played where it lands. */
  spell?: string;
  /** Bends toward this one; goes through everyone it meets; lasts this long; does nothing itself where it lands (the
   *  script does it all). */
  seek?: Unit;
  pierce?: boolean;
  life?: number;
  inert?: boolean;
}

/** What a spell's script may ask of the world. */
export interface ActKit extends CutKit {
  /** Everyone of theirs within `r` of a point is hurt (less toward the edge, unless `flat`), and cover with them;
   *  with `toss`, thrown off their feet away from it (1: as a fireball throws). Only those further than `inner`.
   *  Returns who was caught. */
  blast(x: number, y: number, z: number, r: number, damage: number, toss?: number, flat?: boolean, inner?: number): Unit[];
  shoot(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, speed: number, damage: number, radius: number, size: number, o?: ShotOpts): void;
  /** Their living within `r` of a point, nearest first. */
  foes(x: number, z: number, r: number): Unit[];
  /** Frozen solid (or, the great, only slowed) for this long. */
  freeze(u: Unit, sec: number): void;
  /** Jolted: unable to act for this long. */
  stun(u: Unit, sec: number): void;
  /** Locusts on them, for this long (the great, not so long): they fight nobody, and swat. Says whether they mind. */
  pester(u: Unit, sec: number): boolean;
  /** A parasite at them, with this chance of getting in (0..1): says whether it did. */
  infect(u: Unit, odds: number): boolean;
  /** Weather, from where you're standing out over the whole field (see engine/weather.ts). */
  weather(id: WeatherId): void;
  /** Down into the ground by `by` more (as a share of how tall they are; less than 0: let go of altogether), to `most` at the
   *  deepest, the great only to `great`; and slowed. They're held there a moment, then get out by themselves. Says how deep
   *  they are (0: it can't take them). */
  mire(u: Unit, by: number, most: number, great: number): number;
  /** Drawn toward a point by this many steps; or thrown back from it. */
  pull(u: Unit, x: number, z: number, by: number): void;
  shove(u: Unit, x: number, z: number, by: number): void;
  /** A blow swung from a point: everyone of theirs within `reach` of it and within `arc` (radians) either side of the
   *  way it faces is struck, and cover with them. Returns who was caught. */
  sweep(x: number, z: number, yaw: number, reach: number, arc: number, damage: number): Unit[];
  /** You and your side within `r` of you are healed. Returns the allies healed. */
  mend(amount: number, r: number): Unit[];
  /** What's lying about gets up and comes to you (see gather.ts). */
  gather(d: GatherDef): Gather;
  /** Wings to fly on for this many seconds, and up you go (see wings.ts). */
  wings(sec: number): void;
  ward(amount: number): void;
  /** The shield of hexagons goes up, each plate of it good for `worth` (see lattice.ts). */
  lattice(worth: number): void;
  /** A stone stood up out of the ground: it stops them and what they throw (nothing of yours), till it's broken or
   *  lowered. Whoever stands there is put beside it. */
  raise(x: number, z: number, r: number, h: number, hp: number): Obstacle;
  lower(stones: Obstacle[]): void;
  /** One more fighter for your side, sworn to you: it fights near you till it falls or is dismissed. */
  summon(x: number, z: number, name: string, size: number, hp: number, damage: number): Unit;
  dismiss(u: Unit): void;
  /** Tied to your strings: for this long they fight on your side, near you (the great ones only stagger). Says whether
   *  they were. */
  string(u: Unit, sec: number): boolean;
  /** Your soldiers within `r` of you fight harder and faster for this long. Returns who heard. */
  rouse(r: number, sec: number): Unit[];
  /** The world hangs for an instant (a great blow landing). */
  stop(sec: number): void;
  /** One of the arms' own blows has landed on somebody (the Tenth Step counts them). */
  landed?(): void;
  /** A root between these two, for so long: what hurts one hurts the other, and neither gets far from the other (see rootties.ts). */
  tie?(a: Unit, b: Unit, sec?: number): void;
  /** Everyone Winterkeep has kept within `r` breaks, the nearest first, and each does `damage` to those round it. Says how many. */
  breakKept?(x: number, z: number, r: number, damage: number): number;
  /** The caster is gone from where they stand and is at (x,z) instead (or the nearest clear ground to it), and can't be
   *  touched for a moment. */
  leap(x: number, z: number): void;
}

/** The feel of the moment, for the scene to show: shake, a white flash, a frame of pure tone, speed lines, the lens
 *  punching in. Each is raised by scripts and dies away in the scene. */
export interface Feel {
  shake: number;
  flash: number;
  frame: number;
  frameTint: string;
  /** An anime impact frame: the picture turns to its negative and back, twice, for this long. */
  impact: number;
  lines: number;
  punch: number;
  /** The light going out of the world for a spell (0..1) and the colour it turns: asked for each frame it lasts. */
  dusk: number;
  duskTint: string;
}

/** What a script may ask of the world (the sim gives these). */
export interface CutKit {
  /** Strike someone; `spare`: never the blow that fells them. Returns what it took. */
  hurt(u: Unit, amount: number, spare: boolean): number;
  /** Throw someone: up at `vy` (hanging `hang` seconds at the top), along the ground at (kx, kz). */
  launch(u: Unit, vy: number, hang: number, kx: number, kz: number): void;
  ground(x: number, z: number): number;
  /** Break the ground open in a crater `r` wide (nothing under that is wide enough). Says whether it gave. `tiers`: let it down
   *  in ten rings of steps instead, exactly `r` out and this deep (see `tiersAt` in arena.ts; 0: only draw them on it). */
  dig(x: number, z: number, r: number, tiers?: number, way?: number): boolean;
  /** Whatever cover stands within `R` breaks. */
  crush(x: number, z: number, R: number): void;
}
/** What a cutaway may do besides. */
export interface MoveKit extends CutKit {
  /** You, and everyone of yours near you, get back so much of your whole health (0..1). */
  restore(share: number): void;
  /** You lose so much of your whole health (0..1), whatever guards you; but never the last of it. */
  smite(share: number): void;
  /** Everyone of theirs still alive within `r` of a point, nearest first, on their feet and held there `sec` seconds (the
   *  great, not so long), helpless; `live`: with lightning going through them, for all to see. */
  jolt(x: number, z: number, r: number, sec: number, live: boolean): Unit[];
  /** Looked at the way the King used to: out cold, on one knee, or still standing, by how strong they are next to you (see
   *  subjugate.ts). Nothing, if it's nobody it'd mean anything to. */
  subdue(u: Unit): Fate | null;
}

/** A move's cutaway: the script, how long it runs, how far off its foe may be, and how wide it catches others round
 *  its heart. `around`: those caught are measured from the caster, not the foe. */
export interface CutDef {
  name: string;
  run: () => void;
  dur: number;
  reach: number;
  area: number;
  around?: boolean;
  /** What it's worth against each one caught, in the caster's power. */
  worth: number;
  /** How fast its script plays (1 as written; `dur` is in the script's own seconds). */
  speed?: number;
  /** How far its blast reaches from its heart when the finisher lands: everyone in it is hit, not only those held in
      the move (1.5 times `area` if not given; the moves whose blast is drawn wider say so, see setBlast). */
  blast?: number;
  /** It's a boss's, if there's one within this of whoever it's thrown at: see setBoss. */
  boss?: number;
  /** A duel: only the one it's thrown at is caught, and nobody else feels any of it. */
  duel?: boolean;
}

// ---------------------------------------------------------------------------
// The stage: what the script running now is working on.

let S: Sim;
let C: Cut;
let K: CutKit;
let restoring: MoveKit['restore'] | null = null;
let smiting: MoveKit['smite'] | null = null;
let jolting: MoveKit['jolt'] | null = null;
let subduing: MoveKit['subdue'] | null = null;
let A: ActKit;
let Q: Cue[];
let F: Feel;
let T = 0;
let T0 = 0;
let DT = 0;

export function emptyShot(): CutShot {
  return { x: 0, y: 0, z: 0, d: 6, yaw: 0, pitch: 0.2, fov: 0, roll: 0 };
}

const PROPS = 40;
/** The thing that's this one of them's, from `first` on, where there are only so many before the next thing's: any more go past the end. */
export const slot = (i: number, first: number, room: number) => (i < room ? first + i : PROPS + i - room);
export function emptyProps(n = PROPS): CutProp[] {
  const out: CutProp[] = [];
  for (let i = 0; i < n; i++) out.push({ on: false, kind: 'orb', x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, r: 1, h: 1, a: 1, color: '#ffffff', nx: 0, ny: 1, nz: 0, k: 0, m: 0 });
  return out;
}

export function emptyFeel(): Feel {
  return { shake: 0, flash: 0, frame: 0, frameTint: '#ffffff', impact: 0, lines: 0, punch: 0, dusk: 0, duskTint: '#07050f' };
}

/** Its clock, on by `real` seconds at `pace`; stopped dead at the first of its `holds` it comes to, for as long as that is. (All of it goes
 *  by that clock: nothing's heard, hurt or moved twice for having stood there, and whatever the phone, there's a frame right on it.) */
export function wind(c: Pick<Cut, 't' | 'holds' | 'still' | 'held'>, real: number, pace: number) {
  const stood = Math.min(c.still ?? 0, real);
  let left = real - stood;
  c.still = (c.still ?? 0) - stood;
  c.held = real > 0 ? stood / real : 0;
  if (c.holds && left > 0)
    for (const [at, sec] of c.holds) {
      if (at <= c.t || at > c.t + left * pace) continue;
      left = Math.max(0, left - (at - c.t) / pace);
      c.t = at;
      c.still = Math.max(0, sec - left);
      c.held += Math.min(sec, left) / real;
      return;
    }
  c.t += left * pace;
}

/** Play one frame of the cutaway under way. */
export function runCut(sim: Sim, kit: MoveKit, cues: Cue[], feel: Feel, def: CutDef, real: number) {
  restoring = kit.restore;
  smiting = kit.smite;
  jolting = kit.jolt;
  subduing = kit.subdue;
  const c = sim.cut!;
  S = sim;
  C = c;
  K = kit;
  Q = cues;
  F = feel;
  c.prev = c.t;
  wind(c, real, c.pace ?? def.speed ?? 1);
  T = c.t;
  T0 = c.prev;
  DT = T - T0;
  // Each frame starts from rest: the script says what is so now.
  c.scale = 0.04;
  c.hidden = false;
  c.bare = false;
  c.lift = 0;
  c.tilt = c.roll = 0;
  c.stance = null;
  c.gait = null;
  c.star = -1;
  c.alone = false;
  c.shown = false;
  c.aside = false;
  c.drained = 0;
  for (const pr of c.props) pr.on = false;
  for (const v of c.victims) {
    v.held = false;
    v.look = v.roll = v.struck = 0;
    v.stance = null;
    v.bare = false;
  }
  if (c.friend) Object.assign(c.friend, { held: true, hidden: false, gait: null, stance: null, look: 0, roll: 0, spin: 0 });
  def.run();
  makeRoom();
  spread();
}

/** As many as the scripts' rings and heaps of those caught were laid out for. */
const LAID = 12;
/** Each of any more than that wants this much more of it to stand in (metres, by the root of how many there are). */
const ROOM_FOR = 0.72;
/** More of them drawn together than there's room for, where they've been drawn together: everybody a bit further out from the middle of
 *  them, as they're stood, so it's a crowd and not a heap. */
function makeRoom() {
  const all = C.victims;
  if (all.length <= LAID || C.swept) return;
  let [n, x, z, far] = [0, 0, 0, 0];
  for (const v of all) if (v.held && !v.big) [n, x, z] = [n + 1, x + v.x, z + v.z];
  if (n <= LAID) return;
  x /= n;
  z /= n;
  for (const v of all) if (v.held && !v.big) far += (v.x - x) ** 2 + (v.z - z) ** 2;
  // (Spread evenly over a round, that's seven tenths of the way out.)
  far = Math.sqrt(far / n) / 0.707;
  const k = Math.min(2.2, (ROOM_FOR * Math.sqrt(n)) / Math.max(0.5, far));
  if (k <= 1) return;
  for (const v of all) {
    if (!v.held || v.big) continue;
    const [nx, nz] = [x + (v.x - x) * k, z + (v.z - z) * k];
    v.y += K.ground(nx, nz) - K.ground(v.x, v.z);
    v.x = nx;
    v.z = nz;
  }
}

/** No more than this many of them are lit up by a blow in one frame (each is a card to draw). */
const SPARKS = 8;
/** Everyone else in it has the blows its mark has had, each in their own time. (Never the one that fells them: that's the last.) */
function spread() {
  const { rest, blows } = C;
  if (!rest || !blows || C.swept) return;
  let lit = 0;
  for (const [u, r] of rest) {
    if (u.state === 'dead') continue;
    let frac = 0;
    for (; r.had < blows.length && blows[r.had][0] + r.lag <= T; r.had++) {
      frac += blows[r.had][1];
      C.hits++;
    }
    if (!frac) continue;
    const took = K.hurt(u, Math.max(1, Math.round(r.full * frac)), true);
    r.dealt += took;
    C.dealt += took;
    if (lit++ < SPARKS) card({ book: 'hit', x: u.x, y: u.y + 1.1 * u.def.scale, z: u.z, size: 2.2 * u.def.scale, life: 0.3, hot: 0.8, rot: r.lag * 20 });
  }
}
/** A blow on its mark is one on all of them. */
const pass = (v: CutVictim, frac: number) => {
  if (v === C.victims[0]) C.blows?.push([T, frac]);
};

/** Play one frame of a spell under way (on the world's own clock: it hangs when the world does). */
export function runAct(sim: Sim, kit: ActKit, cues: Cue[], feel: Feel, a: Act, def: ActDef, dt: number) {
  const c = a.c;
  S = sim;
  C = c;
  K = kit;
  A = kit;
  Q = cues;
  F = feel;
  c.prev = c.t;
  c.t += dt;
  T = c.t;
  T0 = c.prev;
  DT = dt;
  for (const pr of c.props) pr.on = false;
  def.run();
}

// ---------------------------------------------------------------------------
// The words scripts are written in.

export const st = {
  get sim() {
    return S;
  },
  get c() {
    return C;
  },
  get p() {
    return S.player;
  },
  get t() {
    return T;
  },
  get dt() {
    return DT;
  },
  /** (Spells only.) */
  get kit() {
    return A;
  },
};

/** True on the one frame the clock passes `at`. */
export function on(at: number): boolean {
  // (The clock starts at exactly 0, so the very first frame counts as passing 0: that's when the windups start.)
  return (T0 < at || (at === 0 && T0 === 0)) && T >= at;
}
/** True from `a` until `b`. */
export function during(a: number, b: number): boolean {
  return T >= a && T < b;
}
/** How far the clock is from `a` to `b`, 0..1. */
export function seg(a: number, b: number): number {
  return T <= a ? 0 : T >= b ? 1 : (T - a) / (b - a);
}
const segAt = (t: number, a: number, b: number) => (t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a));
/** `n` beats from `a` to `b` (bunching toward the end when `pow` is under 1): calls `f` with each beat the clock passed
 *  this frame. */
export function beats(a: number, b: number, n: number, f: (i: number) => void, pow = 1) {
  const at = (t: number) => (t < a ? 0 : Math.min(n, Math.floor(n * Math.pow(segAt(t, a, b), pow) + 1e-6) + 1));
  for (let i = at(T0); i < at(T); i++) f(i);
}

export const sm = (k: number) => k * k * (3 - 2 * k);
export const easeOut = (k: number) => 1 - (1 - k) * (1 - k);
export const easeIn = (k: number) => k * k;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp01 = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);
/** Past 1 and back (a snap that overshoots). */
export const back = (k: number) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
/** A number 0..1, always the same for the same `i` and `salt` in this cast. */
export function rnd(i: number, salt = 0): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233 + C.key * 0.37) * 43758.5453;
  return x - Math.floor(x);
}

/** A point `d` along the move's line from where the caster began, `s` to its right; the same from its heart. */
/** Where the mouth of the Aether Cannon is, from the caster: it lies on the right shoulder (see shoulderGun in
    characters.ts), so that far to the side (to the left is positive) and that far up from the feet. */
export const GUN_SIDE = -0.44;
export const GUN_UP = 1.37;
export const X = (d: number, s = 0) => C.px + Math.sin(C.yaw) * d + Math.cos(C.yaw) * s;
export const Z = (d: number, s = 0) => C.pz + Math.cos(C.yaw) * d - Math.sin(C.yaw) * s;
export const AX = (d: number, s = 0) => C.ax + Math.sin(C.yaw) * d + Math.cos(C.yaw) * s;
export const AZ = (d: number, s = 0) => C.az + Math.cos(C.yaw) * d - Math.sin(C.yaw) * s;
export const ground = (x: number, z: number) => K.ground(x, z);

/** Put the camera: looking at a point from `d` away, standing `yawOff` round from the move's line (0: beyond the
 *  point, looking back down the line at the caster; π: behind the caster, looking the way the move goes). */
export function cam(x: number, y: number, z: number, yawOff: number, d: number, pitch: number, fov = 0, roll = 0) {
  const s = C.shot;
  s.x = x;
  s.y = y;
  s.z = z;
  s.yaw = C.yaw + yawOff;
  s.d = d;
  s.pitch = pitch;
  s.fov = fov;
  s.roll = roll;
}
/** Put the camera at a spot of its own, looking at a point. */
export function camAt(ex: number, ey: number, ez: number, x: number, y: number, z: number, fov = 0, roll = 0) {
  const s = C.shot;
  const dx = ex - x;
  const dy = ey - y;
  const dz = ez - z;
  const d = Math.hypot(dx, dy, dz) || 0.01;
  s.x = x;
  s.y = y;
  s.z = z;
  s.yaw = Math.atan2(dx, dz);
  s.d = d;
  s.pitch = Math.asin(dy / d);
  s.fov = fov;
  s.roll = roll;
}

// The caster.

/** How high up the caster a thing is (0: feet, 1: the top of their hat). */
export const up = (k: number) => S.player.y + C.lift + C.ph * k;
/** Stand the caster somewhere (on the ground there), facing `yaw`, raised `lift` off it. */
export function stand(x: number, z: number, yaw = C.yaw, lift = 0) {
  const p = S.player;
  p.x = x;
  p.z = z;
  p.y = K.ground(x, z);
  p.yaw = yaw;
  C.lift = lift;
}
/** Play one of the caster's animations (on the beat this is called). `hold`: stay in its last pose. */
export function act(clip: string, dur: number, hold = false) {
  Q.push({ type: 'anim', who: 'hero', clip, dur, hold });
}
/** Play an animation on someone caught. */
export function actOn(v: CutVictim, clip: string, dur: number, hold = false) {
  Q.push({ type: 'anim', who: v.u.uid, clip, dur, hold });
}
/** Hold the caster in a stance (say so every frame it should be). */
export const pose = (s: Stance) => (C.stance = s);
/** The caster walking (or running), this far along since they set off: say so every frame of it. The feet keep to the
 *  ground covered. (A stance over it wants its `walk`, `rs`, `ls`, or the legs and arms are the stance's.) */
export const march = (metres: number, clip: 'Walking_A' | 'Running_A' = 'Walking_A') => (C.gait = { clip, metres });
/** The caster's weapon blazes with power (0..1). */
export const blaze = (k: number) => (C.blaze = clamp01(k));
/** Tip the caster forward (a somersault as it runs up) and over to the side, about their middle. */
export function tumble(tilt: number, roll = 0) {
  C.tilt = tilt;
  C.roll = roll;
}
/** Too fast to see. */
export const vanish = () => (C.hidden = true);
/** The caster's right hand, wherever the animation has it (until it's first drawn, about where it hangs). */
export const grip = () => {
  const p = S.player;
  const h = C.hand;
  if (h) return { x: p.x + h.x, y: p.y + C.lift + h.y, z: p.z + h.z };
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  return { x: p.x + s * 0.3 - c * 0.4, y: up(0.45), z: p.z + c * 0.3 + s * 0.4 };
};
/** Their left hand, the same. */
export const gripL = () => {
  const p = S.player;
  const h = C.left;
  if (h) return { x: p.x + h.x, y: p.y + C.lift + h.y, z: p.z + h.z };
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  return { x: p.x + s * 0.3 + c * 0.4, y: up(0.45), z: p.z + c * 0.3 - s * 0.4 };
};
/** Their eyes, the right and the left, on the face they have on (until it's first drawn, about where most have them). */
export const eyes = () => {
  const p = S.player;
  if (C.eyes) return C.eyes.map((e) => ({ x: p.x + e.x, y: p.y + C.lift + e.y, z: p.z + e.z }));
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return [-1, 1].map((e) => ({ x: p.x + s * 0.22 + c * 0.104 * e, y: up(0.737), z: p.z + c * 0.22 - s * 0.104 * e }));
};
/** ...and their mouth. */
export const mouth = () => {
  const [a, b] = eyes();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 0.53 * Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), z: (a.z + b.z) / 2 };
};
/** The point of the caster's sword, wherever the animation has it. */
export const bladeTip = () => {
  const p = S.player;
  const h = C.tip;
  if (h) return { x: p.x + h.x, y: p.y + C.lift + h.y, z: p.z + h.z };
  const g = grip();
  return { x: g.x, y: g.y + 1.3, z: g.z };
};
/** The weapon put away (say so every frame it should be): a move fought with bare hands. */
export const bareHands = () => (C.bare = true);
/** The shots are about this one: anyone else, caught in the move or not, is kept from standing in front of the lens. */
export const solo = (v: CutVictim | undefined) => {
  if (v) C.star = v.u.uid;
};
/** Nobody is to be seen but the caster and those caught: the move has taken them somewhere apart from the battle. */
export const apart = () => (C.alone = true);
/** Keep everyone caught in sight this frame, whoever they stand in front of. */
export const showAll = () => (C.shown = true);
/** Keep everyone caught out of the picture this frame (a shot of the caster from in front, which they may be stood in). */
export const aside = () => (C.aside = true);
/** A key light from the lens's side on what the shot is on (call it after the shot is set): what keeps a face from
 *  going black in a close-up once the world has been darkened. */
export function key(power = 5, color = '#fff2dc', reach = 10) {
  const s = C.shot;
  const k = Math.min(s.d * 0.7, 3.2);
  const cp = Math.cos(s.pitch);
  light(s.x + Math.sin(s.yaw) * cp * k, s.y + Math.sin(s.pitch) * k + 0.7, s.z + Math.cos(s.yaw) * cp * k, power, reach, 0.08, color);
}

// Effects and feel.

/** A card of the effects atlas (see fxkit.Card): in the move's colour unless given. */
export function card(c: Omit<Card, 'color'> & { color?: string }) {
  Q.push({ type: 'card', card: { ...c, color: c.color ?? C.color } });
}
export function sparks(x: number, y: number, z: number, count: number, speed: number, emit: Omit<Emit, 'x' | 'y' | 'z'>, ring = false) {
  Q.push({ type: 'sparks', x, y, z, count, speed, emit, ring });
}
export function light(x: number, y: number, z: number, power: number, reach: number, life: number, color = C.color) {
  Q.push({ type: 'light', x, y, z, color, power, reach, life });
}
export function bolt(x: number, y: number, z: number, x2: number, y2: number, z2: number, width: number, life: number, color = C.core) {
  Q.push({ type: 'bolt', x, y, z, x2, y2, z2, color, width, life });
}
/** One unbroken channel of lightning by way of all of `pts` (x, y, z, x, y, z...), for this frame: say so every frame it's there. It keeps its
 *  shape as long as `seed`'s the same. `closed`: round, and back to the first of them. `end`: how wide and bright it is by the last of it,
 *  next to the first. */
export function vein(pts: number[], width: number, color = C.core, o: { closed?: boolean; fade?: number; seed?: number; rough?: number; end?: number; forks?: number } = {}) {
  Q.push({ type: 'vein', at: T, pts, color, width, closed: !!o.closed, fade: o.fade ?? 1, seed: o.seed ?? 1, rough: o.rough ?? 0.045, end: o.end ?? 1, forks: o.forks ?? 0.35 });
}
/** A clean straight line of light from one point to another (a blade's cut), thinning away over its life. */
export function streak(x: number, y: number, z: number, x2: number, y2: number, z2: number, width: number, life: number, color = C.core) {
  Q.push({ type: 'streak', x, y, z, x2, y2, z2, color, width, life });
}
/** The ground burnt (or frosted) black where something great came down: and where it was great enough, broken open
    (the crater is burnt as it's dug, so no mark is laid over it). */
export function scorch(x: number, z: number, r: number) {
  if (r >= 2.4 && K.dig(x, z, r * 1.25)) return;
  Q.push({ type: 'scorch', x, z, r });
}
/** Something great comes down on this ground: the trees, rocks and walls within `R` go under it. */
export const crush = (x: number, z: number, R: number) => K.crush(x, z, R);
/** A crater where a blow lands that burns nothing (ice, wind, light): `r` wide at the lip. */
export function crater(x: number, z: number, r: number) {
  K.dig(x, z, r);
}
/** The ground let down in ten rings of steps, one inside the other, `deep` at the middle. */
export const tiers = (x: number, z: number, r: number, deep: number, way: number) => K.dig(x, z, r, deep, way);
/** (A cutaway.) What one look does to them. */
export const subdue = (u: Unit) => subduing?.(u) ?? null;
/** (A cutaway.) You and yours get back so much of your health (0..1). */
export const mend = (share: number) => restoring?.(share);
/** Its caster struck by it. (Only a great move's.) */
export const smite = (share: number) => smiting?.(share);
/** Whoever's still alive near a point, up and held there helpless; `live`: with lightning going through them (see shocked.ts). */
export const stiffen = (x: number, z: number, r: number, sec: number, live: boolean): Unit[] => jolting?.(x, z, r, sec, live) ?? [];
/** Something heard, from where it happens. */
export function sound(id: string, x: number, z: number, reach = 60, vol = 1) {
  // (Each element goes off with a sound of its own.)
  if ((id === 'explosion' || id === 'boom') && C?.element) id = `blast_${C.element}`;
  Q.push({ type: 'sound', id, x, z, reach, vol });
}
/** The light goes out of the world a little for a spell (0..1), toward a colour: say so every frame it should. */
export function dusk(k: number, tint: string) {
  if (k > F.dusk) {
    F.dusk = k;
    F.duskTint = tint;
  }
}
export const shake = (k: number) => (F.shake = Math.max(F.shake, k));
export const flash = (k: number) => (F.flash = Math.max(F.flash, k));
export const lines = (k: number) => (F.lines = Math.max(F.lines, k));
export const punch = (k: number) => (F.punch = Math.max(F.punch, k));
/** A frame (or two) of pure tone, the instant a great blow lands. */
export function frame(len = 0.05, tint = '#ffffff') {
  F.frame = Math.max(F.frame, len);
  F.frameTint = tint;
}
/** An impact frame: the screen flips to its negative, back, and to the negative again (the anime hit). */
export function impact(len = 0.16) {
  F.impact = Math.max(F.impact, len);
  F.shake = Math.max(F.shake, 1);
}
/** The light goes out of the world (0..1), toward a colour. */
export function dark(k: number, tint = '#07050f') {
  C.dark = clamp01(k);
  C.tint = tint;
}
/** The colour goes out of everything but what's red. */
export const drain = (k: number) => (C.drained = clamp01(k));
/** The world runs this slow for the frame (it's all but held by default). */
export const slow = (k: number) => (C.scale = k);

// Props.

export function prop(i: number, kind: PropKind, x: number, y: number, z: number, r: number, a = 1, color = C.color): CutProp {
  // (One for each of those caught, and there's no saying how many that is: as many as it takes.)
  while (C.props.length <= i) C.props.push(...emptyProps(8));
  const pr = C.props[i];
  pr.on = true;
  pr.kind = kind;
  pr.x = pr.tx = x;
  pr.y = pr.ty = y;
  pr.z = pr.tz = z;
  pr.r = pr.h = r;
  pr.a = a;
  pr.color = color;
  pr.nx = pr.nz = pr.k = pr.m = 0;
  pr.ny = 1;
  return pr;
}
/** The stroke of a blade: an arc round (cx,cy,cz) with its head at (hx,hy,hz), trailing `sweep` radians behind it
 *  (negative: going the other way round), `w` wide, lying in the plane with normal (nx,ny,nz). */
export function ribbon(i: number, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, sweep: number, w: number, a = 1, color = C.color, nx = 0, ny = 1, nz = 0): CutProp {
  const pr = propTo(i, 'ribbon', cx, cy, cz, hx, hy, hz, w, a, color);
  pr.h = sweep;
  pr.nx = nx;
  pr.ny = ny;
  pr.nz = nz;
  return pr;
}
/** A prop that runs from one point to another (a beam, a blade), or points at one (a comet, a leaning spire). */
export function propTo(i: number, kind: PropKind, x: number, y: number, z: number, tx: number, ty: number, tz: number, r: number, a = 1, color = C.color): CutProp {
  const pr = prop(i, kind, x, y, z, r, a, color);
  pr.tx = tx;
  pr.ty = ty;
  pr.tz = tz;
  return pr;
}

// Those caught in it.

/** Everyone caught, with their place in the line. */
export function each(f: (v: CutVictim, i: number) => void) {
  for (let i = 0; i < C.victims.length; i++) f(C.victims[i], i);
}
/** The one the move is thrown at. */
export const foe = (): CutVictim | undefined => C.victims[0];
/** The middle of someone. */
export const midY = (v: CutVictim) => (v.held ? v.y : v.u.y) + v.u.def.scale * 1.1;
export const vx = (v: CutVictim) => (v.held ? v.x : v.u.x);
export const vz = (v: CutVictim) => (v.held ? v.z : v.u.z);

/** Land part of the move on someone: `frac` of what it's worth against them. Never the blow that fells them. */
export function chip(v: CutVictim, frac: number) {
  pass(v, frac);
  if (v.u.state === 'dead') return;
  C.hits++;
  const took = K.hurt(v.u, Math.max(1, Math.round(v.full * frac)), true);
  v.dealt += took;
  C.dealt += took;
}
/** One of a great many light blows: counted, and its damage kept back till it comes to a whole point (a chip is never
 *  less than one, and scores of those would come to more than the move is worth). */
export function tap(v: CutVictim, frac: number) {
  pass(v, frac);
  if (v.u.state === 'dead') return;
  C.hits++;
  v.owed = (v.owed ?? 0) + v.full * frac;
  const whole = Math.floor(v.owed);
  if (whole < 1) return;
  v.owed -= whole;
  const took = K.hurt(v.u, whole, true);
  v.dealt += took;
  C.dealt += took;
}
export const chipAll = (frac: number) => each((v) => chip(v, frac));
/** Damage over and above what the move is worth (it isn't counted against what the finisher still owes). */
export function bonus(v: CutVictim, frac: number, spare = true) {
  if (v.u.state === 'dead') return;
  C.hits++;
  C.dealt += K.hurt(v.u, Math.max(1, Math.round(v.full * frac)), spare);
}
/** The finisher, and this one may fell them: `frac` of the move's worth, or all that's still owed of it if that's more
 *  (so a move is worth the same against everyone it catches, however its chips fell). */
export function finish(v: CutVictim, frac: number) {
  C.total = true;
  if (v.u.state === 'dead') return;
  C.hits++;
  const took = K.hurt(v.u, Math.max(1, Math.round(Math.max(v.full * frac, v.full - v.dealt))), false);
  v.dealt += took;
  C.dealt += took;
}
export const finishAll = (frac: number) => each((v) => finish(v, frac));
/** Hold one of those caught along with the mark, wherever the mark is held this frame (x,y,z): placed round it as
 *  they stood round it, drawn in to within `spread` of it, so the whole crowd is taken up in the move together. */
export function beside(v: CutVictim, x: number, y: number, z: number, spread = 2.6, flat = false, spin = 0, scale = 1) {
  const m = C.victims[0];
  let ox = v.hx - m.hx;
  let oz = v.hz - m.hz;
  const d = Math.hypot(ox, oz);
  if (d < 0.6) {
    const a = C.victims.indexOf(v) * 2.4;
    ox = Math.sin(a) * 1.2;
    oz = Math.cos(a) * 1.2;
  } else if (d > spread) {
    ox *= spread / d;
    oz *= spread / d;
  }
  hold(v, x + ox, y + 0.15 * (C.victims.indexOf(v) % 3), z + oz, flat, spin, scale);
}
/** Hold someone where the script says this frame (laid out in the air when `flat`). The great are not moved. */
export function hold(v: CutVictim, x: number, y: number, z: number, flat = false, spin = 0, scale = 1) {
  v.spin = spin;
  v.scale = scale;
  if (v.big) return;
  v.held = true;
  v.flat = flat;
  v.x = x;
  // Never under the land (a script's height is for flat ground; slopes would bury the feet).
  v.y = Math.max(y, K.ground(x, z));
  v.z = z;
}
/** Take hold of someone as `hold` does, the great along with the rest: for a power there's no standing up to. (Give them
 *  back with `fell`.) */
export function seize(v: CutVictim, x: number, y: number, z: number, scale = 1) {
  hold(v, x, y, z, false, 0, scale);
  if (v.big) Object.assign(v, { held: true, flat: false, x, y: Math.max(y, K.ground(x, z)), z });
}
const THROWN_UP: Partial<Stance> = { lean: -0.4, r: [-0.9, 0.3, 0.2], l: [0.85, 0.45, 0.2], rf: [-0.35, -0.7, 0.45], lf: [0.3, -0.85, -0.15], hang: 1, nod: 0.2 };
export const ON_A_KNEE: Partial<Stance> = { drop: 0.55, lean: 0.6, r: [-0.45, -0.7, 0.45], l: [0.4, -0.65, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.3 };
/** One of the great, let go at `at` from wherever it was held: up, over, and down hard where it stood, on one knee till
 *  it's got its breath. Say so every frame from `at` on. */
export function fell(v: CutVictim, at: number, up = 5, time = 0.95) {
  if (!v.big || T < at) return;
  if (T0 < at || !v.off) v.off = [v.u.x, v.u.y, v.u.z];
  v.scale = 1;
  v.spin = 0;
  v.iced = false;
  const k = clamp01((T - at) / time);
  // (Where the ground is now: there may be a pit where they stood.)
  const low = Math.min(v.hy, K.ground(v.hx, v.hz));
  const [x, y, z] = [lerp(v.off[0], v.hx, k), lerp(v.off[1], low, k * k) + 4 * up * k * (1 - k), lerp(v.off[2], v.hz, k)];
  Object.assign(v, { held: true, flat: false, x, y: Math.max(y, K.ground(x, z)), z });
  v.stance = flow(T, [[at, THROWN_UP], [at + time - 0.12, THROWN_UP], [at + time + 0.06, ON_A_KNEE], [at + time + 1.1, ON_A_KNEE], [at + time + 1.9, { drop: 0.1 }]]);
  if (T0 < at + time && T >= at + time) {
    sound('slam', v.hx, v.hz, 130, 1);
    shake(0.8);
  }
}
/** Everyone stays where they stood. */
export const pin = () => each((v) => hold(v, v.hx, v.hy, v.hz));
/** Let someone go, thrown out from a point: along the ground at `speed`, up at `vy`. */
export function fling(v: CutVictim, x: number, z: number, speed: number, vy: number, hang = 0) {
  const u = v.u;
  if (v.held) u.y = v.y;
  v.held = false;
  v.spin = 0;
  v.scale = 1;
  v.iced = false;
  if (v.big) return;
  const dx = u.x - x;
  const dz = u.z - z;
  const a = dx * dx + dz * dz < 0.01 ? C.yaw : Math.atan2(dx, dz);
  K.launch(u, vy, hang, Math.sin(a) * speed, Math.cos(a) * speed);
}
/** The finisher on everyone caught, thrown out from a point. */
export function blast(x: number, z: number, frac: number, speed: number, vy: number, hang = 0) {
  each((v) => {
    finish(v, frac);
    fling(v, x, z, speed, vy, hang);
  });
}

// ---------------------------------------------------------------------------
// The register: each move's cutaway by its id (filled by moves.ts).

const DEFS: Record<string, CutDef> = {};
export function defineCut(id: string, def: CutDef) {
  DEFS[id] = def;
}
export function cutDef(id: string): CutDef | undefined {
  return DEFS[id];
}
export function cutIds(): string[] {
  return Object.keys(DEFS);
}

// The spells' scripts, by spell (and `<spell>.hit` for where its missile lands): filled by spells.ts.
const ACTS: Record<string, ActDef> = {};
export function defineAct(id: string, dur: number, run: () => void) {
  ACTS[id] = { run, dur };
}
export function actDef(id: string): ActDef | undefined {
  return ACTS[id];
}
export function actIds(): string[] {
  return Object.keys(ACTS);
}
