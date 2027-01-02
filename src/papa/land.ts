// Ground with heights: stone he can stand on and can't go through, planks he can jump up through, edges he can hold on to, and depths he can fall into.
// In such a place the street has no depth. Everybody is on one line, `at` says how high the ground under him lies, `y` how high above it he is just now, and `z` is minus `at`: so whatever is drawn at somebody's feet is drawn there.
// What it looks like is in spire.ts. Without a line about drawing or audio, so that tests can climb it.
import { begins, short, strikes } from './bounds';
import { casts, pulls } from './hook';
import { isSmall, type Hit } from './moves';
import { hangs as roped } from './snare';
import type { Actor, Pad, World } from './world';

/** One field of the plan is so wide and so high. */
export const CELL = 20;
/** How he goes up and comes down: how fast he leaves the ground, what pulls at him on the way up and on the way down, how fast he falls at most, and how much is left of a leap whose key is let go early. `takes`: so much of the speed of what goes up under him he takes along. */
export const LEAP = { up: 7.9, rise: .36, fall: .5, most: 9.4, cut: 2.6, run: 2.55, turns: .17, takes: .5 } as const;
/** The second leap out of the air: how fast it takes him up, and how many ticks before the ground it is too late for it. And out of what he can do it. */
export const EDDY = { up: 7.2, near: 4 } as const; const WHEELS = /^(rise|float|drop|air\w+|skim|hail|heave)$/;
/** For how many ticks he can still leap after the ground has ended. How wide and how tall he is when he looks for a way. */
export const LATE = 7, HALF = 9, TALL = 50;
/** So tall he is with his head up. In the air no ceiling lets more of him through than that; if only his head is in the way he ducks under the stone, so far in a tick. */
const HEAD = 62, DUCKS = 3;
/** So much room he takes up before him besides, so that nothing of him is in a wall: on the run, in the air, in his roll and while he strikes in the air. And so far he gives way in a tick. */
const ROOM: readonly (readonly [RegExp, number])[] = [[/^(run|walk|rise|float|drop|eddy)$/, 15], [/^roll$/, 23], [/^(air|cut6|dive|plunge)/, 21]], GIVES = 2;
/** Whoever is struck or lies there is drawn behind his feet: so far a wall has to be behind him then, so far the ground goes on there, and so far he is thrown back from the wall in a tick. */
const BEHIND: readonly (readonly [RegExp, wall: number, ground: number])[] = [[/^hurt$/, 52, 30], [/^thrown$/, 46, 0], [/^floor$/, 62, 40]], BOUNCES = 5, /** And so far a wall is behind him in the air: his cloak and he himself hang back there. */ TRAILS = 28;
/** How far those who lie there reach to either side. */
const LIES = /^(hurt|floor|dying|rise)$/, LONG: Partial<Record<Actor['who'], number>> = { fisher: 37, hound: 28, whaler: 33, bearer: 35, jailer: 30, shrike: 28 };
/** Whoever leaps at a plank from below or from beside it and would come through it with his head at least gets his feet onto it too: so much is missing at most, so far ahead of him it counts, so fast he may be falling already, and so much faster he gets in a tick, so that nobody sees it. */
export const HELPS = { misses: 42, ahead: 34, falls: 2.4, more: .7 } as const;
/** So he only flies. */
const AIRY = /^(rise|float|drop|eddy)$/;
/** So high `off` is set when something else than his legs has thrown him up: no key ends that sooner. */
export const FLUNG = 900;
/** An edge he can take hold of: how high above his feet his hand is, how far below and above that it still finds it, how far beside him. `comes`: in so many ticks he is where he hangs; `swings`: so long his body swings before he can do anything else, `rests`: and so long until he only hangs there. `pulls`: so long he needs to go over it, and `over`: so far behind the edge he stands then. `near`: so far his arm draws him to the wall. `wants`: for so many ticks after he has gone towards it he still wants to have it. `low`: with less than that under it he doesn't hang there, he goes over it at once. */
export const GRIP = { /** Up to so far over his boots, a good way over his chest, an edge is one he only has to heave himself onto, and from this far on; he does it once he no longer rises faster than that. */ chest: 50, knee: 3, slows: 2.6, /** Under these heights he only has to reach for it, and in the first of those drawings he is still so far away from it. */ reach: [25, 50], short: 10, /** The edge he has only just stepped off doesn't take him back at once. */ left: 34, hands: 60, less: 13, more: 7, far: 7, wants: 16, comes: 4, swings: 8, rests: 23, pulls: 23, over: [21, 15, 11], again: 16, near: 8, low: 98 } as const;

