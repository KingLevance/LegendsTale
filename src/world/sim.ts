/* The real-time world: the mage, the armies, spells in flight. It knows nothing about three.js or React, so it can be
   tested. In Magacia (the hub) there is no battle, only walking and talking; on a contract, `battle` holds the fight.
   Each step returns events for the runtime to act on (a station talked to, a contract finished). */
import { CONTRACT_BY_ID, SPELLS, STAFFS, UNITS } from '../engine/content';
import type { BattleStats } from '../engine/game';
import { rng } from '../engine/rng';
import type { ContractDef, ContractResult, Element, Loadout, SpellDef, UnitDef, UnitKind } from '../engine/types';
import { Arena, makeBattlefield, makeHub, Obstacle, Station } from './arena';
import type { Input } from './input';

const GRAVITY = 24;
const JUMP_SPEED = 9;
const BLINK_DISTANCE = 9;
const BLINK_COOLDOWN = 2.5;
const BLINK_SAFE = 0.3; // seconds nothing can hit you after a blink
const CAST_POSE = 0.3; // how long the casting pose is held
const AIM_RANGE = 48;
const AIM_CONE = 0.32; // radians either side of where the camera looks
const POINT_RADIUS = 7;
const RESPAWN = 5;
const PLAYER_RADIUS = 0.45;
export const WARD_TIME = 6;

export type Team = 0 | 1;

export interface Player {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  onGround: boolean;
  hp: number;
  mana: number;
  shield: number;
  shieldTime: number;
  /** Seconds until the staff can fire again, and until each spell slot is ready. */
  staffCd: number;
  spellCd: [number, number, number];
  /** Seconds left of the casting pose. */
  casting: number;
  /** What was cast last (the staff, or a spell's id), and how many casts so far: a new count is a new cast. */
  castWhat: string;
  casts: number;
  blinkCd: number;
  safe: number;
  speed: number;
  /** Seconds until you're back on your feet (0 when alive). */
  down: number;
  /** Raids: how many times you can still fall. */
  lives: number;
  /** Seconds of the red flash after being hit. */
  flash: number;
}

export type UnitState = 'move' | 'windup' | 'recover' | 'dead';

export interface Unit {
  uid: number;
  team: Team;
  def: UnitDef;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** How fast it's moving, so missiles can be aimed ahead of it. */
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  damage: number;
  state: UnitState;
  timer: number;
  target: Unit | 'player' | null;
  retarget: number;
  /** Seconds left of being slowed, of burning (and how hard), and of the hit flash. */
  slow: number;
  burn: number;
  burnDps: number;
  flash: number;
  /** When stuck on something, step sideways for a moment. */
  sidestep: number;
  sideDir: number;
  moving: boolean;
}

export interface Projectile {
  id: number;
  team: Team;
  fromPlayer: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  /** Burst radius (0 hits only what it touches). */
  radius: number;
  element: Element | 'arrow' | 'spit';
  size: number;
  life: number;
}

export type EffectKind = 'burst' | 'nova' | 'zap' | 'heal' | 'blink' | 'ward';

/** Something to draw for a moment: a burst, a ring, a lightning arc. */
export interface Effect {
  id: number;
  kind: EffectKind;
  element: Element | 'arrow' | 'spit';
  x: number;
  y: number;
  z: number;
  /** Zaps run from (x,y,z) to here. */
  x2: number;
  y2: number;
  z2: number;
  radius: number;
  age: number;
  life: number;
}

export interface Pickup {
  id: number;
  kind: 'gold' | 'mana' | 'health';
  x: number;
  y: number;
  z: number;
  amount: number;
  life: number;
}

export interface CapturePoint {
  x: number;
  z: number;
  /** -1 nobody's, else the team holding it. */
  owner: -1 | Team;
  /** +1 fully yours, -1 fully theirs. */
  progress: number;
}

export interface Battle {
  contract: ContractDef;
  /** Fronts: reinforcements left to each side. */
  tickets: [number, number];
  points: CapturePoint[];
  /** Raids: the wave being fought (1-based) of how many, and the pause before the next. */
  wave: number;
  waves: number;
  waveTimer: number;
  drain: number;
  result: 'victory' | 'defeat' | null;
  kills: number;
  loot: number;
  /** News from the field, newest first. */
  feed: string[];
}

export type SimEvent = { type: 'interact'; station: Station } | { type: 'finished'; result: ContractResult };

export interface Sim {
  arena: Arena;
  player: Player;
  units: Unit[];
  projectiles: Projectile[];
  effects: Effect[];
  pickups: Pickup[];
  battle: Battle | null;
  /** Hub: the station close enough to talk to. */
  near: Station | null;
  time: number;
  random: () => number;
  nextId: number;
}

function makePlayer(arena: Arena, stats: BattleStats, lives: number): Player {
  const s = arena.spawns[0];
  return {
    x: s.x,
    y: arena.heightAt(s.x, s.z),
    z: s.z,
    vy: 0,
    yaw: Math.PI,
    onGround: true,
    hp: stats.maxHp,
    mana: stats.maxMana,
    shield: 0,
    shieldTime: 0,
    staffCd: 0,
    spellCd: [0, 0, 0],
    casting: 0,
    castWhat: '',
    casts: 0,
    blinkCd: 0,
    safe: 0,
    speed: 0,
    down: 0,
    lives,
    flash: 0,
  };
}

