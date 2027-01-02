// The sea has gone out, as far as anybody can see. He and the boy walk over its floor, among everything it has kept. Somebody holds it back, and waits for him there (crown.ts). Then it comes back.
// What lies there belonged to those he has fought. A few of the drowned have been left behind on the dry sand and can't get back by themselves. Whoever he brings back to the water holds it off him later, once.
// What it looks like is in strand.ts.
import { Crown, SPOT } from './crown';
import { LEVELS } from './hard';
import type { Lad } from './lad';
import { heStands } from './omen';
import type { Plan, Stretch } from './stretch';
import type { Actor, Pad, World } from './world';

/** How long the way is, from where they run, where the boy falls, and where a boat lies. */
export const SHORE = { wide: 8720, from: 3900, trips: 6380, boat: 8140 } as const;
/** What somebody has left there, and how long one sees whose it was. */
export const KEPT: readonly { x: number; of: 'mender' | 'collector' | 'veyra' | 'sevrin' }[] = [{ x: 930, of: 'mender' }, { x: 1440, of: 'collector' }, { x: 1950, of: 'veyra' }, { x: 2576, of: 'sevrin' }];
export const SEEN = 230;
/** A gull has sat down on what is left of the last one. It doesn't wait for whoever comes. */
export const BIRD = 2270;
/** Those the water has left behind: where they lie, and where the pool is they can't reach. */
export const LEFT: readonly { x: number; z: number; pool: number }[] = [{ x: 604, z: 44, pool: 690 }, { x: 1676, z: 26, pool: 1766 }, { x: 2642, z: 50, pool: 2742 }];
/** How near he has to be to take hold of one, how far they go in a tick, and with the boy. */
export const HAUL = { x: 32, z: 24, slow: .62, fast: .95 } as const;
/** Where the boy finds something to do. In the big shell the sea is still there. */
export const SPOTS: readonly { x: number; z: number; y: number; does: 'splash' | 'sit' | 'listen' | 'gapes' | 'sees' }[] = [{ x: 420, z: 42, y: 0, does: 'splash' }, { x: 1186, z: 9, y: 27, does: 'sit' }, { x: 1404, z: 7, y: 0, does: 'listen' }, { x: 1492, z: 14, y: 0, does: 'gapes' }, { x: 2150, z: 40, y: 0, does: 'splash' }, { x: SPOT.stands + 36, z: 38, y: 0, does: 'sees' }];

/** What is in the way of somebody who runs. A chain has to be jumped over, an anchor or a rock stands in a lane, a pool is deep and slow, a mast comes down where its shadow lies. */
export type Thing = { k: 'chain'; x: number } | { k: 'block'; x: number; z: number; pic: 'anchor' | 'hook' | 'stubs' } | { k: 'pool'; x: number; w: number; z0: number; z1: number } | { k: 'mast'; x: number; z: number };
export const WAY: readonly Thing[] = [
  { k: 'chain', x: 4280 }, { k: 'pool', x: 4460, w: 170, z0: 32, z1: 76 }, { k: 'block', x: 4750, z: 18, pic: 'anchor' }, { k: 'chain', x: 4890 }, { k: 'pool', x: 5020, w: 180, z0: -2, z1: 40 }, { k: 'block', x: 5245, z: 60, pic: 'stubs' },
  { k: 'mast', x: 5415, z: 26 },
  // through what is left of a ship
  { k: 'chain', x: 5600 }, { k: 'mast', x: 5780, z: 52 }, { k: 'chain', x: 5910 }, { k: 'pool', x: 6030, w: 150, z0: 34, z1: 76 }, { k: 'block', x: 6270, z: 16, pic: 'anchor' },
  { k: 'chain', x: 6400 },
  // hand in hand
  { k: 'chain', x: 6700 }, { k: 'mast', x: 6910, z: 34 }, { k: 'pool', x: 7030, w: 190, z0: -2, z1: 38 }, { k: 'block', x: 7305, z: 58, pic: 'stubs' }, { k: 'chain', x: 7410 }, { k: 'mast', x: 7540, z: 20 }, { k: 'mast', x: 7660, z: 54 }, { k: 'chain', x: 7790 }, { k: 'block', x: 7910, z: 22, pic: 'anchor' },
];
/** How high a chain hangs, and what it costs to run into it. */
export const CHAIN = { high: 13, dmg: 5 } as const;
/** From how far a mast gives, how many ticks it takes, how long and how thick it is, and what it does. */
export const MAST = { near: 178, wait: 54, half: 62, deep: 15, dmg: 14 } as const;
/** What the foam does to somebody it reaches: on each level, and how many times he gets up again. For how long it is spent afterwards. */
export const FOAM = { dmg: [14, 24, 30], most: [3, 1, 1], spent: [150, 120, 108], thrown: 4.9 } as const;
/** How far behind him the sea keeps when he runs well, so that it is always to be seen, and how fast it is: far away, near, and right behind him. On each level. When he stumbles it makes a leap: for so many ticks, so fast. */
export const TIDE = { far: 250, near: [170, 110, 100], fast: 3.9, runs: 2.8, close: [2.3, 2.62, 2.7], hand: 2.56, led: .9, rush: [24, 60, 70], rushes: 3.7 } as const;
/** Whoever begins again on the run hasn't gone empty handed: so many of them are back in the water, on each level. */
export const AGAIN = [3, 1, 1] as const;
/** How long he has to hold the boy's hand until he is on his feet. */
export const HAND = { near: 42, need: 34, lets: 14 } as const;
/** At the boat: how long until the sea is there, how long it is over them, how long it takes to be still, and how high they sit in it. */
export const BOAT = { waits: 112, over: 150, still: 120, deck: 13 } as const;
const CALM = /^(idle|walk|run|land|guard|hold|pick)$/;

