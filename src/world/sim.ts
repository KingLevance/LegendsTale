/* The real-time world: the hero, creatures, combat. It knows nothing about three.js or React, so it can be tested. Each
   step returns events (a kill, a hit taken) for the runtime to hand to the game reducer. */
import { ENEMIES } from '../engine/content';
import { damageAfterDefence } from '../engine/game';
import { rng } from '../engine/rng';
import type { EnemyDef, EnemyId, Stats } from '../engine/types';
import type { Input } from './input';
import { CAMP, HALF, Terrain } from './terrain';

const GRAVITY = 24;
const JUMP_SPEED = 9;
const ATTACK_TIME = 0.38; // a swing, start to finish
const ATTACK_HIT_AT = 0.18; // seconds into the swing when it lands
const ATTACK_RANGE = 2.4;
const DASH_TIME = 0.22;
const DASH_COOLDOWN = 0.9;
const DASH_SPEED = 22;
const ENEMY_REACH = 1.9;
const ENEMY_WINDUP = 0.65; // the visible wind-up you can dash out of
const ENEMY_RECOVER = 0.9;
const RESPAWN_TIME = 25;
export const DAY_LENGTH = 240; // seconds of play per in-game day

export interface Player {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  onGround: boolean;
  /** Seconds left in the current swing (0 when not swinging). */
  attack: number;
  dash: number;
  dashCooldown: number;
  dashX: number;
  dashZ: number;
  /** Seconds since last moving, for the idle pose; and how fast it's moving, for the run cycle. */
  speed: number;
}

export type EnemyState = 'idle' | 'chase' | 'windup' | 'recover' | 'dead';

export interface Enemy {
  uid: number;
  def: EnemyDef;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  state: EnemyState;
  timer: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  /** Seconds of the red flash after being hit. */
  flash: number;
}

export type SimEvent =
  | { type: 'killed'; enemy: EnemyId }
  | { type: 'hurt'; damage: number }
  | { type: 'heal'; amount: number }
  | { type: 'newDay' };

export interface Sim {
  terrain: Terrain;
  player: Player;
  enemies: Enemy[];
  /** Seconds since the world started; the time of day is derived from it. */
  time: number;
  random: () => number;
  healTick: number;
}

function pickEnemy(dist: number, r: number): EnemyId {
  // The further from camp, the tougher the creatures.
  if (dist < 45) return r < 0.8 ? 'mossling' : 'wolf';
  if (dist < 80) return r < 0.5 ? 'wolf' : r < 0.8 ? 'mossling' : 'bandit';
  return r < 0.55 ? 'bandit' : 'wolf';
}

export function makeSim(terrain: Terrain, enemyCount = 40): Sim {
  const random = rng(terrain.seed ^ 0x9e3779b9);
  const y = terrain.heightAt(CAMP.x, CAMP.z + 3);
  const player: Player = { x: CAMP.x, y, z: CAMP.z + 3, vy: 0, yaw: Math.PI, onGround: true, attack: 0, dash: 0, dashCooldown: 0, dashX: 0, dashZ: 0, speed: 0 };
  const enemies: Enemy[] = [];
  for (let uid = 1; enemies.length < enemyCount && uid < enemyCount * 20; uid++) {
    const x = (random() - 0.5) * (HALF * 2 - 30);
    const z = (random() - 0.5) * (HALF * 2 - 30);
    const dist = Math.hypot(x - CAMP.x, z - CAMP.z);
    if (dist < CAMP.radius + 14) continue;
    const def = ENEMIES[pickEnemy(dist, random())];
    enemies.push({ uid, def, x, y: terrain.heightAt(x, z), z, yaw: random() * Math.PI * 2, hp: def.maxHp, state: 'idle', timer: random() * 3, homeX: x, homeZ: z, targetX: x, targetZ: z, flash: 0 });
  }
  return { terrain, player, enemies, time: DAY_LENGTH * 0.3, random, healTick: 0 };
}

/** 0..1 through the day: 0.25 is sunrise-ish morning, 0.5 noon, 0.75 dusk. */
export function dayFraction(sim: Sim): number {
  return (sim.time / DAY_LENGTH) % 1;
}

function blockedByTree(sim: Sim, x: number, z: number, radius: number): boolean {
  for (const t of sim.terrain.trees) if (Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3 && Math.hypot(t.x - x, t.z - z) < t.r + radius) return true;
  return false;
}

/** Move by (dx, dz), sliding along trees and staying inside the world. */
function moveBody(sim: Sim, b: { x: number; z: number }, dx: number, dz: number, radius: number) {
  const lim = HALF - 4;
  const nx = Math.min(lim, Math.max(-lim, b.x + dx));
  if (!blockedByTree(sim, nx, b.z, radius)) b.x = nx;
  const nz = Math.min(lim, Math.max(-lim, b.z + dz));
  if (!blockedByTree(sim, b.x, nz, radius)) b.z = nz;
}