/** Magacia: nobody to fight, four stations to visit. */
export function makeHubSim(stats: BattleStats): Sim {
  const arena = makeHub();
  return { arena, player: makePlayer(arena, stats, 0), units: [], projectiles: [], effects: [], pickups: [], battle: null, near: null, time: 0, random: rng(1), nextId: 1 };
}

function blocked(arena: Arena, x: number, z: number, radius: number): boolean {
  for (const o of arena.obstacles) {
    if (o.broken) continue;
    const dx = o.x - x;
    const dz = o.z - z;
    const rr = o.r + radius;
    if (dx < rr && dx > -rr && dz < rr && dz > -rr && dx * dx + dz * dz < rr * rr) return true;
  }
  return false;
}

/** The nearest clear ground to (x, z): nothing should ever be placed inside a rock, where it could neither move nor be hit. */
function freeSpot(arena: Arena, x: number, z: number, radius: number): { x: number; z: number } {
  x = Math.min(arena.halfX - 3, Math.max(-arena.halfX + 3, x));
  z = Math.min(arena.halfZ - 3, Math.max(-arena.halfZ + 3, z));
  for (let ring = 0; ring < 12; ring++) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + ring;
      const px = x + Math.sin(a) * ring * 1.2;
      const pz = z + Math.cos(a) * ring * 1.2;
      if (!blocked(arena, px, pz, radius + 0.3)) return { x: px, z: pz };
      if (ring === 0) break;
    }
  }
  return { x, z };
}

function spawnUnit(sim: Sim, team: Team, kind: UnitKind, x: number, z: number, scale: number): Unit {
  const def = UNITS[kind];
  ({ x, z } = freeSpot(sim.arena, x, z, 0.5 * def.scale));
  const maxHp = Math.round(def.hp * scale);
  const u: Unit = {
    uid: sim.nextId++,
    team,
    def,
    x,
    y: sim.arena.heightAt(x, z),
    z,
    yaw: team === 0 ? Math.PI : 0,
    vx: 0,
    vz: 0,
    hp: maxHp,
    maxHp,
    damage: def.damage * scale,
    state: 'move',
    timer: 0,
    target: null,
    retarget: sim.random() * 0.5,
    slow: 0,
    burn: 0,
    burnDps: 0,
    flash: 0,
    sidestep: 0,
    sideDir: 1,
    moving: false,
  };
  sim.units.push(u);
  return u;
}

/** A side's line-up: mostly soldiers, some archers, a champion or two in bigger armies. */
function armyKinds(n: number): UnitKind[] {
  return Array.from({ length: n }, (_, i) => (i % 9 === 8 ? 'brute' : i % 3 === 2 ? 'archer' : 'soldier'));
}

function feed(b: Battle, line: string) {
  b.feed.unshift(line);
  if (b.feed.length > 6) b.feed.length = 6;
}

function spawnWave(sim: Sim, b: Battle) {
  const c = b.contract;
  const n = c.enemies + (b.wave - 1) * 2;
  const s = sim.arena.spawns[1];
  for (let i = 0; i < n; i++) {
    const kind: UnitKind = i % 3 === 2 ? 'spitter' : 'fiend';
    spawnUnit(sim, 1, kind, s.x + (sim.random() - 0.5) * 50, s.z + sim.random() * 14 + 30, c.difficulty * (1 + 0.08 * (b.wave - 1)));
  }
  if (b.wave === b.waves) {
    spawnUnit(sim, 1, 'boss', s.x, s.z + 34, c.difficulty);
    feed(b, 'Something huge is coming!');
  } else feed(b, `Wave ${b.wave} of ${b.waves}!`);
}

/** A battlefield with both sides mustered for the given contract. */
export function makeBattleSim(contractId: string, seed: number, stats: BattleStats): Sim {
  const contract = CONTRACT_BY_ID[contractId];
  const arena = makeBattlefield(contract, seed);
  const front = contract.kind === 'front';
  const last = arena.points.length - 1;
  const battle: Battle = {
    contract,
    tickets: [contract.reserves, contract.reserves],
    points: arena.points.map((p, i) => ({ ...p, owner: i === 0 ? 0 : i === last ? 1 : -1, progress: i === 0 ? 1 : i === last ? -1 : 0 })),
    wave: front ? 0 : 1,
    waves: front ? 0 : contract.reserves,
    waveTimer: 0,
    drain: 0,
    result: null,
    kills: 0,
    loot: 0,
    feed: [],
  };
  const sim: Sim = { arena, player: makePlayer(arena, stats, front ? 0 : 3), units: [], projectiles: [], effects: [], pickups: [], battle, near: null, time: 0, random: rng(seed ^ 0x9e3779b9), nextId: 1 };
  // Your side is tougher on harder contracts too, but less so: the mage for hire should make the difference.
  const allyScale = Math.pow(contract.difficulty, 0.75);
  const [a, e] = arena.spawns;
  if (front) {
    armyKinds(contract.allies).forEach((k, i) => spawnUnit(sim, 0, k, a.x + ((i % 6) - 2.5) * 2.5, a.z - 3 - Math.floor(i / 6) * 2.5, allyScale));
    armyKinds(contract.enemies).forEach((k, i) => spawnUnit(sim, 1, k, e.x + ((i % 6) - 2.5) * 2.5, e.z + 3 + Math.floor(i / 6) * 2.5, contract.difficulty));
    feed(battle, 'Take the banners. Break their line!');
  } else {
    // A raid starts with your warband already well down the field.
    Object.assign(sim.player, freeSpot(arena, 0, 20, PLAYER_RADIUS));
    sim.player.y = arena.heightAt(sim.player.x, sim.player.z);
    armyKinds(contract.allies).forEach((k, i) => spawnUnit(sim, 0, k, (i - (contract.allies - 1) / 2) * 3, 23, allyScale * 1.3));
    spawnWave(sim, battle);
  }
  return sim;
}

