/* Every body there is in the game, and everything each of them does: what `measure-figures.mjs` goes through. A body's driven here
   as the scene drives it (hurried along, turned, struck, knocked down), so that what's measured is what's played, with everything
   that's laid over the clips on the way. `W`: the world's own modules (characters.ts, cuts.ts and so on), however they were got. */

/** A constant out of a source that can't be brought in here whole (scene.ts has the whole of the app behind it). */
export function constant(source, name, scope = {}) {
  const at = source.search(new RegExp(`^(export )?const ${name}\\b`, 'm'));
  if (at < 0) return undefined;
  const from = source.indexOf(' = ', at) + 3;
  let depth = 0;
  let i = from;
  for (; i < source.length; i++) {
    const c = source[i];
    if (c === "'" || c === '"' || c === '`') {
      const close = c;
      for (i++; source[i] !== close; i++) if (source[i] === '\\') i++;
    } else if (c === '/' && source[i + 1] === '/') i = source.indexOf('\n', i);
    else if (c === '/' && source[i + 1] === '*') i = source.indexOf('*/', i) + 1;
    else if ('{[('.includes(c)) depth++;
    else if ('}])'.includes(c)) depth--;
    else if (c === ';' && !depth) break;
  }
  const text = source
    .slice(from, i)
    .replace(/ as const\b/g, '')
    .replace(/ as \[string, string\]/g, '')
    .replace(/ satisfies [^;]*$/, '');
  return new Function(...Object.keys(scope), `return (${text});`)(...Object.values(scope));
}

/** Which weapon a kind of it's looked at with. */
export const WEAPONS = { staff: 'archstaff', wand: 'wand', sword: 'manasword', kingsword: 'ninecrown', spear: 'skypiercer', scythe: 'longshadow', hammer: 'worldbreaker', axe: 'winterkeep', flail: 'holdfast', ring: 'commonwood', bow: 'dawnbow', gauntlets: 'titanfists', daggers: 'twinfangs', fans: 'galefans', chains: 'spiritchains', talismans: 'sealtags', cannon: 'aethercannon', drum: 'wardrum', mirror: 'dawnmirror', strings: 'heartstrings', none: undefined };
const kindOf = (weapon) => (weapon === 'wand' ? 'staff' : weapon === 'kingsword' ? 'sword' : weapon);

/** Everybody with a model and a part of their own, wherever they're written down. */
export function hunted(...modules) {
  const out = [];
  const seen = new Set();
  const look = (o) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (o.name && o.model && o.as) out.push(o);
    for (const v of Object.values(o)) look(v);
  };
  modules.forEach((m) => look({ ...m }));
  return out;
}

