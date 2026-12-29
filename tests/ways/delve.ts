// How the test player gets through the hollow mountain: src/papa/delve.ts. Null: he plays on as he does everywhere else.
import { LIFT, MOULD } from '../../src/papa/plumb';
import { CELL } from '../../src/papa/land';
import { HALL, type Delve } from '../../src/papa/delve';
import { FACE, TUB, type Tram } from '../../src/papa/tram';
import { REST, type Actor, type Pad, type World } from '../../src/papa/world';
import { climber, floor, type Goal } from './heights';

const lit = (r: Delve) => r.echoes.loud(r.w.hero.x) > .2;
const WAY: readonly Goal<Delve>[] = [
  { x: 24, y: 186 }, { x: 138, y: 174 }, { x: 154, y: 174 }, { x: 286, y: 150 },
  { x: 280.8, y: 12 }, { x: 263.6, y: 12 }, { x: 256, y: 10, from: 263 }, { x: 239, y: 10 }, { x: 235, y: 14, from: 237.6 }, { x: 229, y: 18, from: 231.4 }, { x: 215, y: 18 }, { x: 207.4, y: 8 }, { x: 200.6, y: 12, from: 206.8 }, { x: 188, y: 12 }, { x: 180, y: 12 }, { x: 172, y: 12 },
];
export const play = (rnd: () => number, skill: number) => {
  let was = false, hit = 0, late = 0, plan = 0, over = false; const climbs = climber<Delve>(rnd, skill, WAY.slice(0, 4), []), sneaks = climber<Delve>(rnd, skill, WAY.slice(4), []); const seen = new Map<number, boolean>();
  /** What he would rather do with that one tub: leap over it, cut it down, or he sees it too late. */
  const wants = (x: number) => { if (!seen.has(x)) seen.set(x, rnd() < skill * 1.15); return seen.get(x)!; };
  const rides = (w: World, r: Delve, t: Tram, h: Actor): Pad => {
    const p: Pad = { ...REST }, v = t.v, e = t.face, go = (x: number, near = 9) => { const d = x - h.x; if (Math.abs(d) <= near) return true; p.x = Math.sign(d); return false; }, foe = floor(w).foes().find(a => Math.abs(a.x - h.x) < 70 && a.x > t.rear - 10 && a.x < t.front + 10);
    if (h.grip) { p.z = -1; return p; } if (/^(thrown|floor|hurt)$/.test(h.move)) { was = false; return p; }
    if (t.line.end === 'edge' && h.x > t.to - 70) { p.x = 1; p.jump = h.y > 0 ? was && h.vy > 0 : !was; was = p.jump; return p; } // over the end of the rails
    if (h.y > 0) { p.jump = over && h.vy > 0; if (!t.holds(h.x)) p.x = h.x < t.rear ? 1 : -1; return p; } over = false;
    const tub = t.tubs.find(u => u.s === 'hangs' && u.x > h.x - 6), block = t.blocks.find(b => b.t < 0 && b.x > h.x - 6), far = (x: number) => (x - h.x) / Math.max(1, v), lever = t.line.fork && !t.up ? t.line.fork.lever * CELL : 0;
    if (tub && e.s === 'comes' && Math.floor(tub.x) % 3 && tub.x - h.x < 60 + v * 8 && tub.x > h.x && wants(tub.x)) { if (h.face < 0) p.x = .4; else p.attack = w.tick % 7 === 0; return p; }
    if (tub && wants(tub.x) && far(tub.x - TUB.half) < 13 && far(tub.x) > 0) { p.jump = over = true; return p; } // over it
    if (block && wants(block.x) && t.front > block.x - 330) { if (!go(t.front - 26, 12)) return p; if (h.face < 0) p.x = .4; else p.attack = block.x - h.x < 84 + v * 7; return p; }
    if (lever > h.x && lever - h.x < 34 + v * 9 && wants(lever)) { p.attack = w.tick % 9 === 0; return p; }
    if (foe) { const d = foe.x - h.x; if (Math.abs(d) > 46) p.x = Math.sign(d); else if (h.face !== Math.sign(d)) p.x = Math.sign(d) * .4; else p.attack = w.tick % 13 === 0; return p; }
    if (e.s === 'comes' && t.rear - e.x - FACE.half < 74 && rnd() < .2 + skill && !(block && t.front > block.x - 420)) { if (!go(t.rear + 16)) return p; if (h.face > 0) p.x = -.4; else p.attack = w.tick % 13 === 0; return p; }
    go(t.front - (e.s === 'comes' ? 60 : 90), 20); return p;
  };
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Delve, h = w.hero, p: Pad = { ...REST }; if (w.scene || h.hp <= 0 || r.fell >= 0) return p; if (h.taken) return p;
    if (r.part === 'counts') { const a = w.sevrin, d = r.bowl.mid - h.x; if (a && !r.w.smith.grasp && Math.abs(r.bowl.v) > 3.4 && d * r.bowl.v < 0 && Math.abs(d) < 110 && h.y <= 0 && r.bowl.by !== 'hero' && rnd() < skill * .5) { p.guard = true; p.x = Math.sign(d); return p; } return null; }
    if (r.part === 'rails') {
      const first = h.x < 137 * CELL, t = first ? r.first : r.second, on = t.aboard || t.with.has(h.id); if (t.s === 'rolls' && on) return rides(w, r, t, h);
      if (first && t.s === 'ends' && h.x > 108 * CELL) { if (h.grip) p.z = -1; p.x = 1; return p; }
      if (t.s === 'ends' && t.line.end === 'edge') { p.x = 1; p.jump = h.y > 0 ? was && h.vy > 0 : !was; was = p.jump; return p; }
      if (t.s === 'rolls' && t.near(h) && h.x > t.from + 60) { if (h.grip) p.z = -1; return p; } // the next one is coming
      const foe = floor(w).foes().some(a => Math.abs(a.x - h.x) < 170 && a.x < t.front + 60); if (foe && !(h.y > 0)) return null;
      if (!first && h.x < 154 * CELL && h.y <= 0) { p.x = 1; return p; }
      if (h.x > (first ? 20 : 154) * CELL && t.s === 'stands') {
        if (h.y > 0) { p.x = 1; p.jump = was && h.vy > 0; return p; } if (!t.aboard) { p.x = 1; p.jump = !was && h.x > t.rear - 34; was = p.jump; return p; } was = false; const d = t.front - 46 - h.x; if (Math.abs(d) > 9) p.x = Math.sign(d); else p.attack = w.tick % 16 === 0; return p; }
      if (t.s === 'gone' || t.s === 'rolls') { if (h.grip) p.z = -1; if (h.x > 279 * CELL) { p.x = 1; p.jump = h.y > 0 ? was && h.vy > 0 : !was && h.x > 287 * CELL; was = p.jump; } return p; } return climbs(w);
    }
    if (r.part === 'shaft') {
      const l = r.lift, on = h.at === l.top && h.y <= 0; if (h.x < 288.6 * CELL && !on) { if (h.grip) { p.z = -1; return p; } if (h.y > 0) { p.x = 1; p.jump = was && h.vy > 0; return p; } p.x = 1; p.jump = !was && h.x > 287 * CELL; was = p.jump; return p; } if (h.grip) { p.z = -1; return p; } was = false;
      const m = l.moulds.find(q => (q.s === 'warns' || q.s === 'falls') && Math.abs(q.x - h.x) < MOULD.half + 40); if (m && rnd() < skill * 1.4) { p.x = h.x < m.x ? -1 : 1; if (h.x < l.slab.x + 30) p.x = 1; if (h.x > l.slab.x + l.slab.w - 30) p.x = -1; return p; }
      const foe = floor(w).foes().some(a => Math.abs(a.x - h.x) < 120); if (foe && l.s !== 'falls') return null; const d = LIFT.brake - 30 - h.x; if (h.y > 0 || Math.abs(d) > 9 && h.x > LIFT.brake + 30 === (d < 0)) { p.x = Math.sign(d); } else if (Math.abs(d) > 9) p.x = Math.sign(d); else if (h.face < 0) p.x = .4; else if (l.s !== 'sinks') p.attack = w.tick % (l.s === 'falls' ? 9 : 24) === 0; return p;
    }
    // in the dark he goes while it is light
    if (h.x > 288 * CELL) { p.x = -1; return p; }
    if (hit > 0) { hit--; p.attack = hit % 14 === 7; return p; } const e = r.echoes, mine = (a: Actor) => e.minds.has(a.id) && a.hp > 0 && Math.abs(a.at! - h.at!) < 40, awake = w.actors.some(a => mine(a) && e.minds.get(a.id)!.s === 'hunts' && Math.abs(a.x - h.x) < 170);
    if (awake && h.y <= 0) return null; if (h.y > 0 || h.grip || h.x < 188 * CELL) return sneaks(w); const near = w.actors.find(a => mine(a) && Math.abs(a.at! - h.at!) < 4 && e.minds.get(a.id)!.s !== 'hunts' && a.x < h.x && h.x - a.x < 60); if (near && lit(r)) { if (h.x - near.x > 44) p.x = -1; else if (h.face > 0) p.x = -.4; else hit = 20; return p; }
    void plan; void HALL; if (!lit(r) && skill > .3) { if (++late < 9 - skill * 9) return sneaks(w); return p; } late = 0; return sneaks(w);
  };
};