export function step(sim: Sim, input: Input, stats: Stats, dt: number): SimEvent[] {
  const events: SimEvent[] = [];
  const p = sim.player;
  const dayBefore = Math.floor(sim.time / DAY_LENGTH);
  sim.time += dt;
  if (Math.floor(sim.time / DAY_LENGTH) > dayBefore) events.push({ type: 'newDay' });

  // --- Hero movement, relative to where the camera looks.
  const sy = Math.sin(input.camYaw);
  const cy = Math.cos(input.camYaw);
  const mag = Math.min(1, Math.hypot(input.moveX, input.moveY));
  let wx = cy * input.moveX - sy * input.moveY;
  let wz = -sy * input.moveX - cy * input.moveY;
  const wl = Math.hypot(wx, wz);
  if (wl > 1e-3) {
    wx /= wl;
    wz /= wl;
  }
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (input.dash) {
    input.dash = false;
    if (p.dashCooldown === 0) {
      p.dash = DASH_TIME;
      p.dashCooldown = DASH_COOLDOWN;
      // Dash where you're steering, or straight ahead.
      p.dashX = wl > 1e-3 ? wx : Math.sin(p.yaw);
      p.dashZ = wl > 1e-3 ? wz : Math.cos(p.yaw);
    }
  }
  if (p.dash > 0) {
    p.dash = Math.max(0, p.dash - dt);
    moveBody(sim, p, p.dashX * DASH_SPEED * dt, p.dashZ * DASH_SPEED * dt, 0.45);
    p.yaw = Math.atan2(p.dashX, p.dashZ);
  } else if (mag > 0.05) {
    const slow = p.attack > 0 ? 0.35 : 1; // swinging roots you in place
    const v = stats.spd * mag * slow;
    moveBody(sim, p, wx * v * dt, wz * v * dt, 0.45);
    p.yaw = Math.atan2(wx, wz);
  }
  p.speed = p.dash > 0 ? DASH_SPEED : mag * stats.spd;

  // --- Jumping and gravity.
  const ground = sim.terrain.heightAt(p.x, p.z);
  if (input.jump) {
    input.jump = false;
    if (p.onGround) {
      p.vy = JUMP_SPEED;
      p.onGround = false;
    }
  }
  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.y <= ground) {
    p.y = ground;
    p.vy = 0;
    p.onGround = true;
  }

  // --- Attacking: hold to keep swinging. The blow lands partway through the swing.
  if (p.attack > 0) {
    const before = p.attack;
    p.attack = Math.max(0, p.attack - dt);
    const hitMoment = ATTACK_TIME - ATTACK_HIT_AT;
    if (before > hitMoment && p.attack <= hitMoment) {
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      for (const e of sim.enemies) {
        if (e.state === 'dead') continue;
        const dx = e.x - p.x;
        const dz = e.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d > ATTACK_RANGE + e.def.scale * 0.5 || (d > 0.5 && (dx * fx + dz * fz) / d < 0.25)) continue;
        e.hp -= damageAfterDefence(stats.atk, e.def.def);
        e.flash = 0.2;
        // Knock it back, and it turns on you.
        moveBody(sim, e, (dx / Math.max(d, 0.1)) * 0.8, (dz / Math.max(d, 0.1)) * 0.8, 0.5 * e.def.scale);
        if (e.state === 'idle') e.state = 'chase';
        if (e.hp <= 0) {
          e.state = 'dead';
          e.timer = RESPAWN_TIME;
          events.push({ type: 'killed', enemy: e.def.id });
        }
      }
    }
  }
  if (input.attack && p.attack === 0 && p.dash === 0) p.attack = ATTACK_TIME;

  // --- Creatures.
  for (const e of sim.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.timer -= dt;
    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const d = Math.hypot(dx, dz);
    const inCamp = Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < CAMP.radius;
    switch (e.state) {
      case 'dead':
        if (e.timer <= 0 && Math.hypot(e.homeX - p.x, e.homeZ - p.z) > 30) {
          Object.assign(e, { x: e.homeX, z: e.homeZ, hp: e.def.maxHp, state: 'idle', timer: 2 });
        }
        continue;
      case 'idle': {
        if (d < e.def.sight && !inCamp) {
          e.state = 'chase';
          break;
        }
        if (e.timer <= 0) {
          e.targetX = e.homeX + (sim.random() - 0.5) * 12;
          e.targetZ = e.homeZ + (sim.random() - 0.5) * 12;
          e.timer = 3 + sim.random() * 4;
        }
        const tx = e.targetX - e.x;
        const tz = e.targetZ - e.z;
        const td = Math.hypot(tx, tz);
        if (td > 0.5) {
          const v = e.def.spd * 0.35 * dt;
          moveBody(sim, e, (tx / td) * v, (tz / td) * v, 0.5 * e.def.scale);
          e.yaw = Math.atan2(tx, tz);
        }
        break;
      }
      case 'chase': {
        // Give up if you get far away or reach the safety of the camp.
        if (d > e.def.sight * 2 || inCamp) {
          e.state = 'idle';
          e.timer = 0;
          break;
        }
        e.yaw = Math.atan2(dx, dz);
        if (d < ENEMY_REACH) {
          e.state = 'windup';
          e.timer = ENEMY_WINDUP;
        } else {
          const v = e.def.spd * dt;
          moveBody(sim, e, (dx / d) * v, (dz / d) * v, 0.5 * e.def.scale);
        }
        break;
      }
      case 'windup':
        if (e.timer <= 0) {
          // The blow lands if you're still in reach and not mid-dash.
          if (d < ENEMY_REACH + 0.4 && p.dash === 0) events.push({ type: 'hurt', damage: damageAfterDefence(e.def.atk, stats.def) });
          e.state = 'recover';
          e.timer = ENEMY_RECOVER;
        }
        break;
      case 'recover':
        if (e.timer <= 0) e.state = 'chase';
        break;
    }
    e.y = sim.terrain.heightAt(e.x, e.z);
  }

  // --- Resting by the campfire heals.
  sim.healTick += dt;
  if (sim.healTick >= 1) {
    sim.healTick -= 1;
    if (Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 4) events.push({ type: 'heal', amount: Math.ceil(stats.maxHp * 0.08) });
  }
  return events;
}
