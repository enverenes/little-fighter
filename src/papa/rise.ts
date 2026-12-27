// The way back up. Nobody pulls him. Whatever the being has taken from anybody hangs down there on a thread, every thread runs into the dark, and it feels each of them.
// He cuts them loose. Every one is a little more light around him, and every time the hand comes for what has been cut. One of them hangs on iron: that is his own.
// Only the rules: what all of this looks like is in fathom.ts.
import { STROKE } from './breath';
import { LEVELS } from './hard';
import { within } from './pace';
import { goesUp } from './scenes';
import type { Actor, Pad, World } from './world';

/** Heights over the ground he wakes on: the three places he remembers, where the hand closes for the last time, how far the picture goes up, how high he is in it, and the hole he has once fallen through. */
export const RISE = { from: [30, 800, 1230], shuts: 1800, up: 1900, eye: 132, hole: { x: 336, high: 2200 } } as const;
/** What hangs there, from below. The one on iron is the evening it took from him first. */
export const LIGHTS: readonly (readonly [x: number, high: number, iron?: boolean])[] = [[318, 300], [196, 480], [528, 636], [262, 860], [396, 935], [118, 1095], [330, 1310, true], [470, 1560]];
/** How many of them he can cut. */
export const LOOSE = LIGHTS.filter(l => !l[2]).length;
/** Those who hang in the ruins on both sides and reach for whatever comes near. */
export const ARMS: readonly (readonly [side: -1 | 1, high: number])[] = [[-1, 560], [1, 664], [-1, 950], [1, 1010], [-1, 1110], [1, 1400], [-1, 1500], [1, 1590], [-1, 1730]];
/** The hand. Ticks it gathers under him, shoots up, stands open and stays shut, how near the middle of its palm he has to be, how high over the picture's lower edge it gets, what its grip costs, how often he has to push, and how long it waits. Calm, rough, wild. Once his own light is gone it doesn't leave it at one try: `again` is how soon it comes back. From the side: how near its height he has to be, how far behind the edge it waits, how far it gets, and how fast it follows him. */
export const CLAW = { gathers: [84, 66, 54], shoots: 13, open: 6, shut: 20, near: 70, over: 58, under: 46, top: 134, hides: 224, dmg: [9, 13, 17], pushes: [4, 5, 6], waits: [460, 360, 270], comes: 26, again: 30, side: { near: 50, out: 166, far: 282, feels: .8 } } as const;
/** How near the side they get hold of him, how long they need for it, how often he has to push, and where he hangs then. */
export const REACH = { feels: 200, holds: 84, slow: [58, 48, 38], pushes: [3, 4, 5], at: 46 } as const;
/** Iron that drips from the smith's floor: where, how often, how long it glows over him first, how fast it falls and what it burns. */
export const SLAG = { from: 1380, to: 1770, every: [62, 48, 38], glows: 36, falls: 3.1, dmg: [7, 10, 13] } as const;
/** What burns in his blade when he wakes, and what each of the lights adds. */
export const EMBER = { first: 16, each: 12 } as const;
/** How high each of them rings when he cuts it. */
const TONES = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 2] as const;

/** `n`: which of those it is that he can cut. */
export interface Light { id: number; n: number; x: number; high: number; iron: boolean; s: 'hangs' | 'loose' | 'near' | 'gone'; t: number; hits: number; sings: number }
export interface Arm { side: -1 | 1; high: number; s: 'waits' | 'holds' | 'burnt'; out: number; t: number; seed: number }
export interface Drop { x: number; high: number; t: number; spent: number }
/** `way`: out of the dark under him (0), or out of the dark on the left (1) or on the right (-1), and then across. */
export interface Claw { way: -1 | 0 | 1; s: 'rests' | 'gathers' | 'shoots' | 'open' | 'shut' | 'holds' | 'struck' | 'sinks'; t: number; x: number; high: number; from: number; to: number }

/** What he can't change his mind in. */
const FIXED = new Set(['hurt', 'dying', 'drift', 'held']);
/** How long a light shows what it was before it comes to him. */
export const SHOWS = 112;

