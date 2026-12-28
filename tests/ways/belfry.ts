// How the test player gets through: src/papa/belfry.ts. Null: he plays on as he does everywhere else.
import { CRACK, LEVER, TOP, WHEEL, type Belfry } from '../../src/papa/belfry';
import { prey } from '../../src/papa/hook';
import { CELL } from '../../src/papa/land';
import { REST, type Actor, type Pad, type World } from '../../src/papa/world';

/** Where he wants to stand next, in fields; from where he leaps for it; what he waits for first; whether it is something that moves (`seat`: any of the wheel's); and what he does there. */
interface Goal { x: number; y: number; from?: number; waits?: (r: Belfry) => boolean; on?: string; does?: 'lever' | 'crack'; drops?: boolean }
const lamp = (r: Belfry) => r.land.slab('lamp')!, near = (r: Belfry, side: 1 | -1) => (lamp(r).x + 31 - 96 * CELL) * side < -9;
/** The seat of the wheel that comes up on his side and is just at his height. */
const seat = (r: Belfry) => r.land.slabs.filter(s => s.id.startsWith('seat') && s.x + s.w / 2 < WHEEL.x - 30).sort((a, b) => Math.abs(a.top - 66 * CELL) - Math.abs(b.top - 66 * CELL))[0];
export const WAY: readonly Goal[] = [
  { x: 12, y: 5 }, { x: 18.6, y: 5, from: 12.3 }, { x: 24, y: 7, from: 21.4 }, { x: 28.6, y: 5 }, { x: 34.4, y: 6, from: 30.4 }, { x: 39.4, y: 7, from: 35.3 }, { x: 45, y: 5, from: 40.3 }, { x: 53.4, y: 11, from: 49.3 }, { x: 58, y: 5 },
  { x: 78.6, y: 5 }, { x: 81.4, y: 7, from: 78.8 }, { x: 86, y: 9, from: 82.2 }, { x: 86.6, y: 12, from: 86 }, { x: 90.6, y: 12 }, { x: 96, y: 12, from: 91.2, on: 'lamp', waits: r => near(r, 1) }, { x: 101.6, y: 12, from: 96, waits: r => near(r, -1) },
  { x: 109.6, y: 12, does: 'lever' }, { x: 104, y: 12 }, { x: 104, y: 5, drops: true }, { x: 113, y: 5 }, { x: 123, y: 5, waits: r => !r.land.slab('gate')!.on },
  { x: 128.6, y: 8, from: 125.4 }, { x: 137.4, y: 11, from: 132.3 }, { x: 133.8, y: 14, from: 136.8 }, { x: 125.6, y: 17, from: 129.8 }, { x: 128, y: 20, from: 126.2 }, { x: 135.8, y: 20, from: 130.2, on: 'weight', waits: r => r.ride === 0 },
  { x: 129.6, y: 33, from: 134.2, waits: r => r.ride === 2 }, { x: 135.6, y: 36, from: 130.2 }, { x: 139.9, y: 39, from: 136.4 }, { x: 135.8, y: 42, from: 139.6 }, { x: 142.4, y: 45, from: 136.4 }, { x: 144.8, y: 45, does: 'crack' }, { x: 147.6, y: 45 },
  { x: 137.4, y: 48, from: 141.6 }, { x: 130.6, y: 51, from: 134.6 }, { x: 135.4, y: 54, from: 131.4 }, { x: 142.4, y: 57, from: 138.4 }, { x: 135.6, y: 62, from: 141.6 },
  { x: 125, y: 65, from: 124 }, { x: 129.6, y: 66, from: 126.2, on: 'seat', waits: r => { const s = seat(r); return !!s && Math.abs(s.top - 66 * CELL) < 24; } }, { x: 125, y: 72, from: 129.8, waits: r => r.w.hero.at! > 69.4 * CELL }, { x: 127, y: 78, from: 124.4 }, { x: 132, y: 78 },
];
/** Where one can fall to besides (between `lo` and `hi`), and for which of the goals he tries again from there. In fields: where he goes first, and then what for. */
const AGAIN: readonly { x: number; y: number; lo: number; hi: number; to: readonly [x: number, y: number] }[] = [{ x: 89.6, y: 5, lo: 76, hi: 114, to: [86, 9] }];
/** Only those he can walk to: whoever is on another floor doesn't concern him yet. */
export function floor(w: World): World { const o = Object.create(w) as World, h = w.hero, l = w.land!; o.foes = () => { const [a, b] = l.reach(h.x, h.at!); return w.foes().filter((q: Actor) => Math.abs(q.at! - h.at!) < 4 && q.y < 90 && q.x > a - 24 && q.x < b + 24); }; return o; }

