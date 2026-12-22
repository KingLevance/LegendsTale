/* Glue between the real-time world and the game rules: each frame it steps the simulation with the hero's current
   stats and loadout, and turns what happened into reducer actions or callbacks for the screen. */
import { SPELLS, STAFFS } from '../engine/content';
import { battleStats, BattleStats } from '../engine/game';
import type { Action, GameState, Loadout, SpellId } from '../engine/types';
import type { Station } from './arena';
import { CHARGE_FULL } from './arms2';
import { makeInput } from './input';
import type { Look } from './scene';
import { cutDef } from './cutaway';
import { aimTarget, depart, deploy, inYard, lockedUnit, makeBattleSim, makeHubSim, setLock, Sim, specialFor, step, Unit } from './sim';

export type Mode = { kind: 'hub' } | { kind: 'battle'; contract: string; seed: number };

/** What the HUD shows, read a few times a second. */
/** Whether the frame-rate readout is showing: tap the health panel in battle to bring it up or put it away. */
let perfShown = false;
export function togglePerf() {
  perfShown = !perfShown;
}
export const perfOn = () => perfShown;

export interface HudSnapshot {
  /** In Magacia's training yard. */
  yard: boolean;
  /** The frame-rate readout, when it's switched on. */
  perf: string | null;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  /** How hard the weapon rings with the spells carried: 0 to 3. */
  resonance: number;
  /** How many slices the souls in the Demon Sword are still good for (0: none). */
  slices: number;
  /** What the mirror has taken in and not given back (0: nothing). */
  stored: number;
  /** The heavy blow being held is wound all the way. */
  charged: boolean;
  shield: number;
  /** 0 ready .. 1 just used, per spell slot; and for blink. */
  spellCd: [number, number, number];
  spellReady: [boolean, boolean, boolean];
  /** The spells on the three buttons now, and how many are on the wheel in all. */
  spells: (SpellId | null)[];
  wheel: number;
  /** Round the wheel: the spell just before the three on the buttons and the one just after, and how far it's turned. */
  peek: [SpellId | null, SpellId | null];
  turn: number;
  blinkCd: number;
  down: number;
  lives: number;
  tickets: [number, number] | null;
  reserves: number;
  points: { owner: -1 | 0 | 1; progress: number }[];
  wave: number;
  waves: number;
  foesLeft: number;
  kills: number;
  loot: number;
  /** The harm you've done this contract (brought up to date twice a second, not at every blow). */
  dealt: number;
  feed: string[];
  near: Station | null;
  over: boolean;
  /** The foe you're locked on to. */
  lock: { name: string; hp: number; maxHp: number } | null;
  /** Travelling by portal: no fighting (and the controls step aside) until you've landed. */
  travel: 'out' | 'drop' | null;
  /** The mana sword's blade is lit (and drinking mana). */
  lit: boolean;
  /** The opening shot of a first drop and the slow turn after it are playing (letterboxed, no HUD). */
  intro: boolean;
  /** The special move: how full its meter is (ready at 1), its name, and while it plays, its cutaway's count. */
  surge: number;
  special: string;
  /** The last spell or special move used, by name. */
  used: string | null;
  cut: { key: number; name: string; spell: boolean; color: string; dur: number; hits: number; dealt: number; total: boolean } | null;
}

/** Where a point in the world lands on screen (0..1 across and down), or null if it's behind the camera. */
/** A damage number, where it shows on the screen. */
export interface ScreenPop {
  x: number;
  y: number;
  amount: number;
  kind: 'dealt' | 'kill' | 'taken' | 'soak' | 'word';
  element: string;
  /** What it says, if it isn't a number. */
  word?: string;
}

export type Projector = (x: number, y: number, z: number) => { x: number; y: number } | null;

