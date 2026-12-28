// Half way up the tower the sea comes after him. It is never far under his boots, whoever belongs to it falls apart when it reaches him, and whoever stands still stands in it.
// And out of it comes the hand that has let nobody go yet: first the tips of its fingers, under him, then all of it. It shuts where he was. Or his blade meets it before that, and it sinks back, and the sea with it.
import { CELL, FLUNG, type Land } from './land';
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** Between which walls it comes, and how high he has to be for it to begin. Where it lies before, and how high it gets at last. For so long it is only heard; so near to his boots it shoots up once, so far it falls back then, and so far under them it keeps. How long it waits after it had him, how deep he can stand in it, and how far it is under him when he gets up again. */
export const SURGE = { x0: 120 * CELL, x1: 146 * CELL, from: 45 * CELL, starts: 4 * CELL, ends: 74.6 * CELL, roars: 92, shows: 92, keeps: 150, calm: 70, wet: 26, back: 172 } as const;
/** How fast it comes, by how far it is under him: it is quick as long as nobody sees it, and slow close to him. */
const COMES: readonly (readonly [far: number, v: number])[] = [[330, 5], [190, 1.7], [120, .74], [60, .46], [-99, .3]];
/** The hand. Ticks it gathers under the water, shoots up, stands open and stays shut; how near the middle of its palm he has to be; how far out of the water it gets, how deep it lies and how far its fingers show before; how fast it follows him; what its grip costs; how long it waits; how often his blade has to go into it from inside until it lets go, how many ticks it needs to have him under the water, and how fast he leaves it. Calm, rough, wild. */
export const GRASP = { gathers: [80, 64, 52], shoots: 12, open: 6, shut: 22, near: 58, over: 54, under: 40, top: 168, hides: 186, tips: 86, follows: 1.6, dmg: 6, waits: [430, 320, 240], wide: 74, tugs: [4, 5, 6], drags: [104, 92, 80], flung: 7.2 } as const;
/** `high`: the middle of its palm. */
export interface Grasp { s: 'rests' | 'gathers' | 'shoots' | 'open' | 'shut' | 'holds' | 'struck' | 'sinks'; t: number; x: number; high: number; from: number; to: number }
const within = (d: number, most: number) => Math.max(-most, Math.min(most, d));

export class Surge {
  /** Ticks since it began. -1: it lies under the tower and nobody thinks of it. */ t = -1;
  /** How high it stands, and how fast it comes just now. */ level: number = SURGE.starts; speed = 0;
  readonly hand: Grasp = { s: 'rests', t: 0, x: 0, high: 0, from: 0, to: 0 };
  /** It has shown itself. */ seen = false; /** Ticks since the hatch over it is shut. */ shut = -1;
  /** How often he has torn at it since it has him. */ tugs = 0;
  private calm = 0; private next = 200; private eyes = 0;
  /** Nobody holds it back any more: how high it wants to stand then, everywhere around the tower. Null as long as somebody does. */ brim: number | null = null;

  /** Whoever begins further up has it behind him already. */
  was(at: number) { this.t = SURGE.roars + 1; this.seen = true; this.eyes = at; this.level = at - 250; this.calm = 90; }
  /** Whether it is about to get him: then the picture looks down to it. */
  get chases() { return this.t >= 0 && this.shut < 0; }
  /** How high the water stands there. */
  at(x: number, sea: number) { return this.t > SURGE.roars && x > SURGE.x0 - 3 * CELL ? Math.max(sea, this.level) : sea; }