/** Move by (dx, dz), sliding along obstacles and staying inside the arena. Returns how far it actually got. */
function moveBody(arena: Arena, b: { x: number; z: number }, dx: number, dz: number, radius: number): number {
  // Anything that has ended up inside an obstacle (shoved there, say) is put back at its edge first.
  for (const o of arena.obstacles) {
    if (o.broken) continue;
    const ox = b.x - o.x;
    const oz = b.z - o.z;
    const rr = o.r + radius;
    if (ox > rr || ox < -rr || oz > rr || oz < -rr) continue;
    const d = Math.hypot(ox, oz);
    if (d >= rr) continue;
    b.x = o.x + (d > 1e-3 ? ox / d : 1) * (rr + 0.01);
    b.z = o.z + (d > 1e-3 ? oz / d : 0) * (rr + 0.01);
  }
  const x0 = b.x;
  const z0 = b.z;
  let nx = b.x + dx;
  let nz = b.z + dz;
  if (arena.round) {
    const d = Math.hypot(nx, nz);
    const lim = arena.halfX - 2;
    if (d > lim) {
      nx *= lim / d;
      nz *= lim / d;
    }
  } else {
    nx = Math.min(arena.halfX - 2, Math.max(-arena.halfX + 2, nx));
    nz = Math.min(arena.halfZ - 2, Math.max(-arena.halfZ + 2, nz));
  }
  if (!blocked(arena, nx, b.z, radius)) b.x = nx;
  if (!blocked(arena, b.x, nz, radius)) b.z = nz;
  return Math.hypot(b.x - x0, b.z - z0);
}

function effect(sim: Sim, kind: EffectKind, element: Effect['element'], x: number, y: number, z: number, radius: number, life: number, to?: { x: number; y: number; z: number }) {
  sim.effects.push({ id: sim.nextId++, kind, element, x, y, z, x2: to?.x ?? x, y2: to?.y ?? y, z2: to?.z ?? z, radius, age: 0, life });
}

function damageUnit(sim: Sim, u: Unit, amount: number, fromPlayer: boolean, element: Effect['element']) {
  if (u.state === 'dead') return;
  u.hp -= amount;
  u.flash = 0.18;
  if (element === 'frost') u.slow = 3.5;
  if (element === 'fire') {
    u.burn = 3;
    u.burnDps = Math.max(u.burnDps, amount * 0.12);
  }
  if (u.hp > 0) return;
  u.state = 'dead';
  u.timer = RESPAWN + sim.random() * 3;
  u.target = null;
  u.burn = 0;
  const b = sim.battle;
  if (!b) return;
  if (b.contract.kind === 'front') b.tickets[u.team] = Math.max(0, b.tickets[u.team] - 1);
  if (fromPlayer && u.team === 1) {
    b.kills++;
    if (u.def.kind === 'boss' || u.def.kind === 'brute') feed(b, `You felled a ${u.def.name}!`);
  }
  if (u.team === 1) {
    // The fallen leave something behind: mostly coin, sometimes a mote of mana or health.
    const roll = sim.random();
    const kind: Pickup['kind'] = roll < 0.5 ? 'gold' : roll < 0.75 ? 'mana' : roll < 0.9 ? 'health' : 'gold';
    if (roll < 0.9 || fromPlayer) sim.pickups.push({ id: sim.nextId++, kind, x: u.x, y: u.y, z: u.z, amount: kind === 'gold' ? Math.round(u.def.bounty * b.contract.tier * (0.6 + sim.random() * 0.8)) : 1, life: 25 });
  }
}

function damagePlayer(sim: Sim, amount: number, stats: BattleStats) {
  const p = sim.player;
  if (p.down > 0 || p.safe > 0 || sim.battle?.result) return;
  let left = Math.max(1, amount - stats.ward);
  if (p.shield > 0) {
    const soaked = Math.min(p.shield, left);
    p.shield -= soaked;
    left -= soaked;
  }
  if (left <= 0) return;
  p.hp -= left;
  p.flash = 0.25;
  if (p.hp > 0) return;
  p.hp = 0;
  p.down = RESPAWN;
  const b = sim.battle;
  if (!b) return;
  if (b.contract.kind === 'front') {
    b.tickets[0] = Math.max(0, b.tickets[0] - 2);
    feed(b, 'You fell! The healers are dragging you back...');
  } else {
    p.lives--;
    feed(b, p.lives > 0 ? `You fell! ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left.` : 'You fell...');
  }
}