export class Rise {
  /** How far the picture has gone up. His own height is counted on the screen, as everywhere else. */
  up: number; lights: Light[]; arms: Arm[]; drops: Drop[] = [];
  readonly claw: Claw = { way: 0, s: 'rests', t: 0, x: 320, high: -999, from: 0, to: 0 };
  /** How many hands still hold him on the ground. */
  floor = 0;
  /** The last grip: ticks since it closed (-1 before), how often he has pushed and how often he has to, and ticks since it burst. */
  shut = -1; force = 0; need = 0; out = -1;
  /** How long his own light has been gone. Nothing plays for a while. */
  bereft = -1;
  /** How far his body leans. */
  lean = 0;
  /** How often the hand got nothing, got him and got the blade, and how often anything hurt him. */
  missed = 0; caught = 0; struck = 0; wounds = 0;
  /** How often it has come from the side. */
  across = 0;
  private next: number; private owes = 0; private pushes = 0; private rest = 0; private soft = 0; private drips = 0; private twice = false; private tries = 0;

  constructor(w: World, part: number) {
    const h = w.hero, from = RISE.from[part]; this.up = Math.max(0, from - RISE.eye); h.x = 320; h.y = from - this.up; h.z = 37;
    this.lights = LIGHTS.map(([x, high, iron], id) => ({ id, n: LIGHTS.slice(0, id).filter(l => !l[2]).length, x: high < from ? h.x : x, high: high < from ? from : high, iron: !!iron, s: high >= from ? 'hangs' : iron ? 'gone' : 'near', t: id * 37, hits: 0, sings: -1 }));
    this.arms = ARMS.map(([side, high], i) => ({ side, high, s: 'waits', out: .2, t: i * 23, seed: i })); this.next = part ? 260 : Infinity; w.rage = EMBER.first + EMBER.each * this.own.length;
    if (part) { this.missed = 2; w.set(h, 'idle'); } else { this.floor = 4; w.set(h, 'held'); }
  }
  /** Those that are with him. */
  get own() { return this.lights.filter(l => l.s === 'near' || l.s === 'loose'); }
  /** How high somebody is over the ground, wherever the picture is. */
  high(a: Actor) { return this.up + a.y; }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero; if (w.over) return; if (this.soft > 0) this.soft--; if (this.rest > 0) this.rest--; if (this.bereft >= 0) this.bereft++;
    const here = RISE.from.filter(y => y <= this.high(h)).length - 1; if (here > w.wave) w.wave = here;
    this.lights.forEach(l => this.hangs(w, h, l)); this.lights = this.lights.filter(l => l.s !== 'gone' || l.t < 200); this.arms.forEach(a => this.reaches(w, h, a)); this.rains(w, h);
    if (this.shut < 0) { this.grips(w, h); if (this.high(h) > RISE.shuts && this.claw.s === 'rests' && h.move !== 'held' && h.hp > 0) this.closes(w, h); } else this.last(w, h);
    const to = Math.max(0, Math.min(RISE.up, this.high(h) - RISE.eye)), d = (to - this.up) * (this.out >= 0 ? .16 : .08); this.up += d; h.y -= d;
  }
  private hangs(w: World, h: Actor, l: Light) {
    l.t++; const e = this.high(h);
    if (l.s === 'loose') { l.high += .34; if (l.t >= SHOWS) l.s = 'near'; }
    else if (l.s === 'near') { // they stay with him, each on its own way around him
      const all = this.own, a = w.tick / 58 + all.indexOf(l) / all.length * Math.PI * 2, r = this.out >= 0 ? 46 : 30 + l.id % 3 * 7; l.x += (h.x + Math.cos(a) * r - l.x) * .08; l.high += (e + 8 + Math.sin(a * 1.31 + l.id) * r * .7 - l.high) * .1;
    } else if (l.s === 'gone') l.high -= Math.min(11, l.t * .16); else if (l.iron) this.keeps(w, h, l, e);
  }
  /** It shines so that he comes. But this one the being doesn't let go of. */
  private keeps(w: World, h: Actor, l: Light, e: number) {
    if (l.sings < 0 && Math.hypot(h.x - l.x, e - l.high) < 176) l.sings = 0;
    if (l.sings >= 0 && !l.hits) { if (l.sings % 90 === 0 && l.sings < 270) w.cue('chime', l.x, .6 + l.sings / 900, 2); l.sings++; }
    if (l.hits && ++l.sings > 1000 + (l.hits > 1 ? 34 : 120) || e > l.high + 104) { l.s = 'gone'; l.t = 0; this.bereft = 0; w.cue('ochain', l.x, .8); w.cue('clawrise', l.x, .8); w.shake(7); this.next = 150; this.owes = 0; }
  }
  /** What he has done to a thread runs down it, and something answers. */
  private loosens(w: World, l: Light) {
    l.s = 'loose'; l.t = 0; w.cue('thread', l.x); w.cue('chime', l.x, TONES[l.n % TONES.length], 2.2); w.flash(.1); w.rage = Math.min(100, w.rage + EMBER.each); this.owes++;
    const h = w.hero; if (h.hp < h.max) { h.hp = Math.min(h.max, h.hp + 6 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: 0 }); }
  }

  /* ---------- the hand ---------- */
  private turns(s: Claw['s']) { this.claw.s = s; this.claw.t = 0; }
  private grips(w: World, h: Actor) {
    const c = this.claw, n = CLAW, lv = w.hard, hidden = this.up - n.hides; c.t++;
    if (c.s === 'rests') {
      c.high = hidden; c.way = 0; if (w.scene || h.hp <= 0 || this.floor) return; if (this.next === Infinity && this.high(h) > 700) this.next = 60;
      if (this.owes && this.next > n.comes) { this.next = n.comes; this.owes--; } if (--this.next > 0 || h.move === 'held') return; c.way = this.where(h); c.x = c.way ? this.edge(c.way) : h.x; if (c.way) { c.high = this.high(h); this.across++; } this.turns('gathers'); w.cue('clawrise', c.way ? 320 - c.way * 290 : c.x, c.way ? 1.12 : 1); w.shake(3);
    } else if (c.s === 'gathers') { // the tips of its fingers come into the picture first, and for a while they still follow him
      const k = c.t / n.gathers[lv]; if (c.way) { if (k < .66) c.high += within(Math.max(this.up + 70, Math.min(this.up + 262, this.high(h))) - c.high, n.side.feels); c.x = this.edge(c.way) + c.way * (138 * Math.min(1, k * 1.5) + (k > .66 ? Math.sin(c.t * 1.3) * 1.5 : 0)); if (k < 1) return; c.from = c.x; c.to = c.way > 0 ? Math.min(h.x, n.side.far) : Math.max(h.x, 640 - n.side.far); this.turns('shoots'); w.cue('clawshoot', c.x); w.shake(5); return; } if (k < .66) c.x += within(h.x - c.x, 1.5); c.high = hidden + 98 * Math.min(1, k * 1.5) + (k > .66 ? Math.sin(c.t * 1.3) * 1.5 : 0); if (k < 1) return;
      c.from = c.high; c.to = Math.min(this.high(h), this.up + n.top); this.turns('shoots'); w.cue('clawshoot', c.x); w.shake(5);
    } else if (c.s === 'shoots') { const k = Math.min(1, c.t / n.shoots), at = c.from + (c.to - c.from) * (1 - (1 - k) ** 2); if (c.way) c.x = at; else c.high = at; if (k === 1) this.turns('open'); }
    else if (c.s === 'open') {
      if (c.t < n.open) return; const e = this.high(h) - c.high, along = (h.x - c.x) * c.way, got = h.hp > 0 && this.soft <= 0 && h.move !== 'held' && (c.way ? Math.abs(e) < n.side.near && along > -n.under && along < n.over : Math.abs(h.x - c.x) < n.near && e > -n.under && e < n.over); w.cue('clawshut', c.x, got ? .9 : 1.1); w.shake(got ? 11 : 6); w.kick(c.way || 1, got ? 5 : 2.2); if (!got) { this.missed++; this.turns('shut'); return; }
      this.caught++; this.pushes = 0; this.turns('holds'); this.hurt(w, n.dmg[lv], 0, 0); if (h.hp > 0) w.set(h, 'held');
    } else if (c.s === 'shut') { if (c.t > n.shut) { this.turns('sinks'); w.cue('osink', c.x); } }
    else if (c.s === 'holds') { // it takes him back down
      if (h.move !== 'held') { this.turns(h.hp > 0 ? 'struck' : 'sinks'); return; } if (c.way) { c.x = c.way > 0 ? Math.max(132, c.x - .9) : Math.min(508, c.x + .9); c.high = Math.max(84, c.high - .35); } else c.high = Math.max(84, c.high - .8); h.x += within(c.x - h.x, 5); h.y += within(c.high + 2 - this.high(h), 5); if (c.t % 64 === 63) { w.cue('body', c.x, .8); w.shake(4); if ((h.hp -= 3) <= 0) { h.hp = 0; w.set(h, 'dying'); } }
    } else { const back = Math.min(9, c.t * (c.s === 'struck' ? .42 : .17)); if (c.way) c.x -= back * c.way; else c.high -= back; if (c.way ? (c.x - this.edge(c.way)) * c.way < 0 : c.high < hidden) { this.twice = c.s === 'sinks' && this.bereft >= 0 && lv > 0 && !this.twice; this.turns('rests'); this.next = this.twice ? n.again : n.waits[lv] * (this.bereft >= 0 ? .55 : 1); } }
  }

  /** Where it waits behind the edge. */
  private edge(way: -1 | 0 | 1) { return way > 0 ? -CLAW.side.out : 640 + CLAW.side.out; }
  /** At first it only comes from below. Later the dark is on both sides as well, and if it tries twice, then never twice the same. */
  private where(h: Actor): -1 | 0 | 1 { if (this.high(h) < RISE.from[1] - 60) return 0; const near = h.x < 320 ? 1 : -1; if (this.twice) return this.was ? 0 : near; this.tries++; return (this.was = this.tries % 3 !== 2) ? near : 0; }
  private was = false;

  /* ---------- on both sides, and from above ---------- */
  private reaches(w: World, h: Actor, a: Arm) {
    a.t++; if (a.s === 'burnt') { a.out -= a.out * .1; return; } const gap = a.side < 0 ? h.x : 640 - h.x, off = this.high(h) - a.high, lv = w.hard;
    if (a.s === 'holds') { if (h.move !== 'held') { a.s = 'burnt'; return; } h.x += within((a.side < 0 ? REACH.at : 640 - REACH.at) - h.x, 1.5); h.y += within(a.high - this.high(h), 1); return; }
    const feels = this.shut < 0 && !w.scene && h.hp > 0 && gap < REACH.feels && Math.abs(off) < 66; if (feels && a.out < .3 && a.t > 0) { w.cue('ghands', a.side < 0 ? 20 : 620); a.t = -200; } a.out += ((this.shut >= 0 ? 0 : feels ? 1 : .2) - a.out) * (feels ? 2.2 / REACH.slow[lv] : .05); if (feels) a.high += within(off, .5);
    if (feels && a.out > .88 && gap < REACH.holds && Math.abs(off) < 30 && this.soft <= 0 && h.move !== 'held') { a.s = 'holds'; this.pushes = 0; h.vx = h.vy = 0; w.cue('seagrab', h.x); w.shake(5); w.set(h, 'held'); }
  }
  private rains(w: World, h: Actor) {
    const s = SLAG, e = this.high(h), lv = w.hard; if (e > s.from && e < s.to && this.shut < 0 && this.bereft > 170 && !w.scene && h.hp > 0 && --this.drips <= 0) { this.drips = s.every[lv] * (.8 + w.rand() * .4); this.drops.push({ x: Math.max(30, Math.min(610, w.rand() < .62 ? h.x + (w.rand() - .5) * 96 : 60 + w.rand() * 520)), high: 0, t: 0, spent: 0 }); }
    for (const d of this.drops) {
      if (d.spent) { d.spent++; continue; } if (++d.t <= s.glows) { d.high = this.up + 296; if (d.t === s.glows) w.cue('lsplash', d.x, 1.2); continue; } d.high -= s.falls;
      if (Math.abs(d.x - h.x) < 15 && Math.abs(d.high - e) < 27 && this.hurt(w, s.dmg[lv], within(h.x - d.x, 1.5), -2.2)) { d.spent = 1; w.cue('burnt', d.x); }
    }
    this.drops = this.drops.filter(d => d.spent < 20 && d.high > this.up - 90);
  }

  /* ---------- the last grip ---------- */
  /** From this one nobody gets away. */
  private closes(w: World, h: Actor) {
    this.shut = 0; this.owes = 0; this.drops = []; const own = this.own.length; for (const l of this.lights) if (l.s === 'loose') l.s = 'near'; this.need = own + (LOOSE - own) * 2; this.claw.x = h.x; this.claw.way = 0; this.turns('gathers'); w.say({ k: 'quiet' }); w.cue('clawrise', h.x, .8); w.shake(6);
  }
  private last(w: World, h: Actor) {
    const c = this.claw, t = ++this.shut, hidden = this.up - CLAW.hides; c.t++; if (this.out >= 0) { this.out++; c.high -= Math.min(12, c.t * .3); return; }
    if (t < 60) { c.x += (h.x - c.x) * .14; c.high = hidden + 74 * Math.min(1, t / 40); } else if (t < 74) { if (t === 60) { c.from = c.high; this.turns('shoots'); w.cue('clawshoot', c.x, .8); w.shake(8); } const k = (t - 59) / 14; c.x += (h.x - c.x) * .3; c.high = c.from + (this.high(h) - c.from) * (1 - (1 - k) ** 2); }
    else { if (t === 74) { this.turns('open'); h.vx = h.vy = 0; w.set(h, 'held'); } if (t === 80) { this.turns('shut'); w.cue('clawshut', c.x, .8); w.cue('oslam', c.x); w.shake(15); } if (t > 80) c.x += within(RISE.hole.x - c.x, 2.2); h.x += within(c.x - h.x, 4); h.y += within(c.high - this.high(h), 4); if (t === 156) w.voice('demon_letgo'); }
  }
  /** Whether a push counts already: first it says what it has to say. */
  get pushing() { return this.shut > 200 && this.out < 0; }
  /** How many of his lights burn between its fingers. */
  get lit() { return Math.max(0, this.force - (this.need - this.own.length)); }
  /** Without a light a push is only a push. With one it rings, and higher every time. */
  private presses(w: World) {
    if (!this.pushing) return; this.force++; const n = this.lit, h = w.hero; w.shake(3 + this.force); if (!n) { w.cue('body', h.x, .7); w.cue('cloth', h.x); } else { w.cue('chime', h.x, TONES[Math.min(n, TONES.length) - 1], 2.4); w.cue('eglow', h.x, .8 + n * .06); w.flash(.03 + n * .012); }
    if (this.force >= this.need) { this.out = 0; this.turns('struck'); w.rage = 100; w.flash(.95); w.shake(18); w.cue('clawcry', h.x); w.cue('eburst', h.x); w.play(goesUp()); }
  }

  /* ---------- what happens to him ---------- */
  /** Says whether it really hurt him. */
  hurt(w: World, dmg: number, vx: number, vy: number): boolean {
    const h = w.hero; if (w.scene || w.over || this.soft > 0 || h.hp <= 0 || this.shut >= 0) return false; this.soft = 50; this.wounds++; h.hp = Math.max(0, h.hp - dmg); h.vx = vx; h.vy = vy; h.freeze = 5; h.flash = 5;
    w.say({ k: 'spark', x: h.x, z: h.z, y: h.y, dir: vx > 0 ? 1 : -1, kind: 'blood', big: dmg > 9 }); w.shake(dmg > 9 ? 9 : 4); w.kick(vx > 0 ? 1 : -1, 2.8 + dmg / 7); w.set(h, h.hp > 0 ? 'hurt' : 'dying'); return true;
  }
  /** What his blade reaches: a thread, a hand, a drop of iron. */
  private slice(w: World, a: Actor) {
    const e = this.high(a), ahead = (x: number, far = 56) => (x - a.x) * a.face > -22 && (x - a.x) * a.face < far, c = this.claw, iron = (x: number, y: number, big = false) => w.say({ k: 'spark', x, z: a.z, y: y - this.up, dir: a.face, kind: 'iron', big }); let met = false;
    for (const l of this.lights) if (l.s === 'hangs' && ahead(l.x) && e > l.high - 128 && e < l.high + 44) { met = true; if (!l.iron) this.loosens(w, l); else { l.hits++; l.sings = Math.max(1000, l.sings); w.cue('block', l.x, .8); w.cue('ochain', l.x, 1.2); w.shake(5); iron(l.x, Math.min(e, l.high - 12), true); } }
    for (const q of this.arms) if (q.s === 'waits' && q.out > .4 && ahead(q.side < 0 ? q.out * 66 : 640 - q.out * 66, 60) && Math.abs(q.high - e) < 46) { q.s = 'burnt'; met = true; w.cue('burnt', a.x, 1.2); iron(q.side < 0 ? 50 : 590, q.high); }
    for (const d of this.drops) if (!d.spent && d.t > SLAG.glows && ahead(d.x, 60) && Math.abs(d.high - e) < 60) { d.spent = 1; met = true; w.cue('lsplash', d.x, 1.4); iron(d.x, d.high); }
    if ((c.s === 'shoots' && c.t > 5 || c.s === 'open') && Math.abs(c.x - a.x) < 92 && Math.abs(c.high - e) < 96) { met = true; this.struck++; this.turns('struck'); this.soft = 30; w.rage = Math.min(100, w.rage + 4); w.cue('clawcry', c.x); w.shake(9); w.slow = 10; iron(c.x, Math.min(e, c.high + 20), true); }
    if (met) a.freeze = 4;
  }

  /* ---------- what he can do ---------- */
  /** Every key is a push. */
  private pushed(w: World, h: Actor) {
    if (this.shut >= 0) { this.presses(w); return; } w.shake(2); w.cue('cloth', h.x, 1.1); if (this.floor) { w.cue('seagrab', h.x, 1.3); if (--this.floor) return; w.cue('seadart', h.x, .8); h.vy = 2.6; w.set(h, 'swim'); return; }
    const a = this.arms.find(q => q.s === 'holds'); if (++this.pushes < (a ? REACH : CLAW).pushes[w.hard]) return; this.soft = 60; this.rest = 0; if (a) h.vx = a.side * -2.8; else { h.vy = 3.6; w.cue('clawcry', h.x, 1.2); } w.set(h, 'swim');
  }
  lead(w: World, a: Actor, p: Pad) {
    const k = STROKE; let dx = w.scene ? 0 : p.x, dy = w.scene ? 0 : -p.z; const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; } const go = len > .16, fixed = FIXED.has(a.move), darts = a.move === 'dart' && !a.step, cuts = a.move === 'cut' && !w.now(a).free;
    if (this.out >= 0) { const o = RISE.hole, e = this.high(a); a.vx = within((o.x - a.x) * .05, 2.4); a.vy = Math.min(7.4, 1 + this.out * .16); if (a.move !== 'swim') w.set(a, 'swim'); if (e < o.high + 60) a.y += a.vy; a.x += a.vx; this.lean += (1.32 - this.lean) * .1; return; }
    if (a.move === 'held') { if (w.take('attack') || w.take('jump') || w.take('guard')) this.pushed(w, a); a.vx *= .8; a.vy *= .8; this.lean *= .9; if (a.move === 'held') return; }
    else if (!fixed && !darts && !w.scene && !(cuts || a.move === 'dart' && !w.now(a).free)) {
      if (w.take('guard') || w.take('jump')) { if (this.rest <= 0) { const ux = go ? dx : a.face, uy = go ? dy : 0; if (Math.abs(ux) > .2) a.face = ux > 0 ? 1 : -1; a.vx = ux * k.dart; a.vy = uy * k.dart * .9; this.rest = k.rest; w.set(a, 'dart'); } }
      else if (w.take('attack')) { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; a.vx += a.face * 1.1; a.aim = 0; w.set(a, 'cut'); }
    }
    if (a.move === 'cut' && a.step === 1 && !a.aim) { a.aim = 1; this.slice(w, a); }
    const steers = fixed || darts ? 0 : cuts ? .5 : 1, soft = fixed || a.move === 'dart' ? .05 : k.soft; a.vx += (dx * k.along * steers - a.vx) * soft; a.vy += (dy * k.up * steers - this.pull(w, a) - a.vy) * soft; a.x += a.vx; a.y += a.vy;
    a.x = Math.max(24, Math.min(616, a.x)); const e = this.high(a); if (e < 20) { a.y += 20 - e; a.vy = Math.max(0, a.vy); } if (e > RISE.shuts + 70) { a.y -= e - RISE.shuts - 70; a.vy = Math.min(0, a.vy); }
    if (!FIXED.has(a.move) && (a.move !== 'cut' && a.move !== 'dart' || w.now(a).free)) { if (go && Math.abs(dx) > .2) a.face = dx > 0 ? 1 : -1; if (go || a.move !== 'cut') w.set(a, go ? 'swim' : 'idle'); }
    const v = Math.hypot(a.vx, a.vy), want = v > .5 && !/^(drift|dying)$/.test(a.move) && (go || a.move === 'dart') ? Math.atan2(a.vy, Math.max(.5, Math.abs(a.vx))) * Math.min(1, v / 1.4) : 0; this.lean += (within(want, 1.32) - this.lean) * .12;
  }
  /** It never stops drawing him down, and once it has taken his own light back it draws harder. */
  private pull(w: World, a: Actor) { return w.scene || a.move === 'dying' ? .3 : this.shut >= 0 ? 1.1 : this.bereft >= 0 ? .58 : .42; }
  /** What comes after a move that has run its course. */
  after(w: World, a: Actor) {
    if (a !== w.hero) return; if (a.move === 'dying') { a.step = w.def(a).steps.length - 1; a.t = 0; if (!w.over) { w.over = true; w.say({ k: 'lost' }); } return; } w.set(a, 'idle');
  }
}
