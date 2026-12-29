// How the test player gets through the drowned town: src/papa/tideway.ts. Null: he plays on as he does everywhere else.
import { WAVE } from '../../src/papa/gullet';
import { CELL } from '../../src/papa/land';
import { HOUSE, POSTS, SEA, WINCH, type Tideway } from '../../src/papa/tideway';
import { REST, type Pad, type World } from '../../src/papa/world';
import { climber, floor, type Goal } from './heights';

/** Up to the winch, and down again. */
const WAY: readonly Goal<Tideway>[] = [{ x: 111, y: 13 }, { x: 113.6, y: 16, from: 112 }, { x: 109.8, y: 19, from: 112.8 }, { x: 113.4, y: 22, from: 110.2 }, { x: 106.6, y: 25, from: 112.8 }, { x: 104.4, y: 25, does: { x: WINCH.x, done: r => r.rope >= 0 } }, { x: 110, y: 19 }, { x: 109.6, y: 13, drops: true }];
type Spot = readonly [x: number, y: number];
const DRAIN: readonly Spot[] = [[95, 7.6], [95, 2.2], [104, 1.8], [115.6, 2], [115.6, 7.8], [111, 8]], PROP: readonly Spot[] = [[134.4, 7.6], [133, 2.8]];
export const play = (rnd: () => number, skill: number) => {
  const climbs = climber<Tideway>(rnd, skill, WAY, []); let was = false, press = 0, k = 0, list: readonly Spot[] | null = null, late = 0, seen = '', dodge = 0, misses = false, off = 0;
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Tideway, h = w.hero, s = r.skiff, l = r.land, p: Pad = { ...REST }, x = h.x / CELL, y = (h.at! + h.y) / CELL, on = s.bears(h); if (press > 0) press--; if (w.scene || h.hp <= 0) return p; const tap = (key: 'attack' | 'guard' | 'jump', every = 12) => { if (!press) { p[key] = true; press = every; } };
    const leap = (dir: number) => { p.x = dir; p.jump = h.y > 0 && !r.swim.on ? was && h.vy > 0 : !was; was = p.jump; return p; }, walk = (u: number, near = 6) => { const d = u - h.x; p.x = Math.abs(d) > near ? Math.sign(d) * (Math.abs(d) < 24 ? .5 : 1) : 0; return Math.abs(d) <= near; }, cast = (face: number) => { if (h.face !== face) p.x = face * .4; else if (!press) { p.guard = true; p.jump = true; press = 30; } return p; };
    if (h.hook) return p; if (h.grip) { p.z = -1; return p; }
    if (r.swim.on) {
      const to = (u: number, v: number) => { const dx = u * CELL - h.x, dy = v * CELL - h.at! - h.y; p.x = Math.abs(dx) < 4 ? 0 : Math.max(-1, Math.min(1, dx / 14)); p.z = Math.abs(dy) < 4 ? 0 : -Math.max(-1, Math.min(1, dy / 14)); return p; }; if (r.swim.held) { tap('attack', 8); return p; }
      const want = r.rope < 0 && x > 93 && x < 118 ? DRAIN : r.broken < 0 && r.rope >= 0 && x > 126 && x < 138 ? PROP : null; if (want !== list) { list = want; k = 0; if (want === DRAIN) k = x > 114 ? 4 : x > 98 ? y < 5 ? 3 : 5 : 0; }
      if (list) { while (k < list.length - 1 && Math.hypot(list[k][0] - x, list[k][1] - y) < 1.1) k++; to(...list[k]); if (list === PROP && Math.abs(y - 2.8) < 1.4 && k) { p.x = 1; tap('attack', 26); } if (list === DRAIN && k === 5 && x < 113 && y > 7) { p.x = 0; p.z = -1; if (r.swim.breathes) leap(0); } return p; }
      // back onto the raft, or onto whatever is near
      const goal = Math.max(s.lo - 14, Math.min(s.hi + 14, h.x)), side = h.x < s.mid ? 1 : -1; if (h.x > s.lo && h.x < s.hi) { to(x, (SEA - 8) / CELL); if (r.swim.breathes) leap(0); return p; } to(goal / CELL, (SEA - 8) / CELL); if (Math.abs(goal - h.x) < 30) { p.x = side; if (r.swim.breathes) leap(side); } return p;
    }
    if (r.part === 'fight') return fight(); if (r.part === 'over') { if (!on && s.hi < 264 * CELL && x < 260) return leap(s.mid > h.x ? 1 : -1); if (on && s.goal === null && s.hi > 266 * CELL || !on) return leap(1); return p; }
    const foe = floor(w).foes().filter(q => q.who !== 'angler' && Math.abs(q.x - h.x) < (on ? 60 : 170) && q.y < 50 && !(q.who === 'lurer' && q.at! < SEA && q.move === 'walk'))[0]; if (foe && h.y <= 0) { if (on) { if (h.face !== Math.sign(foe.x - h.x)) p.x = Math.sign(foe.x - h.x) * .4; else tap('attack', 11); return p; } return null; }
    if (h.y > 0 && x > 107 && x < 118 && r.rope < 0 && h.at! < SEA) return leap(0); if (h.y > 0 && x > 107 && x < 118 && r.shut.gate <= 0 && y < 13) return p;
    // through the wall: up to the winch, down again, and the raft comes to him
    if (x > 107.8 && x < 118 && !on || x > 100 && x < 109 && y > 20) { if (r.rope >= 0 && r.shut.gate <= 0 && Math.abs(y - 13) < .1) { if (s.hi > h.x + 6 && Math.abs(s.v) < .4) { p.z = 1; p.jump = !was; was = p.jump; return p; } return s.goal === null && Math.abs(s.v) < .1 ? walk(109.4 * CELL) ? cast(-1) : p : p; } return climbs(w); }
    if (!on) { // over the low bridge and down on it on the other side; from everywhere else straight to it
      if (x > 55 && x < 69 && y > 19.5) { p.x = 1; return p; } if (h.y > 0) return leap(s.mid > h.x || x > 40 && x < 60 ? 1 : -1); if (x > 45 && x < 57 && y > 13) { if (h.x > s.lo + 20 && h.x < s.hi - 30 && x > 52.4) { p.z = 1; return leap(0); } walk(53 * CELL); if (x > 51.4) { p.x = 1; } return p; } if (!off) off = s.mid > h.x ? 1 : -1; p.x = off; return p;
    }
    off = 0; if (h.y > 0) return leap(1); const next = POSTS.findIndex(([u]) => u * CELL > s.mid + 30), u = next < 0 ? 232 * CELL : POSTS[next][0] * CELL;
    if (Math.abs(s.v) > .5 || s.goal !== null) { const bridge = 46 * CELL; if (s.v > 0 && s.hi > 40 * CELL && h.x < bridge) { const d = Math.max(s.lo + 40, h.x) - h.x; void d; if (s.hi > bridge + 10 && bridge - h.x < 44) return leap(1); walk(Math.min(s.hi - 24, bridge - 30)); return p; } if (x > 45.6 && x < 46) return leap(1); return p; }
    if (r.rope < 0 && s.mid > 86 * CELL) { p.x = 1; return p; } if (r.broken < 200 && r.rope >= 0 && s.mid > 126 * CELL && s.mid < HOUSE.x) { if (r.broken >= 0) return p; p.x = 1; return p; }
    if (!walk(Math.min(s.hi - 22, u - 40), 10)) return p; if (late++ < 14) return p; late = 0; return cast(1);

    /** In the middle until its teeth are in the wood, and then there; over the wave; the chain to the other side when it breathes in; and the light that breathes slowest. */
    function fight(): Pad {
      const b = r.beast, a = b.a, m = a.move, mid = (s.lo + s.hi) / 2; if (m !== seen) { seen = m; misses = rnd() > skill; } if (dodge > 0) dodge--; if (h.y > 0) return leap(0);
      if (b.wave && !misses && (h.x - b.wave.x) * b.wave.dir > 0 && Math.abs(h.x - b.wave.x) < WAVE.v * 9 + 14) return leap(0); if (!on) { p.x = Math.sign(mid - h.x); return p; }
      if (b.lights.length) { const q = b.lights[0]; if (misses) return p; const d = q.x - h.x; if (Math.abs(d) > 280) { p.x = Math.sign(d); return p; } if (q.t > 40) return cast(Math.sign(d)); return p; }
      if (/^(stuck|gasp|crash|hurt|recoil)$/.test(m) || m === 'suck' && a.step === 1) { const mouth = m === 'crash' || m === 'recoil' ? a.x + (h.x < a.x ? -26 : 26) : a.x + a.face * 100, d = mouth - h.x; if (Math.abs(d) > (m === 'suck' ? 34 : 14)) p.x = Math.sign(d); else if (h.face !== Math.sign(a.x - h.x)) p.x = Math.sign(a.x - h.x) * .4; else tap('attack', 10); return p; }
      if (m === 'over' || m === 'loom') { if (!misses && Math.abs(a.x - h.x) < 84 && w.def(a).steps[0] && (m === 'over' && w.into(a) > 14 && !w.beat(a))) { if (!dodge) { dodge = 40; p.x = h.x < a.x ? (h.x - s.lo > 70 ? -1 : 1) : s.hi - h.x > 70 ? 1 : -1; p.guard = true; } return p; } return p; }
      if (m === 'heave') { if (!misses) p.x = h.x < mid ? 1 : -1; return p; } if (!misses) walk(mid, 16); return p;
    }
  };
};
void 0;