/** How far (as a share of the screen's height) a tap can land from a foe and still pick it. */
const TAP_SLACK = 0.07;
/** The camera turns to keep a locked foe within this many radians of straight ahead. */
const LOCK_CONE = 0.3;
/** Seconds after your finger last turned the camera before it's steered for you again. */
const LOOK_HOLD = 1.1;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class WorldRuntime {
  readonly sim: Sim;
  readonly input = makeInput();
  /** The foe under the crosshair, for the scene's aim ring. */
  aim: Unit | null = null;
  /** While a shop or the board is open, the world holds still. */
  paused = false;
  /** How the hero should look: the scene picks up a new one (by its version) on the next frame. */
  look: Look | null = null;
  lookVersion = 0;
  /** In the wardrobe: the world holds still but the hero keeps moving, faced by the camera and framed to one side
      (`shift`, a share of the screen) to make room for the panel. */
  posing = false;
  shift: number | null = null;
  private savedCamera: { yaw: number; pitch: number; distance: number } | null = null;
  private stats: BattleStats;
  private loadout: Loadout;
  /** The loadout as the battle sees it: the three spells turned up on the wheel in its three slots. */
  private view: Loadout;
  /** How far the wheel is turned, and when each spell off the buttons will be ready again (by the battle's clock). */
  private turn = 0;
  private readyAt = new Map<SpellId, number>();
  private spellCooldowns: [number, number, number] = [1, 1, 1];
  private spellMana: [number, number, number] = [0, 0, 0];
  private project: Projector | null = null;
  private aspect = 1;
  /** After a blink forward, the camera swings round behind the new heading. */
  private swing: { yaw: number; time: number } | null = null;
  /** Called once you're through Magacia's portal. */
  private onDeparted: (() => void) | null = null;

  constructor(
    readonly mode: Mode,
    state: GameState,
    private dispatch: (a: Action) => void,
    private onInteract: (station: Station) => void,
  ) {
    this.stats = battleStats(state.hero);
    this.loadout = state.hero.loadout;
    this.view = { ...this.loadout, spells: [null, null, null] };
    this.sim = mode.kind === 'hub' ? makeHubSim(this.stats) : makeBattleSim(mode.contract, mode.seed, this.stats);
    this.turnUp();
    // You arrive by portal over a fight that's already started.
    if (mode.kind === 'battle') deploy(this.sim, this.stats, this.view);
  }

  /** The spells carried, round the wheel. */
  private ring(): SpellId[] {
    return this.loadout.spells.filter((s): s is SpellId => !!s);
  }

  /** Put the three spells the wheel has turned up on the buttons. Each keeps its own cooldown, on the buttons or off. */
  private turnUp() {
    const p = this.sim.player;
    const now = this.sim.time;
    this.view.spells.forEach((id, i) => id && this.readyAt.set(id, now + p.spellCd[i]));
    const ring = this.ring();
    const n = ring.length;
    this.turn = n > 3 ? ((this.turn % n) + n) % n : 0;
    const up = [0, 1, 2].map((i) => (n > 3 ? ring[(this.turn + i) % n] : (ring[i] ?? null)));
    this.view = { ...this.loadout, spells: up };
    up.forEach((id, i) => {
      p.spellCd[i] = id ? Math.max(0, (this.readyAt.get(id) ?? now) - now) : 0;
      this.spellCooldowns[i] = (id && SPELLS[id].cooldown) || 1;
      this.spellMana[i] = id ? SPELLS[id].mana : Infinity;
    });
  }

  /** The spells either side of the three turned up (only with more than three on the wheel). */
  private peek(): [SpellId | null, SpellId | null] {
    const ring = this.ring();
    const n = ring.length;
    return n > 3 ? [ring[(this.turn + n - 1) % n], ring[(this.turn + 3) % n]] : [null, null];
  }

  /** Turn the spell wheel: +1 brings the next spell up onto the buttons, -1 the one before. */
  spin(by: number): boolean {
    if (this.ring().length <= 3 || !by) return false;
    this.turn += by;
    this.turnUp();
    return true;
  }

  /** Magacia: into the guild's portal, then `then` once it has you. */
  depart(then: () => void): boolean {
    if (!depart(this.sim)) return false;
    this.onDeparted = then;
    // Turn the camera to watch from behind as you're pulled in.
    const g = this.sim.gate!;
    const p = this.sim.player;
    this.swing = { yaw: Math.atan2(-(g.x - p.x), -(g.z - p.z)), time: 1.5 };
    return true;
  }

  /** The screen hands over each new game state so the world uses the hero's current gear. */
  setState(state: GameState) {
    const before = this.loadout;
    this.stats = battleStats(state.hero);
    this.loadout = state.hero.loadout;
    this.turnUp();
    if (this.posing && before !== this.loadout) this.showOff(before);
  }

  setLook(look: Look) {
    this.look = look;
    this.lookVersion++;
  }

  /** The wardrobe opens (the camera comes round to face the hero) or closes (it goes back where it was). */
  pose(open: boolean) {
    const i = this.input;
    const p = this.sim.player;
    if (open && !this.savedCamera) {
      this.savedCamera = { yaw: i.camYaw, pitch: i.camPitch, distance: i.camDistance };
      Object.assign(i, { camYaw: p.yaw, camPitch: 0.1, camDistance: 5.4 });
      this.posing = true;
      this.shift = 0.2;
      p.lit = STAFFS[this.loadout.staff].kind === 'sword';
    } else if (!open && this.savedCamera) {
      Object.assign(i, { camYaw: this.savedCamera.yaw, camPitch: this.savedCamera.pitch, camDistance: this.savedCamera.distance });
      this.savedCamera = null;
      this.posing = false;
      this.shift = null;
      p.lit = false;
    }
  }

  /** Something new put on in the wardrobe: the hero tries it out (a swing, a page, a spell's gesture). */
  private showOff(before: GameState['hero']['loadout']) {
    const p = this.sim.player;
    const kind = STAFFS[this.loadout.staff].kind;
    p.lit = kind === 'sword';
    let what: string | null = null;
    if (before.staff !== this.loadout.staff) what = kind === 'sword' ? 'sword0' : kind === 'grimoire' ? 'page' : 'staff';
    else {
      const added = this.loadout.spells.find((s) => s && !before.spells.includes(s));
      if (added) what = added;
    }
    if (!what) return;
    p.castWhat = what;
    p.casts++;
  }

  /** The scene tells the runtime how to find things on screen, so a tap can pick a foe. */
  setProjector(project: Projector | null, aspect: number) {
    this.project = project;
    this.aspect = aspect;
  }

  /** A tap on the world at (nx, ny), each 0..1 across the screen: lock on to the foe under it, or (unless `keep`) let go
      if there's none. */
  tap(nx: number, ny: number, keep = false): Unit | null {
    const { sim, project } = this;
    if (!sim.battle || !project || sim.player.down > 0) return null;
    let best: Unit | null = null;
    let bs = Infinity;
    for (const u of sim.units) {
      if (u.team !== 1 || u.state === 'dead') continue;
      const dist = Math.hypot(u.x - sim.player.x, u.z - sim.player.z);
      if (dist > 60) continue;
      // Anywhere on the body counts: test its middle, and allow for how big it looks.
      const mid = project(u.x, u.y + u.def.scale * 0.9, u.z);
      const top = project(u.x, u.y + u.def.scale * 1.9, u.z);
      if (!mid || !top) continue;
      const half = Math.max(Math.abs(top.y - mid.y), 0.02);
      const gap = Math.hypot((mid.x - nx) * this.aspect, mid.y - ny);
      if (gap > half + TAP_SLACK) continue;
      const score = gap + dist * 0.002;
      if (score < bs) {
        bs = score;
        best = u;
      }
    }
    if (best || !keep) setLock(sim, best ? best.uid : null);
    return best;
  }

  unlock() {
    setLock(this.sim, null);
  }

  /** The lock-on button (or key): lock on to the foe nearest the middle of the view (or, with nobody in view, the
      nearest of all); again, and it passes to the next one; with nobody else to pass to, it lets go. */
  cycleLock() {
    const { sim } = this;
    if (!sim.battle || sim.player.down > 0 || sim.player.travel) return;
    const p = sim.player;
    const yaw = this.input.camYaw;
    const all = sim.units
      .filter((u) => u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 44)
      .map((u) => ({ u, d: Math.hypot(u.x - p.x, u.z - p.z), off: Math.abs(wrap(Math.atan2(-(u.x - p.x), -(u.z - p.z)) - yaw)) }));
    let foes = all.filter((f) => f.off < 1.1).sort((a, b) => a.off + a.d * 0.012 - (b.off + b.d * 0.012));
    if (!foes.length) foes = all.filter((f) => f.d < 30).sort((a, b) => a.d - b.d).slice(0, 1);
    const at = foes.findIndex((f) => f.u.uid === sim.lock);
    if (!foes.length || (at >= 0 && foes.length === 1)) return setLock(sim, null);
    setLock(sim, foes[(at + 1) % foes.length].u.uid);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  frame(dt: number) {
    const i = this.input;
    if (this.paused) {
      i.moveX = i.moveY = 0;
      i.heavy = i.cast = i.jump = i.jumpHeld = i.blink = i.interact = false;
      i.spells.fill(false);
      i.spellHeld.fill(false);
      i.spin = 0;
      return;
    }
    if (i.spin) {
      this.spin(i.spin);
      i.spin = 0;
    }
    const p = this.sim.player;
    const x0 = p.x;
    const z0 = p.z;
    const blinkCd = p.blinkCd;
    for (const e of step(this.sim, i, this.stats, this.view, dt)) {
      if (e.type === 'interact') this.onInteract(e.station);
      else if (e.type === 'finished') this.dispatch({ type: 'contractFinished', result: e.result });
      else if (e.type === 'departed') {
        const then = this.onDeparted;
        this.onDeparted = null;
        then?.();
      }
    }
    this.steerCamera(x0, z0, blinkCd, dt);
    this.aim = this.sim.battle && this.sim.player.down === 0 && !this.sim.player.travel ? aimTarget(this.sim, i.camYaw) : null;
  }

  /** Help the camera along: keep a locked foe in view, and swing round behind a blink that went roughly forward. */
  private steerCamera(x0: number, z0: number, blinkCd: number, dt: number) {
    const i = this.input;
    const p = this.sim.player;
    // Your own hand on the camera comes first: while you're turning it (and for a moment after) nothing pulls against
    // you, and then the help comes back in gently, not with a jerk.
    i.lookAge += dt;
    const yours = i.lookAge < LOOK_HOLD;
    const ease = Math.min(1, Math.max(0, (i.lookAge - LOOK_HOLD) / 0.6));
    const locked = lockedUnit(this.sim);
    if (locked && p.down === 0) {
      this.swing = null;
      if (yours) return;
      const want = Math.atan2(-(locked.x - p.x), -(locked.z - p.z));
      const off = wrap(want - i.camYaw);
      if (Math.abs(off) > LOCK_CONE) i.camYaw += (off - Math.sign(off) * LOCK_CONE) * Math.min(1, 6 * ease * dt);
      return;
    }
    if (yours) this.swing = null;
    const moved = Math.hypot(p.x - x0, p.z - z0);
    if (p.blinkCd > blinkCd && moved > 2) {
      const heading = Math.atan2(-(p.x - x0), -(p.z - z0));
      if (Math.abs(wrap(heading - i.camYaw)) < 1.2) this.swing = { yaw: heading, time: 0.45 };
    }
    if (this.swing) {
      this.swing.time -= dt;
      i.camYaw += wrap(this.swing.yaw - i.camYaw) * Math.min(1, 7 * dt);
      if (this.swing.time <= 0) this.swing = null;
    }
  }

  /** The damage numbers that have come up since last asked, placed on the screen (0 to 1 across and down). Those
      off screen are dropped. */
  takePops(): ScreenPop[] {
    const list = this.sim.pops;
    if (!list?.length) return [];
    this.sim.pops = [];
    const project = this.project;
    if (!project) return [];
    const out: ScreenPop[] = [];
    for (const n of list) {
      const at = project(n.x, n.y, n.z);
      if (!at || at.x < -0.05 || at.x > 1.05 || at.y < -0.05 || at.y > 1.05) continue;
      out.push({ x: at.x, y: at.y, amount: n.amount, kind: n.kind, element: n.element, word: n.word });
    }
    return out;
  }

  /** What a frame has been costing lately (see GameCanvas): frames a second, and the milliseconds the battle, the
      scene and the drawing each take; and how much is being drawn (0 everything .. 3 the least). */
  perf = { fps: 0, sim: 0, scene: 0, draw: 0, gpu: 0, quality: 0, stalls: '' };

  private dealtWas = 0;
  private dealtAt = -1;
  /** Your harm done so far, as the display shows it: a running count that redraws the display at every blow would cost
      the fight its frames, so it's read off twice a second (and at once when the fight is decided). */
  private dealtShown() {
    const b = this.sim.battle;
    if (!b) return 0;
    const t = this.sim.clock ?? 0;
    if (b.result || t < this.dealtAt || t - this.dealtAt >= 0.5) {
      this.dealtAt = t;
      this.dealtWas = Math.round(b.report.dealt);
    }
    return this.dealtWas;
  }

  hud(): HudSnapshot {
    const { player: p, battle: b } = this.sim;
    // (In steps, so the display is only redrawn when something on it has changed.)
    const steps = (x: number) => Math.round(x * 25) / 25;
    const cd = p.spellCd.map((c, i) => steps(Math.min(1, c / this.spellCooldowns[i]))) as [number, number, number];
    return {
      hp: Math.ceil(p.hp),
      maxHp: this.stats.maxHp,
      mana: Math.floor(p.mana),
      maxMana: this.stats.maxMana,
      resonance: this.stats.resonance,
      slices: p.slices,
      stored: Math.round(p.stored),
      charged: p.charge >= CHARGE_FULL,
      shield: Math.ceil(p.shield),
      spellCd: cd,
      spellReady: p.spellCd.map((c, i) => c === 0 && p.mana >= this.spellMana[i]) as [boolean, boolean, boolean],
      spells: this.view.spells,
      wheel: this.ring().length,
      peek: this.peek(),
      turn: this.turn,
      blinkCd: steps(Math.min(1, p.blinkCd / 2.5)),
      perf: perfShown ? `${this.perf.fps} fps · battle ${this.perf.sim.toFixed(1)} · scene ${this.perf.scene.toFixed(1)} · draw ${this.perf.draw.toFixed(1)} · gpu ${this.perf.gpu.toFixed(1)} ms · detail ${4 - this.perf.quality}/4${this.perf.stalls ? `\nstalls ${this.perf.stalls}` : ''}` : null,
      down: p.down,
      lives: p.lives,
      tickets: b && b.contract.kind === 'front' ? [b.tickets[0], b.tickets[1]] : null,
      reserves: b?.contract.reserves ?? 0,
      points: b ? b.points.map((pt) => ({ owner: pt.owner, progress: steps(pt.progress) })) : [],
      wave: b?.wave ?? 0,
      waves: b?.waves ?? 0,
      foesLeft: this.sim.units.reduce((n, u) => n + ((u.team === 1 || u.strung) && u.state !== 'dead' ? 1 : 0), 0),
      kills: b?.kills ?? 0,
      loot: b?.loot ?? 0,
      dealt: this.dealtShown(),
      feed: b ? b.feed.slice(0, 3) : [],
      near: this.sim.near,
      over: !!b?.result,
      lock: ((u) => (u ? { name: u.def.name, hp: Math.ceil(u.hp), maxHp: u.maxHp } : null))(lockedUnit(this.sim)),
      travel: p.travel?.kind === 'out' || p.travel?.kind === 'away' ? 'out' : p.travel?.kind === 'drop' ? 'drop' : null,
      lit: p.lit,
      intro: p.travel?.kind === 'drop' && p.travel.intro !== undefined && (p.travel.spin === undefined || p.travel.spin < 1),
      surge: Math.floor(p.surge * 50) / 50,
      special: b || inYard(this.sim) ? (cutDef(specialFor(this.loadout))?.name ?? '') : '',
      yard: inYard(this.sim),
      used: this.sim.used ?? null,
      cut: ((c) => (c ? { key: c.key, name: c.name, spell: !!c.spell, color: c.color, dur: c.dur, hits: c.hits, dealt: Math.round(c.dealt), total: c.total } : null))(this.sim.cut),
    };
  }
}
