/* Glue between the real-time world and the game rules: each frame it steps the simulation with the latest stats and
   input, then turns what happened into reducer actions. */
import { heroStats } from '../engine/game';
import type { Action, GameState } from '../engine/types';
import { makeInput } from './input';
import { makeSim, Sim, step } from './sim';
import { makeTerrain } from './terrain';

export class WorldRuntime {
  readonly sim: Sim;
  readonly input = makeInput();
  private state: GameState;

  constructor(state: GameState, private dispatch: (a: Action) => void) {
    this.state = state;
    this.sim = makeSim(makeTerrain(state.seed));
  }

  /** The screen hands over each new game state so the world fights with the hero's current stats. */
  setState(state: GameState) {
    this.state = state;
  }

  frame(dt: number) {
    const events = step(this.sim, this.input, heroStats(this.state.hero), dt);
    for (const e of events) {
      if (e.type === 'killed') this.dispatch({ type: 'enemyDefeated', enemy: e.enemy });
      else if (e.type === 'hurt') this.dispatch({ type: 'heroHit', damage: e.damage });
      else if (e.type === 'heal') this.dispatch({ type: 'heal', amount: e.amount });
      else if (e.type === 'newDay') this.dispatch({ type: 'newDay' });
    }
  }
}
