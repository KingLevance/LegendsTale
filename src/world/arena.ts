/* The places the game happens in: Magacia (the hub city) and the battlefields contracts send you to. Pure maths and
   data, shared by the simulation (collisions, where things stand) and the scene (which draws them). */
import { rng } from '../engine/rng';
import type { Biome, ContractDef } from '../engine/types';

export type ObstacleKind = 'rock' | 'tree' | 'wall' | 'pillar' | 'stall' | 'house' | 'tower' | 'fountain' | 'board' | 'cactus' | 'crystal';

export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  z: number;
  /** Collision radius. */
  r: number;
  /** Height: missiles below this are stopped by it. */
  h: number;
  rot: number;
  /** Size multiplier for drawing. */
  s: number;
  /** Roof or cloth colour (hub buildings). */
  color?: string;
  /** Battlefield cover can be destroyed: how much it can take (Magacia's buildings have none, and can't be). */
  maxHp?: number;
  hp?: number;
  /** Destroyed: no longer blocks anything (the scene shows it toppled or in pieces). */
  broken?: boolean;
  /** When last hit (sim time), and which way the blow came from (it falls away from it). */
  hitAt?: number;
  fallYaw?: number;
}

/** How much each kind of cover can take before it breaks (times its size). */
const COVER_HP: Partial<Record<ObstacleKind, number>> = { tree: 100, cactus: 55, rock: 190, wall: 150, pillar: 220, crystal: 60 };

export type StationId = 'staffs' | 'spells' | 'robes' | 'contracts';

export interface Station {
  id: StationId;
  name: string;
  /** Who you talk to there. */
  keeper: string;
  x: number;
  z: number;
  rot: number;
  color: string;
}

export interface Arena {
  kind: 'hub' | 'battle';
  biome: Biome | 'city';
  /** The world runs from -halfX..halfX and -halfZ..halfZ (the hub is round, of radius halfX). */
  halfX: number;
  halfZ: number;
  round: boolean;
  heightAt(x: number, z: number): number;
  obstacles: Obstacle[];
  /** Battle: where each side musters (0 is yours). */
  spawns: [{ x: number; z: number }, { x: number; z: number }];
  /** Fronts: banners to capture, from your end to theirs. */
  points: { x: number; z: number }[];
  stations: Station[];
  /** Magacia: the guild's portal beside the contract board (its middle, and which way it faces). */
  portal?: { x: number; y: number; z: number; yaw: number };
}

/** Where the portal stands beside the contract board, in the board's own frame (art.ts builds it there). */
export const PORTAL_AT = { x: 5.2, y: 2.1, z: 1.2 };

/** Magacia: a round plaza with the three shops and the guild's contract board around a fountain. */
export function makeHub(): Arena {
  const R = 34;
  const stations: Station[] = [
    { id: 'contracts', name: 'Guild Contract Board', keeper: 'Guildmaster Venn', x: 0, z: -19, rot: 0, color: '#e9c46a' },
    { id: 'staffs', name: 'Orla’s Arcane Arms', keeper: 'Orla', x: -19, z: -3, rot: Math.PI / 2, color: '#d8433a' },
    { id: 'spells', name: 'The Gilded Grimoire', keeper: 'Scribe Pell', x: 19, z: -3, rot: -Math.PI / 2, color: '#7b4fd0' },
    { id: 'robes', name: 'Threadbare & Fine', keeper: 'Tailor Bim', x: 0, z: 19, rot: Math.PI, color: '#3fae5a' },
  ];
  const obstacles: Obstacle[] = [{ kind: 'fountain', x: 0, z: 0, r: 3.6, h: 1, rot: 0, s: 1 }];
  for (const s of stations) {
    // The stall (or board) sits just behind where its keeper stands.
    const bx = s.x * 1.22;
    const bz = s.z * 1.22;
    obstacles.push({ kind: s.id === 'contracts' ? 'board' : 'stall', x: bx, z: bz, r: 3.2, h: 4, rot: s.rot, s: 1, color: s.color });
  }
  // A ring of crooked wizard houses and towers closes the plaza in.
  const r = rng(7);
  const roofs = ['#d8433a', '#3f7fe0', '#7b4fd0', '#3fae5a', '#e9a23a', '#d85a9a'];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.17;
    const tower = i % 3 === 0;
    obstacles.push({ kind: tower ? 'tower' : 'house', x: Math.sin(a) * (R + 2.5), z: Math.cos(a) * (R + 2.5), r: 4.2, h: 10, rot: a + Math.PI, s: 0.9 + r() * 0.5, color: roofs[i % roofs.length] });
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.5;
    const d = 26 + r() * 3;
    obstacles.push({ kind: i % 2 ? 'tree' : 'crystal', x: Math.sin(a) * d, z: Math.cos(a) * d, r: 0.7, h: 4, rot: r() * 6, s: 0.8 + r() * 0.4 });
  }
  const board = obstacles.find((o) => o.kind === 'board')!;
  const c = Math.cos(board.rot);
  const sn = Math.sin(board.rot);
  const portal = { x: board.x + PORTAL_AT.x * c + PORTAL_AT.z * sn, y: PORTAL_AT.y, z: board.z - PORTAL_AT.x * sn + PORTAL_AT.z * c, yaw: board.rot };
  return { kind: 'hub', biome: 'city', halfX: R, halfZ: R, round: true, heightAt: () => 0, obstacles, spawns: [{ x: 0, z: 8 }, { x: 0, z: 8 }], points: [], stations, portal };
}