/** Name: [kind of character, what it's asked for as, what it's called for by]. */
export function bodiesOf(W, scene) {
  const { STAFFS, SKIN_TONES } = W;
  const armed = (weapon) => ({ weapon: kindOf(weapon), staff: WEAPONS[weapon], blade: STAFFS[WEAPONS[weapon]]?.color ?? '#c9a8ff', trim: STAFFS[WEAPONS[weapon]]?.trim ?? '#e0b13c', tip: '#c9a8ff' });
  const out = {};
  const robe = { dye: '#c9ccd2', capeDye: '#c9ccd2', skin: '#7a4a2c', hat: false, cape: false, form: 'wizard' };
  out.hero = ['mage', { ...robe, ...armed('wand') }];
  for (const [form, outfit] of Object.entries(constant(scene, 'OUTFIT_MODEL'))) out[`form.${form}`] = ['mage', { dye: '#5b6fd8', capeDye: '#8c1f3c', form, outfit, ...armed('wand'), wings: W.WINGS_OF[form] }];
  for (const weapon of Object.keys(WEAPONS)) out[`arms.${weapon}`] = ['mage', { ...robe, cape: true, ...armed(weapon) }];
  // (And as broad as they come, with what takes two hands: his arms don't go round the front of him.)
  out['broad.spear'] = ['mage', { ...out['form.karrow'][1], ...armed('spear') }];
  // (Everybody there is a part for: each look in scene.ts, in the order they lean on one another.)
  const scope = { STAFFS, SKIN_TONES };
  for (const n of ['ROOK_LOOK', 'ARBITER_LOOK', 'KING_LOOK', 'LORNE_LOOK', 'RIME_LOOK', 'FRIEND_LOOK', 'FADED_LOOK', 'HUSK_LOOK', 'BLANK_LOOK', 'COUNCIL', 'PEOPLE', 'TUCK_LOOK', 'REED_LOOK', 'FRIENDS', 'KID_LOOK', 'KIDS', 'VENN_LOOK']) {
    const look = (scope[n] = constant(scene, n, scope));
    const called = n.replace('_LOOK', '').toLowerCase();
    if (!look) throw new Error(`nobody called ${n} in scene.ts`);
    if (n.endsWith('_LOOK')) {
      if (n !== 'KID_LOOK') out[`folk.${called}`] = ['mage', look];
    } else for (const [k, one] of Object.entries(look)) out[`folk.${called.toLowerCase()}.${k}`] = ['mage', n === 'PEOPLE' ? { dye: '#5b6fd8', tip: '#ffe27a', seed: 0.37, ...one } : n === 'KIDS' ? { ...one, scale: 0.62 } : one];
  }
  // Soldiers, and the dead; each nation's own.
  for (const kind of ['knight', 'archer', 'champion', 'minion', 'boneMage', 'warlord', 'warMage']) {
    out[`foe.${kind}`] = [kind, { dye: '#c8472f' }];
    for (const roster of Object.values(W.ROSTERS)) if (roster[kind]) out[`foe.${kind}.${roster[kind]}`] ??= [kind, { dye: '#c8472f', outfit: roster[kind] }];
  }
  out['foe.sworn'] = ['knight', { dye: '#f2c14e', outfit: 'paladin' }];
  // Whoever's hunted, and whoever's up the tower.
  for (const f of W.HUNTED) out[`boss.${f.name.replace(/[^A-Za-z]+/g, '')}`] ??= [f.as, { dye: f.dye, staff: f.holds, floats: f.floats, scale: f.scale, seed: 0.618, outfit: f.model }];
  return out;
}

/** How fast the hero runs (see `speed` in sim.ts). */
export const RUN = 8.75;

/** How fast anybody ever goes in the game, of the hero's own pace (the foes' from the lists in content.ts; people about the place
    never do more than hurry). */
export function paceOf(name, kind) {
  if (name.startsWith('folk.kid')) return 0.24;
  if (name.startsWith('folk.')) return 0.4;
  return { knight: 5, archer: 4.6, champion: 3.8, minion: 5.6, boneMage: 4, warlord: 3.6, warMage: 4.2 }[kind] / RUN || 1;
}