/** The spears on the ground between him and where he wants to go: he leaps over them. */
const spears = (r: Belfry, h: Actor, way: number, to: number) => r.thorns.all.find(t => !t.way && t.y === h.at && (t.x + t.w / 2 - h.x) * way > 0 && (to - t.x - t.w / 2) * way > 0);

/** He climbs from goal to goal, fights whoever stands on the same floor, and starts again from where he has fallen to. How well he aims depends on how good he is. */
export const play = (rnd: () => number, skill: number) => {
  let birds = 0, sure = false, k = -1, was = false, off = 0, still = 0, again: (typeof AGAIN)[number] | null = null, hop = 0; const at = { x: 0, k: 0 };
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Belfry, l = r.land, h = w.hero, p: Pad = { ...REST }; if (w.scene || h.hp <= 0 || r.fell >= 0) { was = false; return p; } if (w.giant) { const b = r.bells.loose; if (r.part === 2) return p; if (!b || b.s === 'gives' && b.t < 8 + (1 - skill) * 40 || Math.abs(h.x - b.x) > 46 || h.y > 0) return null; p.x = b.x < 120.5 * CELL + 46 ? 1 : b.x > 147.5 * CELL - 46 ? -1 : Math.sign(h.x - b.x) || 1; return p; } // out from under it
    if (k < 0) { const [a, b] = l.reach(h.x, h.at!); k = Math.max(0, WAY.findIndex(g => g.y * CELL === h.at && g.x * CELL > a - 12 && g.x * CELL < b + 12)); } // the climb can also begin further up
    const out = (q: Pad) => { was = !!q.jump; return q; }, firm = h.y <= 0 && !h.grip, on = l.on(h), here = (g: Goal) => firm && (g.on ? !!on?.id.startsWith(g.on) : Math.abs(h.at! - g.y * CELL) < 1);
    // a bird that hangs over him: he sends his chain to it, or strikes when it is there, or he doesn't see it
    const bird = w.foes().find(q => q.who === 'shrike' && /^(hang|swoop)$/.test(q.move)); if (!bird) birds = 0; else if (birds++ === 0) sure = rnd() < skill;
    if (h.hook) return out(p); if (bird && firm && sure && !on?.id.startsWith('seat')) { if (bird.move === 'hang') { p.x = Math.abs(bird.x - h.x) > 8 ? Math.sign(bird.x - h.x) * .4 : 0; if (birds > 12 && birds % 2 && prey(w, l, h) && bird.id % 2) { p.guard = true; p.jump = true; } } else if (h.face !== Math.sign(bird.x - h.x) && bird.aim < 14) p.x = Math.sign(bird.x - h.x) * .4; else p.attack = bird.aim === 15; return out(p); }
    if (firm) { const foe = floor(w).foes().some(q => Math.abs(q.x - h.x) < 190); if (foe && !on) return null; }
    if (again && firm && Math.abs(h.at! - again.y * CELL) < 1 && Math.abs(h.x - again.x * CELL) < 12) { k = WAY.findIndex(g => g.x === again!.to[0] && g.y === again!.to[1]); hop = again.x; again = null; } if (firm && again && Math.abs(h.at! - again.y * CELL) > 1) again = null; if (firm && hop && here(WAY[k])) hop = 0;
    if (firm && on?.id === 'weight') k = Math.max(k, WAY.findIndex(g => g.on === 'weight')); // whoever has pulled himself up on it from below goes on from there
    while (!again && k < WAY.length - 1 && here(WAY[k]) && (WAY[k].on || Math.abs(h.x - WAY[k].x * CELL) < 12) && !(WAY[k].does === 'lever' && r.lever < 0) && !(WAY[k].does === 'crack' && r.crack < 0)) { k++; off = (rnd() - .5) * (1.2 - skill) * 14; }
    const g = again ? { x: again.x, y: again.y } as Goal : WAY[k], moved = g.on === 'seat' ? seat(r) : g.on ? l.slab(g.on) : undefined, x = moved ? moved.x + moved.w / 2 : g.x * CELL;
    if (firm && !on && !again && !hop && !here(g) && k && !here(WAY[k - 1])) { const [a, b] = l.reach(h.x, h.at!); let n = -1; for (let j = 0; j <= Math.min(WAY.length - 1, k + 1); j++) if (!WAY[j].on && Math.abs(WAY[j].y * CELL - h.at!) < 1 && WAY[j].x * CELL >= a - 12 && WAY[j].x * CELL <= b + 12) n = j; if (n >= 0) { k = n; return out(p); } again = AGAIN.find(q => Math.abs(q.y * CELL - h.at!) < 1 && h.x > q.lo * CELL && h.x < q.hi * CELL) ?? null; if (again) return out(p); }
    // whoever has stood in the same place for too long tries it from the beginning of that floor
    if (Math.abs(h.x - at.x) < 3 && at.k === k) still++; else { still = 0; at.x = h.x; at.k = k; } if (still > 700) { still = 0; p.x = rnd() < .5 ? 1 : -1; return out(p); }
    if (h.grip) { p.z = -1; return out(p); }
    if (!firm) { const d = x - h.x; p.x = Math.abs(d) > 5 ? Math.sign(d) : 0; p.jump = was && h.vy > 0; if (h.vy < 0 && h.at! + h.y < g.y * CELL - 4 && Math.abs(d) < 40) p.x = Math.sign(d) || h.face; return out(p); }
    if (g.drops) { if (Math.abs(h.x - x) > 14) p.x = Math.sign(x - h.x); else { p.z = 1; p.jump = !was; } return out(p); }
    const [lo, hi] = l.reach(h.x, h.at!); if (g.from === undefined || here(g) && !g.on && x >= lo - 12 && x <= hi + 12) { // on the same floor, or simply down over its edge
      if (g.waits && !g.waits(r) && !(g.from !== undefined && here(g))) return out(p); const d = x - h.x; if (g.does && Math.abs(d) < 12) { const to = g.does === 'lever' ? LEVER.x : CRACK.x; if (h.face !== Math.sign(to - h.x)) p.x = Math.sign(to - h.x) * .4; else p.attack = w.tick % 16 === 0; return out(p); }
      p.x = Math.abs(d) > 6 ? Math.sign(d) : 0; const t = spears(r, h, p.x, x); if (t) p.jump = !was && (p.x > 0 ? t.x - h.x : h.x - t.x - t.w) < 15; return out(p);
    }
    const from = (on ? on.x + on.w / 2 + Math.sign(x - on.x - on.w / 2) * (on.w / 2 - 14) : hop ? hop * CELL : g.from * CELL + off), d = from - h.x; if (hop && Math.abs(d) > 60) { hop = 0; return out(p); } if (Math.abs(d) > 8 && !(on && !g.waits)) { p.x = Math.sign(d) * (Math.abs(d) < 20 ? .5 : 1); return out(p); }
    if (g.waits && !g.waits(r)) return out(p); p.x = Math.sign(x - h.x); p.jump = !was; return out(p);
  };
};
export { TOP };
