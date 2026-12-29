// The drowned birds in the shaft of the tower. Each of them sits on its iron until he comes by, circles over him, hangs still, screams, and comes down on him in one long curve.
// His chain takes hold of one as it does of a ring (hook.ts): it takes him up, he comes down on its back with the blade, and leaps from there.
import { CELL, type Land } from './land';
import type { Actor, World } from './world';

/** Where one of them sits, which way it looks, from which floor to which it goes after him, and between which walls it flies, in fields. */
export interface Perch { readonly x: number; readonly y: number; readonly face: 1 | -1; readonly lo: number; readonly hi: number; readonly x0: number; readonly x1: number }
/** Those in the shaft of the tower. The iron comes out of the wall behind them. */
const SHAFT = { x0: 121.6, x1: 144.4 } as const;
export const NESTS: readonly Perch[] = [{ x: 145, y: 18.6, face: -1, lo: 10.5, hi: 31, ...SHAFT }, { x: 121, y: 52.4, face: 1, lo: 47.5, hi: 57.4, ...SHAFT }, { x: 145, y: 69.2, face: -1, lo: 64, hi: 73.2, ...SHAFT }];
/** How high over him and how far beside him one of them circles, how fast at most to the side, up and down, and how fast it gets there. From how near to how far it comes down on him, how long he has to have stood there, how many ticks the curve takes, how low it comes over his feet. How long it leaves him alone after that, and how long it looks for him. */
const FLY = { over: 88, side: 108, x: 2.5, y: 2.1, more: .15, near: 56, far: 178, stood: 16, dives: 46, low: 5, rests: 104, looks: 70, wakes: 14 } as const;
interface Nest { i: number; x: number; y: number; face: 1 | -1; lo: number; hi: number; /** The walls, in units. */ left: number; right: number; /** Ticks since it has seen him, since he has come by, and until it comes down on him again. */ lost: number; saw: number; rest: number; vx: number; vy: number; /** Over what stands in its way (1) or under it. */ round: 1 | -1; /** The curve: where it began, where he stood, and where it comes up again. */ way: { x: number; y: number; hx: number; hy: number; to: number } | null }
const least = (v: number, m: number) => Math.max(-m, Math.min(m, v));

export class Birds {
  /** Those that stay where they sit for now. */ readonly holds = new Set<number>();
  private readonly of = new Map<number, Nest>(); /** For how many ticks he has been standing. */ private stood = 0;
  constructor(readonly all: readonly Perch[] = NESTS) {}
  has(a: Actor) { return this.of.has(a.id); }
  sits(w: World, l: Land, a: Actor, n: Perch) { const x = n.x * CELL, y = n.y * CELL; this.of.set(a.id, { i: this.all.indexOf(n), x, y, face: n.face, lo: n.lo, hi: n.hi, left: n.x0 * CELL, right: n.x1 * CELL, lost: 999, saw: 0, rest: 0, vx: 0, vy: 0, round: 1, way: null }); a.x = a.lx = x; a.at = l.under(x, y, 12); a.y = y - a.at; a.z = -a.at; a.vy = 0; a.face = n.face; a.side = n.face; w.set(a, 'perch'); }
  tick(w: World) { this.stood = w.hero.y <= 0 ? this.stood + 1 : 0; }
  /** So far it goes, if no stone is in the way. Says whether nothing was. */
  private goes(l: Land, a: Actor, dx: number, dy: number) {
    const y = a.at! + a.y; let free = true; if (dx) { if (l.blocked(a.x + dx, y, 15, 30)) free = false; else a.x += dx; } if (dy) { if (l.blocked(a.x, y + dy, 15, 30)) free = false; else a.y += dy; } return free;
  }
  /** All it thinks and does. */
  mind(w: World, l: Land, a: Actor, /** He stands by one of his fires. */ calm = false) {
    const n = this.of.get(a.id)!, h = w.hero, feet = h.at! + h.y, y = a.at! + a.y, sees = !calm && !this.holds.has(n.i) && h.hp > 0 && feet >= n.lo * CELL && feet < n.hi * CELL && h.x > n.left - 60; n.lost = sees ? 0 : n.lost + 1; if (a.move !== 'swoop') n.way = null;
    if (a.move === 'perch') { n.saw = sees ? n.saw + 1 : 0; if (n.saw > FLY.wakes) { a.face = h.x > a.x ? 1 : -1; a.side = -a.face; a.wait = 50; w.set(a, 'starts'); n.vx = a.face * 1.2; n.vy = 1.4; } return; }
    if (a.move === 'starts') { this.goes(l, a, n.vx, n.vy); return; }
    if (a.move === 'hang') { a.face = h.x > a.x ? 1 : -1; n.vx *= .86; n.vy *= .86; this.goes(l, a, n.vx, n.vy + .25); return; }
    if (a.move === 'swoop') { // down to his chest and up again on the other side
      n.rest = FLY.rests; const q = n.way ??= { x: a.x, y, hx: h.x, hy: feet + FLY.low, to: Math.max(n.left, Math.min(n.right, h.x * 2 - a.x)) }, u = Math.min(1, ++a.aim / FLY.dives), v = 2 * u - 1, x = u < .5 ? q.x + (q.hx - q.x) * u * 2 : q.hx + (q.to - q.hx) * v; n.vx = (q.to - q.hx) / FLY.dives * 2; n.vy = 3;
      if (!this.goes(l, a, x - a.x, q.hy + (q.y - q.hy) * v * v - y)) { a.move = ''; w.set(a, 'walk'); n.vx = n.vy = 0; } return;
    }
    if (a.move !== 'walk') { n.vx = n.vy = 0; return; }
    if (n.lost > (calm ? 0 : FLY.looks)) { const dx = n.x - a.x, dy = n.y - y; if (Math.abs(dx) < 4 && Math.abs(dy) < 4) { a.x = n.x; a.y += dy; a.face = n.face; n.saw = 0; w.set(a, 'perch'); return; } this.flies(l, a, n, dx, dy); a.face = Math.abs(dx) > 6 ? dx > 0 ? 1 : -1 : a.face; return; } // he has gone on: it goes back to its iron
    let to = h.x + a.side * FLY.side; if (to < n.left || to > n.right) { a.side = -a.side; to = Math.max(n.left, Math.min(n.right, h.x + a.side * FLY.side)); } const up = Math.max(n.lo * CELL + 40, Math.min(n.hi * CELL - 34, feet + FLY.over + Math.sin(w.tick / 17 + a.id * 2) * 7));
    this.flies(l, a, n, to - a.x, up - y); a.face = h.x > a.x ? 1 : -1; const gap = Math.abs(h.x - a.x), over = y - feet; if (n.rest > 0) n.rest--;
    if (a.wait <= 0 && n.rest <= 0 && this.stood > FLY.stood && gap > FLY.near && gap < FLY.far && over > 46 && over < 128 && !h.hook && l.clear(a.x, y + 20, h.x, feet + 34)) { a.aim = 0; w.set(a, 'hang'); }
  }
  /** So much of its way in a tick. What stands before it it flies over, or under if there is no way over it. */
  private flies(l: Land, a: Actor, n: Nest, dx: number, dy: number) {
    n.vx += least(least(dx * .07, FLY.x) - n.vx, FLY.more); n.vy += least(least(dy * .07, FLY.y) - n.vy, FLY.more);
    if (!this.goes(l, a, n.vx, 0)) { if (!this.goes(l, a, 0, FLY.y * n.round)) n.round = n.round > 0 ? -1 : 1; n.vy = 0; return; } if (!this.goes(l, a, 0, n.vy)) n.vy = 0;
  }
}
