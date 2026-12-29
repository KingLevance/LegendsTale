/* What each form's knack does in a fight: every one of them is set off here, and seen to do what it says. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, LEECH_MOST } from '../../engine/game';
import { KNACKS } from '../../engine/knacks';
import { OUTFITS } from '../../engine/content';
import type { Loadout, OutfitId, SpellId, StaffId } from '../../engine/types';
import { makeInput } from '../input';
import { canPay, damageUnit, makeBattleSim, spellCost, step, type Unit } from '../sim';

const DT = 1 / 30;

/** You in a form, on a field with nobody on it but whoever's put there (who only stand about, unless they're let). */
function field(outfit: OutfitId, { staff = 'wand' as StaffId, spells = ['firebolt'] as SpellId[], level = 20 } = {}) {
  const loadout: Loadout = { staff, outfit, spells };
  const stats = battleStats({ level, loadout });
  const sim = makeBattleSim('border', 5, stats);
  const pool = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier');
  const mates = sim.units.filter((u) => u.team === 0 && u.def.kind === 'soldier');
  sim.units = [];
  sim.arena.obstacles.length = 0;
  const p = sim.player;
  p.travel = null;
  Object.assign(p, { x: 0, z: 0, y: sim.arena.heightAt(0, 0), hp: stats.maxHp, mana: stats.maxMana });
  const input = makeInput();
  const put = (u: Unit, x: number, z: number, hp: number) => {
    Object.assign(u, { x, z, y: sim.arena.heightAt(x, z), hp, maxHp: hp, state: 'recover', timer: 999, stun: 0, air: 0, vy: 0, element: undefined });
    sim.units.push(u);
    return u;
  };
  return {
    sim,
    p,
    stats,
    input,
    loadout,
    foe: (x: number, z: number, hp = 1e7) => put(pool.pop()!, x, z, hp),
    mate: (x: number, z: number) => put(mates.pop()!, x, z, 1000),
    run(sec: number, each?: () => void) {
      for (let i = 0; i < Math.round(sec / DT); i++) {
        each?.();
        step(sim, input, stats, loadout, DT);
      }
    },
    /** What a blow of yours for 100 does to them. */
    hit(u: Unit, element = 'arcane' as Parameters<typeof damageUnit>[4]) {
      const had = u.hp;
      damageUnit(sim, u, 100, true, element);
      return had - u.hp;
    },
    fell(u: Unit) {
      damageUnit(sim, u, 1e9, true, 'arcane');
    },
    dash() {
      input.blink = true;
      input.blinkY = 1;
    },
  };
}
type Field = ReturnType<typeof field>;
/** Ready: a step's gone by, so the knack knows it's wanted. */
const ready = (...a: Parameters<typeof field>) => {
  const f = field(...a);
  const far = f.foe(60, 60);
  far.def = { ...far.def };
  f.run(DT);
  return f;
};
/** Somebody beside you strikes you, really (however long it takes them). */
function struck(f: Field, u: Unit) {
  const had = f.p.hp;
  f.p.safe = 0;
  for (let i = 0; i < 300 && f.p.hp >= had && f.p.shield <= 0; i++) {
    Object.assign(u, { target: 'player', retarget: 9 });
    if (u.state === 'recover' && u.timer > 5) Object.assign(u, { state: 'move', timer: 0 });
    f.p.safe = 0;
    f.run(DT);
  }
  return had - f.p.hp;
}