export interface Left { x: number; z: number; pool: number; /** Ticks since it is back in the water. */ home: number; held: boolean; t: number }
export interface Fall { x: number; z: number; t: number }

export class Ebb implements Stretch {
  /** A quiet walk, the one who waits there, the run, the boat, the wave over them, and after it. */
  part: 'calm' | 'crown' | 'run' | 'boat' | 'under' | 'after' = 'calm'; t = 0;
  /** Where the foam is, how fast it was just now, for how long it is spent, and how often it has reached him. */
  front = -900; pace = 0; spent = 0; reached = 0; rush = 0;
  /** For how long the gull is gone. */
  bird = 0;
  /** Those who are back in the water, and how many of them have held it off already. For so many ticks they carry him. */
  friends = 0; thanked = 0; carried = 0;
  readonly left: Left[] = LEFT.map(q => ({ ...q, home: 0, held: false, t: 0 }));
  /** Ticks since he has touched what lies there, 0: not yet. */
  readonly seen: number[] = KEPT.map(() => 0);
  masts: Fall[] = []; private next = 0; private jumped = new Set<number>(); trips = 0;
  /** The boy: he has fallen, how far he is pulled up, and he has him by the hand. */
  fallen = -1; pull = 0; led = false; private lets = 0;
  /** What the boy is doing, since when, and the one after it. */
  spot = 0; since = -1;
  /** Whoever holds the sea back, as long as he is there. */
  crown: Crown | null = null;
  /** When the boy last drew his breath in: not every time. */
  private gasped = -999;
  /** He holds on to the boat. */
  grip = 0; slipped = false;
  private hop: { from: number; to: number; t: number } | null = null; private was = 0; private heard = 0;