/** One body, driven as the scene drives it. */
export class Driven {
  x = 0;
  z = 0;
  y = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  yaw = 0;
  shown = 0;
  faced = 0;
  ground = true;
  air = false;
  dash = null;
  fell = 0;
  way = 'back';
  stance = null;
  t = 0;
  /** `pace`: how fast he goes, against the hero (see `paceOf`). */
  constructor(W, ch, foe = false, pace = 1) {
    this.W = W;
    this.ch = ch;
    this.foe = foe;
    this.pace = pace;
    this.root = new W.THREE.Group();
    this.root.add(ch.root);
  }
  /** `go`: the way he's sent (radians), and how fast; `lock`: the way he's to face meanwhile; `jump`; `stance`: what a script has him in. */
  step(i, dt) {
    const { ch, W } = this;
    this.t += dt;
    if (i.go !== undefined) {
      const v = (i.speed ?? RUN) * ((i.speed ?? RUN) > 2 ? this.pace : Math.max(0.7, this.pace));
      const k = this.dash ? 0 : 1 - Math.exp(-16 * dt);
      this.vx += (Math.sin(i.go) * v - this.vx) * k;
      this.vz += (Math.cos(i.go) * v - this.vz) * k;
      if (i.lock === undefined) this.yaw = i.go;
    } else if (!this.dash) {
      const k = 1 - Math.exp(-(this.ground ? 20 : 2.5) * dt);
      this.vx -= this.vx * k;
      this.vz -= this.vz * k;
      if (Math.hypot(this.vx, this.vz) < 0.15) this.vx = this.vz = 0;
    }
    if (i.lock !== undefined) this.yaw = i.lock;
    if (i.jump && this.ground) {
      this.vy = 9;
      this.ground = false;
    }
    if (!this.ground) {
      this.vy -= 24 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = this.vy = 0;
        this.ground = true;
      }
    }
    if (this.dash && (this.dash.t += dt) > 0.24) this.dash = null;
    const d = this.dash;
    this.x += (d ? d.x * 27 : this.vx) * dt;
    this.z += (d ? d.z * 27 : this.vz) * dt;
    this.shown += Math.atan2(Math.sin(this.yaw - this.shown), Math.cos(this.yaw - this.shown)) * (1 - Math.exp(-20 * dt));
    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.set(0, this.shown + (ch.round ?? 0), 0, 'XYZ');
    if (this.ground && this.air) ch.jolt(0.7);
    this.air = !this.ground;
    const v = Math.hypot(this.vx, this.vz);
    let dir;
    if (i.lock !== undefined && v > 1) {
      const fwd = (this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw)) / v;
      const left = (this.vx * Math.cos(this.yaw) - this.vz * Math.sin(this.yaw)) / v;
      if (fwd < -0.75) dir = 'back';
      else if (Math.abs(left) > 0.7) dir = left > 0 ? 'left' : 'right';
    }
    this.stance = i.stance ?? null;
    if (this.fell > 0) {
      this.fell += dt;
      // (Nobody gets up off his face: that's how the dead fall.)
      const up = this.way === 'back' ? this.fell - 1.6 : 0;
      const f = up > 0 ? W.rising(Math.min(1, up / 0.62)) : W.falling(this.way, this.fell);
      this.root.rotation.set(f.tilt, this.shown + f.turn, 0, 'YXZ');
      // (As big as he is: see `layDown` in scene.ts.)
      const big = ch.root.scale.y;
      this.root.position.x += Math.sin(this.shown) * f.along * big;
      this.root.position.z += Math.cos(this.shown) * f.along * big;
      this.root.position.y += f.up * big;
      ch.raised = f.up * big;
      this.stance = f.stance;
      if (up > 0.62) {
        this.fell = 0;
        this.stance = null;
        ch.release();
      }
    }
    if (this.fell === 0) ch.locomote(v, !this.ground, { dir, idle: i.idle });
    ch.stance = this.stance;
    ch.dash = d ? W.lunging(d.x * Math.sin(this.shown) + d.z * Math.cos(this.shown), d.x * Math.cos(this.shown) - d.z * Math.sin(this.shown), d.t / 0.24) : null;
    if (this.fell > 0 || i.stance) ch.motion = null;
    else {
      const m = (ch.motion ??= { ahead: 0, left: 0, up: 0, ground: true, turning: 0 });
      const [s, c] = [Math.sin(this.shown), Math.cos(this.shown)];
      [m.ahead, m.left, m.up, m.ground] = [this.vx * s + this.vz * c, this.vx * c - this.vz * s, this.vy, this.ground];
      m.turning = Math.atan2(Math.sin(this.shown - this.faced), Math.cos(this.shown - this.faced)) / dt;
    }
    this.faced = this.shown;
    ch.ease = this.fell === 0 && !i.stance;
    if (this.doing) ch.aside = this.doing.update(dt);
    ch.update(dt);
    this.root.updateMatrixWorld(true);
  }
  dashTo(a) {
    this.dash = { x: Math.sin(a), z: Math.cos(a), t: 0 };
    this.ch.stride();
  }
  fall(way) {
    this.fell = 1e-6;
    this.way = way;
    this.ch.whole('Idle', 1, true);
    this.ch.jolt(-1.6);
  }
  /** Something to do with himself, stood about. */
  does(id) {
    (this.doing ??= new this.W.Doing()).start(id);
  }
  /** A blow or a spell, as the scene has him make it. */
  cast(as) {
    const { CUTS, CAST } = this.W;
    const { ch } = this;
    const c = CAST[as] ?? CAST[as.replace(/\d$/, '')] ?? CAST.staff;
    const cut = CUTS[as];
    if (cut) {
      if (cut.over && c.hold !== undefined) ch.wind(c.clip, c.time, c.hold);
      else if (cut.over) ch.gesture(c.clip, c.time, { from: c.from, then: c.then });
      ch.cut(as, undefined, 1);
    } else if (c.hold !== undefined) ch.wind(c.clip, c.time, c.hold);
    else if (c.whole) ch.whole(c.clip, c.time, false, c.from);
    else ch.gesture(c.clip, c.time, { from: c.from, then: c.then });
  }
}