/** Hurt everything of the other side within a radius. */
function burst(sim: Sim, team: Team, fromPlayer: boolean, x: number, y: number, z: number, radius: number, damage: number, element: Effect['element'], stats: BattleStats) {
  effect(sim, 'burst', element, x, y, z, radius, 0.45);
  for (const u of sim.units) {
    if (u.team === team || u.state === 'dead') continue;
    const d = Math.hypot(u.x - x, u.z - z);
    if (d < radius + u.def.scale * 0.5) damageUnit(sim, u, damage * (1 - 0.4 * Math.min(1, d / radius)), fromPlayer, element);
  }
  if (team === 1 && Math.hypot(sim.player.x - x, sim.player.z - z) < radius) damagePlayer(sim, damage, stats);
  for (const o of sim.arena.obstacles) {
    const d = Math.hypot(o.x - x, o.z - z);
    if (d < radius + o.r) damageObstacle(sim, o, damage * (1 - 0.4 * Math.min(1, d / radius)), x, z);
  }
}

/** Knock a piece of cover about; enough and it breaks (falling away from the blow), and no longer blocks anything. */
function damageObstacle(sim: Sim, o: Obstacle, amount: number, fromX: number, fromZ: number) {
  if (o.broken || o.hp === undefined) return;
  o.hp -= amount;
  o.hitAt = sim.time;
  o.fallYaw = Math.atan2(o.x - fromX, o.z - fromZ);
  if (o.hp > 0) return;
  o.hp = 0;
  o.broken = true;
  // A shattered crystal spills its mana.
  if (o.kind === 'crystal') {
    for (let i = 0; i < 3; i++) {
      const a = sim.random() * Math.PI * 2;
      const x = o.x + Math.cos(a) * 1.2;
      const z = o.z + Math.sin(a) * 1.2;
      sim.pickups.push({ id: sim.nextId++, kind: 'mana', x, y: sim.arena.heightAt(x, z), z, amount: 1, life: 25 });
    }
  }
}

/** The foe the camera is pointed at, if any: closest to the centre of view wins, nearer breaking ties. */
export function aimTarget(sim: Sim, camYaw: number, cone = AIM_CONE): Unit | null {
  const p = sim.player;
  const fx = -Math.sin(camYaw);
  const fz = -Math.cos(camYaw);
  let best: Unit | null = null;
  let bestScore = Infinity;
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead') continue;
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > AIM_RANGE || d < 0.01) continue;
    const angle = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d)));
    // Wide things and close things are easier to aim at.
    const slack = cone + Math.atan2(u.def.scale * 0.6, d);
    if (angle > slack) continue;
    const score = angle + d * 0.004;
    if (score < bestScore) {
      bestScore = score;
      best = u;
    }
  }
  return best;
}

function shoot(sim: Sim, team: Team, fromPlayer: boolean, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, speed: number, damage: number, radius: number, element: Projectile['element'], size: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  sim.projectiles.push({ id: sim.nextId++, team, fromPlayer, x: from.x, y: from.y, z: from.z, vx: (dx / d) * speed, vy: (dy / d) * speed, vz: (dz / d) * speed, damage, radius, element, size, life: Math.min(4, 70 / speed + 0.3) });
}

/** Where a player's missile leaves from, and where it's headed. */
function aimPoints(sim: Sim, camYaw: number, target: Unit | null, speed: number) {
  const p = sim.player;
  const from = { x: p.x - Math.sin(camYaw) * 0.6, y: p.y + 1.5, z: p.z - Math.cos(camYaw) * 0.6 };
  if (!target) return { from, to: { x: p.x - Math.sin(camYaw) * 40, y: p.y + 1.2, z: p.z - Math.cos(camYaw) * 40 } };
  // Aim where the target will be when the missile gets there.
  const lead = Math.hypot(target.x - p.x, target.z - p.z) / speed;
  const x = target.x + target.vx * lead;
  const z = target.z + target.vz * lead;
  return { from, to: { x, y: sim.arena.heightAt(x, z) + target.def.scale * 0.9, z } };
}

function castSpell(sim: Sim, spell: SpellDef, camYaw: number, stats: BattleStats): boolean {
  const p = sim.player;
  const power = stats.power * spell.potency;
  const target = aimTarget(sim, camYaw);
  switch (spell.kind) {
    case 'bolt': {
      const { from, to } = aimPoints(sim, camYaw, target, 46);
      shoot(sim, 0, true, from, to, 46, power, 0, spell.element, 0.32);
      return true;
    }
    case 'blast': {
      const { from, to } = aimPoints(sim, camYaw, target, 30);
      if (spell.id === 'meteor') {
        // Falls from the sky onto the target (or a spot ahead).
        const ax = p.x - Math.sin(camYaw) * 20;
        const az = p.z - Math.cos(camYaw) * 20;
        const at = target ? to : { x: ax, y: sim.arena.heightAt(ax, az), z: az };
        shoot(sim, 0, true, { x: at.x + Math.sin(camYaw) * 10, y: at.y + 30, z: at.z + Math.cos(camYaw) * 10 }, at, 34, power, spell.radius, spell.element, 1.3);
      } else shoot(sim, 0, true, from, to, 30, power, spell.radius, spell.element, 0.55);
      return true;
    }
    case 'nova':
      effect(sim, 'nova', spell.element, p.x, p.y + 0.3, p.z, spell.radius, 0.5);
      for (const o of sim.arena.obstacles) if (Math.hypot(o.x - p.x, o.z - p.z) < spell.radius + o.r) damageObstacle(sim, o, power, p.x, p.z);
      for (const u of sim.units) if (u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < spell.radius + u.def.scale * 0.5) damageUnit(sim, u, power, true, spell.element);
      return true;
    case 'chain': {
      // Lightning needs something to strike: a wider look around than a missile gets.
      let at = target ?? aimTarget(sim, camYaw, 0.9);
      if (!at || Math.hypot(at.x - p.x, at.z - p.z) > 34) return false;
      let from = { x: p.x, y: p.y + 1.5, z: p.z };
      const hit = new Set<Unit>();
      let dmg = power;
      for (let i = 0; i <= spell.jumps && at; i++) {
        const to = { x: at.x, y: at.y + at.def.scale * 0.9, z: at.z };
        effect(sim, 'zap', spell.element, from.x, from.y, from.z, 0, 0.22, to);
        damageUnit(sim, at, dmg, true, spell.element);
        hit.add(at);
        from = to;
        dmg *= 0.8;
        let next: Unit | null = null;
        let nd = spell.radius;
        for (const u of sim.units) {
          if (u.team !== 1 || u.state === 'dead' || hit.has(u)) continue;
          const d = Math.hypot(u.x - to.x, u.z - to.z);
          if (d < nd) {
            nd = d;
            next = u;
          }
        }
        at = next;
      }
      return true;
    }
    case 'heal':
      effect(sim, 'heal', spell.element, p.x, p.y + 0.2, p.z, spell.radius, 0.7);
      p.hp = Math.min(stats.maxHp, p.hp + power);
      for (const u of sim.units) if (u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < spell.radius) u.hp = Math.min(u.maxHp, u.hp + power);
      return true;
    case 'ward':
      effect(sim, 'ward', spell.element, p.x, p.y + 1, p.z, 1.6, 0.5);
      p.shield = power;
      p.shieldTime = WARD_TIME;
      return true;
  }
}

