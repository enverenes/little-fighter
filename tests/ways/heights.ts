// How the test player gets over any place with heights: src/papa/level.ts. Each place only says where he goes, one goal after the other.
import { isSmall } from '../../src/papa/moves';
import { prey } from '../../src/papa/hook';
import { CELL } from '../../src/papa/land';
import type { Level } from '../../src/papa/level';
import type { Slab } from '../../src/papa/land';
import { REST, type Actor, type Pad, type World } from '../../src/papa/world';

/** Where he wants to stand next, in fields; from where he leaps for it; what he waits for first; whether it is something that moves (which one, if there are several); and what he strikes there until it is done. */
export interface Goal<R> { x: number; y: number; from?: number; waits?: (r: R) => boolean; on?: string; slab?: (r: R) => Slab | undefined; does?: { x: number; done: (r: R) => boolean }; drops?: boolean; /** He takes what lies there. */ takes?: (r: R) => boolean; /** With his chain, from `from`, looking that way. */ flies?: 1 | -1 }
/** Where one can fall to besides (between `lo` and `hi`), and for which of the goals he tries again from there. In fields: where he goes first, and then what for. */
export interface Again { x: number; y: number; lo: number; hi: number; to: readonly [x: number, y: number] }
/** Only those he can walk to: whoever is on another floor doesn't concern him yet. */
export function floor(w: World): World { const o = Object.create(w) as World, h = w.hero, l = w.land!; o.foes = () => { const [a, b] = l.reach(h.x, h.at!); return w.foes().filter((q: Actor) => Math.abs(q.at! - h.at!) < 4 && q.y < 90 && q.x > a - 24 && q.x < b + 24 && !w.now(q).gone); }; return o; }

/** The spears on the ground between him and where he wants to go: he leaps over them. */
const spears = (r: Level, h: Actor, way: number, to: number) => r.thorns.all.find(t => !r.thorns.bent.has(t) && !t.way && t.y === h.at && (t.x + t.w / 2 - h.x) * way > 0 && (to - t.x - t.w / 2) * way > 0);