const COVER: Record<Biome, ObstacleKind[]> = {
  plains: ['tree', 'tree', 'rock', 'wall'],
  desert: ['rock', 'rock', 'cactus', 'wall'],
  snow: ['tree', 'rock', 'rock', 'crystal'],
  ruins: ['pillar', 'pillar', 'wall', 'rock'],
};

/** Battlefields are islands: the sea lies at this height, and the ground beyond the field's edge slopes down under it. */
export const SEA_LEVEL = 0;
const SEA_BED = -5;

/** A battlefield for a contract: a long field with your side at +z, theirs at -z, and cover scattered between. */
export function makeBattlefield(contract: ContractDef, seed: number): Arena {
  const r = rng(seed ^ 0x51ed27);
  const halfX = 64;
  const halfZ = 104;
  const waves = Array.from({ length: 5 }, (_, i) => {
    const a = r() * Math.PI * 2;
    const f = 0.035 * Math.pow(1.8, i) * (0.8 + r() * 0.4);
    return { dx: Math.cos(a) * f, dz: Math.sin(a) * f, p: r() * 10, amp: 2.2 / Math.pow(2, i) };
  });
  const heightAt = (x: number, z: number) => {
    // An island: rolling ground well clear of the water, a beach at the edge of the field (where an unseen wall stops
    // everyone), then the sea bed.
    let h = 3.4;
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      h += Math.sin(x * w.dx + z * w.dz + w.p) * w.amp;
    }
    const land = Math.max(0.5, h);
    const out = Math.max(Math.abs(x) - (halfX - 3), Math.abs(z) - (halfZ - 3));
    if (out <= 0) return land;
    const k = Math.min(1, out / 13);
    const shore = k * k * (3 - 2 * k);
    return land * (1 - shore) + SEA_BED * shore;
  };
  const spawns: Arena['spawns'] = [{ x: 0, z: halfZ - 14 }, { x: 0, z: -(halfZ - 14) }];
  const points = contract.kind === 'front' ? [48, 0, -48].map((z) => ({ x: (r() - 0.5) * 50, z })) : [];
  const obstacles: Obstacle[] = [];
  const kinds = COVER[contract.biome];
  for (let tries = 0; obstacles.length < 135 && tries < 6000; tries++) {
    const x = (r() - 0.5) * (halfX * 2 - 8);
    const z = (r() - 0.5) * (halfZ * 2 - 8);
    if (spawns.some((s) => Math.hypot(s.x - x, s.z - z) < 12) || points.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
    if (obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < 6)) continue;
    const kind = kinds[Math.floor(r() * kinds.length)];
    const s = 0.8 + r() * 0.6;
    const base = kind === 'tree' || kind === 'cactus' ? { r: 0.6, h: 5 } : kind === 'pillar' ? { r: 0.9, h: 5 } : kind === 'wall' ? { r: 1.8, h: 2 } : kind === 'crystal' ? { r: 0.9, h: 3 } : { r: 1.5, h: 1.8 };
    const hp = Math.round((COVER_HP[kind] ?? 200) * s);
    obstacles.push({ kind, x, z, r: base.r * s, h: base.h * s, rot: r() * Math.PI * 2, s, maxHp: hp, hp });
  }
  return { kind: 'battle', biome: contract.biome, halfX, halfZ, round: false, heightAt, obstacles, spawns, points, stations: [] };
}
