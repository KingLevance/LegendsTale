/* Glue between the real-time world and the game rules: each frame it steps the simulation with the hero's current
   stats and loadout, and turns what happened into reducer actions or callbacks for the screen. */
import { battleStats, BattleStats } from '../engine/game';
import type { Action, GameState, Loadout } from '../engine/types';
import type { Station } from './arena';
import { makeInput } from './input';
import { aimTarget, makeBattleSim, makeHubSim, Sim, step, Unit } from './sim';

export type Mode = { kind: 'hub' } | { kind: 'battle'; contract: string; seed: number };

/** What the HUD shows, read a few times a second. */
export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
  /** 0 ready .. 1 just used, per spell slot; and for blink. */
  spellCd: [number, number, number];
  spellReady: [boolean, boolean, boolean];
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
  feed: string[];
  near: Station | null;
  over: boolean;
}

export class WorldRuntime {
  readonly sim: Sim;
  readonly input = makeInput();
  /** The foe under the crosshair, for the scene's aim ring. */
  aim: Unit | null = null;
  /** While a shop or the board is open, the world holds still. */
  paused = false;
  private stats: BattleStats;
  private loadout: Loadout;
  private spellCooldowns: [number, number, number] = [1, 1, 1];
  private spellMana: [number, number, number] = [0, 0, 0];

  constructor(
    readonly mode: Mode,
    state: GameState,
    private dispatch: (a: Action) => void,
    private onInteract: (station: Station) => void,
    spells: { cooldown: number; mana: number }[],
  ) {
    this.stats = battleStats(state.hero);
    this.loadout = state.hero.loadout;
    this.sim = mode.kind === 'hub' ? makeHubSim(this.stats) : makeBattleSim(mode.contract, mode.seed, this.stats);
    this.setSpells(spells);
  }

  /** The screen hands over each new game state so the world uses the hero's current gear. */
  setState(state: GameState, spells: { cooldown: number; mana: number }[]) {
    this.stats = battleStats(state.hero);
    this.loadout = state.hero.loadout;
    this.setSpells(spells);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  private setSpells(spells: { cooldown: number; mana: number }[]) {
    for (let i = 0; i < 3; i++) {
      this.spellCooldowns[i] = spells[i]?.cooldown || 1;
      this.spellMana[i] = spells[i]?.mana ?? Infinity;
    }
  }

  frame(dt: number) {
    const i = this.input;
    if (this.paused) {
      i.moveX = i.moveY = 0;
      i.cast = i.jump = i.blink = i.interact = false;
      i.spells.fill(false);
      return;
    }
    for (const e of step(this.sim, i, this.stats, this.loadout, dt)) {
      if (e.type === 'interact') this.onInteract(e.station);
      else if (e.type === 'finished') this.dispatch({ type: 'contractFinished', result: e.result });
    }
    this.aim = this.sim.battle && this.sim.player.down === 0 ? aimTarget(this.sim, i.camYaw) : null;
  }

  hud(): HudSnapshot {
    const { player: p, battle: b } = this.sim;
    const cd = p.spellCd.map((c, i) => Math.min(1, c / this.spellCooldowns[i])) as [number, number, number];
    return {
      hp: Math.ceil(p.hp),
      maxHp: this.stats.maxHp,
      mana: Math.floor(p.mana),
      maxMana: this.stats.maxMana,
      shield: Math.ceil(p.shield),
      spellCd: cd,
      spellReady: p.spellCd.map((c, i) => c === 0 && p.mana >= this.spellMana[i]) as [boolean, boolean, boolean],
      blinkCd: Math.min(1, p.blinkCd / 2.5),
      down: p.down,
      lives: p.lives,
      tickets: b && b.contract.kind === 'front' ? [b.tickets[0], b.tickets[1]] : null,
      reserves: b?.contract.reserves ?? 0,
      points: b ? b.points.map((pt) => ({ owner: pt.owner, progress: pt.progress })) : [],
      wave: b?.wave ?? 0,
      waves: b?.waves ?? 0,
      foesLeft: this.sim.units.reduce((n, u) => n + (u.team === 1 && u.state !== 'dead' ? 1 : 0), 0),
      kills: b?.kills ?? 0,
      loot: b?.loot ?? 0,
      feed: b ? b.feed.slice(0, 3) : [],
      near: this.sim.near,
      over: !!b?.result,
    };
  }
}