/** One thing somebody does. `line`: what he's told, each till so many seconds in; `on`: what's done to him, and when; `way`: how it's
    to be judged (`stands`: on his feet and at his ease by the end; `goes`; `fights`; `lies`: off his feet altogether). */
const go = (line, more = {}) => ({ line, way: 'goes', ...more });
export function deedsOf(W, clips, weapon) {
  const at = (t, f) => [t, f];
  const out = {
    stand: go([[3, {}]], { way: 'stands' }),
    'stand.empty': go([[2, {}]], { way: 'stands', on: [at(0, (d) => (d.ch.empty = true))] }),
    walk: go([[2.6, { go: 0, speed: 1.4 }]]),
    jog: go([[2.2, { go: 0, speed: 4 }]]),
    run: go([[2.2, { go: 0, speed: RUN }]]),
    sprint: go([[1.8, { go: 0, speed: 10.5 }]]),
    'walk.stop': go([[1.35, { go: 0, speed: 1.6 }], [3.2, {}]], { way: 'stands' }),
    'run.stop': go([[1.3, { go: 0, speed: RUN }], [3.6, {}]], { way: 'stands' }),
    'run.stop.empty': go([[1.42, { go: 0, speed: RUN }], [3.6, {}]], { way: 'stands', on: [at(0, (d) => (d.ch.empty = true))] }),
    start: go([[0.6, {}], [0.9, { go: 0, speed: 2 }], [1.4, { go: 0, speed: RUN }]]),
    'turn.spot': go([[0.5, {}], [1.2, { lock: 1.6 }], [2, { lock: 3.1 }], [3, { lock: 1.2 }]], { way: 'stands' }),
    'turn.about': go([[1, { go: 0, speed: RUN }], [2, { go: 3.1, speed: RUN }]]),
    taps: go([[0.3, {}], [0.42, { go: 0, speed: RUN }], [1.2, {}], [1.5, { go: 0, speed: RUN }], [2.2, {}], [2.85, { go: 1.57, speed: RUN }], [3.4, { go: -1.4, speed: RUN }], [5, {}]], { way: 'stands' }),
    circle: go(Array.from({ length: 24 }, (_, k) => [(k + 1) / 12, { go: k * 0.26, speed: 6 }])),
    left: go([[1.4, { go: 1.57, speed: 5, lock: 0 }]]),
    right: go([[1.4, { go: -1.57, speed: 5, lock: 0 }]]),
    back: go([[1.4, { go: 3.14, speed: 4, lock: 0 }]]),
    'left.slow': go([[1.6, { go: 1.57, speed: 2, lock: 0 }], [2.8, { lock: 0 }]], { way: 'stands' }),
    'back.slow': go([[1.6, { go: 3.14, speed: 2, lock: 0 }], [2.8, { lock: 0 }]], { way: 'stands' }),
    'left.fast': go([[1.4, { go: 1.57, speed: RUN, lock: 0 }], [2.8, { lock: 0 }]], { way: 'stands' }),
    'right.fast': go([[1.4, { go: -1.57, speed: RUN, lock: 0 }], [2.8, { lock: 0 }]], { way: 'stands' }),
    'back.fast': go([[1.4, { go: 3.14, speed: RUN, lock: 0 }], [2.8, { lock: 0 }]], { way: 'stands' }),
    jump: go([[0.3, {}], [0.34, { jump: true }], [2.2, {}]], { way: 'stands' }),
    leap: go([[0.8, { go: 0, speed: RUN }], [0.84, { go: 0, speed: RUN, jump: true }], [2.2, { go: 0, speed: RUN }]]),
    'dash.ahead': go([[1.4, {}]], { on: [at(0.3, (d) => d.dashTo(0))] }),
    'dash.aside': go([[1.4, { lock: 0 }]], { on: [at(0.3, (d) => d.dashTo(1.57))] }),
    'dash.back': go([[1.4, { lock: 0 }]], { on: [at(0.3, (d) => d.dashTo(3.14))] }),
    guard: go([[1.6, { lock: 0, idle: 'Unarmed_Idle' }]], { way: 'fights' }),
    blocks: go([[1.6, {}]], { way: 'fights', on: [at(0.3, (d) => d.ch.gesture('Block', 0.3))] }),
    blocking: go([[1.8, {}]], { way: 'fights', on: [at(0.2, (d) => d.ch.whole('Blocking', 1, true)), at(0.9, (d) => d.ch.whole('Block_Hit', 0.4, true)), at(1.3, (d) => d.ch.release())] }),
  };
  for (const w of ['ahead', 'behind', 'left', 'right']) out[`hurt.${w}`] = go([[1.1, {}]], { way: 'fights', on: [at(0.2, (d) => d.ch.cut(`hurt.${w}`))] });
  for (const w of ['back', 'crumple', 'spun']) out[`falls.${w}`] = go([[w === 'back' ? 3 : 1.4, {}]], { way: 'lies', on: [at(0.2, (d) => d.fall(w))] });
  for (const id of Object.keys(W.DEEDS ?? {})) {
    const o = W.blank();
    // (One that goes round and round, till somebody calls them off: once round it, and a bit.)
    const round = W.DEEDS[id].round;
    out[`deed.${id}`] = go([[round ? round[1] + 0.5 : W.lasts(id), (t) => ({ stance: W.setAt(id, t, o) })]], { way: 'fights' });
  }
  // ...and what anybody does with himself, over however he's stood.
  if (W.Doing) for (const id of ['tryOn', 'gaze', 'roll', 'brow', 'scuff', 'stretch', 'nods', 'shrug']) out[`idles.${id}`] = go([[W.lasts(id) + 1.4, {}]], { way: 'fights', on: [at(0.5, (d) => d.does(id))] });
  // Every blow of whatever's in his hands, and every spell.
  const kind = kindOf(weapon);
  const blows = Object.keys(W.CUTS).filter((n) => (kind && (n.replace(/\d$/, '') === kind || n.endsWith(`.${kind}`))) || n.startsWith('foe.'));
  for (const n of blows) out[`cut.${n}`] = go([[1.7, {}]], { way: 'fights', on: [at(0.25, (d) => d.cast(n))] });
  if (kind === 'staff' || kind === 'none')
    for (const n of Object.keys(W.CUTS).filter((k) => W.SPELLS[k])) out[`spell.${n}`] = go([[2.2, {}]], { way: 'fights', on: [at(0.25, (d) => d.cast(n))] });
  // ...and one straight after another, as fast as it goes, for as long as the button's held: stood, and on the run.
  if (kind && kind !== 'none' && W.CHAINS) {
    const rate = W.STAFFS[WEAPONS[weapon]]?.rate ?? 0.45;
    const rates = kind === 'staff' || !W.CHAINS[kind] ? [1, 1, 1] : W.CHAINS[kind].map((s) => s.rate);
    const on = [];
    for (let i = 0, t = 0.3; t < 4; t += rate * rates[i % rates.length], i++) on.push(at(t, (d) => d.cast(`${kind}${i % rates.length}`)));
    out.again = go([[5.2, { lock: 0 }]], { way: 'fights', on });
    out['again.run'] = go([[4.2, { go: 0, speed: RUN }], [5.4, {}]], { way: 'fights', on });
  }
  // And every clip there is, as it's played whole.
  for (const n of clips) out[`clip.${n}`] = go([[2, {}]], { way: /^(Lie|Death|Sit)/.test(n) ? 'lies' : 'fights', on: [at(0.15, (d) => d.ch.whole(n, Math.min(1.5, Math.max(0.5, W.lengthOf(n))), /^(Lie|Death|Sit)/.test(n)))] });
  return out;
}
/** What he's told at `t`. */
export const toldAt = (line, t) => {
  const i = (line.find(([u]) => t < u) ?? line[line.length - 1])[1];
  return typeof i === 'function' ? i(t) : i;
};