  constructor(w: World, part: number, intro: boolean) {
    for (const [i, q] of KEPT.entries()) w.yard!.put({ name: 'kept' + i, x: q.x, z: 8, how: 'press', near: 44, pose: 'touch', stays: true, waits: () => this.part !== 'calm', done: v => { this.seen[i] = 1; v.cue('chime', q.x, [1, .84, .94, .75][i], 1.6); v.cue('nglow', q.x, 1.3); } });
    this.was = w.hero.x; if (part < 2) this.crown = new Crown(w, this, part > 0); if (part) this.friends = AGAIN[w.hard]; if (part === 1) this.turns('crown'); else if (part) { this.runs(w); if (part > 2) { this.fallen = 200; this.led = true; this.front = SHORE.trips - 330; } }
    else if (intro) w.play({ len: 150, brief: [[96, 150]], beats: [{ at: 14, act: q => q.lad!.go(170, 30, 'start', 1.12) }, { at: 58, act: q => q.cue('toll', q.cam + 620, .8) }, { at: 104, act: q => q.lad!.does(q, 'point', 1) }], done: q => { q.set(q.hero, 'idle'); q.lad!.free(); q.weary(70); } });
  }
  /** Is there water around his feet? */
  wet(x: number, z: number) { return this.part === 'after' || x < this.front - 20 || this.pool(x, z) || LEFT.some(q => Math.hypot(x - q.pool - 26, (z - q.z) * 2) < 34) || SPOTS.some(q => q.does === 'splash' && Math.hypot(x - q.x, (z - q.z) * 2) < 44); }
  private pool(x: number, z: number) { return this.part !== 'calm' && WAY.some(q => q.k === 'pool' && ((x - q.x - q.w / 2) / (q.w / 2)) ** 2 + ((z - (q.z0 + q.z1) / 2) / ((q.z1 - q.z0) / 2)) ** 2 < 1); }
  /** How much of the sea is there again, out there: nothing, and then all there is. */
  get near() { return this.part === 'calm' ? 0 : this.part === 'crown' ? Math.min(1, this.crown!.stood / 220) : 1; }
  get rival() { return this.crown; }

  /* ---------- what is heard ---------- */
  tune(w: World): readonly [string, number, number] { if (this.part === 'crown') return this.crown!.tune(w); return this.part === 'run' && w.hero.hp > 0 && !(this.fallen >= 0 && !this.led) ? ['chase', 1, 0] : this.part === 'after' && this.t > 60 ? ['shore', 1, 4] : ['', 1, 1]; }
  hum(w: World) {
    if (this.part === 'crown') return this.crown!.hum(w); const gap = Math.max(0, Math.min(1, 1 - (w.hero.x - this.front - 60) / 420)), p = this.part, k = p === 'run' || p === 'boat' ? 1 : 0; return {
      wind: p === 'calm' ? .55 : p === 'after' ? .12 : .25, sea: k ? .5 + gap * .5 : p === 'after' ? .12 : .03, gale: k * (.15 + gap * .6), ruin: k * (.35 + gap * .65), lap: p === 'after' ? .4 : 0, void: p === 'under' ? .7 : 0, heart: p === 'under' ? .8 : this.fallen >= 0 && !this.led && p === 'run' ? .7 : 0,
    };
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero; this.t++; this.treads(w, h); for (let i = 0; i < this.seen.length; i++) if (this.seen[i]) this.seen[i]++; for (const q of this.left) { q.t++; if (q.home) q.home++; }
    if (this.bird) this.bird++; else if (h.x > BIRD - 112) { this.bird = 1; w.cue('kflap', BIRD, 1.5, .4); } if (this.part === 'calm') { if (h.x > SPOT.seen && h.hp > 0 && h.y <= 0) this.stops(w); } else if (this.part === 'crown') this.crown!.fly(w); else if (this.part === 'run') this.chases(w, h); else this.boards(w, h);
    this.masts.forEach(m => { if (++m.t === MAST.wait) this.crashes(w, h, m); }); this.masts = this.masts.filter(m => m.x > w.cam - 260); this.was = h.x;
  }
  /** Every step of his is wet: a little on the sand, and more where water stands. */
  private treads(w: World, h: Actor) { if (w.beats.length < this.heard) this.heard = 0; for (const n = w.beats.length; this.heard < n; this.heard++) { const b = w.beats[this.heard]; if (b.k === 'cue' && (b.name === 'step' || b.name === 'runstep') && Math.abs(b.x - h.x) < 9) { const deep = this.wet(h.x, h.z); w.say({ k: 'cue', name: 'wade', x: b.x, level: deep ? .5 : .16, pitch: deep ? 1.1 : 1.5 }); } } }
  private turns(p: Ebb['part']) { this.part = p; this.t = 0; }