describe('knacks', () => {
  it('has one for every form, and no two alike', () => {
    expect(Object.keys(KNACKS).sort()).toEqual(Object.keys(OUTFITS).sort());
    const all = Object.values(KNACKS);
    expect(new Set(all.map((k) => k.name)).size).toBe(all.length);
    expect(new Set(all.map((k) => k.does)).size).toBe(all.length);
  });

  const again = (id: OutfitId, a: (f: Field, u: Unit) => void, by: number) => {
    const f = ready(id);
    const u = f.foe(0, -6);
    u.hp -= 1000; // (somebody's had a go at him already)
    const plain = f.hit(u);
    a(f, u);
    expect(f.hit(u) / plain).toBeCloseTo(by, 1);
  };
  it('duelist: harder on whoever hasn’t a scratch on them', () => {
    const f = ready('duelist');
    const u = f.foe(0, -6);
    const first = f.hit(u);
    expect(first / f.hit(u)).toBeCloseTo(1.25, 2);
  });
  it('ranger: harder on the run', () => again('ranger', (f) => void (f.p.speed = f.stats.speed), 1.12));
  it('wildheart: harder the more it’s hurt', () => again('wildheart', (f) => void (f.p.hp = f.stats.maxHp * 0.01), 1.35));
  it('highwayman: harder from behind', () => {
    const f = ready('highwayman');
    const u = f.foe(0, -6);
    u.yaw = 0; // (looking at you)
    const front = f.hit(u);
    u.yaw = Math.PI;
    expect(f.hit(u) / front).toBeCloseTo(1.3, 2);
  });
  it('skywarden: harder from the air', () => again('skywarden', (f) => Object.assign(f.p, { onGround: false, y: f.p.y + 3 }), 1.25));
  it('hellkin: harder with every one of them', () => again('hellkin', (f) => { for (let i = 0; i < 12; i++) f.fell(f.foe(5, 5 + i, 10)); }, 1.2));
  it('dread: remembers who it was', () => {
    const f = ready('dread');
    const [a, b] = [f.foe(0, -1.6), f.foe(3, -8)];
    const plain = f.hit(b);
    expect(struck(f, a)).toBeGreaterThan(0);
    expect(f.hit(a) / f.hit(b)).toBeCloseTo(1.25, 1);
    expect(f.hit(b)).toBeCloseTo(plain, 0);
  });
  it('oldking: nothing of his is the wrong element', () => {
    const f = ready('oldking');
    const u = f.foe(0, -6);
    const plain = f.hit(u, 'light');
    u.element = 'arcane'; // (which light's strong against, and arcane...)
    u.element = 'earth'; // ...and earth beats light.
    expect(f.hit(u, 'light')).toBeCloseTo(plain, 0);
    const g = ready('seraph');
    const w = g.foe(0, -6);
    const was = g.hit(w, 'light');
    w.element = 'earth';
    expect(g.hit(w, 'light')).toBeLessThan(was * 0.8);
  });

  it('wizard and lorekeeper: a spell for nothing, and a spell straight back, now and then', () => {
    const count = (id: OutfitId, got: (f: Field) => boolean) => {
      const f = ready(id);
      f.foe(0, -8);
      let n = 0;
      for (let i = 0; i < 240; i++) {
        f.p.mana = f.stats.maxMana * 0.5;
        f.p.spellCd[0] = 0;
        f.input.spells[0] = true;
        const had = f.p.mana;
        f.run(DT);
        f.input.spells[0] = false;
        expect(f.p.casts).toBeGreaterThan(0);
        if (got(f) && (id !== 'wizard' || f.p.mana > had - 1)) n++;
      }
      return n / 240;
    };
    const free = count('wizard', () => true);
    expect(free).toBeGreaterThan(0.06);
    expect(free).toBeLessThan(0.2);
    const back = count('lorekeeper', (f) => f.p.spellCd[0] === 0);
    expect(back).toBeGreaterThan(0.09);
    expect(back).toBeLessThan(0.26);
  });
  it('pixie, starhorn and lich: what a spell costs', () => {
    const f = ready('pixie');
    const full = spellCost(f.sim, 'firebolt', f.stats);
    Object.assign(f.p, { onGround: false, y: f.p.y + 3 });
    expect(spellCost(f.sim, 'firebolt', f.stats)).toBeCloseTo(full / 2);

    const s = ready('starhorn');
    s.foe(0, -8);
    for (let i = 0; i < 3; i++) {
      expect(spellCost(s.sim, 'firebolt', s.stats)).toBeGreaterThan(0);
      s.p.spellCd[0] = 0;
      s.input.spells[0] = true;
      s.run(DT);
    }
    expect(spellCost(s.sim, 'firebolt', s.stats)).toBe(0);

    const l = ready('lich');
    l.foe(0, -8);
    l.p.mana = 0;
    expect(canPay(l.sim, 'firebolt', l.stats)).toBe(true);
    l.input.spells[0] = true;
    l.run(DT);
    expect(l.p.hp).toBeLessThan(l.stats.maxHp);
    l.p.mana = 0;
    l.p.hp = l.stats.maxHp * 0.1;
    expect(canPay(l.sim, 'firebolt', l.stats)).toBe(false);
    f.p.mana = 0;
    expect(canPay(f.sim, 'firebolt', f.stats)).toBe(false);
  });
  it('a great one begun in the air with nobody left to have it: you get back what you paid, and no more', () => {
    for (const id of ['pixie', 'lich'] as const) {
      const f = ready(id);
      const u = f.foe(0, -8);
      const spells = { ...f.loadout, spells: ['tidewyrm', null, null] } as Loadout;
      const go = () => step(f.sim, f.input, f.stats, spells, DT);
      Object.assign(f.p, { onGround: false, y: f.p.y + 9, vy: 0, mana: id === 'lich' ? 0 : f.stats.maxMana * 0.6 });
      const [mana, hp] = [f.p.mana, f.p.hp];
      f.input.spells[0] = true;
      go();
      expect(f.sim.due).toBeTruthy();
      if (id === 'lich') expect(f.p.hp).toBeLessThan(hp * 0.95);
      else expect(f.p.mana).toBeLessThan(mana - 5);
      f.sim.units = f.sim.units.filter((o) => o !== u);
      for (let i = 0; i < 300 && f.sim.due; i++) go();
      expect(f.sim.cut).toBeFalsy();
      expect(Math.abs(f.p.mana - mana)).toBeLessThan(3);
      expect(Math.abs(f.p.hp - hp)).toBeLessThan(hp * 0.02);
    }
  });
  /** What one firebolt does. */
  const bolt = (f: Field) => {
    const u = f.foe(0, -8);
    u.hp -= 1;
    u.stun = 9; // (or he's out of the way of it)
    const had = u.hp;
    f.p.spellCd[0] = 0;
    f.input.spells[0] = true;
    f.run(2);
    return had - u.hp;
  };
  it('tidecaller, whitebishop and starhorn: what a spell’s worth', () => {
    const low = ready('tidecaller');
    low.p.mana = 40;
    expect(bolt(ready('tidecaller')) / bolt(low)).toBeGreaterThan(1.15);
    const clean = ready('whitebishop');
    clean.run(5.2);
    expect(bolt(clean) / bolt(ready('whitebishop'))).toBeCloseTo(1.25, 1);
    const wish = ready('starhorn');
    wish.p.knack!.n = 3;
    expect(bolt(wish) / bolt(ready('starhorn'))).toBeCloseTo(1.4, 1);
  });
  it('stormwitch: another one for somebody else', () => {
    const f = ready('stormwitch');
    const near = f.foe(4, 3); // (behind you: the firebolt's for the one in front)
    bolt(f);
    expect(near.hp).toBeLessThan(near.maxHp);
  });
  it('morningstar: hurries the others along', () => {
    const f = ready('morningstar', { spells: ['firebolt', 'fireball'] });
    f.foe(0, -8);
    f.p.spellCd[1] = 5;
    f.input.spells[0] = true;
    f.run(DT);
    expect(f.p.spellCd[1]).toBeLessThan(4.05);
    expect(f.p.spellCd[0]).toBeGreaterThan(0);
  });

  /** What a wand's bolt is loosed at. */
  const loosed = (f: Field) => {
    f.p.staffCd = 0;
    f.sim.projectiles = [];
    f.input.cast = true;
    f.run(DT);
    f.input.cast = false;
    return { damage: f.sim.projectiles[0].damage, wait: f.p.staffCd };
  };
  it('knight and galerunner: the blow after', () => {
    const k = ready('knight');
    k.foe(0, -20);
    const plain = loosed(k).damage;
    k.input.spells[0] = true;
    k.run(DT);
    k.input.spells[0] = false;
    k.run(0.5);
    expect(loosed(k).damage / plain).toBeCloseTo(1.5);
    expect(loosed(k).damage / plain).toBeCloseTo(1);

    const g = ready('galerunner');
    const was = loosed(g).damage;
    g.dash();
    g.run(1);
    expect(loosed(g).damage / was).toBeCloseTo(1.5);
    expect(loosed(g).damage / was).toBeCloseTo(1);
  });
  it('toysoldier and moondancer: quicker', () => {
    const t = ready('toysoldier');
    const first = loosed(t).wait;
    for (let i = 0; i < 6; i++) loosed(t);
    expect(first / loosed(t).wait).toBeGreaterThan(1.12);
    t.run(2.2);
    t.run(DT);
    expect(loosed(t).wait).toBeCloseTo(first);

    const m = ready('moondancer');
    const slow = loosed(m).wait;
    m.dash();
    m.run(1.5);
    expect(slow / loosed(m).wait).toBeCloseTo(1.2, 1);
  });
  it('regalia: the special’s sooner', () => {
    const f = ready('regalia');
    expect(f.sim.worn!.surge).toBeCloseTo(f.stats.surge + 0.35);
  });

  it('forgehand, stormskald, thunderguard, starself and firstfire: what comes of a hit', () => {
    const f = ready('forgehand');
    const [a, b] = [f.foe(0, -6), f.foe(2, -6)];
    f.p.knack!.n = 3;
    f.hit(a);
    expect(b.hp).toBeLessThan(b.maxHp);

    const s = ready('stormskald');
    const u = s.foe(0, -6);
    s.hit(u);
    const each = s.hit(u);
    for (let i = 0; i < 5; i++) s.hit(u);
    expect(s.hit(u)).toBeGreaterThan(each * 1.5);

    const t = ready('thunderguard');
    const [c, d] = [t.foe(0, -6), t.foe(3, -6)];
    const did = t.hit(c);
    expect(d.maxHp - d.hp).toBeCloseTo(did * 0.4, 0);

    const e = ready('starself');
    const w = e.foe(0, -6);
    const one = e.hit(w);
    const had = w.hp;
    e.run(0.7);
    expect((had - w.hp) / one).toBeCloseTo(0.2, 2);

    const i = ready('firstfire');
    const x = i.foe(0, -6);
    i.hit(x, 'frost');
    expect(x.burn).toBeGreaterThan(0);
  });

  it('drinks a great blow back up to a tenth of your health, and a small one whole', () => {
    const f = ready('karrow');
    const u = f.foe(0, 4, 1e9);
    const drunk = (amount: number) => {
      const had = u.hp;
      f.p.hp = 1;
      damageUnit(f.sim, u, amount, true, 'arcane');
      return [(f.p.hp - 1) / f.stats.maxHp, ((had - u.hp) * f.stats.leech!) / f.stats.maxHp];
    };
    const [some, due] = drunk(f.stats.maxHp * 0.5);
    expect(some).toBeGreaterThan(0.02);
    expect(some).toBeCloseTo(due, 3);
    expect(drunk(f.stats.maxHp * 50)[0]).toBeCloseTo(LEECH_MOST, 3);
  });

  it('druid, vampire, paleking and gravecrown: what comes of beating somebody', () => {
    const d = ready('druid');
    for (let i = 0; i < 12; i++) d.fell(d.foe(20, 5 + i, 10));
    expect(d.sim.pickups.filter((k) => k.kind === 'health').length).toBeGreaterThan(3);

    const v = ready('vampire');
    v.p.hp = v.stats.maxHp * 0.3;
    for (let i = 0; i < 8; i++) v.fell(v.foe(5, 5 + i, 10));
    // (No more than so much at a time.)
    expect(v.p.hp / v.stats.maxHp).toBeGreaterThan(0.49);
    expect(v.p.hp / v.stats.maxHp).toBeLessThan(0.62);

    const k = ready('paleking');
    for (let i = 0; i < 9; i++) k.fell(k.foe(5, 5 + i, 10));
    expect(k.p.shield / k.stats.maxHp).toBeCloseTo(0.25);

    const g = ready('gravecrown');
    for (let i = 0; i < 4; i++) g.fell(g.foe(5, 5 + i, 10));
    const up = g.sim.units.filter((u) => u.team === 0 && u.sworn);
    expect(up.length).toBe(1);
    g.run(15.5);
    expect(g.sim.units.includes(up[0])).toBe(false);
  });
  it('karrow: what’s over’s a shield', () => {
    const f = ready('karrow');
    f.hit(f.foe(0, -6));
    expect(f.p.shield).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) damageUnit(f.sim, f.sim.units[1], 1e5, true, 'arcane');
    expect(f.p.shield / f.stats.maxHp).toBeLessThanOrEqual(0.301);
  });

  it('paladin, thicket, warchief and stitched: what you’re spared', () => {
    const p = ready('paladin');
    const a = p.foe(0, -1.6);
    a.harm = p.stats.maxHp * 0.3;
    const whole = p.p.hp;
    for (let i = 0; i < 300 && !p.p.knack!.wait; i++) {
      Object.assign(a, { target: 'player', retarget: 9, ...(a.timer > 5 && { state: 'move', timer: 0 }) });
      p.p.safe = 0;
      p.run(DT);
    }
    expect(p.p.knack!.wait).toBeGreaterThan(5);
    expect(p.p.hp).toBe(whole);

    // (The same soldier, the same blow.)
    const took = (id: OutfitId, still: boolean, more = 0) => {
      const f = ready(id);
      const u = f.foe(0, -1.6);
      for (let i = 0; i < more; i++) f.foe(4 * Math.sin(i), 4 * Math.cos(i));
      if (still) f.run(1);
      return struck(f, u);
    };
    expect(took('thicket', true) / took('thicket', false)).toBeCloseTo(0.7, 1);
    expect(took('warchief', true, 7) / took('warchief', true)).toBeLessThan(0.85);

    const s = ready('stitched');
    const c = s.foe(0, -1.6);
    s.p.hp = 1;
    s.p.safe = 0;
    c.harm = s.stats.maxHp * 9;
    for (let i = 0; i < 200 && s.p.hp <= 1; i++) {
      Object.assign(c, { target: 'player', retarget: 9, ...(c.timer > 5 && { state: 'move', timer: 0 }) });
      s.p.safe = 0;
      s.p.hp = Math.min(s.p.hp, 1);
      s.run(DT);
      if (s.p.knack!.used) break;
    }
    expect(s.p.knack!.used).toBe(true);
    expect(s.p.down).toBe(0);
    expect(s.p.hp / s.stats.maxHp).toBeCloseTo(0.3, 1);
  });

  it('witch, bearlord and cleric: getting better', () => {
    const w = ready('witch');
    const a = w.foe(0, -1.6);
    w.p.hp = w.stats.maxHp * 0.29;
    const had = w.p.hp;
    for (let i = 0; i < 300 && !w.p.knack!.used; i++) {
      Object.assign(a, { target: 'player', retarget: 9, ...(a.timer > 5 && { state: 'move', timer: 0 }) });
      w.p.safe = 0;
      w.run(DT);
    }
    expect(w.p.knack!.used).toBe(true);
    expect(w.p.hp).toBeGreaterThan(had);

    const b = ready('bearlord');
    b.p.hp = b.stats.maxHp * 0.3;
    b.run(6);
    expect(b.p.hp / b.stats.maxHp).toBeCloseTo(0.6, 1);

    const c = ready('cleric');
    c.p.hp = c.stats.maxHp * 0.5;
    const m = c.mate(3, 0);
    m.hp = 10;
    c.p.knack!.wait = 0;
    c.run(DT);
    expect(c.p.hp / c.stats.maxHp).toBeCloseTo(0.54, 2);
    expect(m.hp).toBeGreaterThan(20);
  });
  it('seraph: on the wing', () => {
    const f = ready('seraph');
    f.p.hp = f.stats.maxHp * 0.5;
    Object.assign(f.p, { onGround: false, y: f.p.y + 6, vy: 0 });
    f.input.jumpHeld = true;
    f.input.jump = true;
    f.run(1.5);
    expect(f.p.wings?.open).toBe(true);
    expect(f.p.hp / f.stats.maxHp).toBeGreaterThan(0.51);
  });

  it('wayfarer, corsair and magpie: what’s lying about', () => {
    const drop = (f: Field, kind: 'gold' | 'mana' | 'health', x: number) => f.sim.pickups.push({ id: 1e6 + x, kind, x, y: 0, z: 0, amount: 100, life: 20 });
    const share = (id: OutfitId) => {
      const f = ready(id);
      f.p.hp = f.stats.maxHp * 0.2;
      drop(f, 'health', 0);
      f.run(DT);
      return f.p.hp / f.stats.maxHp - 0.2;
    };
    expect(share('wayfarer') / share('duelist')).toBeCloseTo(1.5, 1);
    const c = ready('corsair');
    drop(c, 'gold', 0);
    c.run(DT);
    expect(c.sim.battle!.loot).toBe(150);
    const m = ready('magpie');
    m.p.spellCd[0] = 5;
    drop(m, 'gold', 10);
    m.run(1);
    expect(m.sim.pickups.length).toBe(0);
    expect(m.p.spellCd[0]).toBeLessThan(3.1);
  });

  it('ninja, sandblade, hartknight and frostwolf: a dash', () => {
    const n = ready('ninja');
    const a = n.foe(0, -6);
    a.target = 'player';
    n.dash();
    n.run(DT);
    expect(a.target).not.toBe('player');
    expect(n.p.unseen).toBeGreaterThan(1);
    const s = ready('sandblade');
    const b = s.foe(0, 3);
    s.dash();
    s.run(DT);
    expect(b.stun).toBeGreaterThan(0.8);
    for (const id of ['hartknight', 'frostwolf'] as const) {
      const f = ready(id);
      const u = f.foe(0.8, -3);
      f.dash();
      f.run(0.5);
      expect(u.hp).toBeLessThan(u.maxHp);
      expect(u.stun).toBeGreaterThan(0);
      if (id === 'frostwolf') expect(u.frozen).toBeGreaterThan(0);
    }
  });
  it('blackiron: coming down', () => {
    const f = ready('blackiron');
    const u = f.foe(2.5, 0);
    f.input.jump = true;
    f.run(1.5);
    expect(u.hp).toBeLessThan(u.maxHp);
  });

  it('roseknight, thornling and snowchief: whoever hits you', () => {
    const r = ready('roseknight');
    const a = r.foe(0, -1.6);
    struck(r, a);
    expect(a.stun).toBeGreaterThan(1);
    for (const id of ['thornling', 'snowchief'] as const) {
      const f = ready(id);
      const [u, o] = [f.foe(0, -1.6), f.foe(3, 0)];
      u.harm = f.stats.maxHp * 0.5;
      for (let i = 0; i < (id === 'thornling' ? 3 : 1); i++) {
        f.p.hp = f.stats.maxHp;
        struck(f, u);
      }
      if (id === 'thornling') expect(o.hp).toBeLessThan(o.maxHp);
      else expect(o.frozen).toBeGreaterThan(0.5);
    }
  });
  it('cinderhelm, coldwarden and kingsfear: only standing there', () => {
    const c = ready('cinderhelm');
    const a = c.foe(2, 0);
    c.run(1);
    expect(a.hp).toBeLessThan(a.maxHp);
    const w = ready('coldwarden');
    const b = w.foe(5, 0);
    w.run(0.5);
    expect(b.slow).toBeGreaterThan(0);
    const k = ready('kingsfear');
    const d = k.foe(5, 0);
    k.run(0.2);
    expect(d.daunt).toBeGreaterThan(1);
  });
});
