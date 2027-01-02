// How the test player gets through the tower that burns: src/papa/works.ts. Null: he plays on as he does everywhere else.
import { CELL } from '../../src/papa/land';
import { MAUL } from '../../src/papa/maul';
import { STAMP } from '../../src/papa/stamps';
import { HALL, LEAK, LEAKS, LOFT, SEAL, SHOWERS, VALVES, type Works } from '../../src/papa/works';
import { REST, type Actor, type Pad, type World } from '../../src/papa/world';
import { climber, floor, type Goal } from './heights';

/** It lies there and will for a while; it hangs up there and will for a while. */
const lies = (i: number) => (r: Works) => r.stamps.c[i] > 2 && r.stamps.c[i] < STAMP.lies - 26, hangs = (i: number) => (r: Works) => r.stamps.c[i] > STAMP.lies + STAMP.up - 8 && r.stamps.c[i] < STAMP.beat * 3 - 22;
const bears = (i: number) => (r: Works) => r.crust.hard(i) > .9 && r.crust.cracks(i) < .1;
const WAY: readonly Goal<Works>[] = [
  { x: -32, y: 12 }, { x: -26, y: 12, from: -31.7 }, { x: -17, y: 12 }, { x: -11, y: 12, from: -16.6 }, { x: 4, y: 12 }, { x: 46, y: 12 },
  { x: 50.6, y: 9 }, { x: 50.6, y: 9, does: { x: VALVES[0].x, done: bears(0) } }, { x: 57.5, y: 6.8, from: 52.4, on: 'crust0', waits: bears(0) }, { x: 63.4, y: 9, from: 61 }, { x: 66.6, y: 9 }, { x: 76, y: 6.8, from: 67.4, on: 'crust1', waits: bears(1) }, { x: 85.4, y: 9, from: 83 }, { x: 97.4, y: 9 },
  { x: 108, y: 9 }, { x: 138, y: 9 }, { x: 146.4, y: 9 }, { x: 150, y: 11, from: 146.6, on: 'stamp0', waits: lies(0) }, { x: 157, y: 18, waits: hangs(0) }, { x: 159.4, y: 18 }, { x: 163, y: 20, from: 159.6, on: 'stamp1', waits: lies(1) }, { x: 156, y: 27, waits: hangs(1) }, { x: 153.6, y: 27 }, { x: 150, y: 29, from: 153.4, on: 'stamp2', waits: lies(2) }, { x: 157, y: 36, waits: hangs(2) }, { x: 171, y: 36 }, { x: 180, y: 36 }, { x: 184, y: 36 },
];
export const play = (rnd: () => number, skill: number) => {
  let was = false, off = 0, rode = false; const climbs = climber<Works>(rnd, skill, WAY, [{ x: 146.4, y: 9, lo: 140, hi: 172, to: [150, 11] }, { x: 159.4, y: 18, lo: 155, hi: 172, to: [163, 20] }], (r, w, h, p) => {
    const l = w.land!.on(h); if (l?.id === 'ladle') { rode = true; const end = l.x + l.w; if (h.x < end - 14) p.x = 1; else if (end > 82 * CELL) { p.x = 1; p.jump = !was; was = p.jump; return p; } was = false; return p; } if (rode) { if (h.y > 0 && h.x > 80 * CELL) { p.x = 1; p.jump = h.vy > 0; return p; } rode = false; }
    const i = LEAKS.findIndex(x => (x - h.x) > 4 && x - h.x < 46), t = i < 0 ? -1 : r.leak(i); if (h.y <= 0 && t > 6 && t < LEAK.drips + LEAK.falls + 4) return p; if (h.y <= 0 && w.slag.pools.some(q => Math.abs(q.x - h.x - 26) < 24 && q.t < q.life - 24) && h.x < 0) { p.x = 1; p.jump = !was; was = p.jump; return p; } was = false; return undefined;
  });
  /** He leaps out over the river and comes down on it with the blade first. */
  const lights = (r: Works, w: World, h: Actor): Pad => { const p: Pad = { ...REST }, edge = 85 * CELL; if (h.y <= 0) { off = 0; if (Math.abs(h.x - edge) > 8) p.x = Math.sign(edge - h.x) * .8; else { p.x = -1; p.jump = !was; } was = p.jump; return p; } off++; const back = w.hot > 0; p.x = back ? 1 : h.x > 82 * CELL ? -1 : 0; p.jump = !back && h.vy > 0; if (!back && h.x < 83.6 * CELL) p.attack = off % 12 === 0; void r; return p; };
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Works, h = w.hero, p: Pad = { ...REST }; if (w.scene || h.hp <= 0) return p;
    if (r.part === 'turns') {
      const foes = w.foes().filter(q => q.y < 90 && q.hp > 0), b = r.imp.a, near = foes.filter(q => Math.abs(q.x - b.x) < 260 || Math.abs(q.x - h.x) < 120).sort((q, u) => Math.abs(q.x - b.x) - Math.abs(u.x - b.x))[0], on = w.land!.on(h)?.id === 'stone';
      if (near) { if (h.at! > 12 * CELL && h.y <= 0) { p.x = 1; return p; } if (Math.abs(near.x - h.x) < 190) return null; p.x = Math.sign(near.x - h.x); return p; }
      if (on) return p; if (h.y > 0) { p.jump = h.vy > 0; const d = 6.6 * CELL - h.x; p.x = h.at! + h.y > 13 * CELL && Math.abs(d) > 5 ? Math.sign(d) : 0; if (h.grip) p.z = -1; return p; }
      const g = h.at === 12 * CELL ? 10 * CELL : 8.6 * CELL, d = g - h.x; if (Math.abs(d) > 8) { p.x = Math.sign(d); return p; } p.x = h.at === 12 * CELL ? 0 : -.4; p.jump = !was; was = p.jump; return p;
    }
    if (r.part === 'cold') { // when he stands under it, or soon will, he goes up and opens it
      const a = w.stoker!; void a; void SHOWERS; void HALL; return null;
    }
    if (r.part === 'maul') {
      const m = r.maul, a = m.a, d = h.x - a.x, side = Math.sign(d) || 1, up = h.y > 0; if (w.rings.some(q => Math.abs(Math.abs(h.x - q.x) - q.r) < 22 && h.y <= 0) && rnd() < skill) { p.jump = !was; was = p.jump; return p; } was = false;
      if (m.state === 'lies') { if (Math.abs(d) > MAUL.half + 26) p.x = -side; else if (h.face !== -side) p.x = -side * .4; else if (!up) p.attack = w.tick % 9 === 0; return p; }
      const need = MAUL.half + 34, room = side > 0 ? LOFT.x1 - h.x : h.x - LOFT.x0, go = Math.abs(d) + room > need + 6 && m.sure < .1 || room > need - Math.abs(d) + 6 ? side : -side; if (Math.abs(d) < need + 10 || go !== side && Math.abs(d) < need + 60) p.x = go; return p;
    }
    if (r.part === 'over') { p.x = r.maul.t > 100 && h.y <= 0 ? Math.sign(192 * CELL - h.x) : 0; return p; }
    if (r.melted < 0 && h.x > 83 * CELL && h.x < 96 * CELL && (h.at === 9 * CELL || h.y > 0) && !(h.y <= 0 && floor(w).foes().some(q => Math.abs(q.x - h.x) < 190))) { if (w.hot <= 90 || h.y > 0) return lights(r, w, h); const d = SEAL.x - 30 - h.x; if (Math.abs(d) > 6) p.x = Math.sign(d); else if (h.face < 0) p.x = .4; else p.attack = w.tick % 14 === 0; return p; }
    return climbs(w);
  };
};