  /* ---------- the quiet part ---------- */
  /** The one he could take hold of. */
  lies(h: Actor) { return this.part === 'calm' ? this.left.find(q => !q.home && Math.abs(q.x - h.x) < HAUL.x && Math.abs(q.z - h.z) < HAUL.z) : undefined; }
  busy() { return this.left.some(q => q.held); }
  /** Backwards, step by step, with both hands. The boy takes the other arm. */
  private hauls(w: World, h: Actor, q: Left) {
    const helps = !!w.lad && Math.abs(w.lad.a.x - q.x) < 44 && w.lad.a.move === 'pull'; if (!q.held) { q.held = true; q.t = 0; w.cue('tmoan', q.x, 1.2); } w.set(h, 'drag'); h.face = -1; h.vx = 0; q.x += helps ? HAUL.fast : HAUL.slow; h.x += (q.x + 24 - h.x) * .2; h.z += (q.z - h.z) * .2; if (q.t % 26 === 0) w.cue('gdrag', q.x, 1.3); if (q.t % 58 === 30) w.cue('step', h.x, .8);
    if (q.x < q.pool) return; q.home = 1; q.held = false; this.friends++; w.set(h, 'idle'); w.cue('wade', q.x); w.cue('plop', q.x, .8); w.cue('tcold', q.x, 1.3); w.say({ k: 'own', what: 'home', x: q.x, z: q.z, y: 0, n: 1 }); if (h.hp < h.max) { h.hp = Math.min(h.max, h.hp + 12 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z }); }
  }
  /** A scythe stands there, and nobody with it. */
  private stops(w: World) { this.turns('crown'); w.wave = Math.max(w.wave, 1); w.locked = true; const h = w.hero; for (const q of this.left) q.held = false; if (h.hp < h.max) { h.hp = h.max; w.say({ k: 'mend', x: h.x, z: h.z }); } w.play(heStands()); }

  /* ---------- the run ---------- */
  /** Nobody holds it back any more. If it is near already, it begins where it is. */
  runs(w: World) {
    const h = w.hero; this.turns('run'); w.wave = Math.max(w.wave, 2); this.thanked = 0; this.front = Math.max(this.front, h.x - 470); this.spent = h.x - this.front < 300 ? 70 : 30; w.cue('seasurge', w.cam, .85); w.shake(6); while (this.next < WAY.length && WAY[this.next].x < h.x + 20) this.next++;
  }
  private chases(w: World, h: Actor) {
    const lv = w.hard, gap = h.x - this.front, waits = this.fallen >= 0 && !this.led; if (this.spent > 0) this.spent--; if (this.carried > 0) { this.carried--; h.x += 1.5; }
    const want = h.hp <= 0 ? 1.4 : this.spent > 0 ? .7 : waits ? gap < 120 ? .25 : gap < 240 ? .8 : 2.4 : gap > TIDE.far ? TIDE.fast : gap > TIDE.near[lv] ? this.led ? TIDE.hand : TIDE.runs : TIDE.close[lv] * (this.led ? TIDE.led : 1); if (this.rush > 0) this.rush--; this.pace += ((this.rush > 0 && want > .7 && !waits ? Math.max(want, TIDE.rushes) : want) - this.pace) * .08; this.front += this.pace;
    if (this.t % 46 === 0) { w.shake(gap < 170 ? 4 : 2); w.cue('rfall', this.front, .55 + w.rand() * .1, 2); } if (h.hp > 0 && this.spent <= 0 && !this.carried && h.x < this.front + 16) this.breaks(w, h);
    for (; this.next < WAY.length; this.next++) { const t = WAY[this.next]; if (h.x < t.x - (t.k === 'mast' ? MAST.near : -30)) break; if (t.k === 'mast') { this.masts.push({ x: t.x, z: t.z, t: 0 }); w.cue('creak', t.x, .8, 3); w.cue('rcrack', t.x, .8, 2.2); } }
    for (const q of WAY) if (q.k === 'chain' && !this.jumped.has(q.x) && h.hp > 0 && this.was < q.x && h.x >= q.x) { this.jumped.add(q.x); if (h.y < CHAIN.high && !this.carried && !/^(thrown|floor|getup|flit\w*)$/.test(h.move)) this.stumbles(w, h, q.x); }
    if (this.fallen >= 0) this.fallen++; if (h.x > SHORE.boat - 34 && this.led && h.y <= 0 && h.hp > 0) this.arrives(w, h);
  }
  private wound(w: World, h: Actor, n: number) { h.hp -= n; h.flash = 5; if (h.hp <= 0) { h.hp = 0; h.y = 0; h.vy = 0; w.set(h, 'dying'); } return h.hp > 0; }
  /** He is down, and the sea makes a leap. */
  private leaps(w: World) { this.rush = TIDE.rush[w.hard]; if (this.rush && this.spent <= 0) w.cue('seasurge', this.front, .9); }
  /** His foot finds a chain. */
  private stumbles(w: World, h: Actor, x: number) { this.trips++; w.cue('hchain', x); w.cue('ptrip', x); w.shake(4); w.say({ k: 'own', what: 'trip', x, z: h.z, y: 6, n: 1 }); if (this.wound(w, h, CHAIN.dmg * LEVELS[w.hard].wound)) { h.y = 0; h.vy = 0; w.set(h, 'hurt'); this.leaps(w); } }
  /** The foam has caught up with him. It throws him forward and then runs out of breath for a while. Those he has carried back to the water carry him instead. */
  breaks(w: World, h: Actor) {
    this.spent = FOAM.spent[w.hard]; this.pace = 1; w.shake(11); w.cue('seasurge', h.x, 1.1); w.say({ k: 'own', what: 'foam', x: h.x, z: h.z, y: 0, n: this.thanked < this.friends ? 2 : 1 });
    if (this.thanked < this.friends) { this.thanked++; this.carried = 44; w.cue('plift', h.x, .9); w.cue('seachoir', h.x, 1.1); return; }
    if (this.part === 'run') this.reached++; if (this.led) this.pull = HAND.need; w.cue('seahurt', h.x); if (!this.wound(w, h, this.reached > FOAM.most[w.hard] ? 999 : FOAM.dmg[w.hard])) return; w.set(h, 'thrown'); h.y = .1; h.vy = 3.3; h.vx = FOAM.thrown; h.face = 1;
  }
  private crashes(w: World, h: Actor, m: Fall) {
    w.cue('dbreak', m.x); w.cue('body', m.x, .6); w.shake(8); w.say({ k: 'own', what: 'mast', x: m.x, z: m.z, y: 0, n: 1 }); if (h.hp > 0 && Math.abs(h.x - m.x) < MAST.half && Math.abs(h.z - m.z) < MAST.deep && h.y < 30 && !w.now(h).safe && this.wound(w, h, MAST.dmg * LEVELS[w.hard].wound)) { w.set(h, 'thrown'); h.y = .1; h.vy = 2.6; h.vx = 3; this.leaps(w); }
  }

  /* ---------- his keys ---------- */
  keys(w: World, p: Pad): Pad {
    const h = w.hero, none: Pad = { ...p, x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };
    if (this.part === 'calm') { const q = this.lies(h); for (const o of this.left) if (o !== q || !p.attack) { if (o.held) { o.held = false; if (h.move === 'drag') w.set(h, 'idle'); } } if (q && (p.attack && (CALM.test(h.move) || h.move === 'drag'))) { w.take('attack'); this.hauls(w, h, q); return none; } return p; }
    if (this.part === 'boat' || this.part === 'under') { w.take('attack'); w.take('jump'); w.take('guard'); this.grip = p.guard ? Math.min(30, this.grip + 1) : Math.max(0, this.grip - 2); if (h.move === 'thrown' || h.move === 'floor') return none; h.face = 1; w.set(h, p.guard ? 'catch' : 'idle'); return none; }
    if (this.part === 'run' && this.fallen >= 0 && !this.led) { // he doesn't go on without him
      const l = w.lad!.a, near = h.y <= 0 && Math.abs(h.x - l.x) < HAND.near && Math.abs(h.z - l.z) < 26; if (near && p.attack && (CALM.test(h.move) || h.move === 'catch')) { w.take('attack'); this.lets = 0; h.vx = 0; h.face = l.x >= h.x ? 1 : -1; if (h.move !== 'catch') w.cue('cloth', h.x); w.set(h, 'catch'); h.x += (l.x - h.face * 25 - h.x) * .2; h.z += (l.z + 1 - h.z) * .2; this.pull++; if (this.pull % 12 === 0) { w.cue('effort', h.x, 1.05); } if (this.pull >= HAND.need) { this.led = true; w.set(h, 'idle'); w.wave = Math.max(w.wave, 3); w.cue('pgasp', l.x); w.lad!.free(); this.spent = Math.max(this.spent, 50); w.say({ k: 'own', what: 'hand', x: l.x, z: l.z, y: 20, n: 1 }); } return none; }
      if (near && h.move === 'catch' && ++this.lets < HAND.lets && !p.jump) return none; // whoever taps instead of holding doesn't let go of him
      if (h.move === 'catch') w.set(h, 'idle'); this.pull = Math.max(0, this.pull - 1); w.take('attack'); w.take('rage'); return { ...p, attack: false, rage: false }; // and he doesn't raise a blade next to him
    }
    if (this.part === 'run' && this.led) { w.take('attack'); w.take('rage'); return { ...p, attack: false, rage: false }; } // one hand has the sword, the other one has him
    return p;
  }
  holds(w: World, a: Actor) {
    const h = w.hero; if (a !== h) return; if (this.part === 'run') {
      if (!this.led) a.x = Math.min(a.x, SHORE.trips + (this.fallen >= 0 ? 60 : -16)); if (a.y <= 0 && a.move === 'run' && this.pool(a.x, a.z)) a.x -= (a.x - this.was) * .34; if (this.led && a.move === 'run') a.x -= (a.x - this.was) * .05;
      for (const q of WAY) if (q.k === 'block' && Math.abs(a.z - q.z) < 15 && a.y < 34 && !this.carried && a.move !== 'thrown' && this.was <= q.x - 13 && a.x > q.x - 14) { a.x = q.x - 14; if (a.vx > 0) a.vx = 0; a.z += a.z < q.z && q.z > 16 ? -1.1 : 1.1; } // he slides around it
    } else if (this.part === 'boat' || this.part === 'under') { a.x += (SHORE.boat + 2 - a.x) * .22; a.z += (34 - a.z) * .2; a.vx = 0; a.y = Math.min(BOAT.deck, a.y < 1 ? 2 : a.y * 1.5); a.vy = 0; }
  }
  eye(w: World) { return this.part === 'crown' ? this.crown!.eye(w) : this.part === 'run' ? Math.max(0, Math.min(SHORE.wide - 640, w.hero.x - 282)) : this.part === 'boat' || this.part === 'under' ? SHORE.boat - 350 : null; }

  /* ---------- the boat ---------- */
  private arrives(w: World, h: Actor) { this.turns('boat'); this.hop = { from: w.lad!.a.x, to: SHORE.boat + 30, t: 0 }; w.set(w.lad!.a, 'hop'); w.cue('plank', SHORE.boat); h.vx = 0; this.masts = []; this.front = Math.min(this.front, h.x - 200); }
  private boards(w: World, h: Actor) {
    const at = SHORE.boat; if (this.part === 'boat') { this.front += (at - 40 - this.front) / Math.max(1, BOAT.waits - this.t); if (this.t % 24 === 0) w.shake(3 + this.t / 20); if (this.t < BOAT.waits) return; this.turns('under'); this.slipped = this.grip < 8; w.cue('seaplunge', at); w.cue('oslam', at, .8); w.shake(15); w.flash(.5); w.say({ k: 'own', what: 'over', x: at, z: 40, y: 0, n: 1 }); if (this.slipped) { h.hp = Math.max(1, h.hp - FOAM.dmg[w.hard]); w.cue('seahurt', at); } return; }
    if (this.part === 'under') { this.front += 14; if (this.t === 44 || this.t === 96) w.cue('creak', at, .7); if (this.t < BOAT.over) return; this.turns('after'); const l = w.lad!; l.away = true; l.a.x = at + 14; l.a.z = 34; l.a.y = 0; l.a.face = 1; l.a.move = ''; w.set(l.a, 'sit'); h.y = 0; h.vy = 0; w.set(h, 'idle'); this.front = SHORE.wide + 400; w.cue('emerge', at, 1.1); w.yard!.edge = true; w.weary(150); if (h.hp < h.max) { h.hp = Math.min(h.max, h.hp + 40 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z }); } return; }
    this.rows(w, w.lad!.a, h); if (this.t % 90 === 40 && this.t < 420) w.cue('odrip', h.x + 40, 1 + (this.t % 4) * .06);
  }
  /** He has the oar, and he rows a little ahead of him. Out there he will do the same (lad.ts). */
  private rows(w: World, a: Actor, h: Actor) { const to = Math.min(h.x + 150, SHORE.wide - 70), d = to - a.x; if (this.t < BOAT.still) { if (this.t === 70) { a.face = -1; } w.moves(a); return; } if (Math.abs(d) > (a.move === 'row' ? 3 : 24)) { a.x += Math.max(-1.6, Math.min(1.6, d * .03)); a.face = d > 0 ? 1 : -1; w.set(a, 'row'); } else w.set(a, 'sit'); a.y = 0; a.vx = 0; w.moves(a); }

  /* ---------- the boy ---------- */
  boy(w: World, lad: Lad) {
    const a = lad.a, h = w.hero; if (h.hp <= 0) return false; if (this.part === 'boat' || this.part === 'under') { const q = this.hop; if (q) { const u = Math.min(1, ++q.t / 24); a.x = q.from + (q.to - q.from) * u; a.y = 90 * u * (1 - u) + (BOAT.deck + 1) * u; a.vy = 0; a.z = 33; a.face = 1; if (u >= 1) { this.hop = null; a.face = -1; w.set(a, 'duck'); w.cue('raftbump', a.x, 1.2); } } else { a.y = BOAT.deck + 1; a.vy = 0; } return true; }
    if (this.part === 'run') return this.flees(w, lad, a, h); if (this.part === 'crown') return this.watches(w, lad, a, h); if (this.part !== 'calm') return false;
    const q = this.left.find(o => !o.home && Math.abs(o.x - h.x) < 150); if (q) { // he has never seen one of them so small
      if (!q.held) { if (lad.step(w, q.x - 46, Math.max(2, q.z - 16), 1.12)) { a.face = 1; if (a.move !== 'sad') w.set(a, 'sad'); } } else if (a.move !== 'pull' || Math.abs(a.x - q.x) > 40) { if (lad.step(w, q.x - 24, q.z - 4, 2.95)) { a.face = 1; a.move = ''; w.set(a, 'pull'); } } else a.x += HAUL.fast; return true;
    }
    const k = KEPT.findIndex((_, i) => this.seen[i] > 0 && this.seen[i] < SEEN); if (k >= 0 && Math.abs(h.x - KEPT[k].x) < 160) { a.y = 0; if (lad.step(w, KEPT[k].x + 48, 24, 2.95)) { a.face = -1; w.set(a, 'idle'); } return true; }
    const s = SPOTS[this.spot]; if (!s || h.x < s.x - 330) return false; if (h.x > s.x + (s.does === 'sit' ? 60 : 110)) { this.spot++; this.since = -1; a.y = 0; return false; }
    if (this.since < 0) { if (lad.step(w, s.x, s.z, 2.95)) { this.since = 0; if (s.does !== 'splash') { a.move = ''; w.set(a, s.does === 'sees' ? 'idle' : s.does); a.face = s.does === 'listen' || s.does === 'gapes' ? 1 : -1; if (s.does === 'listen') w.say({ k: 'cue', name: 'seasurge', x: a.x, level: .2, pitch: 1.7 }); } } return true; }
    this.since++; if (s.does === 'sit') { a.y = s.y; a.vy = 0; a.face = h.x > a.x ? 1 : -1; } else if (s.does === 'splash') { const u = this.since % 34 / 34, up = this.since < 34 * 5; if (up) { a.y = 44 * u * (1 - u); a.vy = 0; w.set(a, 'hop'); if (this.since % 34 === 0) { w.cue('plop', a.x, 1 + (this.since / 34 % 3) * .1); w.say({ k: 'own', what: 'splash', x: a.x, z: a.z, y: 0, n: 1 }); a.face = a.face > 0 ? -1 : 1; } } else { a.y = 0; if (a.move !== 'smile') w.set(a, 'smile'); a.face = h.x > a.x ? 1 : -1; } } return true;
  }
  /** He makes himself small, far away, and looks on. When that thing comes near him he doesn't look any more. Only when the picture has left him behind he runs after it. */
  private watches(w: World, lad: Lad, a: Actor, h: Actor) {
    const c = this.crown!, at = c.half ? w.cam + 566 : SPOT.left + 588, near = !c.a.gone && c.a.hp > 0 && Math.abs(c.a.x - a.x) < 96; a.y = 0; if (w.tick < 4) { a.x = at; a.z = 6; }
    if (!lad.keeps(w, at, 6, 2.95, 46)) return true; a.face = h.x > a.x ? 1 : -1; if (near && a.move !== 'cower' && this.t - this.gasped > 480) { this.gasped = this.t; w.cue('boygasp', a.x); } w.set(a, near ? 'cower' : 'hide'); return true;
  }
  /** He is faster than he is, and he looks back at him. Until his foot stays in a chain. */
  private flees(w: World, lad: Lad, a: Actor, h: Actor) {
    if (this.led) { a.face = h.face; a.x += (h.x - 27 * h.face - a.x) * .5; a.z += (Math.min(74, h.z + 2) - a.z) * .4; a.y = h.y * .85; a.vy = 0; if (h.y > 3) w.set(a, 'hop'); else w.set(a, h.move === 'run' || h.move === 'thrown' ? 'run' : 'idle'); return true; }
    if (this.fallen >= 0) { a.y = 0; a.x = SHORE.trips + 22; if (this.pull > 0) { if (a.move !== 'pull') w.set(a, 'pull'); } else if (a.move !== 'duck' && a.move !== 'start') w.set(a, 'duck'); if (this.fallen % 110 === 60) w.cue('boygasp', a.x); return true; }
    const g = this.hop; if (g) { const u = ++g.t / 25; a.x = g.from + (g.to - g.from) * u; a.y = 104 * u * (1 - u); a.vy = 0; if (u >= 1) { a.y = 0; this.hop = null; w.set(a, 'run'); } return true; }
    if (a.x > SHORE.trips - 6) { this.fallen = 0; a.x = SHORE.trips + 22; a.move = ''; w.set(a, 'start'); w.cue('hchain', a.x); w.cue('ptrip', a.x, 1.2); w.cue('boygasp', a.x); w.say({ k: 'own', what: 'trip', x: SHORE.trips + 20, z: a.z, y: 6, n: 2 }); return true; }
    const c = WAY.find(q => q.k === 'chain' && q.x > a.x && q.x - a.x < 34); if (c && c.x < SHORE.trips) { this.hop = { from: a.x, to: c.x + 40, t: 0 }; a.face = 1; w.set(a, 'hop'); return true; }
    const free = (z: number) => !WAY.some(q => (q.k === 'block' || q.k === 'mast') && q.x > a.x - 20 && q.x < a.x + 170 && Math.abs(q.z - z) < 22 || q.k === 'pool' && q.x + q.w > a.x && q.x < a.x + 120 && z > q.z0 && z < q.z1), z = free(a.z) ? a.z : [38, 14, 62, 26, 50].find(free) ?? a.z, late = h.x < a.x - 190; if (lad.step(w, late ? a.x : Math.max(h.x + 118, a.x), z, 2.95) && late) { a.face = -1; if (/^(run|walk|idle)$/.test(a.move)) w.set(a, 'wave'); } else if (a.move === 'idle' || a.move === 'wave') w.set(a, 'run'); return true;
  }
}

export const EBB: Plan = {
  wide: SHORE.wide, starts: [60, SPOT.again, SHORE.from, SHORE.trips + 40], waves: [], mood: 'hope', rage: 30, boy: true, line: 222, air: ['#2a2a48', .1], back: ['#ffcf8a', .3], echo: 0.05, beds: { wind: .55 }, far: [['creak', .35], ['toll', .1], ['birds', .08]], wet: .5,
  art: ['wave', 'sea-far', 'sea-floor', 'crowned'], pieces: true, thumb: { pan: -210, put: [['boy', 'ba4', 372, 290, 1], ['hero', 'R30', 290, 296, 1]] }, parts: 4, begins: (w, part, intro) => new Ebb(w, part, intro),
};