  tick(w: World, l: Land, over: boolean) {
    if (this.brim !== null) { this.t++; this.speed += (within((this.brim - this.level) * .06, 3.2) - this.speed) * .07; this.level += this.speed; return; }
    const h = w.hero, feet = h.at! + h.y; if (this.t < 0) { if (over || h.y > 0 || h.hp <= 0 || h.at! < SURGE.from || h.x < SURGE.x0) return; this.t = 0; this.eyes = feet; this.level = Math.max(SURGE.starts, feet - 700); w.cue('ostorm', h.x, .7); w.cue('groar', h.x, .55, .6); w.shake(5); w.say({ k: 'own', what: 'roars', x: h.x, z: -feet, y: 0, n: 0 }); return; }
    this.t++; this.eyes += (feet - this.eyes) * (feet < this.eyes ? .12 : .05);
    if (this.t < SURGE.roars) { if (this.t % 13 === 0) { w.shake(2 + this.t / 30); w.say({ k: 'own', what: 'roars', x: h.x, z: -feet, y: 0, n: 1 + this.t }); } return; }
    if (over) { this.closes(w); return; } if (h.hp <= 0) return;
    const gap = this.eyes - this.level; let v = COMES.find(([far]) => gap > far)![1] * [.86, 1, 1.16][w.hard];
    if (!this.seen) { v = 9; if (gap < SURGE.shows) { this.seen = true; this.calm = 56; w.cue('seasurge', h.x, .9); w.cue('seastroke', h.x, .8, .8); w.shake(9); w.say({ k: 'own', what: 'crests', x: h.x, z: -this.level, y: 0, n: 2 }); } }
    else if (this.calm > 0) { this.calm--; v = gap < SURGE.keeps ? -1.7 : 0; }
    this.speed += (v - this.speed) * (this.seen ? .07 : .1); this.level = Math.min(SURGE.ends, this.level + this.speed); if (this.seen) this.grasps(w, l);
  }
  /** Up there it is shut: it strikes against it from below, and falls back. */
  private closes(w: World) {
    const c = this.hand; if (++this.shut === 0) { this.speed = 5; this.turns('sinks'); } if (c.s !== 'rests') { c.high -= 7; if (c.high < this.level - GRASP.hides) this.turns('rests'); }
    if (this.shut < 400 && this.level < SURGE.ends && this.speed > 0) { this.level = Math.min(SURGE.ends, this.level + this.speed); if (this.level === SURGE.ends) { this.speed = -.25; w.cue('seastroke', 123.5 * CELL, .8); w.shake(9); w.say({ k: 'own', what: 'hatch', x: 123.5 * CELL, z: -78 * CELL, y: 0, n: 0 }); } } else this.level = Math.max(70 * CELL, this.level - .3);
  }
  /** It comes up to there, all around, and stays until it is told to go. */
  brims(to: number) { this.brim = to; this.seen = true; this.t = Math.max(this.t, SURGE.roars + 1); this.level = Math.max(this.level, to - 170); this.speed = 0; this.turns('rests'); }
  /** From where to where one can see it. */
  get wide(): readonly [number, number] { return this.brim === null ? [SURGE.x0, SURGE.x1] : [SURGE.x0 - 24 * CELL, SURGE.x1 + 26 * CELL]; }
  /** He has been under it, and stands somewhere again. */
  again(at: number) { if (this.t < 0) return; this.level = Math.min(this.level, at - SURGE.back); this.eyes = at; this.speed = 0; this.calm = SURGE.calm; this.hand.s = 'rests'; this.next = GRASP.waits[1] * .6; }

