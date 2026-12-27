// Ground with heights: stone he can stand on and can't go through, planks he can jump up through, edges he can hold on to, and depths he can fall into.
// In such a place the street has no depth. Everybody is on one line, `at` says how high the ground under him lies, `y` how high above it he is just now, and `z` is minus `at`: so whatever is drawn at somebody's feet is drawn there.
// What it looks like is in spire.ts. Without a line about drawing or audio, so that tests can climb it.
import { casts, pulls } from './hook';
import { isSmall } from './moves';
import type { Actor, Pad, World } from './world';

/** One field of the plan is so wide and so high. */
export const CELL = 20;
/** How he goes up and comes down: how fast he leaves the ground, what pulls at him on the way up and on the way down, how fast he falls at most, and how much is left of a leap whose key is let go early. `takes`: so much of the speed of what goes up under him he takes along. */
export const LEAP = { up: 7.9, rise: .36, fall: .5, most: 9.4, cut: 2.6, run: 2.55, turns: .17, takes: .5 } as const;
/** For how many ticks he can still leap after the ground has ended. How wide and how tall he is when he looks for a way. */
export const LATE = 7, HALF = 9, TALL = 50;
/** So high `off` is set when something else than his legs has thrown him up: no key ends that sooner. */
export const FLUNG = 900;
/** An edge he can take hold of: how high above his feet his hands are, how far below and above that they still find it, how far beside him, for how long he holds on before he pulls himself up, and how long that takes. `near`: so far his arms draw him to the wall. */
export const GRIP = { hands: 60, less: 22, more: 7, far: 7, waits: 5, pulls: 14, over: 15, again: 16, near: 8 } as const;

/** A piece of ground that moves, gives way or comes and goes: from where to where, how high its top lies, and how thick it is. One can jump up through a plank. */
export interface Slab { id: string; x: number; w: number; top: number; h: number; plank: boolean; on: boolean; /** How far it has moved in this tick. */ dx: number; dy: number; /** How fast it goes up just now: whoever leaps from it takes some of that with him. */ up?: number }
/** A piece of the plan the picture doesn't look out of, in fields: from, to, and from below, to above. */
export interface Room { x0: number; x1: number; y0: number; y1: number; /** How far down the picture goes there at most, in units, if that isn't where the piece ends. */ low?: number }

export class Land {
  readonly cols: number; readonly rows: number; readonly slabs: Slab[] = [];
  /** How high the lower edge of the picture has been moved. And how far he looks up or down. */
  high = 0; private looks = 0; private goal = 0;
  /** How far ahead of him the picture looks, and how fast it goes sideways and up just now: it never starts or stops all at once. */
  private ahead = 0; private pan = 0; private climb = 0;
  /** Where he last stood on something that stays. */ safe = { x: 0, at: 0 };
  private readonly map: readonly string[];
  /** The first line of the plan is its highest one. `#` is stone, `=` a plank, everything else is air. */
  constructor(plan: readonly string[], readonly rooms: readonly Room[], /** Rings his chain can take hold of. */ readonly rings: readonly { x: number; y: number }[] = [], /** Its first column. */ readonly left = 0) { const long = Math.max(...plan.map(r => r.length)); this.rows = plan.length; this.cols = left + long; this.map = [...plan].reverse().map(r => r.padEnd(long, ' ')); }
  get wide() { return this.cols * CELL; }
  /** Where it begins. */
  get from() { return this.left * CELL; }

