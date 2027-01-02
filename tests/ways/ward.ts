// How the test player gets through the prison: src/papa/ward.ts. Null: he plays on as he does everywhere else.
import { BALL } from '../../src/papa/ball';
import { CELL } from '../../src/papa/land';
import { BLOWS, WEIGHT, type Ward } from '../../src/papa/ward';
import type { Pad, World } from '../../src/papa/world';
import { climber, type Goal } from './heights';

// from the third storey to the row of cells there is no goal: all of that is told below
const up = (n: number) => (r: Ward) => r.locks.open[n] >= 1;
export const WAY: readonly Goal<Ward>[] = [
  { x: 20, y: 6 }, { x: 22, y: 6, waits: up(0) }, { x: 28, y: 6, waits: up(0) }, { x: 42, y: 6 }, { x: 53.4, y: 6 }, { x: 60, y: 6, waits: up(1) }, { x: 63.4, y: 6 }, { x: 69, y: 6, waits: up(2) }, { x: 74.4, y: 6 }, { x: 75.4, y: 8, from: 73.4 }, { x: 72.4, y: 13, from: 74.6 }, { x: 67, y: 13 }, { x: 61, y: 13, waits: up(3) }, { x: 57, y: 13 }, { x: 51, y: 13, waits: up(4) }, { x: 47.6, y: 13 },
  { x: 46.6, y: 15, from: 48.6 }, { x: 49.6, y: 20, from: 47.4 }, { x: 54, y: 20 }, { x: 60, y: 20, waits: up(5) }, { x: 66, y: 20 }, { x: 72, y: 20, waits: up(6) }, { x: 131, y: 40 }, { x: 121.6, y: 40, does: { x: WEIGHT.x, done: r => r.cut >= 0 } }, { x: 117.4, y: 40, waits: r => r.shut.row <= 0 }, { x: 115.8, y: 40 }, { x: 116.4, y: 8 }, { x: 127, y: 8 }, { x: 153, y: 8 },
];
/** Over the stones that stick out into the way of the cages: from where he leaps on to it, where it ends, and on which roof he goes on. */
const STONES = [{ y: 24, dir: 1, from: 86.4, a: 89, b: 91, top: 28 }, { y: 42, dir: -1, from: 94.6, a: 88, b: 92, top: 46 }, { y: 58, dir: 1, from: 89.2, a: 92, b: 94, top: 62 }, { y: 58, dir: 1, from: 102.4, a: 105, b: 107, top: 61 }] as const;
export const play = (rnd: () => number, skill: number) => {
  let was = false; const goes = climber<Ward>(rnd, skill, WAY, [], (r, w, h, p) => {
    const l = r.land, x = h.x / CELL, y = (h.at! + h.y) / CELL, on = l.on(h), firm = h.y <= 0 && !h.grip, leaps = (dir: number) => { p.x = dir; p.jump = !was; was = p.jump; return p; }, cages = Array.from({ length: r.round.count }, (_, i) => ({ i, ...r.round.cage(i) })).filter(q => !r.round.torn.has(q.i)).map(q => ({ ...q, x: q.x / CELL, y: q.y / CELL }));
    // the iron: he hears where it comes, and leaps when it is there, or waits
    const b = r.ball.t.findIndex(t => t >= 0 && t < BALL.tells + BALL.flies + 4); if (b >= 0 && firm && Math.abs(h.at! - BLOWS[b].at) < 70) { const d = BLOWS[b].x - h.x, t = r.ball.t[b]; if (b && d > 0 && d > BALL.wide + 14) { p.x = d > BALL.wide + 60 ? 1 : 0; return p; } if (t > BALL.tells - 13 && Math.abs(d) < 60) return leaps(b ? 1 : 0); if (!b) { was = false; return p; } }
    if (!firm && !h.grip && y > 57 && x > 112 && x < 116.4) { p.x = 1; return p; }
    if (firm && y > 57 && x > 115.6 && x < 141 && r.broke < 0) { was = false; p.x = 1; return p; } // the bird behind him doesn't call him back
    if (firm && Math.abs(y - 40) < .1 && x > 116 && (r.cut < 0 || r.shut.row > 0)) { was = false; const d = 121.4 - x; if (r.cut >= 0) return p; if (Math.abs(d) > .5) p.x = Math.sign(d); else if (h.face > 0) p.x = -.4; else p.attack = w.tick % 16 === 0; return p; }
    if (firm && y < 9 && x > 113 && r.part !== 'yard') { was = false; p.x = 1; return p; }
    if (y > 34 && x > (y > 38 && y < 44 ? 117 : 115) || x < 78.6 && y < 27 || x > 115.6 && !(y > 38 && y < 44 && x < 117)) { was = false; if (y > 48 && (x > 140 && r.broke < 0 || x > 118 && r.broke >= 0)) { p.x = x < 145.4 ? 1 : 0; return p; } return undefined; }
    if (firm && y > 7 && y < 13 && x > 113.6) { was = false; p.x = 1; return p; }
    if (h.grip) { p.z = -1; return p; } if (!firm) { was = true; p.jump = h.vy > 0; const s = STONES.find(q => Math.abs(y - q.top) < 6 && (x - (q.a + q.b) / 2) * q.dir < 0 && Math.abs(x - q.a) < 6), c = cages.filter(q => q.y < y + .4 && Math.abs(q.x - x) < 6).sort((a, c) => Math.abs(a.x - x) - Math.abs(c.x - x))[0], to = x > 110.8 && y > 57 ? 116 : x > 110 && y < 13 && y > 7 ? 116 : s && h.vy > -3 ? (s.a + s.b) / 2 : c?.x ?? x; p.x = Math.abs(to - x) > .3 ? Math.sign(to - x) : 0; return p; }
    if (on?.id.startsWith('cage')) {
      const c = on.x / CELL + 1.55, top = on.top / CELL, s = STONES.find(q => Math.abs(q.y - top) < .3 && (q.a - c) * q.dir > -1 && (c - q.from) * q.dir > 0 && ((q.dir > 0 ? q.a : q.b) - c) * q.dir > 0);
      if (s) return leaps(s.dir); if (top > 57.5 && c > 110.7) return leaps(1); if (c > 111 && top < 11.4 && top > 8) { p.x = 1; was = false; return p; } was = false; const d = c - x; p.x = Math.abs(d) > .35 ? Math.sign(d) * .5 : 0; p.attack = w.foes().some(q => q.who === 'shrike' && Math.hypot(q.x - h.x, q.at! + q.y - h.at! - 30) < 60) && w.tick % 9 === 0; return p;
    }
    if (Math.abs(y - 20) < .1 && x < 80.5) { was = false; const c = cages.find(q => Math.abs(q.x - 82) < .2 && q.dy > 0 && q.y > 18 && q.y < 19.6); if (x < 79.2) { p.x = .6; return p; } if (c) p.x = 1; return p; }
    if (Math.abs(y - 40) < .1 && x > 114) { const c = cages.find(q => Math.abs(q.x - 112) < .2 && q.dy < 0 && q.y > 39.6 && q.y < 41.2); if (x > 115.8 || !c) was = false; if (x > 115.8) { p.x = -.6; return p; } if (c) return leaps(-1); return p; }
    if (y > 45 && y < 47 && x > 88 && x < 93) { if (w.foes().some(q => Math.abs(q.at! - h.at!) < 4 && Math.abs(q.x - h.x) < 180)) return null; was = false; p.x = -.6; return p; }
    const s = STONES.find(q => Math.abs(q.top - y) < .1 && x > q.a - .6 && x < q.b + .6); if (s) { const end = s.dir > 0 ? s.b : s.a, c = cages.find(q => Math.abs(q.y - s.y) < .2 && (q.x - end) * s.dir > .6 && (q.x - end) * s.dir < 2.6); was = false; if (s.dir < 0 && w.foes().some(q => Math.abs(q.at! - h.at!) < 4 && Math.abs(q.x - h.x) < 180)) return null; if (c) { p.x = s.dir; return p; } const d = end - s.dir * .3 - x; p.x = Math.abs(d) > .25 ? Math.sign(d) * .4 : 0; return p; }
    if (y > 45 && y < 47 && x <= 88) { if (w.foes().some(q => Math.abs(q.at! - h.at!) < 4 && Math.abs(q.x - h.x) < 180)) return null; const c = cages.find(q => Math.abs(q.y - 42) < .2 && Math.abs(q.x - x) < 1); if (c) { p.z = 1; p.jump = !was; was = p.jump; } else was = false; return p; }
    if (Math.abs(y - 30) < .1 && x > 100 && x < 115) { if (w.foes().some(q => Math.abs(q.at! - h.at!) < 4 && Math.abs(q.x - h.x) < 200)) return null; const c = cages.find(q => Math.abs(q.x - 98) < .2 && q.dy > 0 && q.y > 28 && q.y < 30.4); was = false; if (x > 101.6) { p.x = -.7; return p; } if (c) return leaps(-1); return p; }
    was = false; return undefined;
  });
  return (w: World): Pad | null => goes(w);
};
