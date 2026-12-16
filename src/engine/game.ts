/* The game rules as a pure reducer: reduce(state, action) returns a new state and never mutates the old one. */
import { CLASSES, ENEMIES } from './content';
import type { Action, ClassId, GameState, Hero, Stats } from './types';

const LOG_LIMIT = 30;

/** Experience needed to go from `level` to the next. */
export function xpToNext(level: number): number {
  return Math.round(40 * Math.pow(level, 1.5));
}

/** The hero's stats at their current level. */
export function heroStats(hero: Pick<Hero, 'classId' | 'level'>): Stats {
  const { base, growth } = CLASSES[hero.classId];
  const n = hero.level - 1;
  return {
    maxHp: base.maxHp + growth.maxHp * n,
    atk: base.atk + growth.atk * n,
    def: base.def + growth.def * n,
    spd: base.spd + growth.spd * n,
  };
}

/** Damage after defence; always at least 1. */
export function damageAfterDefence(atk: number, def: number): number {
  return Math.max(1, Math.round(atk - def * 0.5));
}

export function newGame(seed: number, name: string, classId: ClassId): GameState {
  const hero: Hero = { name: name.trim() || 'Wanderer', classId, level: 1, xp: 0, hp: 0, gold: 0, kills: 0 };
  hero.hp = heroStats(hero).maxHp;
  return { version: 1, seed, hero, day: 1, log: [`${hero.name} the ${CLASSES[classId].name} sets out.`] };
}

function withLog(state: GameState, ...lines: string[]): GameState {
  return { ...state, log: [...lines.reverse(), ...state.log].slice(0, LOG_LIMIT) };
}

export function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'enemyDefeated': {
      const e = ENEMIES[action.enemy];
      let hero: Hero = { ...state.hero, xp: state.hero.xp + e.xp, gold: state.hero.gold + e.gold, kills: state.hero.kills + 1 };
      const lines = [`Defeated a ${e.name}: +${e.xp} XP, +${e.gold} gold.`];
      while (hero.xp >= xpToNext(hero.level)) {
        hero = { ...hero, xp: hero.xp - xpToNext(hero.level), level: hero.level + 1 };
        hero.hp = heroStats(hero).maxHp; // a level up heals fully
        lines.push(`Level up! ${hero.name} is now level ${hero.level}.`);
      }
      return withLog({ ...state, hero }, ...lines);
    }
    case 'heroHit': {
      const hp = Math.max(0, state.hero.hp - Math.max(0, action.damage));
      if (hp > 0) return { ...state, hero: { ...state.hero, hp } };
      // Falling in battle costs half your gold, and you wake at full health.
      const lost = Math.floor(state.hero.gold / 2);
      const hero = { ...state.hero, hp: heroStats(state.hero).maxHp, gold: state.hero.gold - lost };
      return withLog({ ...state, hero }, `${state.hero.name} fell and lost ${lost} gold.`);
    }
    case 'heal': {
      const hp = Math.min(heroStats(state.hero).maxHp, state.hero.hp + Math.max(0, action.amount));
      return { ...state, hero: { ...state.hero, hp } };
    }
    case 'rest':
      return withLog({ ...state, hero: { ...state.hero, hp: heroStats(state.hero).maxHp } }, 'You rest and recover.');
    case 'newDay':
      return withLog({ ...state, day: state.day + 1 }, `Day ${state.day + 1} dawns.`);
  }
}
