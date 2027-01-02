// How the test player gets through the place the chain comes from: src/papa/tread.ts. Null: he plays on as he does everywhere else.
import { DRUM } from '../../src/papa/drum';
import { CELL } from '../../src/papa/land';
import { PANS, SHUT, WALL, WHEEL, type Tread } from '../../src/papa/tread';
import { REST, type Pad, type World } from '../../src/papa/world';
import { climber, floor, type Goal } from './heights';

const right = PANS.right / CELL + PANS.w / CELL / 2;
const WAY: readonly Goal<Tread>[] = [
  { x: 9.4, y: 20 }, { x: 10, y: 20, does: { x: WALL.x, done: r => r.open >= 0 } }, { x: 20.6, y: 20 }, { x: 27, y: 20, waits: r => r.shut.cell <= 0 }, { x: 38.8, y: 20 },
  { x: 47.7, y: 7 }, { x: 48.6, y: 11, from: 47.7 }, { x: 51.4, y: 14, from: 49.4 }, { x: 48.6, y: 17, from: 50.6 }, { x: right, y: 20, from: 49.8, on: 'right', waits: r => Math.abs(r.scales.tilt) < .1 }, { x: 61.4, y: 32, waits: r => r.scales.tilt > .97 }, { x: 69, y: 32 }, { x: 80.4, y: 32 }, { x: 88, y: 26 },
];
export const play = (rnd: () => number, skill: number) => {
  let was = false; const climbs = climber<Tread>(rnd, skill, WAY, [{ x: 47.7, y: 7, lo: 40, hi: 60, to: [48.6, 11] }]);
  /** Whoever stands in the wheel sees the beam that comes, and the hole. */
  const leaps = (w: World, r: Tread, p: Pad, dir: number) => {
    const h = w.hero, d = r.drum, up = h.y > 0; if (up) { p.jump = was && h.vy > 0; was = p.jump; return; } const v = dir * 2.5 - d.run, side = Math.sign(v) || 1, gap = Math.abs(v) * 7 + 12;
    const beam = Math.abs(v) > .8 && [...d.boards()].some(b => (b.x - h.x) * side > 4 && (b.x - h.x) * side < DRUM.thick / 2 + 8 + gap), hole = Math.abs(v) > .8 && [8, 16, 26, 36].some(q => d.floor(h.x + side * q) === null && Math.abs(h.x + side * q - d.x) < 300); p.jump = !was && (beam || hole); was = p.jump;
  };
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Tread, h = w.hero, p: Pad = { ...REST }; if (w.scene || h.hp <= 0) return p;
    if (r.part === 'way') { if (h.x > 61 * CELL && h.at === 32 * CELL && !floor(w).foes().some(q => Math.abs(q.x - h.x) < 190)) { p.x = 1; return p; } return climbs(w); } if (r.part === 'treads') { if (h.x < SHUT.ledge + 40) p.x = 1; return p; }
    if (r.part === 'fight') { const g = null; void g; return null; }
    if (r.part === 'after') { const d = WHEEL.x - 20 - h.x; p.x = Math.abs(d) > 20 ? Math.sign(d) : 0; leaps(w, r, p, p.x); return p; }
    // it rolls: he keeps ahead of the middle, leaps what comes, strikes at whoever has fallen in
    const l = r.loose!; if (l.over >= 0) return p; const foe = floor(w).foes().find(q => Math.abs(q.x - h.x) < 70 && q.y < 60), s = l.stones.find(q => (q.state === 'falls' || q.state === 'waits' && q.t > 8) && Math.abs(q.x - h.x) < 40), rolls = l.stones.find(q => q.state === 'rolls' && (q.x - h.x) * 1 > 0 && q.x - h.x < 62);
    const goal = WHEEL.x + 30 + (s ? (h.x >= s.x ? 60 : -60) : 0), e = goal - h.x; p.x = Math.abs(e) > 22 ? Math.sign(e) : .55; if (rolls && rnd() < skill && h.y <= 0) { p.x = h.face < 0 ? .5 : 0; p.attack = w.tick % 12 === 0; return p; } if (foe && !s) { p.x = h.face !== Math.sign(foe.x - h.x) ? Math.sign(foe.x - h.x) * .5 : 0; p.attack = w.tick % 12 === 0; return p; }
    leaps(w, r, p, p.x); return p;
  };
};