/** Where a side's fallen come back: its forward-most banner that isn't under attack, else its base. */
function musterPoint(sim: Sim, team: Team): { x: number; z: number } {
  const b = sim.battle;
  const base = sim.arena.spawns[team];
  if (!b) return base;
  let best = base;
  for (const pt of b.points) {
    if (pt.owner !== team || Math.abs(pt.progress) < 1) continue;
    if (sim.units.some((u) => u.team !== team && u.state !== 'dead' && Math.hypot(u.x - pt.x, u.z - pt.z) < 16)) continue;
    // Forward means towards the other side's base: -z for you, +z for them.
    if (team === 0 ? pt.z < best.z : pt.z > best.z) best = pt;
  }
  return best;
}

function stepPlayer(sim: Sim, input: Input, stats: BattleStats, loadout: Loadout, dt: number) {
  const p = sim.player;
  const arena = sim.arena;
  p.flash = Math.max(0, p.flash - dt);
  p.safe = Math.max(0, p.safe - dt);
  p.casting = Math.max(0, p.casting - dt);
  p.staffCd = Math.max(0, p.staffCd - dt);
  p.blinkCd = Math.max(0, p.blinkCd - dt);
  for (let i = 0; i < 3; i++) p.spellCd[i] = Math.max(0, p.spellCd[i] - dt);
  if (p.shieldTime > 0) {
    p.shieldTime = Math.max(0, p.shieldTime - dt);
    if (p.shieldTime === 0) p.shield = 0;
  }

  // Down: wait, then get back up at the muster point (if the fight is still on and you have a life to spend).
  if (p.down > 0) {
    input.jump = input.blink = false;
    input.spells.fill(false);
    p.speed = 0;
    p.down -= dt;
    if (p.down <= 0) {
      const b = sim.battle;
      if (b && !b.result && (b.contract.kind === 'front' || p.lives > 0)) {
        const m = musterPoint(sim, 0);
        const s = freeSpot(arena, m.x, m.z + 2, PLAYER_RADIUS);
        Object.assign(p, { x: s.x, z: s.z, y: arena.heightAt(s.x, s.z), hp: stats.maxHp, mana: stats.maxMana, down: 0, safe: 2, vy: 0 });
      } else p.down = 0.01; // stay down until the battle is called
    }
    return;
  }

  p.mana = Math.min(stats.maxMana, p.mana + stats.manaRegen * dt);

  // --- Movement, relative to where the camera looks.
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
  if (input.blink) {
    input.blink = false;
    if (p.blinkCd === 0) {
      // Blink: step through space in the direction you're steering (or facing), stopping short of anything solid.
      const bx = wl > 1e-3 ? wx : -sy;
      const bz = wl > 1e-3 ? wz : -cy;
      effect(sim, 'blink', 'arcane', p.x, p.y + 1, p.z, 1.2, 0.35);
      for (let i = 0; i < 9; i++) if (moveBody(arena, p, (bx * BLINK_DISTANCE) / 9, (bz * BLINK_DISTANCE) / 9, PLAYER_RADIUS) < 0.2) break;
      p.y = Math.max(p.y, arena.heightAt(p.x, p.z));
      effect(sim, 'blink', 'arcane', p.x, p.y + 1, p.z, 1.2, 0.35);
      p.blinkCd = BLINK_COOLDOWN;
      p.safe = BLINK_SAFE;
    }
  }
  if (mag > 0.05) {
    const v = stats.speed * mag * (p.casting > 0 ? 0.7 : 1);
    moveBody(arena, p, wx * v * dt, wz * v * dt, PLAYER_RADIUS);
    if (p.casting === 0) p.yaw = Math.atan2(wx, wz);
  }
  p.speed = mag * stats.speed;

  const ground = arena.heightAt(p.x, p.z);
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

  // --- Casting. While casting you face where the camera looks.
  const face = (what: string) => {
    p.yaw = Math.atan2(-sy, -cy);
    p.casting = CAST_POSE;
    p.castWhat = what;
    p.casts++;
  };
  for (let i = 0; i < 3; i++) {
    if (!input.spells[i]) continue;
    input.spells[i] = false;
    const id = loadout.spells[i];
    if (!id || p.spellCd[i] > 0) continue;
    const spell = SPELLS[id];
    if (p.mana < spell.mana) continue;
    if (!castSpell(sim, spell, input.camYaw, stats)) continue;
    p.mana -= spell.mana;
    p.spellCd[i] = spell.cooldown;
    face(spell.id);
  }
  if (input.cast && p.staffCd === 0) {
    const { from, to } = aimPoints(sim, input.camYaw, aimTarget(sim, input.camYaw), 50);
    shoot(sim, 0, true, from, to, 50, stats.power, 0, STAFFS[loadout.staff].element, 0.2);
    p.staffCd = stats.rate;
    face('staff');
  }
}