  /* ---------- where there is something ---------- */
  cell(cx: number, cy: number): string { return cx < this.left || cx >= this.cols ? '#' : cy < 0 || cy >= this.rows ? ' ' : this.map[cy][cx - this.left]; }
  /** Whether a body with its feet there would stand in stone. */
  blocked(x: number, feet: number, half = HALF, tall = TALL): boolean {
    const l = Math.floor((x - half) / CELL), r = Math.floor((x + half - .001) / CELL), low = Math.floor((feet + .5) / CELL), top = Math.floor((feet + tall - .001) / CELL);
    for (let cy = low; cy <= top; cy++) for (let cx = l; cx <= r; cx++) if (this.cell(cx, cy) === '#') return true;
    return this.slabs.some(s => s.on && !s.plank && x + half > s.x && x - half < s.x + s.w && feet + .5 < s.top && feet + tall > s.top - s.h);
  }
  /** How high the ground lies under somebody whose feet are there. Nothing at all: far below everything. `through`: he lets himself fall through planks. */
  under(x: number, feet: number, half = HALF, through = false): number {
    const l = Math.floor((x - half) / CELL), r = Math.floor((x + half - .001) / CELL); let best = -400;
    for (let cy = Math.min(this.rows - 1, Math.floor((feet + .5) / CELL) - 1); cy >= 0 && (cy + 1) * CELL > best; cy--) for (let cx = l; cx <= r; cx++) { const c = this.cell(cx, cy); if (c === '#' || c === '=' && !through) { best = Math.max(best, (cy + 1) * CELL); break; } }
    for (const s of this.slabs) if (s.on && !(through && s.plank) && x + half > s.x && x - half < s.x + s.w && s.top <= feet + .5) best = Math.max(best, s.top);
    return best;
  }
  /** Whether there is no stone on the straight way from there to there. */
  clear(x0: number, y0: number, x1: number, y1: number) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7); for (let i = 1; i < n; i++) if (this.stone(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }
  /** Whether a blade gets from one to the other: chest to chest or head to head, no wall and no shut gate stands between them. */
  meets(w: World, a: Actor, b: Actor) { const y = a.at! + a.y, v = b.at! + b.y, tall = w.tall(b); return this.clear(a.x, y + 30, b.x, v + Math.min(30, tall * .5)) || this.clear(a.x, y + 48, b.x, v + Math.min(48, tall * .8)); }
  /** Whether there is stone at that very point. */
  stone(x: number, y: number) { return this.cell(Math.floor(x / CELL), Math.floor(y / CELL)) === '#' || this.slabs.some(s => s.on && !s.plank && x > s.x && x < s.x + s.w && y < s.top && y > s.top - s.h); }
  /** Whether something stands there into which nobody goes by himself. */
  sharp?: (x: number, at: number) => boolean;
  slab(id: string) { return this.slabs.find(s => s.id === id); }
  /** What he stands on, if it is one of those that move. */
  on(a: Actor) { return a.y > 0 ? undefined : this.slabs.find(s => s.on && s.top === a.at && a.x + HALF > s.x && a.x - HALF < s.x + s.w); }
  /** From where to where somebody can walk from there without falling or running into a wall. */
  reach(x: number, at: number, half = 10): [number, number] {
    const firm = (q: number) => this.under(q, at + 1, 1) === at && !this.blocked(q, at, 1, 40) && !this.sharp?.(q, at); let s = x; for (let n = 1; n <= HALF && !firm(s); n++) s = [x - n, x + n].find(firm) ?? s; // he can stand with one foot over the edge
    let l = s, r = s; while (r - x < 900 && firm(r + 5)) r += 5; while (x - l < 900 && firm(l - 5)) l -= 5; return [Math.min(x, l + half), Math.max(x, r - half)];
  }

  /** Dust rolls along the ground and never out over its edge: where it has to begin to have `far` units before it on that side. Nothing: there is hardly any ground. */
  rolls(x: number, at: number, side: 1 | -1, far: number): number | null { const [l, r] = this.reach(x, at, 0), has = side > 0 ? r - x : x - l; return has >= far ? x : has > far * .45 ? x - side * (far - has) : null; }

  /* ---------- how somebody goes ---------- */
  /** He is put somewhere. */
  stands(a: Actor, x: number, at: number) { a.x = a.lx = x; a.at = this.under(x, at + 1, half(a)); a.y = 0; a.vy = 0; a.z = -a.at; }
  /** One tick of his way. `lands`: what comes of what he was at when his feet touch the ground. */
  travel(w: World, a: Actor, lands: () => void) {
    const wide = half(a), tall = a.who === 'hero' ? TALL : Math.min(70, w.tall(a) * .8), mine = a.who === 'hero'; a.at ??= this.under(a.x, -a.z + 1, wide); a.lx ??= a.x;
    if (a.nailed) return; if (a.hook) { pulls(w, this, a); return; } if (a.grip) { this.holds(w, a); return; }
    // to the side, as far as there is no stone. Whoever has a mind of his own doesn't walk over an edge, but anybody can be thrown over one
    let feet = a.at + a.y; const from = a.lx, on = this.on(a), hangs = a.who === 'shrike' && /^(rise|hang|walk|swoop|perch|starts|held)$/.test(a.move); a.x += a.vx + (on?.dx ?? 0); if (on) feet += on.dy;
    if (a.y <= 0 && !hangs && (mine ? BLOWS.test(a.move) : !/^(hurt|thrown|flung|open|dying|floor)$/.test(a.move) && a.daze <= 0)) { const [l, r] = this.reach(from, a.at, wide); a.x = Math.max(Math.min(l, from), Math.min(Math.max(r, from), a.x)); }
    if (this.blocked(a.x, feet, wide, tall)) { const way = Math.sign(a.x - from); let x = from; if (!this.blocked(x, feet, wide, tall)) while (Math.abs(x - a.x) >= 1 && !this.blocked(x + way, feet, wide, tall)) x += way; else x = this.out(x, feet, wide, tall); a.x = x; a.vx = 0; }
    // up and down
    a.at = this.under(a.x, feet, wide, !!a.falls); if (a.falls) a.falls--; a.y = Math.max(0, feet - a.at);
    if (a.y < .01) a.y = 0;
    if (hangs) a.vy = 0;
    else if (a.y > 0 || a.vy !== 0) {
      if (mine && a.off !== undefined) a.off++; const v = a.vy > 0 ? LEAP.rise : LEAP.fall; let up = a.vy;
      if (up > 0 && this.blocked(a.x, feet + up, wide, tall)) { // a corner over his head pushes him aside, a ceiling stops him
        const aside = [2, 4, 6].flatMap(n => [n, -n]).find(n => !this.blocked(a.x + n, feet + up, wide, tall)); if (aside) a.x += aside; else { up = 0; a.vy = 0; } }
      a.y += up; a.vy = Math.max(-LEAP.most * (a.move === 'plunge' ? 1.3 : 1), a.vy - v * (a.move === 'plunge' ? 1.7 : 1));
      if (a.y <= 0) { const fell = -up; a.y = 0; a.vy = 0; a.vx = 0; a.off = 0; if (!mine && fell > 5.5 && a.hp > 0) { a.hp -= (fell - 5) * 9; w.cue('body', a.x); } lands(); }
    } else { a.vx *= .82; a.off = 0; if (mine && !on) this.safe = this.firm(a) ? { x: a.x, at: a.at } : this.safe; }
    // the ground has ended under him
    if (a.y > 0 && a.vy <= 0 && !hangs) { if (mine) { if (/^(idle|walk|run|land|guard|hold|roll)$/.test(a.move)) { a.off = a.off ? a.off : 1; w.set(a, 'drop'); a.vx = w.held.x * LEAP.run; } else if (/^(cut|quick|dash|slam)/.test(a.move) && a.y > 14) w.set(a, 'drop'); } else if (isSmall(a.who) && a.y > 6 && !/^(thrown|flung|dying|leap|spring|bound|tumble|rise)$/.test(a.move)) { a.move = ''; w.set(a, 'thrown'); } }
    a.lx = a.x; a.z = -a.at; if (mine) this.grabs(w, a);
  }
  /** Somebody is drawn along on a chain, so far in a tick: through the air over every depth, and up whatever stone stands in the way, but never through it. Says whether he comes any further. */
  draws(a: Actor, to: Actor, by: number): boolean {
    const wide = half(a), goal = to.at! + to.y + DRAWN.high, s = Math.sign(to.x - a.x), x = a.x + s * by; let feet = a.at! + a.y;
    if (this.blocked(x, feet, wide, DRAWN.tall)) { feet += DRAWN.climbs; if (feet > goal + DRAWN.over || this.blocked(a.x, feet, wide, DRAWN.tall)) return false; }
    else { a.x = x; const y = feet + Math.max(-DRAWN.climbs, Math.min(DRAWN.climbs, goal - feet)); if (!this.blocked(x, y, wide, DRAWN.tall)) feet = y; }
    a.lx = a.x; a.at = this.under(a.x, feet, wide); a.y = Math.max(0, feet - a.at); a.vy = 0; a.z = -a.at; return true;
  }
  /** Out of the stone into which something has pushed him. */
  private out(x: number, feet: number, wide: number, tall: number) { for (let n = 1; n < 30; n++) for (const s of [n, -n]) if (!this.blocked(x + s, feet, wide, tall)) return x + s; return x; }
  /** Both his feet are on something that stays where it is, and it isn't its last piece. */
  private firm(a: Actor) { return this.under(a.x - 16, a.at! + 1, 2) === a.at && this.under(a.x + 16, a.at! + 1, 2) === a.at && !this.slabs.some(s => s.on && s.top === a.at && a.x + HALF > s.x && a.x - HALF < s.x + s.w); }

  /* ---------- edges ---------- */
  /** His hands are where stone ends. He has to want it: he presses towards it, or he has just struck against it. */
  private grabs(w: World, a: Actor) {
    if (a.lets) { a.lets--; return; } if (a.y <= 0 || a.vy > 1.2 || !/^(rise|float|drop)$/.test(a.move) || w.held.x * a.face <= .2) return;
    const feet = a.at! + a.y, cx = Math.floor((a.x + a.face * (HALF + GRIP.far)) / CELL), hands = feet + GRIP.hands;
    for (let cy = Math.floor((hands + GRIP.more) / CELL) - 1; (cy + 1) * CELL >= hands - GRIP.less; cy--) {
      if (this.cell(cx, cy) !== '#' || this.cell(cx, cy + 1) === '#' || this.cell(cx, cy + 2) === '#' || this.cell(cx, cy + 3) === '#') continue; const top = (cy + 1) * CELL, x = a.face > 0 ? cx * CELL - HALF : (cx + 1) * CELL + HALF;
      if (this.blocked(x, top - GRIP.hands, HALF - 1, GRIP.hands - 4) || this.under(x, top - GRIP.hands + 1, HALF - 1) > top - GRIP.hands + .6) continue;
      a.grip = { x, top, t: 0, up: -1 }; a.vx = a.vy = 0; w.set(a, 'hang'); return;
    }
  }
  /** He hangs there, or pulls himself up. */
  private holds(w: World, a: Actor) {
    const g = a.grip!, p = w.held; g.t++; a.vx = a.vy = 0;
    if (a.move !== 'hang' && a.move !== 'pull') { a.grip = undefined; a.lets = GRIP.again; return; }
    let feet = g.top - GRIP.hands, x = g.x + a.face * GRIP.near * Math.min(1, g.t / 3);
    if (g.up < 0) { if (p.z > .5 || p.x * a.face < -.4) { this.lets(w, a); return; } if (g.t > GRIP.waits && (p.x * a.face > .3 || p.z < -.4) || g.t > 3 && w.take('jump')) { g.up = 0; w.set(a, 'pull'); } }
    if (g.up >= 0) { const k = ++g.up / GRIP.pulls, rise = Math.min(1, k * 1.7), over = Math.max(0, (k - .2) / .8); feet += GRIP.hands * (1 - (1 - rise) ** 2); x += a.face * (HALF + GRIP.over - GRIP.near) * over; if (g.up >= GRIP.pulls) { a.grip = undefined; a.off = 0; this.stands(a, x, g.top); w.set(a, 'land'); return; } }
    a.x = a.lx = x; a.at = this.under(x, feet, HALF - 1); a.y = Math.max(.1, feet - a.at); a.z = -a.at;
  }
  private lets(w: World, a: Actor) { a.grip = undefined; a.lets = GRIP.again; w.set(a, 'drop'); }

  /* ---------- his keys ---------- */
  /** He leaps at once, also just after the ground has ended; lets himself fall through planks; and a leap ends sooner if its key is let go. */
  keys(w: World, p: Pad): Pad {
    const h = w.hero, free = /^(idle|walk|run|land|guard|hold)$/.test(h.move) || !!w.now(h).free && h.y <= 0, late = h.move === 'drop' && (h.off ?? 99) > 0 && (h.off ?? 99) <= LATE && h.vy <= 0;
    p = { ...p, z: 0 }; if (h.numb) { h.numb--; return { ...p, x: 0, attack: false, guard: false, jump: false }; } if (h.hook || h.freeze <= 0 && casts(w, this, h, p)) return { ...p, attack: false, guard: false, jump: false }; if (h.grip || h.freeze > 0) return { ...p, attack: false, guard: false };
    if ((free && h.y <= 0 || late) && !(p.guard && !late) && w.take('jump')) {
      if (w.held.z > .5 && h.y <= 0 && this.under(h.x, h.at! + .4, HALF, true) < h.at! - 1) { h.falls = 12; h.y = .2; h.vy = -1.2; w.set(h, 'drop'); w.cue('cloth', h.x); return p; }
      if (Math.abs(p.x) > .2) h.face = p.x > 0 ? 1 : -1; h.vy = LEAP.up + (this.on(h)?.up ?? 0) * LEAP.takes; h.y = Math.max(h.y, .1); h.vx = Math.abs(p.x) > .2 ? Math.sign(p.x) * LEAP.run * Math.min(1, Math.abs(p.x) * 1.4) : 0; h.off = 99; w.set(h, 'rise'); return p;
    }
    if (/^(rise|float|drop)$/.test(h.move)) { if (!p.jump && h.vy > LEAP.cut && (h.off ?? 0) < FLUNG) h.vy = LEAP.cut; h.vx += (p.x * LEAP.run - h.vx) * LEAP.turns; }
    return p;
  }

  /* ---------- the picture ---------- */
  private room(x: number, at: number) { return this.rooms.find(r => x >= r.x0 * CELL && x < r.x1 * CELL && at >= r.y0 * CELL && at < r.y1 * CELL); }
  /** Where the left edge of the picture wants to be: it stays in his room. */
  eye(w: World) {
    const h = w.hero, y = h.at! + h.y, r = this.room(h.x, y) ?? this.rooms[0], l = r.x0 * CELL, e = Math.max(l, r.x1 * CELL - 640), by = h.x - 320;
    for (const [end, stop, s] of [[r.x1 * CELL, e, 1], [l, l, -1]] as const) { const d = (end - h.x) * s; if (d < DOOR && this.room(end + s, y) && this.through(h.x, end, h.at!)) return stop + (by - stop) * (1 - d / DOOR); }
    return Math.max(l, Math.min(e, by + this.ahead));
  }
  /** The picture goes with him. Whoever turns round in a fight doesn't throw it from side to side. */
  pans(w: World) { this.ahead += (w.hero.face * PIC.ahead - this.ahead) * PIC.turns; this.pan += ((this.eye(w) - w.cam) * PIC.goes - this.pan) * PIC.soft; w.cam += this.pan; }
  /** Whether one can walk from there to there on that floor. */
  private through(x: number, to: number, at: number) { const s = to < x ? -1 : 1; for (let q = x; (to - q) * s > 0; q += 8 * s) if (this.blocked(q, at, 1, 30)) return false; return true; }
  /** It goes up and down with him once he stands somewhere else, and at once if he would be too near its edge. */
  sees(w: World, now = false) {
    const h = w.hero, feet = (h.at ?? 0) + h.y; if (w.great) { const d = feet + 30 - this.high; this.goal = feet; this.high += Math.sign(d) * Math.min(Math.abs(d) * .14, 8); return; } // a great blow has the whole picture, and he stands in the middle of it
    const r = this.room(h.x, feet) ?? this.rooms[0], still = h.y <= 0 && Math.abs(w.held.z) > .5 && /^(idle)$/.test(h.move); this.looks += ((still ? -Math.sign(w.held.z) * 92 : 0) - this.looks) * .06;
    if (h.y <= 0 || h.grip || now) this.goal = feet; else if (feet < this.goal - 24) this.goal = feet + 24; else if (feet > this.goal + 118) this.goal = feet - 118;
    const fast = h.y > 0 && !h.grip && !h.hook ? Math.max(0, Math.min(1, (-h.vy - 4) / 5)) : 0; // whoever falls sees what is under him
    const lo = r.low ?? r.y0 * CELL + FOOT, hi = Math.max(lo, r.y1 * CELL - (360 - FOOT)), at = Math.max(lo, Math.min(hi, this.goal + this.looks + 30 - PIC.falls * fast)); if (now) { this.high = at; this.climb = this.pan = 0; this.ahead = h.face * PIC.ahead; return; }
    const d = at - this.high; this.climb += (Math.sign(d) * Math.min(Math.abs(d) * (PIC.rises + .04 * fast), 7 + 7 * fast) - this.climb) * PIC.soft; this.high += this.climb;
  }
}
/** So far before the end of a room the picture begins to go through the doorway with him: in the doorway he stands in its middle. */
const DOOR = 130;
/** So far ahead of him the picture looks and so quickly it turns its look when he turns; so quickly it goes after him sideways and up and down, and how softly it starts and stops; and so far under him it looks when he falls. */
const PIC = { ahead: 34, turns: .05, goes: .09, rises: .1, soft: .3, falls: 70 } as const;
/** What carries him forward and stops where the ground does. */
const BLOWS = /^(cut\d|quick\d|haul\d|stab|slam|guard|parry|hurt|land|howl|rage|yank)$/;
/** With the picture on the ground of the plan, this much of what lies below his line is seen: the figures' line is 262 units down. */
export const FOOT = 98;
/** Whoever hangs on the chain: how high over the ground he comes in, how fast he goes up and down on the way, how tall he is then, and how high a wall may be over which he is still drawn. */
const DRAWN = { high: 5, climbs: 8, tall: 36, over: 58 } as const;
const half = (a: Actor) => a.who === 'hero' ? HALF : a.who === 'giant' || a.who === 'morrow' ? 24 : 9;