/** What everybody does, put together by kind: the columns of the matrix. */
export const ACTIONS = {
  stood: /^(stand|idles)/,
  walk: /^walk$/,
  'jog, run': /^(jog|run|sprint|circle)$/,
  'set off': /^start$/,
  stop: /\.stop|^taps/,
  turn: /^turn/,
  'side, back': /^(left|right|back)/,
  'jump, land': /^(jump|leap|clip\.Jump)/,
  dash: /^(dash|clip\.Dodge)/,
  block: /^(guard|block|clip\.(Block|Unarmed|1H_Melee_Idle|2H_Melee_Idle|.*_Idle))/,
  hurt: /^(hurt|clip\.Hit)/,
  falls: /^(falls|clip\.(Death|Lie))/,
  sit: /^clip\.Sit/,
  deeds: /^deed/,
  blows: /^(cut|again|clip\.(1H|2H|Dualwield|Throw))/,
  spells: /^(spell|clip\.Spell)/,
  'other clips': /^clip/,
};
/** Every body by everything it does, as a page: in each place how many ways of being wrong are over what they may be, of how many it was
    looked over for, and the worst of them (by how many times over). `looked`: what's been looked at by eye besides (`body|action`: what was
    seen). */
export function matrix(results, faults, looked = {}) {
  const kinds = Object.keys(ACTIONS);
  const kindOfDeed = (d) => kinds.find((k) => ACTIONS[k].test(d));
  const rows = [];
  const tally = {};
  for (const [body, deeds] of Object.entries(results)) {
    const cells = Object.fromEntries(kinds.map((k) => [k, { n: 0, over: new Map() }]));
    for (const [d, seen] of Object.entries(deeds)) {
      const c = cells[kindOfDeed(d)];
      if (!c) continue;
      c.n++;
      for (const [f, [x]] of Object.entries(seen)) {
        if (!faults[f] || x <= faults[f].most) continue;
        const by = x / faults[f].most;
        if (by > (c.over.get(f) ?? 0)) c.over.set(f, by);
      }
    }
    const say = kinds.map((k) => {
      const { n, over } = cells[k];
      const eye = looked[`${body}|${k}`] ?? looked[`*|${k}`] ? ' L' : '';
      if (!n) return '-';
      for (const f of over.keys()) ((tally[f] ??= {})[k] ??= []).push(body);
      const worst = [...over].sort((a, b) => b[1] - a[1]).slice(0, 2);
      return (worst.length ? worst.map(([f, by]) => `${f} ${by.toFixed(1)}x`).join(', ') + (over.size > 2 ? ` +${over.size - 2}` : '') : 'ok') + eye;
    });
    rows.push([body, ...say]);
  }
  const line = (c) => `| ${c.join(' | ')} |`;
  const most = Object.entries(tally).map(([f, by]) => [f, Object.entries(by).map(([k, b]) => `${k} ${b.length}`).join(', '), faults[f].says]);
  return [
    `Every body (${rows.length}) by everything it does. In each place: "ok", or the worst of what's over its limit and by how many times;`,
    '"+n": so many more; "L": looked at too; "-": it never does.',
    '',
    line(['', ...kinds]),
    line(['---', ...kinds.map(() => '---')]),
    ...rows.map(line),
    '',
    'How many bodies are over, by fault:',
    '',
    line(['fault', 'where', 'what it is']),
    line(['---', '---', '---']),
    ...most.map(line),
    '',
  ].join('\n');
}