/** What carries him like ground, although it isn't always there. */
const FIXED = /^(bough|lies)/;
/** He climbs from goal to goal, fights whoever stands on the same floor, and starts again from where he has fallen to. How well he aims depends on how good he is. */
export const climber = <R extends Level>(rnd: () => number, skill: number, WAY: readonly Goal<R>[], AGAIN: readonly Again[], first?: (r: R, w: World, h: Actor, p: Pad) => Pad | null | undefined) => {
  let birds = 0, sure = false, k = -1, was = false, off = 0, still = 0, again: Again | null = null, hop = 0; const at = { x: 0, k: 0 };
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as R, l = r.land, h = w.hero, p: Pad = { ...REST }; if (w.scene || h.hp <= 0 || r.fell >= 0) { was = false; return p; } const does = first?.(r, w, h, p); if (does !== undefined) return does;
    if (k < 0) { const [a, b] = l.reach(h.x, h.at!); k = Math.max(0, WAY.findIndex(g => g.y * CELL === h.at && g.x * CELL > a - 12 && g.x * CELL < b + 12)); } // the climb can also begin further up
    const out = (q: Pad) => { was = !!q.jump; return q; }, firm = h.y <= 0 && !h.grip, stood = l.on(h), on = stood && FIXED.test(stood.id) ? null : stood, here = (g: Goal<R>) => firm && (g.on ? !!on?.id.startsWith(g.on) : Math.abs(h.at! - g.y * CELL) < 1);
    // a bird that hangs over him: he sends his chain to it, or strikes when it is there, or he doesn't see it
    const bird = w.foes().find(q => q.who === 'shrike' && /^(hang|swoop)$/.test(q.move)); if (!bird) birds = 0; else if (birds++ === 0) sure = rnd() < skill;
    if (birds > 300) sure = false; // he can't get at it: he goes on below it
    if (h.hook) return out(p); if (bird && firm && sure && !on?.id.startsWith('seat')) { if (bird.move === 'hang') { p.x = Math.abs(bird.x - h.x) > 8 ? Math.sign(bird.x - h.x) * .4 : 0; if (birds > 12 && birds % 2 && prey(w, l, h) && bird.id % 2) { p.guard = true; p.jump = true; } } else if (h.face !== Math.sign(bird.x - h.x) && bird.aim < 14) p.x = Math.sign(bird.x - h.x) * .4; else p.attack = bird.aim === 15 || bird.aim > 15 && Math.abs(bird.x - h.x) < 70 && w.tick % 9 === 0; return out(p); }
    if (firm) { const calm = (w.stretch as unknown as { peace?(a: Actor): boolean }).peace?.(h), all = floor(w).foes().filter(q => !(calm && isSmall(q.who) && /^(walk|stand)$/.test(q.move))), foe = (far: number) => all.some(q => Math.abs(q.x - h.x) < far); if (foe(on ? 44 : 190)) return null; }
    if (again && firm && Math.abs(h.at! - again.y * CELL) < 1 && Math.abs(h.x - again.x * CELL) < 12) { k = WAY.findIndex(g => g.x === again!.to[0] && g.y === again!.to[1]); hop = again.x; again = null; } if (firm && again && Math.abs(h.at! - again.y * CELL) > 1) again = null; if (firm && hop && here(WAY[k])) hop = 0;
    if (firm && on) k = Math.max(k, WAY.findIndex(g => g.on === on.id)); // whoever has pulled himself up on it from below goes on from there
    while (!again && k < WAY.length - 1 && here(WAY[k]) && (WAY[k].on || Math.abs(h.x - WAY[k].x * CELL) < 12) && !(WAY[k].takes && !WAY[k].takes!(r)) && !(WAY[k].does && !WAY[k].does!.done(r))) { k++; off = (rnd() - .5) * (1.2 - skill) * 14; }
    const g = again ? { x: again.x, y: again.y } as Goal<R> : WAY[k], moved = g.slab ? g.slab(r) : g.on ? l.slab(g.on) : undefined, x = moved ? moved.x + moved.w / 2 : g.x * CELL;
    if (firm && !on && !again && !hop && !here(g) && k && !here(WAY[k - 1])) { const [a, b] = l.reach(h.x, h.at!); let n = -1; for (let j = 0; j <= Math.min(WAY.length - 1, k + 1); j++) if (!WAY[j].on && Math.abs(WAY[j].y * CELL - h.at!) < 1 && WAY[j].x * CELL >= a - 12 && WAY[j].x * CELL <= b + 12) n = j; if (n >= 0) { k = n; return out(p); } again = AGAIN.find(q => Math.abs(q.y * CELL - h.at!) < 1 && h.x > q.lo * CELL && h.x < q.hi * CELL) ?? null; if (again) return out(p); }
    // whoever has stood in the same place for too long tries it from the beginning of that floor
    if (Math.abs(h.x - at.x) < 3 && at.k === k) still++; else { still = 0; at.x = h.x; at.k = k; } if (still > 700) { still = 0; p.x = rnd() < .5 ? 1 : -1; return out(p); }
    if (h.grip) { p.z = -1; return out(p); }
    if (!firm) { const d = x - h.x; p.x = Math.abs(d) > 5 ? Math.sign(d) : 0; p.jump = was && h.vy > 0; if (h.vy < 0 && h.at! + h.y < g.y * CELL - 4 && Math.abs(d) < 40) p.x = Math.sign(d) || h.face; if (h.vy < 0 && h.at! + h.y > g.y * CELL + 40) p.z = 1; return out(p); }
    if (!on && !here(g) && h.at! > g.y * CELL + 30 && Math.abs(h.x - x) < 90 && l.under(h.x, h.at! + .4, 9, true) < h.at! - 1 && l.under(h.x, h.at! + .4, 9, true) >= g.y * CELL - 60) { p.z = 1; p.jump = !was; return out(p); } // he has got onto a plank he didn't want
    if (g.takes && !g.takes(r)) { const d = x - h.x; p.x = Math.abs(d) > 9 ? Math.sign(d) * (Math.abs(d) < 24 ? .5 : 1) : 0; p.attack = !p.x && w.tick % 24 === 0; return out(p); }
    if (g.flies && !here(g)) { const d = g.from! * CELL - h.x; if (Math.abs(d) > 8) p.x = Math.sign(d) * (Math.abs(d) < 24 ? .5 : 1); else { p.x = h.face === g.flies ? 0 : g.flies * .4; p.guard = true; p.jump = !was && h.face === g.flies; } return out(p); }
    if (g.drops) { if (Math.abs(h.x - x) > 14) p.x = Math.sign(x - h.x); else { p.z = 1; p.jump = !was; } return out(p); }
    const [lo, hi] = l.reach(h.x, h.at!); if (g.from === undefined || here(g) && !g.on && x >= lo - 12 && x <= hi + 12) { // on the same floor, or simply down over its edge
      if (g.waits && !g.waits(r) && !(g.from !== undefined && here(g))) return out(p); const d = x - h.x; if (g.does && Math.abs(d) < 12) { const to = g.does.x; if (h.face !== Math.sign(to - h.x)) p.x = Math.sign(to - h.x) * .4; else p.attack = w.tick % 16 === 0; return out(p); }
      p.x = Math.abs(d) > 6 ? Math.sign(d) : 0; const t = spears(r, h, p.x, x); if (t) p.jump = !was && (p.x > 0 ? t.x - h.x : h.x - t.x - t.w) < 15; return out(p);
    }
    const from = (on ? on.x + on.w / 2 + Math.sign(x - on.x - on.w / 2) * (on.w / 2 - 14) : hop ? hop * CELL : g.from * CELL + off), d = from - h.x; if (hop && Math.abs(d) > 60) { hop = 0; return out(p); } if (Math.abs(d) > 8 && !(on && !g.waits)) { p.x = Math.sign(d) * (Math.abs(d) < 20 ? .5 : 1); return out(p); }
    if (g.waits && !g.waits(r)) return out(p); p.x = Math.sign(x - h.x); p.jump = !was; return out(p);
  };
};
