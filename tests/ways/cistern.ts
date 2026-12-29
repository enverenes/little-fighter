// How the test player gets through the drowned place under the prison: src/papa/cistern.ts. Null: he plays on as he does everywhere else.
import { CELL } from '../../src/papa/land';
import { CRANE, LAIR, LOCK, STANDS, STONE, VALVE, type Cistern } from '../../src/papa/cistern';
import { REST, type Pad, type World } from '../../src/papa/world';
import { climber, floor, type Goal } from './heights';

const WAY: readonly Goal<Cistern>[] = [
  { x: 113.6, y: 8 }, { x: 121.5, y: 11, from: 115.2 }, { x: 130, y: 15, from: 123.4 }, { x: 123.4, y: 19, from: 128.8 }, { x: 116.4, y: 23, from: 120.8 }, { x: 123.4, y: 28, from: 117.2 }, { x: 132, y: 33, from: 125.4 }, { x: 124.6, y: 38, from: 130.8 }, { x: 117, y: 42, from: 122.8 }, { x: 124.4, y: 46, from: 118.2 }, { x: 132, y: 50, from: 126.4 },
  { x: 137.6, y: 50 }, { x: 144, y: 50, waits: r => r.shut.high <= 0 || r.far > 2 }, { x: 150, y: 50 }, { x: 156.8, y: 50 },
];
/** The edges he can take hold of out of the water while it rises: where, how high, and to which side the stone lies. */
const LEDGES: readonly (readonly [x: number, y: number, face: 1 | -1])[] = [[116, 8, -1], [119, 11, 1], [128, 15, 1], [126, 19, -1], [118, 23, -1], [126, 28, -1], [130, 33, 1], [127, 38, -1], [119, 42, -1], [127, 46, -1], [130, 50, 1]];
type Spot = readonly [x: number, y: number];
const ROW: readonly Spot[] = [[13, 40.4], [18, 36], [22, 33.4], [40, 34], [49.6, 34], [52.8, 38], [53.4, 41]], DOWN: readonly Spot[] = [[73, 40], [79.4, 36], [79.6, 26], [80.6, 22.4], [87.2, 22]], FOOT: readonly Spot[] = [[87.2, 22], [80.6, 21.6], [73.6, 20], [69, 17], [69.4, 9], [76, 3.4], [89, 3.6], [90.2, 5.2]], ON: readonly Spot[] = [[101.4, 5.4], [102.4, 3.4], [112, 3.2], [118, 3.4], [131, 3.2]];
export const play = (rnd: () => number, skill: number) => {
  const climbs = climber<Cistern>(rnd, skill, WAY, []); let k = 0, was: readonly Spot[] | null = null, press = 0, side = 1, state = '', slow = 0;
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Cistern, s = r.swim, h = w.hero, l = r.land, p: Pad = { ...REST }, x = h.x / CELL, y = (h.at! + h.y) / CELL, e = r.eel; if (press > 0) press--; if (w.scene || h.hp <= 0) return p;
    const tap = (key: 'attack' | 'guard' | 'jump', every = 12) => { if (!press) { p[key] = true; press = every; } }, to = (u: number, v: number) => { const dx = u * CELL - h.x, dy = v * CELL - h.at! - h.y; p.x = Math.abs(dx) < 4 ? 0 : Math.max(-1, Math.min(1, dx / 14)); p.z = Math.abs(dy) < 4 ? 0 : -Math.max(-1, Math.min(1, dy / 14)); return p; };
    if (!s.on) {
      if (h.grip) { p.z = -1; return p; } const near = floor(w).foes().some(q => Math.abs(q.x - h.x) < 190); if (near && h.y <= 0) return null; if (h.y > 0 && x < 106) { p.x = x > 56 && x < 66 ? h.face : 1; return p; }
      if (x < 57 && y > 41) { p.x = 1; return p; } if (x < 67 && y < 60 && y > 43) { if (r.dome.state === 'hangs') { const d = CRANE.tied.x - 30 - h.x; if (Math.abs(d) > 8) p.x = Math.sign(d); else if (h.face < 0) p.x = .4; else tap('attack', 16); return p; } p.x = 1; return p; }
      if (x > 86 && x < 104) { p.x = 1; return p; } if (x > LAIR.x0 / CELL - 2) { p.x = 1; p.jump = h.vy > 0; return p; } return climbs(w);
    }
    if (s.held) { tap('attack', 8); return p; } if (rnd() < (1 - skill) * .01) slow = 10 + rnd() * 24; if (slow > 0) { slow--; return p; }
    if (x > 150) return fight(); const b = r.bound.breaths.find(q => !q.spent && Math.hypot(q.x - h.x, q.y - h.at! - h.y) < 170); if (b && s.air < 60 && l.clear(h.x, y * CELL + 28, b.x, b.y)) return to(b.x / CELL, (b.y - 28) / CELL);
    if (x > 107 && x < LOCK.x1 && r.pools[2].top < STANDS.full - 30) {
      const top = r.pools[2].top / CELL; if (r.runs && top > STANDS.empty / CELL + .1) return to(118.6, top - 1.6); const [u, v, f] = LEDGES.find(q => q[1] > top - .2) ?? LEDGES[LEDGES.length - 1]; const at = u + f * -.9;
      if (Math.abs(x - at) > 1.2 || y < top - 3) return to(Math.abs(x - at) > 1.2 ? at : x, top - 1.8); p.x = f; p.z = v > top + 1.7 ? 0 : -1; return p;
    }
    const soul = r.bound.souls.find(q => q.state !== 'free' && Math.abs(q.x - h.x) < 60 && Math.abs(q.at + 20 - h.at! - h.y) < 60 && (s.air < 88 || q.wakes)); if (soul) { const f = h.x < soul.x ? 1 : -1; if (Math.abs(soul.x - h.x) > 16) { p.x = f; tap('attack', 20); return p; } }
    if (x > 107 && x < LOCK.x1 && y > 5.4 && !r.runs) return to(122.4, Math.abs(x - 122.4) > 2.4 ? y : 3.4); // too late: down through the middle of it, and once more
    const list = x < 57 ? ROW : x < 90 && y > 1 && x > 57 ? r.cut < 0 ? DOWN : FOOT : ON; if (list !== was) { was = list; k = 0; let best = 1e9; list.forEach(([u, v], i) => { const d = Math.hypot(u - x, v - y) - i * .01; if (d < best && l.clear(h.x, y * CELL + 28, u * CELL, v * CELL + 28)) { best = d; k = i; } }); }
    while (k < list.length - 1 && Math.hypot(list[k][0] - x, list[k][1] - y) < 1.2) k++; to(...list[k]);
    if (list === DOWN && k === list.length - 1 && Math.abs(STONE.x - h.x) < 62 && Math.abs(y - list[k][1]) < 2) { p.x = 1; tap('attack', 20); } if (list === ON && k === list.length - 1 && Math.abs(VALVE.x - h.x) < 58) { p.x = 1; tap('attack', 26); }
    if (list === ROW && k === list.length - 1 && x > 52) { p.x = 1; p.z = -1; } if (list === FOOT && x > 88.6) { p.x = 1; p.z = -1; } return p;

    // that thing: a gate between himself and it, and out of its lane where there is none
    function fight(): Pad {
      const base = LAIR.floor, hy = h.at! + h.y + 28 - base, top = STANDS.lair - base, rush = e.state === 'rushes', ahead = (h.x - e.x) * e.dir, go = (u: number, v: number) => to(u / CELL, (v + base - 28) / CELL); if (e.state !== state) { state = e.state; slow = Math.round((1 - skill) * 36 * rnd()); side = hy > e.y ? 1 : -1; }
      if (r.part === 'over') { if (y * CELL > STANDS.lair - 60) { p.x = 1; p.z = -1; if (x > 188 && y * CELL > STANDS.lair - 46) tap('jump', 20); return p; } return to(188.4, STANDS.lair / CELL - 2); }
      if (r.part === 'way') return go(LAIR.drain - 60, 150); const bar = LAIR.bars.find((u, n) => e.shut[n] > .6);
      if (rush && ahead > -120) { const g = LAIR.bars.find((u, n) => e.shut[n] > .6 && (u - h.x) * e.dir < -70 && (u - e.x) * e.dir > 0); if (!g || e.y < LAIR.clear) { const up = Math.abs(hy - e.y) < 8 ? hy < top / 2 : hy > e.y, room = up ? top - e.y > 60 : e.y > 60; p.z = up === room ? -1 : 1; if (Math.abs(hy - e.y) < 42 && ahead < 210 && ahead > -40) { p.x = 0; if (rnd() < skill) tap('guard', 26); } return p; } }
      if (s.air < 34 && !/^(sucks|peers)$/.test(e.state) && !(rush && ahead > -60)) return go(h.x, top + 30);
      if (e.state === 'hangs') { const at = e.x + e.dir * 26, f = h.x < at ? 1 : -1; go(at - f * 26, e.y + side * 33 * (e.y > top - 60 ? -side : e.y < 50 ? side : 1)); if (Math.abs(h.x + f * 24 - at) < 40 && Math.abs(hy - e.y) < 41) { p.x = f; tap('attack', 22); } return p; }
      if (e.state === 'sucks' || e.state === 'peers') { p.x = h.x < LAIR.drain ? -1 : 1; if (e.state === 'sucks' && Math.abs(h.x - LAIR.drain) < 170) tap('guard', 34); return p; }
      if ((e.state === 'snaps' || e.state === 'gasps') && s.air > 14) { const f = h.x < e.x ? 1 : -1; go(e.x - f * 34, e.y + 12); if (Math.abs(h.x - e.x) < 62 && Math.abs(hy - e.y) < 40) { p.x = f; tap('attack', 22); } return p; }
      if (bar) { const u = e.state === 'aims' || rush ? bar + e.dir * 104 : bar + (h.x > LAIR.drain ? 90 : -90); return go(u, (h.x - bar) * e.dir < 14 && e.state === 'aims' ? 40 : 130); } return go(LAIR.drain, 130);
    }
  };
};
