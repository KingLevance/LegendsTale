/* The game's data: classes and creatures. Add new ones here; the rest of the game reads from these tables. */
import type { ClassDef, ClassId, EnemyDef, EnemyId } from './types';

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    description: 'Heavy armour and a heavy blade. Takes a beating and hands one back.',
    base: { maxHp: 120, atk: 14, def: 6, spd: 6.5 },
    growth: { maxHp: 18, atk: 3, def: 2, spd: 0 },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    description: 'Fragile, but every strike lands like a thunderclap.',
    base: { maxHp: 80, atk: 20, def: 2, spd: 6.5 },
    growth: { maxHp: 10, atk: 5, def: 1, spd: 0 },
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger',
    description: 'Light on their feet: the fastest runner in the land.',
    base: { maxHp: 95, atk: 15, def: 4, spd: 8 },
    growth: { maxHp: 13, atk: 3, def: 1, spd: 0.1 },
  },
};

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  mossling: { id: 'mossling', name: 'Mossling', maxHp: 30, atk: 6, def: 0, spd: 3, sight: 9, xp: 8, gold: 2, color: '#7bc96f', scale: 0.7 },
  wolf: { id: 'wolf', name: 'Grey Wolf', maxHp: 55, atk: 11, def: 2, spd: 6, sight: 14, xp: 18, gold: 4, color: '#8d8f99', scale: 0.9 },
  bandit: { id: 'bandit', name: 'Bandit', maxHp: 90, atk: 16, def: 4, spd: 4.5, sight: 12, xp: 35, gold: 15, color: '#b0563f', scale: 1.1 },
};