/** So far under the edge his boots are in every drawing in which he heaves himself up. */
const BOOTS: Readonly<Record<string, number>> = { Lm4: 57, Lm5: 51, Lm6: 45, Lm7: 38, Lm8: 33, Lm9: 28, Lm10: 22, Lm11: 15, Lm12: 9, Lm13: 5, Lm14: 3, Lm15: 0, Ln1: 14, Ln2: 14, Ln3: 14, Ln4: 14, Ln5: 38, Ln6: 38, Ln7: 38, Ln8: 38 };
/** A piece of ground that moves, gives way or comes and goes: from where to where, how high its top lies, and how thick it is. One can jump up through a plank. */
export interface Slab { id: string; x: number; w: number; top: number; h: number; plank: boolean; on: boolean; /** No hand holds on to it. */ bare?: boolean; /** How far it has moved in this tick. */ dx: number; dy: number; /** How fast it goes up just now: whoever leaps from it takes some of that with him. */ up?: number }
/** Somebody's hand on an edge: where he hangs, how high it is, for how long he has been there, and how long ago he began to pull himself over it. `on`: what it belongs to, if that moves. `from`: where he came from, seen from there. */
export interface Grasp { x: number; top: number; t: number; up: number; on?: Slab; low: boolean; /** He never hangs there: so far his boots are under the edge in each of the drawings. */ heave?: true; from: readonly [number, number] }
/** A piece of the plan the picture doesn't look out of, in fields: from, to, and from below, to above. */
export interface Room { x0: number; x1: number; y0: number; y1: number; /** How far down the picture goes there at most, in units, if that isn't where the piece ends. */ low?: number; /** Above that height it goes this far to the left instead: there is a hollow in the wall. */ more?: readonly [y: number, x0: number] }

