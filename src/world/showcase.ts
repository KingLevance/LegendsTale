/* The title screen's world: Magacia in the afternoon light, your mage standing in the plaza, and the camera drifting
   slowly round in front of them. Picking a school of magic makes the mage show it off. */
import { SPELLS, STAFFS } from '../engine/content';
import type { GameState, SpellId } from '../engine/types';
import { WorldRuntime } from './runtime';

export class ShowcaseRuntime extends WorldRuntime {
  private t = 0;
  /** A mana sword is shown lit. */
  private blade: boolean;

  constructor(state: GameState) {
    super({ kind: 'hub' }, state, () => {}, () => {}, []);
    this.blade = STAFFS[state.hero.loadout.staff].kind === 'sword';
    // Face the camera, which starts in front of the mage and close in, with the sun behind it and the fountain beyond.
    this.sim.player.yaw = 0;
    this.input.camDistance = 5.6;
    this.input.camPitch = 0.12;
    this.input.camYaw = 0;
  }

  frame(dt: number) {
    this.t += dt;
    // Sway from one side of the mage to the other, never round behind them.
    this.input.camYaw = 0.42 * Math.sin(this.t * 0.13);
    if (this.blade) Object.assign(this.sim.player, { lit: true, litIdle: 0, mana: 100 });
    super.frame(dt);
  }

  /** The cast pose, and a burst of the spell's colour at the staff. */
  flourish(spell: SpellId) {
    const { sim } = this;
    const p = sim.player;
    p.castWhat = spell;
    p.casts++;
    p.casting = 0.3;
    const x = p.x + Math.sin(p.yaw) * 0.7;
    const y = p.y + 1.7;
    const z = p.z + Math.cos(p.yaw) * 0.7;
    sim.effects.push({ id: sim.nextId++, kind: 'burst', element: SPELLS[spell].element, x, y, z, x2: x, y2: y, z2: z, radius: 1.2, age: 0, life: 0.45 });
  }
}