  /* ---------- the hand ---------- */
  private turns(s: Grasp['s']) { this.hand.s = s; this.hand.t = 0; }
  private aims(x: number) { return Math.max(SURGE.x0 + 66, Math.min(SURGE.x1 - 66, x)); }
  /** It only comes where there is nothing but water and air between them. */
  private free(l: Land, x: number, to: number) { for (let y = Math.max(this.level, 0) + 4; y < to; y += 9) for (const s of [-30, 0, 30]) if (l.stone(x + s, y)) return false; return true; }
  private grasps(w: World, l: Land) {
    const c = this.hand, n = GRASP, h = w.hero, feet = h.at! + h.y, low = this.level - n.hides, lv = w.hard; c.t++;
    if (c.s === 'rests') {
      c.high = low; if (--this.next > 0) return; const x = this.aims(h.x), gap = feet - this.level; if (w.scene || w.great || h.hook || gap < 34 || gap > n.top + 34 || Math.abs(x - h.x) > n.near || !this.free(l, x, feet)) { this.next = 14; return; }
      c.x = x; this.turns('gathers'); w.cue('clawrise', x); w.shake(3); w.say({ k: 'own', what: 'crests', x, z: -this.level, y: 0, n: 1 });
    } else if (c.s === 'gathers') { // the tips of its fingers come out of the water first, and for a while they still follow him
      const k = c.t / n.gathers[lv]; if (k < .62) c.x += within(this.aims(h.x) - c.x, n.follows); c.high = low + (n.hides - n.tips) * Math.min(1, k * 1.5) + (k > .62 ? Math.sin(c.t * 1.3) * 1.5 : 0); if (k < 1) return;
      c.from = c.high; c.to = Math.min(feet + 16, this.level + n.top); this.turns('shoots'); w.cue('clawshoot', c.x); w.shake(6); w.say({ k: 'own', what: 'crests', x: c.x, z: -this.level, y: 0, n: 2 });
    } else if (c.s === 'shoots') { const k = Math.min(1, c.t / n.shoots); c.high = c.from + (c.to - c.from) * (1 - (1 - k) ** 2); if (k === 1) this.turns('open'); }
    else if (c.s === 'open') {
      if (c.t < n.open) return; const e = feet + 16 - c.high, near = h.hp > 0 && !w.scene && !h.hook && Math.abs(h.x - c.x) < n.near && e > -n.under && e < n.over; w.cue('clawshut', c.x, near ? .9 : 1.1); w.shake(near ? 11 : 6);
      if (!near || !w.hurt(h, { dmg: n.dmg, from: 0, to: 0, depth: 0, push: 0, stop: 8, shake: 6, breaks: true }, h, h.face)) { this.turns('shut'); return; } this.turns('holds'); this.tugs = 0; if (h.hp > 0) { h.taken = true; h.grip = undefined; h.numb = 0; h.move = ''; w.set(h, 'clutched'); w.cue('seagrab', h.x); }
    } else if (c.s === 'holds') { // it takes him down with it, through planks and all, and only his blade gets him out of there
      if (!h.taken || h.hp <= 0) { this.frees(w, l, 0); this.turns('sinks'); return; } if (w.rage >= 100 && w.take('rage')) { this.frees(w, l, 1); w.begin(); return; }
      if (w.take('attack')) { this.tugs++; c.high += 5; h.x += this.tugs % 2 ? 3 : -3; w.cue('mtug', h.x, .8 + this.tugs * .07); w.cue('flesh', h.x, .5); w.shake(3); w.say({ k: 'own', what: 'gashes', x: h.x + (this.tugs % 2 ? 14 : -14), z: -feet, y: 26, n: 1 }); if (this.tugs >= n.tugs[lv]) { this.frees(w, l, n.flung); this.lets(w, h); return; } }
      c.high += (this.level - 34 - c.high) / Math.max(1, n.drags[lv] - c.t) * Math.min(1, .3 + c.t / n.drags[lv] * 1.4); h.x += within(c.x - h.x, 6); h.lx = h.x; const y = feet + within(c.high - 12 - feet, 9), at = l.under(h.x, feet, 6, true); h.at = at; h.y = Math.max(.1, y - at); h.z = -at; h.vx = h.vy = 0; if (h.y < 1) { this.frees(w, l, n.flung * .6); this.turns('sinks'); }
    } else if (c.s === 'shut') { if (c.t > n.shut) { this.turns('sinks'); w.cue('osink', c.x); } }
    else { c.high -= Math.min(10, c.t * (c.s === 'struck' ? .5 : .2)); if (c.high < low) { this.next = n.waits[lv] * (c.s === 'struck' ? 1.5 : 1); this.turns('rests'); } }
  }
  /** He is his own again, wherever that is, and goes up with what it still had in it. */
  private frees(w: World, l: Land, up: number) { const h = w.hero, feet = h.at! + h.y; if (!h.taken) return; h.taken = undefined; h.at = l.under(h.x, feet, 6); h.y = Math.max(.2, feet - h.at); h.z = -h.at; h.vx = 0; h.vy = up; h.off = FLUNG; h.lets = up > 0 ? 6 : 0; w.flight.n = 0; if (h.hp > 0) { h.move = ''; w.set(h, up > 0 ? 'rise' : 'drop'); } }
  /** It opens, and the sea falls back with it. */
  private lets(w: World, h: Actor) { const c = this.hand; this.turns('struck'); this.calm = 96; this.speed = Math.min(0, this.speed); w.rage = Math.min(100, w.rage + 12); w.shake(9); w.cue('clawcry', c.x); }
  /** His blade meets it, its fingers or its fist: it lets go of everything. */
  cut(w: World, h: Actor, hit: Hit): boolean {
    const c = this.hand; if (c.s !== 'open' && c.s !== 'shut' && !(c.s === 'gathers' && c.t > 16)) return false; const d = (c.x - h.x) * h.face, e = (c.s === 'gathers' ? c.high + 126 : c.high + 10) - h.at! - h.y - 24; if (d < hit.from - GRASP.wide || d > hit.to + GRASP.wide || Math.abs(e) > 74) return false;
    this.lets(w, h); h.freeze = Math.max(h.freeze, 7); w.kick(h.face, 4, 1); w.cue('flesh', c.x, .7); w.say({ k: 'own', what: 'gashes', x: c.x - h.face * 20, z: -(h.at! + h.y), y: 30 + within(e, 30), n: 0 }); return true;
  }
}