function stepUnit(sim: Sim, u: Unit, stats: BattleStats, dt: number) {
  const b = sim.battle!;
  const p = sim.player;
  u.flash = Math.max(0, u.flash - dt);
  u.slow = Math.max(0, u.slow - dt);
  u.moving = false;
  if (u.state === 'dead') {
    u.timer -= dt;
    // Fronts send in reinforcements while a side has any left.
    if (u.timer <= 0 && b.contract.kind === 'front' && b.tickets[u.team] > 0) {
      const m = musterPoint(sim, u.team);
      const s = freeSpot(sim.arena, m.x + (sim.random() - 0.5) * 8, m.z + (sim.random() - 0.5) * 6, 0.5 * u.def.scale);
      Object.assign(u, { x: s.x, z: s.z, hp: u.maxHp, state: 'move', timer: 0, slow: 0, burn: 0, target: null });
      u.y = sim.arena.heightAt(u.x, u.z);
    }
    return;
  }
  if (u.burn > 0) {
    u.burn -= dt;
    damageUnit(sim, u, u.burnDps * dt, true, 'arcane');
    if ((u.state as UnitState) === 'dead') return;
  }
  const playerUp = p.down === 0;

  // --- Choose who to fight: the nearest foe in sight, looked for a couple of times a second.
  u.retarget -= dt;
  const t0 = u.target;
  if (t0 === 'player' ? !playerUp : t0 && t0.state === 'dead') u.target = null;
  if (u.retarget <= 0) {
    u.retarget = 0.4 + sim.random() * 0.3;
    const sight = u.def.ranged ? 30 : b.contract.kind === 'raid' && u.team === 1 ? 200 : 20;
    let best: Unit | 'player' | null = null;
    let bd = sight;
    for (const o of sim.units) {
      if (o.team === u.team || o.state === 'dead') continue;
      const d = Math.hypot(o.x - u.x, o.z - u.z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    if (u.team === 1 && playerUp && Math.hypot(p.x - u.x, p.z - u.z) < bd) best = 'player';
    u.target = best;
  }

  const t = u.target;
  const tx = t === 'player' ? p.x : t ? t.x : 0;
  const tz = t === 'player' ? p.z : t ? t.z : 0;
  const reach = u.def.range + (t && t !== 'player' ? t.def.scale * 0.4 : 0);

  if (u.state === 'windup') {
    u.timer -= dt;
    if (t) u.yaw = Math.atan2(tx - u.x, tz - u.z);
    if (u.timer <= 0) {
      if (t) {
        const d = Math.hypot(tx - u.x, tz - u.z);
        if (u.def.ranged) {
          const from = { x: u.x, y: u.y + 1.3 * u.def.scale, z: u.z };
          const to = { x: tx, y: (t === 'player' ? p.y : t.y) + 1.1, z: tz };
          shoot(sim, u.team, false, from, to, 32, u.damage, 0, u.def.kind === 'spitter' ? 'spit' : 'arrow', 0.16);
        } else if (u.def.kind === 'boss') {
          burst(sim, u.team, false, u.x, u.y + 0.3, u.z, 6, u.damage, 'fire', stats);
        } else if (d < reach + 0.8) {
          if (t === 'player') damagePlayer(sim, u.damage, stats);
          else damageUnit(sim, t, u.damage, false, 'arrow');
        }
      }
      u.state = 'recover';
      u.timer = u.def.rate * (u.slow > 0 ? 1.5 : 1);
    }
    return;
  }
  if (u.state === 'recover') {
    u.timer -= dt;
    if (u.timer <= 0) u.state = 'move';
    // Archers hold their ground between shots; fighters keep pressing.
    if (u.def.ranged) return;
  }

  // --- Where to go: at the foe, else at the objective.
  let gx: number;
  let gz: number;
  let stopAt = 0.5;
  if (t) {
    gx = tx;
    gz = tz;
    stopAt = reach * (u.def.ranged ? 0.85 : 0.9);
  } else if (b.contract.kind === 'raid') {
    // Your warband stays close to you; monsters come for you.
    gx = p.x;
    gz = p.z;
    stopAt = u.team === 0 ? 5 + (u.uid % 3) * 1.5 : 1;
  } else {
    // The nearest banner that isn't ours yet; when we hold them all, their base.
    const base = sim.arena.spawns[u.team === 0 ? 1 : 0];
    gx = base.x;
    gz = base.z;
    let bd = Infinity;
    for (const pt of b.points) {
      if (pt.owner === u.team && Math.abs(pt.progress) >= 1) continue;
      const d = Math.hypot(pt.x - u.x, pt.z - u.z);
      if (d < bd) {
        bd = d;
        gx = pt.x + ((u.uid % 5) - 2) * 1.2;
        gz = pt.z + ((u.uid % 3) - 1) * 1.5;
      }
    }
    stopAt = 1.5;
  }
  const dx = gx - u.x;
  const dz = gz - u.z;
  const d = Math.hypot(dx, dz);
  if (t && d <= reach && u.state === 'move') {
    u.state = 'windup';
    u.timer = u.def.kind === 'boss' ? 1.2 : u.def.ranged ? 0.7 : 0.5;
    u.yaw = Math.atan2(dx, dz);
    return;
  }
  if (d > stopAt) {
    const v = u.def.speed * (u.slow > 0 ? 0.5 : 1) * dt;
    let mx = (dx / d) * v;
    let mz = (dz / d) * v;
    if (u.sidestep > 0) {
      // Stuck a moment ago: go round.
      u.sidestep -= dt;
      [mx, mz] = [(-dz / d) * v * u.sideDir, (dx / d) * v * u.sideDir];
    }
    const got = moveBody(sim.arena, u, mx, mz, 0.45 * u.def.scale);
    if (got < v * 0.4 && u.sidestep <= 0) {
      u.sidestep = 0.5 + sim.random() * 0.4;
      u.sideDir = sim.random() < 0.5 ? -1 : 1;
    }
    u.yaw = Math.atan2(dx, dz);
    u.moving = true;
  }
  u.y = sim.arena.heightAt(u.x, u.z);
}

/** Bodies don't stand inside each other. */
function separate(sim: Sim) {
  const us = sim.units;
  for (let i = 0; i < us.length; i++) {
    const a = us[i];
    if (a.state === 'dead') continue;
    for (let j = i + 1; j < us.length; j++) {
      const c = us[j];
      if (c.state === 'dead') continue;
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const min = (a.def.scale + c.def.scale) * 0.5;
      if (dx > min || dx < -min || dz > min || dz < -min) continue;
      const d = Math.hypot(dx, dz);
      if (d >= min || d < 1e-4) continue;
      const push = (min - d) * 0.5;
      moveBody(sim.arena, a, (-dx / d) * push, (-dz / d) * push, 0.45 * a.def.scale);
      moveBody(sim.arena, c, (dx / d) * push, (dz / d) * push, 0.45 * c.def.scale);
    }
  }
}

/** What a missile is touching where it is now: the ground, a piece of cover, a body, or you. */
function missileHits(sim: Sim, m: Projectile): [Unit | 'player' | 'world' | null, Obstacle | null] {
  const p = sim.player;
  if (m.y <= sim.arena.heightAt(m.x, m.z)) return ['world', null];
  for (const o of sim.arena.obstacles) {
    if (o.broken) continue;
    // A tree's leafy crown is wider than its trunk.
    const g = sim.arena.heightAt(o.x, o.z);
    const reach = o.kind === 'tree' && m.y > g + 2.2 * o.s ? 1.5 * o.s : o.r * 0.85;
    if (Math.abs(o.x - m.x) < reach && Math.abs(o.z - m.z) < reach && m.y < g + o.h && Math.hypot(o.x - m.x, o.z - m.z) < reach) return ['world', o];
  }
  for (const u of sim.units) {
    if (u.team === m.team || u.state === 'dead') continue;
    const r = u.def.scale * 0.6 + m.size;
    if (Math.abs(u.x - m.x) < r && Math.abs(u.z - m.z) < r && m.y > u.y - 0.2 && m.y < u.y + u.def.scale * 2.1) return [u, null];
  }
  if (m.team === 1 && p.down === 0 && Math.hypot(p.x - m.x, p.z - m.z) < 0.6 + m.size && m.y > p.y - 0.2 && m.y < p.y + 2) return ['player', null];
  return [null, null];
}

function stepProjectiles(sim: Sim, stats: BattleStats, dt: number) {
  for (const m of sim.projectiles) {
    m.life -= dt;
    // In short hops (half a unit at most), so a fast missile can't skip through a thin trunk or a body on a slow frame.
    const hops = Math.max(1, Math.ceil((Math.hypot(m.vx, m.vy, m.vz) * dt) / 0.5));
    let hit: Unit | 'player' | 'world' | null = null;
    let struck: Obstacle | null = null;
    for (let hop = 0; hop < hops && !hit; hop++) {
      m.x += (m.vx * dt) / hops;
      m.y += (m.vy * dt) / hops;
      m.z += (m.vz * dt) / hops;
      [hit, struck] = missileHits(sim, m);
    }
    if (!hit && m.life > 0) continue;
    m.life = 0;
    if (!hit) continue;
    if (m.radius > 0) burst(sim, m.team, m.fromPlayer, m.x, Math.max(m.y, sim.arena.heightAt(m.x, m.z) + 0.3), m.z, m.radius, m.damage, m.element, stats);
    else {
      if (m.element !== 'arrow') effect(sim, 'burst', m.element, m.x, m.y, m.z, 0.9, 0.25);
      if (hit === 'player') damagePlayer(sim, m.damage, stats);
      else if (hit !== 'world') damageUnit(sim, hit, m.damage, m.fromPlayer, m.element);
      else if (struck && m.fromPlayer) damageObstacle(sim, struck, m.damage, m.x - m.vx, m.z - m.vz);
    }
  }
  sim.projectiles = sim.projectiles.filter((m) => m.life > 0);
}

function stepBattle(sim: Sim, b: Battle, dt: number): SimEvent[] {
  const p = sim.player;
  if (b.contract.kind === 'front') {
    // Banners swing towards whichever side has more bodies standing by them.
    let held0 = 0;
    let held1 = 0;
    for (const pt of b.points) {
      let n = p.down === 0 && Math.hypot(p.x - pt.x, p.z - pt.z) < POINT_RADIUS ? 1.5 : 0; // a mage counts for more
      for (const u of sim.units) if (u.state !== 'dead' && Math.hypot(u.x - pt.x, u.z - pt.z) < POINT_RADIUS) n += u.team === 0 ? 1 : -1;
      if (n !== 0) {
        const before = pt.progress;
        pt.progress = Math.max(-1, Math.min(1, pt.progress + Math.sign(n) * Math.min(3, Math.abs(n)) * 0.07 * dt));
        if (pt.progress >= 1 && pt.owner !== 0) {
          pt.owner = 0;
          feed(b, 'Your side took a banner!');
        } else if (pt.progress <= -1 && pt.owner !== 1) {
          pt.owner = 1;
          feed(b, 'The enemy took a banner!');
        } else if (pt.owner !== -1 && before !== 0 && Math.sign(before) !== Math.sign(pt.progress)) pt.owner = -1;
      }
      if (pt.owner === 0) held0++;
      else if (pt.owner === 1) held1++;
    }
    // Holding more banners bleeds the other side's reinforcements.
    b.drain += dt;
    if (b.drain >= 5) {
      b.drain = 0;
      if (held0 > held1) b.tickets[1] = Math.max(0, b.tickets[1] - 1);
      else if (held1 > held0) b.tickets[0] = Math.max(0, b.tickets[0] - 1);
    }
    if (b.tickets[1] <= 0) b.result = 'victory';
    else if (b.tickets[0] <= 0) b.result = 'defeat';
  } else {
    if (p.lives <= 0 && p.hp <= 0) b.result = 'defeat';
    else if (!sim.units.some((u) => u.team === 1 && u.state !== 'dead')) {
      if (b.wave >= b.waves) b.result = 'victory';
      else if (b.waveTimer <= 0) {
        b.waveTimer = 4;
        feed(b, 'Wave cleared. Catch your breath...');
      } else {
        b.waveTimer -= dt;
        if (b.waveTimer <= 0) {
          b.wave++;
          sim.units = sim.units.filter((u) => u.team === 0);
          // The warband gets back on its feet between waves.
          for (const u of sim.units) {
            if (u.state !== 'dead') continue;
            const s = freeSpot(sim.arena, p.x + (sim.random() - 0.5) * 6, p.z + 3, 0.5 * u.def.scale);
            Object.assign(u, { state: 'move', hp: u.maxHp, x: s.x, z: s.z });
          }
          spawnWave(sim, b);
        }
      }
    }
  }
  if (!b.result) return [];
  feed(b, b.result === 'victory' ? 'Victory!' : 'Defeat.');
  return [{ type: 'finished', result: { contract: b.contract.id, victory: b.result === 'victory', kills: b.kills, loot: b.loot } }];
}

export function step(sim: Sim, input: Input, stats: BattleStats, loadout: Loadout, dt: number): SimEvent[] {
  const events: SimEvent[] = [];
  sim.time += dt;
  const p = sim.player;
  const b = sim.battle;
  const over = !!b?.result;

  if (over) {
    // The fight is decided: everyone lowers their weapons.
    input.cast = false;
    input.spells.fill(false);
  }
  stepPlayer(sim, input, stats, loadout, dt);

  if (b && !over) {
    for (const u of sim.units) {
      const x0 = u.x;
      const z0 = u.z;
      stepUnit(sim, u, stats, dt);
      u.vx = u.state === 'dead' ? 0 : (u.x - x0) / dt;
      u.vz = u.state === 'dead' ? 0 : (u.z - z0) / dt;
    }
    separate(sim);
  }
  stepProjectiles(sim, stats, dt);
  for (const e of sim.effects) e.age += dt;
  sim.effects = sim.effects.filter((e) => e.age < e.life);

  // --- Things left on the field: walk over them.
  for (const k of sim.pickups) {
    k.life -= dt;
    if (p.down > 0 || Math.hypot(k.x - p.x, k.z - p.z) > 2.2) continue;
    k.life = 0;
    if (k.kind === 'gold' && b) b.loot += k.amount;
    else if (k.kind === 'mana') p.mana = Math.min(stats.maxMana, p.mana + stats.maxMana * 0.3);
    else if (k.kind === 'health') p.hp = Math.min(stats.maxHp, p.hp + stats.maxHp * 0.25);
  }
  sim.pickups = sim.pickups.filter((k) => k.life > 0);

  if (b && !over) events.push(...stepBattle(sim, b, dt));

  // --- Magacia: who's close enough to talk to?
  if (sim.arena.kind === 'hub') {
    sim.near = null;
    for (const s of sim.arena.stations) if (Math.hypot(s.x - p.x, s.z - p.z) < 5) sim.near = s;
    if (input.interact && sim.near) events.push({ type: 'interact', station: sim.near });
  }
  input.interact = false;
  return events;
}
