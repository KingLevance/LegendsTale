/* Every type the game rules use. The engine is plain TypeScript with no React Native imports, so it runs under Jest
   as-is and the real-time world (src/world) can report what happens to it as Actions. */

export type ClassId = 'warrior' | 'mage' | 'ranger';
export type EnemyId = 'mossling' | 'wolf' | 'bandit';

export interface Stats {
  maxHp: number;
  atk: number;
  def: number;
  /** Run speed, world units a second. */
  spd: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  description: string;
  base: Stats;
  /** Added to the base stats at each level after the first. */
  growth: Stats;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  /** How far away it notices you. */
  sight: number;
  xp: number;
  gold: number;
  /** Body colour and size in the world. */
  color: string;
  scale: number;
}

export interface Hero {
  name: string;
  classId: ClassId;
  level: number;
  /** Experience towards the next level. */
  xp: number;
  hp: number;
  gold: number;
  kills: number;
}

export interface GameState {
  /** Bump when the save format changes (see save.ts). */
  version: 1;
  seed: number;
  hero: Hero;
  /** In-game days survived. */
  day: number;
  /** Newest first, capped. */
  log: string[];
}

export type Action =
  | { type: 'enemyDefeated'; enemy: EnemyId }
  | { type: 'heroHit'; damage: number }
  | { type: 'heal'; amount: number }
  | { type: 'rest' }
  | { type: 'newDay' };