export class Land {
  readonly cols: number; readonly rows: number; readonly slabs: Slab[] = [];
  /** How high the lower edge of the picture has been moved. And how far he looks up or down. */
  high = 0; /** How far down it looks to what comes after him. */ lower = 0; private looks = 0; private goal = 0;
  /** How far ahead of him the picture looks, and how fast it goes sideways and up just now: it never starts or stops all at once. */
  private ahead = 0; private pan = 0; private climb = 0;
  /** For how long he hasn't gone the way he looks. */ private comes = 99;
  /** Where he last stood on something that stays. */ safe = { x: 0, at: 0 };
  private readonly map: readonly string[];
  /** The first line of the plan is its highest one. `#` is stone, `=` a plank, everything else is air. */
  constructor(plan: readonly string[], readonly rooms: readonly Room[], /** Rings his chain can take hold of. */ readonly rings: readonly { x: number; y: number; /** To which side he always leaves it. */ dir?: 1 | -1 }[] = [], /** Its first column. */ readonly left = 0) { const long = Math.max(...plan.map(r => r.length)); this.rows = plan.length; this.cols = left + long; this.map = [...plan].reverse().map(r => r.padEnd(long, ' ')); }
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
    const round = this.bend?.(x, feet); if (round != null && round <= feet + 14) best = Math.max(best, round); return best;
  }
  /** Whether there is no stone on the straight way from there to there. */
  clear(x0: number, y0: number, x1: number, y1: number) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7); for (let i = 1; i < n; i++) if (this.stone(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }
  /** Whether a blade gets from one to the other: chest to chest or head to head, no wall and no shut gate stands between them. */
  meets(w: World, a: Actor, b: Actor) { if (b.who === 'ram') return true; /* it is a wall itself */ const y = a.at! + a.y, v = b.at! + b.y, tall = w.tall(b); return this.clear(a.x, y + 30, b.x, v + Math.min(30, tall * .5)) || this.clear(a.x, y + 48, b.x, v + Math.min(48, tall * .8)); }
  /** Whether there is stone at that very point. */
  stone(x: number, y: number) { return this.cell(Math.floor(x / CELL), Math.floor(y / CELL)) === '#' || this.slabs.some(s => s.on && !s.plank && x > s.x && x < s.x + s.w && y < s.top && y > s.top - s.h); }
  /** How high the water stands there: under it no ring holds a chain. */
  tide?: (x: number) => number;
  /** Whether something stands there into which nobody goes by himself. */
  sharp?: (x: number, at: number) => boolean;
  /** The ground is round there, as in a wheel: how high it is at that point, or nothing. Whoever stands on it stays on it uphill and down, and what lies on it lies along it (drum.ts). */
  bend?: (x: number, /** Where the feet are of whoever asks: more than one of them can lie over the other. */ feet?: number) => number | null;
  /** How much higher the feet of the one are than those of the other. On round ground only what is over the ground counts. */
  apart(a: Actor, b: Actor) { return this.bend && this.bend(a.x, a.at! + a.y) !== null && this.bend(b.x, b.at! + b.y) !== null ? b.y - a.y : b.y - b.z - a.y + a.z; }
  slab(id: string) { return this.slabs.find(s => s.id === id); }
  /** What he stands on, if it is one of those that move. */
  on(a: Actor) { return a.y > 0 ? undefined : this.slabs.find(s => s.on && s.top === a.at && a.x + HALF > s.x && a.x - HALF < s.x + s.w); }
  /** From where to where somebody can walk from there without falling or running into a wall. */
  reach(x: number, at: number, half = 10): [number, number] {
    if (this.bend?.(x, at) != null) { let l = x, r = x, y: number | null = at; while (x - l < 900 && (y = this.bend(l - 5, y)) != null) l -= 5; y = at; while (r - x < 900 && (y = this.bend(r + 5, y)) != null) r += 5; return [Math.min(x, l + half), Math.max(x, r - half)]; } const firm = (q: number) => this.under(q, at + 1, 1) === at && !this.blocked(q, at, 1, 40) && !this.sharp?.(q, at); let s = x; for (let n = 1; n <= HALF && !firm(s); n++) s = [x - n, x + n].find(firm) ?? s; // he can stand with one foot over the edge
    let l = s, r = s; while (r - x < 900 && firm(r + 5)) r += 5; while (x - l < 900 && firm(l - 5)) l -= 5; return [Math.min(x, l + half), Math.max(x, r - half)];
  }

  /** Where the ground under somebody ends to either side, but no further away than that. */
  ends(x: number, at: number, far: number): [number, number] {
    const firm = (q: number) => this.bend?.(q, at) != null || this.under(q, at + 1, 1) === at; let a = x, b = x; if (!firm(x)) { const n = [4, -4, 8, -8].find(d => firm(x + d)); if (n === undefined) return [x, x]; a = b = x + n; }
    while (b - x < far && firm(b + 3)) b += 3; while (x - a < far && firm(a - 3)) a -= 3; return [a, b];
  }
  /** Whether the ground lies open there: at that height, and with air over it. */
  open(x: number, at: number) { return this.bend?.(x, at) != null || this.under(x, at + 1, 4) === at && !this.stone(x, at + 4); }
  /** Dust rolls along the ground and never out over its edge: where it has to begin to have `far` units before it on that side. Nothing: there is hardly any ground. */
  rolls(x: number, at: number, side: 1 | -1, far: number): number | null { const [l, r] = this.reach(x, at, 0), has = side > 0 ? r - x : x - l; return has >= far ? x : has > far * .45 ? x - side * (far - has) : null; }

  /* ---------- how somebody goes ---------- */
  /** He is put somewhere. */
  stands(a: Actor, x: number, at: number) { a.x = a.lx = x; a.at = this.under(x, at + 1, half(a)); a.y = 0; a.vy = 0; a.z = -a.at; }
  /** One tick of his way. `lands`: what comes of what he was at when his feet touch the ground. */
  travel(w: World, a: Actor, lands: () => void) {
    const wide = half(a), tall = a.who === 'hero' ? TALL : Math.min(70, w.tall(a) * .8), mine = a.who === 'hero'; a.at ??= this.under(a.x, -a.z + 1, wide); a.lx ??= a.x;
    if (a.nailed || a.taken) return; if (a.hook) { pulls(w, this, a); return; } if (a.grip) { this.holds(w, a); return; }
    // to the side, as far as there is no stone. Whoever has a mind of his own doesn't walk over an edge, but anybody can be thrown over one
    if (a.y <= 0 && a.vy <= 0) { const r = this.bend?.(a.x, a.at); if (r != null && Math.abs(r - a.at) < STEP) a.at = r; } let feet = a.at + a.y; const from = a.lx, on = this.on(a), hangs = a.who === 'shrike' && /^(rise|hang|walk|swoop|perch|starts|held)$/.test(a.move) || roped(a); a.x += a.vx + (on?.dx ?? 0); if (on) feet += on.dy;
    if (a.y <= 0 && !hangs && (mine ? BLOWS.test(a.move) : !/^(hurt|thrown|flung|open|dying|floor)$/.test(a.move) && a.daze <= 0)) { const [l, r] = this.reach(from, a.at, wide); a.x = Math.max(Math.min(l, from), Math.min(Math.max(r, from), a.x)); }
    if (this.blocked(a.x, feet, wide, tall)) { const way = Math.sign(a.x - from); let x = from; if (!this.blocked(x, feet, wide, tall)) while (Math.abs(x - a.x) >= 1 && !this.blocked(x + way, feet, wide, tall)) x += way; else x = this.out(x, feet, wide, tall); a.x = x; a.vx = 0; }
    if (mine && a.y > 0 && a.vy < -HELPS.falls && !a.falls && w.held.z <= .5 && AIRY.test(a.move)) this.meetsEnd(a, from, feet);
    if (mine) { this.shies(a, feet); if (a.y <= 0 && !a.falls) this.foots(w, a, from); else if (!a.falls && this.blocked(a.x, feet, wide, HEAD) && !this.blocked(a.x, feet - DUCKS, wide, TALL)) { feet -= DUCKS; a.vy = Math.min(a.vy, 0); } } else if (a.y <= 0 && LIES.test(a.move)) this.tumbles(a, feet);
    // up and down
    const walks = a.y <= 0 && a.vy <= 0 && !hangs ? this.bend?.(a.x, feet) : null; if (walks != null && Math.abs(walks - feet) < STEP) feet = Math.max(walks, this.under(a.x, feet, wide, !!a.falls)); a.at = this.under(a.x, feet, wide, !!a.falls); if (a.falls) a.falls--; a.y = Math.max(0, feet - a.at);
    if (a.y < .01) a.y = 0;
    if (hangs) a.vy = 0;
    else if (a.y > 0 || a.vy !== 0) {
      if (mine && a.off !== undefined) a.off++; const v = a.vy > 0 ? LEAP.rise : LEAP.fall; let up = a.vy;
      const high = mine ? HEAD : tall; if (up > 0 && this.blocked(a.x, feet + up, wide, high)) { // a corner over his head pushes him aside, a ceiling stops him
        const aside = [2, 4, 6].flatMap(n => [n, -n]).find(n => !this.blocked(a.x + n, feet + up, wide, high)); if (aside) a.x += aside; else { up = 0; a.vy = 0; } }
      a.y += up; a.vy = Math.max(-LEAP.most * (a.move === 'plunge' ? 1.3 : 1), a.vy - v * (a.move === 'plunge' ? 1.7 : 1));
      if (a.y <= 0) { const fell = -up; a.y = 0; a.vy = 0; a.vx = 0; a.off = 0; if (!mine && isSmall(a.who) && fell > 5.5 && a.hp > 0) { a.hp -= (fell - 5) * 9; w.cue('body', a.x); } lands(); }
    } else { a.vx *= .82; a.off = 0; if (mine && !on) this.safe = this.firm(a) ? { x: a.x, at: a.at } : this.safe; }
    // the ground has ended under him
    if (a.y > 0 && a.vy <= 0 && !hangs) { if (mine) { if (/^(idle|walk|run|land|guard|hold|roll|pull|scales\d?)$/.test(a.move)) { a.off = a.off ? a.off : 1; w.set(a, 'drop'); a.vx = w.held.x * LEAP.run; } else if (/^(cut|quick|dash|slam)/.test(a.move) && a.y > 14) w.set(a, 'drop'); } else if (isSmall(a.who) && a.y > 6 && !/^(thrown|flung|dying|leap|spring|bound|tumble|rise)$/.test(a.move)) { a.move = ''; w.set(a, 'thrown'); } }
    a.lx = a.x; a.z = -a.at; if (mine) this.grabs(w, a);
  }
  /** Whoever comes down beside a plank and is already too low for it doesn't fly on through the wood: he falls along its end, and there his hands find it. */
  private meetsEnd(a: Actor, from: number, feet: number) {
    const way = Math.sign(a.x - from) as 1 | -1 | 0; if (!way || way !== a.face) return; const stops = (end: number, top: number) => { if (feet < top - 2 && feet + HEAD > top && (end - from) * way >= HALF - 1 && (end - a.x) * way < HALF) a.x = end - way * HALF; }, cx = Math.floor((a.x + way * HALF) / CELL);
    for (let cy = Math.floor(feet / CELL); cy * CELL < feet + HEAD; cy++) if (this.cell(cx, cy) === '=' && !/[=#]/.test(this.cell(cx - way, cy))) stops((way > 0 ? cx : cx + 1) * CELL, (cy + 1) * CELL);
    for (const s of this.slabs) if (s.on && s.plank) stops(way > 0 ? s.x : s.x + s.w, s.top);
  }
  /** He keeps the room before him that what he is at takes up, as long as there is some behind him. */
  private shies(a: Actor, feet: number) {
    const s = BEHIND.find(([r]) => r.test(a.move)); if (s) {
      const f = a.face; let d = HALF; while (d < s[1] && ![6, 24, 44].some(y => this.stone(a.x - f * d, feet + y))) d++; let by = s[1] - d; if (a.y <= 0 && s[2]) { const [l, r] = this.ends(a.x, a.at!, s[2]); by = Math.max(by, s[2] - (f > 0 ? a.x - l : r - a.x)); }
      for (let n = Math.min(BOUNCES, by); n > 0; n--) if (!this.blocked(a.x + f * n, feet) && (a.y > 0 || this.under(a.x + f * n, a.at! + 1, 1) === a.at)) { a.x += f * n; if (a.vx * f < 0) a.vx = 0; break; } return;
    }
    const need = ROOM.find(([r]) => r.test(a.move))?.[1]; if (!need) return; const f = a.face; let d = HALF; if (a.y > 0 && !a.falls) { let q = HALF; while (q < TRAILS && ![12, 30, 48].some(y => this.stone(a.x - f * q, feet + y))) q++; const by = Math.min(GIVES, TRAILS - q); if (by > 0 && !this.blocked(a.x + f * (need - HALF + by), feet)) { a.x += f * by; return; } }
    while (d < need && ![12, 30, 48].some(y => this.stone(a.x + f * d, feet + y))) d++;
    const by = Math.min(GIVES, need - d); if (by > 0 && !this.blocked(a.x - f * by, feet) && (a.y > 0 || this.under(a.x - f * by, a.at! + 1) === a.at)) a.x -= f * by;
  }
  /** Whoever goes down beside a wall comes to lie in front of it and not in it. */
  private tumbles(a: Actor, feet: number) {
    const need = LONG[a.who]; if (!need) return; for (const f of [1, -1]) { let d = 6; while (d < need && ![6, 18, 34].some(y => this.stone(a.x - f * d, feet + y))) d++; if (d >= need) continue;
      for (let n = Math.min(BOUNCES, need - d); n > 0; n--) if (!this.blocked(a.x + f * n, feet) && this.under(a.x + f * n, a.at! + 1, 1) === a.at) { a.x += f * n; if (a.vx * f < 0) a.vx = 0; return; } }
  }
  /** Nobody stands on air: whoever has stopped with a foot over the edge draws it back, and a blow for which he sets one foot far out begins further away from there. And nobody strikes with his head in a wall. */
  private foots(w: World, a: Actor, from: number) {
    const t = TOES.find(([r]) => r.test(a.move)); if (!t || t[2] < 1 && Math.abs(w.held.x) > .2) return; const f = a.face, [l, r] = this.ends(a.x, a.at!, t[1] + 14), room = (f > 0 ? a.x - l : r - a.x) - 10;
    let near = 0; for (let d = HALF; d < t[3] && !near; d++) if (this.stone(a.x + f * d, a.at! + 30) || this.stone(a.x + f * d, a.at! + 48)) near = t[3] - d; if (near) { const back = Math.max(0, Math.min(near, (a.x - from) * f)); a.x -= f * back; near -= back; } // no step of his takes him any closer
    const by = Math.min(Math.max(near, t[1] - (f > 0 ? r - a.x : a.x - l)), room, t[2]); if (by > 0 && !this.blocked(a.x - f * by, a.at!, HALF, TALL)) a.x -= f * by;
  }
  /** What becomes of a blow he begins there, and what his blade meets besides flesh (bounds.ts). */
  begins(a: Actor, move: string) { return begins(this, a, move); }
  strikes(w: World, a: Actor, hit: Hit) { strikes(w, this, a, hit); }
  short(a: Actor, runs: boolean) { return short(this, a, runs); }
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
  /** His hand is where stone or a plank ends: he takes hold of it. He has to have come towards it, or to look up; and nobody holds on who wants to go down or away. */
  private grabs(w: World, a: Actor) {
    const goes = w.held.x * a.face; this.comes = goes > .2 || w.held.z < -.4 ? 0 : goes < -.2 ? 99 : this.comes + 1;
    if (a.lets) { a.lets--; return; } if (this.heaves(w, a)) return; if (this.comes > GRIP.wants || a.y <= 0 || a.vy > 1.2 || !AIRY.test(a.move) || w.held.z > .5) return;
    const feet = a.at! + a.y, hands = feet + GRIP.hands, e = this.edge(a.x, a.face, hands); if (!e) return; const x = e.x - a.face * HALF, under = this.under(x, e.top - GRIP.hands + 1, HALF - 1);
    if (this.blocked(x, e.top - GRIP.hands, HALF - 1, GRIP.hands - 4) || under > e.top - GRIP.hands + .6 || !GRIP.over.some(n => !this.blocked(e.x + a.face * n, e.top, HALF - 1))) return;
    a.grip = { x, top: e.top, t: 0, up: -1, on: e.on, low: under > e.top - GRIP.low, from: [a.x - x - a.face * GRIP.near, feet - e.top + GRIP.hands] }; a.vx = a.vy = 0; w.set(a, 'clings'); w.cue('body', e.x, 1.3, .45); w.say({ k: 'own', what: 'grit', x: e.x, z: -e.top, y: 0, n: 6 });
  }
  /** Where he last stood. */
  private stood: [number, number] = [0, -1];
  /** With half of him or more over the edge he doesn't fall past it and hangs there: he puts both hands on it and goes up. Whoever gets over it by himself just flies on. */
  private heaves(w: World, a: Actor): boolean {
    if (a.y <= 0) this.stood = [a.x, a.at!];
    if (this.comes > GRIP.wants || a.y <= 0 || a.vy > GRIP.slows || !AIRY.test(a.move) || w.held.z > .5 || (a.off ?? 0) >= FLUNG && a.vy > 0) return false; const feet = a.at! + a.y, flies = feet + (a.vy > 0 ? a.vy * a.vy / (2 * LEAP.rise) : 0), f = a.face;
    for (const hands of [feet + 51, feet + 34, feet + 14]) {
      const e = this.edge(a.x, f, hands), up = e ? e.top - feet : 0; if (!e || up < GRIP.knee || up > GRIP.chest || flies > e.top + 1 || Math.abs(e.top - this.stood[1]) < 8 && Math.abs(e.x - this.stood[0]) < GRIP.left || a.vy > 0 && this.under(e.x + f * 4, e.top + 1, 1) === e.top && !this.stone(e.x + f * 4, e.top - 4)) continue;
      const x = e.x - f * HALF; if (this.blocked(x, feet, HALF - 1, e.top - feet) || !GRIP.over.some(n => !this.blocked(e.x + f * n, e.top, HALF - 1))) continue;
      a.vx = a.vy = 0; a.grip = { x, top: e.top, t: 0, up: 0, on: e.on, low: true, heave: true, from: [0, 0] }; const fresh = AIRY.test(a.move) && a.vy > -7; w.set(a, !fresh || up > GRIP.reach[1] ? 'scales' : up > GRIP.reach[0] ? 'scales1' : 'scales2'); const steps = w.def(a).steps, ln = a.move !== 'scales'; while (!ln && a.step < steps.length - 1 && (BOOTS[steps[a.step].pic] ?? 0) > up + 3) a.step++;
      a.grip.from = [a.x - x - f * (GRIP.near - (ln ? GRIP.short : 0)), e.top - feet - (BOOTS[steps[a.step].pic] ?? 0)]; w.cue('body', e.x, 1.2, .5); w.cue('effort', a.x, 1.05, .8); w.say({ k: 'own', what: 'grit', x: e.x, z: -e.top, y: 0, n: 4 }); return true;
    }
    return false;
  }
  /** Whether his hand would find one where he is, with room for him to hang there and to get over it. */
  finds(a: Actor) { const hands = a.at! + a.y + GRIP.hands, e = this.edge(a.x, a.face, hands); return !!e && !this.blocked(e.x - a.face * HALF, e.top - GRIP.hands, HALF - 1, GRIP.hands - 4) && GRIP.over.some(n => !this.blocked(e.x + a.face * n, e.top, HALF - 1)); }
  /** The edge a hand finds there, on that side: of stone with air over it, of a plank with none before it, or of a piece of ground that moves. */
  private edge(x: number, face: 1 | -1, hands: number): { x: number; top: number; on?: Slab } | null {
    const cx = Math.floor((x + face * (HALF + GRIP.far)) / CELL), at = face > 0 ? cx * CELL : (cx + 1) * CELL, finds = (top: number) => hands >= top - GRIP.more && hands <= top + GRIP.less;
    for (let cy = Math.floor((hands + GRIP.more) / CELL) - 1; (cy + 1) * CELL >= hands - GRIP.less; cy--) {
      const c = this.cell(cx, cy), before = this.cell(cx - face, cy), top = (cy + 1) * CELL; if (!finds(top) || (at - x) * face < 0) continue;
      if (c === '#' ? [1, 2, 3].every(n => this.cell(cx, cy + n) !== '#') : c === '=' && before !== '=' && before !== '#') return { x: at, top };
    }
    for (const s of this.slabs) { const e = face > 0 ? s.x : s.x + s.w, d = (e - x) * face; if (s.on && !s.bare && d >= 0 && d <= HALF + GRIP.far && finds(s.top) && !this.blocked(e - face * HALF, s.top - GRIP.hands, HALF - 1, GRIP.hands - 4)) return { x: e, top: s.top, on: s }; }
    return null;
  }
  /** He hangs there until he is told: up or a leap, and he pulls himself over it; down or away from it, and he lets go. */
  private holds(w: World, a: Actor) {
    const g = a.grip!, p = w.held; g.t++; a.vx = a.vy = 0;
    if (!/^(clings|hang|pull|scales\d?)$/.test(a.move)) { a.grip = undefined; a.lets = GRIP.again; return; }
    if (g.on) { if (!g.on.on) { this.lets(w, a); return; } g.x = (a.face > 0 ? g.on.x : g.on.x + g.on.w) - a.face * HALF; g.top = g.on.top; if (this.blocked(g.x, g.top - GRIP.hands, HALF - 2, GRIP.hands - 6)) { this.lets(w, a); return; } }
    if (g.heave) {
      const e = g.x + a.face * HALF, b = BOOTS[w.now(a).pic]; if (b === undefined) { a.grip = undefined; a.off = 0; this.stands(a, e + a.face * (GRIP.over.find(n => !this.blocked(e + a.face * n, g.top)) ?? HALF), g.top); return; }
      const k = Math.max(0, 1 - g.t / GRIP.comes) ** 2, x = g.x + a.face * GRIP.near + g.from[0] * k, feet = g.top - b - g.from[1] * k; a.x = a.lx = x; a.at = this.under(x, feet, HALF - 1); a.y = Math.max(.1, feet - a.at); a.z = -a.at; return;
    }
    if (g.up < 0) {
      if (p.z > .5 || p.x * a.face < -.4) { this.lets(w, a); return; }
      if (g.low ? g.t > GRIP.comes : g.t >= GRIP.swings && (p.z < -.4 || w.take('jump'))) { g.up = 0; w.set(a, 'pull'); } else if (g.t === GRIP.swings) w.say({ k: 'own', what: 'grit', x: g.x + a.face * HALF, z: -g.top + 34, y: 0, n: 3 }); else if (g.t >= GRIP.rests && a.move !== 'hang') w.set(a, 'hang');
    }
    if (g.up >= 0 && g.up++ >= GRIP.pulls) { const e = g.x + a.face * HALF; a.grip = undefined; a.off = 0; this.stands(a, e + a.face * (GRIP.over.find(n => !this.blocked(e + a.face * n, g.top)) ?? HALF), g.top); return; }
    const k = Math.max(0, 1 - g.t / GRIP.comes) ** 2, x = g.x + a.face * GRIP.near + g.from[0] * k, feet = g.top - GRIP.hands + g.from[1] * k;
    a.x = a.lx = x; a.at = this.under(x, feet, HALF - 1); a.y = Math.max(.1, feet - a.at); a.z = -a.at;
  }
  /** Whether there is a wall right before him on that side: nobody runs on the spot against it. */
  private faces(a: Actor, side: 1 | -1) { return [12, 30, 46].some(y => this.stone(a.x + side * 17, a.at! + y)); }
  /** For a moment after that he can still leap, as he can when the ground has ended under him. */
  private lets(w: World, a: Actor) { a.grip = undefined; a.lets = GRIP.again; a.off = 1; w.set(a, 'drop'); }

  /* ---------- his keys ---------- */
  /** He leaps at once, also just after the ground has ended; lets himself fall through planks; and a leap ends sooner if its key is let go. */
  keys(w: World, p: Pad): Pad {
    const h = w.hero, free = /^(idle|walk|run|land|guard|hold)$/.test(h.move) || !!w.now(h).free && h.y <= 0, late = h.move === 'drop' && (h.off ?? 99) > 0 && (h.off ?? 99) <= LATE && h.vy <= 0;
    if (h.y <= 0 || h.grip || h.hook || h.taken) this.twice = false; p = { ...p, z: 0 }; if (h.taken) return { ...p, x: 0, attack: false, guard: false, jump: false, rage: false, swap: false }; if (h.numb) { h.numb--; return { ...p, x: 0, attack: false, guard: false, jump: false }; } if (h.hook || h.freeze <= 0 && casts(w, this, h, p)) return { ...p, attack: false, guard: false, jump: false }; if (h.grip || h.freeze > 0) return { ...p, attack: false, guard: false };
    if ((free && h.y <= 0 || late) && !(p.guard && !late) && w.take('jump')) {
      if (w.held.z > .5 && h.y <= 0 && this.under(h.x, h.at! + .4, HALF, true) < h.at! - 1) { h.falls = 12; h.y = .2; h.vy = -1.2; w.set(h, 'drop'); w.cue('cloth', h.x); return p; }
      if (Math.abs(p.x) > .2) h.face = p.x > 0 ? 1 : -1; h.vy = LEAP.up + (this.on(h)?.up ?? 0) * LEAP.takes; h.y = Math.max(h.y, .1); h.vx = Math.abs(p.x) > .2 ? Math.sign(p.x) * LEAP.run * Math.min(1, Math.abs(p.x) * 1.4) : 0; h.off = 99; w.set(h, 'rise'); return p;
    }
    if (h.y <= 0 && !p.guard && Math.abs(p.x) > .2 && /^(idle|walk|run|land)$/.test(h.move) && this.faces(h, p.x > 0 ? 1 : -1)) { h.face = p.x > 0 ? 1 : -1; p.x = 0; }
    if (h.y <= 0) this.helped = -999; if (this.again(w, h, p)) return p; if (/^(rise|float|drop|eddy|air\w+)$/.test(h.move)) { if (!p.jump && h.vy > LEAP.cut && (h.off ?? 0) < FLUNG && h.move !== 'airspring') h.vy = LEAP.cut; h.vx += (p.x * LEAP.run - h.vx) * LEAP.turns; this.helps(w, h); }
    return p;
  }
  /** He has leapt a second time, off the water that comes up under his boots, and may not again before he has stood, held on or hung somewhere. */ twice = false; /** And he has done so here at least once. */ hopped = false;
  /** Once more out of the air. Whoever is almost down is not asked for it: that press is the leap he takes when he lands. And with the blade held up it means the chain. */
  private again(w: World, h: Actor, p: Pad) {
    if (this.twice || h.y <= 0 || h.falls || p.guard || !w.gifts.has('eddy') || !WHEELS.test(h.move) || !AIRY.test(h.move) && !w.now(h).free || h.y + h.vy * EDDY.near < 0 && h.vy < 0 || !w.take('jump')) return false;
    this.twice = this.hopped = true; if (Math.abs(p.x) > .2) { h.face = p.x > 0 ? 1 : -1; h.vx = Math.sign(p.x) * LEAP.run * Math.min(1, Math.abs(p.x) * 1.4); } h.vy = EDDY.up; h.off = 99; w.set(h, 'eddy'); w.say({ k: 'lent', what: 'hoop', x: h.x, s: -h.at! - h.y }); return true;
  }
  /** Half through a plank and down again: that never happens to him. */ private helped = -999;
  private helps(w: World, h: Actor) {
    if (h.falls || h.y <= 0 || w.held.z > .5 || h.vy < -HELPS.falls || (h.off ?? 0) >= FLUNG) return; const feet = h.at! + h.y, high = feet + (h.vy > 0 ? h.vy * h.vy / (2 * LEAP.rise) : 0), top = this.plank(h.x, Math.abs(w.held.x) > .2 ? Math.sign(w.held.x) * HELPS.ahead : 0, Math.max(feet, high - 1), high + HELPS.misses); if (top === null || top <= this.helped) return; if (feet > top - 6) this.helped = top;
    const v = Math.sqrt(2 * LEAP.rise * (top + 3 - feet)); if (h.vy < v) h.vy = Math.min(v, Math.max(h.vy, -1) + HELPS.more);
  }
  /** The lowest plank between those two heights that he is under or on his way to, if he can stand on it. */
  private plank(x: number, on: number, low: number, high: number): number | null {
    const l = Math.min(x, x + on) - HALF, r = Math.max(x, x + on) + HALF; let top = Infinity;
    for (let cy = Math.max(0, Math.ceil(low / CELL) - 1); (cy + 1) * CELL <= high && top === Infinity; cy++) for (let cx = Math.floor(l / CELL); cx <= Math.floor((r - .001) / CELL); cx++) if ((cy + 1) * CELL > low && this.cell(cx, cy) === '=' && !this.blocked(Math.max(cx * CELL + 4, Math.min((cx + 1) * CELL - 4, x)), (cy + 1) * CELL)) top = (cy + 1) * CELL;
    for (const s of this.slabs) if (s.on && s.plank && s.top > low && s.top <= high && s.top < top && s.x < r && s.x + s.w > l) top = s.top; return top === Infinity ? null : top;
  }

  /* ---------- the picture ---------- */
  private room(x: number, at: number) { return this.rooms.find(r => x >= (r.more && at >= r.more[0] * CELL ? r.more[1] : r.x0) * CELL && x < r.x1 * CELL && at >= r.y0 * CELL && at < r.y1 * CELL); }
  /** How high his feet were a tick ago. */
  private was = 0;
  /** The left edge of the picture stands still there, whatever he does. */ stays: number | null = null;
  /** Where the left edge of the picture wants to be: it stays in his room. */
  eye(w: World) {
    if (this.stays !== null) return this.stays; const h = w.hero, y = h.at! + h.y, r = this.room(h.x, y) ?? this.rooms[0], l = (r.more && y >= r.more[0] * CELL ? r.more[1] : r.x0) * CELL, e = Math.max(l, r.x1 * CELL - 640), by = h.x - 320;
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
    const sinks = h.y <= 0 && this.was - feet < 40 ? this.was - feet - 3 : 0, fast = Math.max(0, Math.min(1, (h.y > 0 && !h.grip && !h.hook ? -h.vy - 4 : sinks) / 5)); this.was = feet; // whoever falls sees what is under him, and so does whoever stands on something that falls
    const lo = r.low ?? r.y0 * CELL + FOOT, hi = Math.max(lo, r.y1 * CELL - (360 - FOOT)), at = Math.max(lo, Math.min(hi, this.goal + this.looks + 30 - this.lower - PIC.falls * fast)); if (now) { this.high = at; this.climb = this.pan = 0; this.ahead = h.face * PIC.ahead; return; }
    const d = at - this.high; this.climb += (Math.sign(d) * Math.min(Math.abs(d) * (PIC.rises + .04 * fast), 7 + 9 * fast) - this.climb) * PIC.soft; this.high += this.climb;
  }
}
/** So far before the end of a room the picture begins to go through the doorway with him: in the doorway he stands in its middle. */
const DOOR = 190;
/** So far ahead of him the picture looks and so quickly it turns its look when he turns; so quickly it goes after him sideways and up and down, and how softly it starts and stops; and so far under him it looks when he falls. */
/** Round ground carries whoever stands on it up and down by so much in a tick at most: anything more is another ground. */
const STEP = 24;
const PIC = { ahead: 34, turns: .05, goes: .09, rises: .1, soft: .3, falls: 70 } as const;
/** What carries him forward and stops where the ground does. */
const BLOWS = /^(cut\d|quick\d|haul\d|ends\d|stab|slam|guard|parry|hurt|land|howl|rage|pull|scales\d?)$/;
/** How far from the edge he needs to be for what he is at, so that both his feet are on something, how much of that he makes up in a tick, and how far from a wall, so that he doesn't lean into it. */
const TOES: readonly (readonly [RegExp, number, number, number])[] = [[/^(idle|hold|guard)$/, 5, .7, 15], [/^cut[05]$/, 32, 1.7, 32], [/^(cut[38]|quick3|stab|ends[12])$/, 22, 1.4, 32], [/^dash$/, 0, 1.6, 32], [/^cut1$/, 13, 1.4, 24], [/^(cut\d|quick\d|haul\d|ends3|slam)$/, 13, 1.6, 30]];
/** With the picture on the ground of the plan, this much of what lies below his line is seen: the figures' line is 262 units down. */
export const FOOT = 98;
/** Whoever hangs on the chain: how high over the ground he comes in, how fast he goes up and down on the way, how tall he is then, and how high a wall may be over which he is still drawn. */
const DRAWN = { high: 5, climbs: 8, tall: 36, over: 58 } as const;
const half = (a: Actor) => a.who === 'hero' ? HALF : a.who === 'giant' || a.who === 'morrow' ? 24 : a.who === 'hound' ? 25 : a.who === 'bearer' || a.who === 'fisher' ? 20 : a.who === 'whaler' ? 16 : 9;
