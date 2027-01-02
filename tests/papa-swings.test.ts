// The light of what the great ones strike with goes where the weapon has gone and ends where it is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/papa/world';
import type { Actor, World } from '../src/papa/world';
import { MOVES, type Who } from '../src/papa/moves';
import { SWINGS, Swings, type Lance, type Sweep } from '../src/papa/swings';
import { TONES, type Ink } from '../src/papa/ink';

const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>, RIGHT = ['collector', 'crowned', 'listener'];
const all = Object.entries(SWINGS).flatMap(([who, l]) => Object.entries(l).flatMap(([pic, ways]) => ways.map(way => ({ who, pic, way }))));
const steps = (who: string, pic: string) => Object.values(MOVES[who as Who]).flatMap(m => m.steps).filter(s => s.pic === pic && s.hit);
const head = (w: Sweep | Lance) => 'hand' in w ? w.point : [w.at[0] + w.r[0] * Math.cos(w.to * Math.PI / 180), Math.max(0, w.at[1] + w.r[1] * Math.sin(w.to * Math.PI / 180))] as const;
/** Paints one light into a list of dots. The street begins at 0, he stands at 200. How it is torn is chance, and here every `one` has its own. */
const painted = (who: string, pic: string, ticks: number, face: 1 | -1 = 1, one = 0) => {
  const dots: number[][] = [], tones = Object.fromEntries(Object.keys(TONES).map(t => [t, [0, 1, 2, 3, 4]])), ink = { tones, dot: (x: number, y: number, c: number) => dots.push([x, y, c]), flush() {} } as unknown as Ink, a = { id: 1, who, x: 200, y: 0, z: 40, face, freeze: 0, move: 'm', step: 1 } as unknown as Actor;
  let step: { pic: string; hit?: unknown } = { pic: 'before' }; const w = { actors: [a], now: () => step } as unknown as World, s = new Swings(() => ink), chance = Math.random; s.tick(w); step = { pic, hit: {} }; Math.random = () => (one * .173 + .08) % 1; try { for (let i = 0; i <= ticks; i++) s.tick(w); } finally { Math.random = chance; } s.paint(null as unknown as CanvasRenderingContext2D, 0, 0); return dots;
};

test('a light belongs to a drawing in which a blow lands', () => { assert.ok(all.length > 20); for (const { who, pic } of all) { assert.ok(frames[who][pic], `${who} ${pic}`); assert.ok(steps(who, pic).length, `${who} ${pic} strikes nobody`); } });
test('it ends at the weapon: inside the drawing or close to its edge', () => {
  for (const { who, pic, way } of all) { const [, , w, h, ax, ay] = frames[who][pic], [x, y] = head(way), right = RIGHT.includes(who), front = (right ? w - ax : ax) / 2, back = (right ? ax : w - ax) / 2; assert.ok(x < front + 16 && x > -back - 16, `${who} ${pic}: ${x.toFixed()} ahead, drawn from ${-back} to ${front}`); assert.ok(y < ay / 2 + 12 && y >= (ay - h) / 2 - 8, `${who} ${pic}: ${y.toFixed()} up, drawn to ${ay / 2}`); }
});
test('it shows about as far as the blow reaches, never much farther', () => {
  for (const { who, pic, way } of all) for (const s of steps(who, pic)) { const { from, to } = s.hit!, x = head(way)[0]; if (x > 0) assert.ok(x <= to + 14 && x > to * .45, `${who} ${pic}: ${x.toFixed()} of ${to}`); else assert.ok(-x <= Math.max(-from, to) + 14, `${who} ${pic}: ${x.toFixed()} of ${from}`); }
});
test('one blow leaves one light, brightest at first, torn from behind, and then nothing', () => {
  for (const who of Object.keys(SWINGS)) for (const pic of Object.keys(SWINGS[who])) {
    const at = (t: number) => [0, 1, 2, 3, 4].flatMap(one => painted(who, pic, t, 1, one)), many = [0, 6, 12, 16].map(t => at(t).length), old = SWINGS[who][pic].some(w => w.late); assert.ok(many[0] > 300, `${who} ${pic} ${many}`); assert.ok(many[0] > many[2] && many[2] >= many[3] && many[3] < many[0] * .5, `${who} ${pic} ${many}`); assert.equal(at(22).length, 0);
    const white = (t: number) => at(t).filter(d => d[2] === 0).length; if (!old) assert.ok(white(0) > white(8), `${who} ${pic}`); for (const [, y] of at(0)) assert.ok(y <= 40 + 5, `${who} ${pic} under the ground`);
  }
});
test('he turns, and it turns with him', () => {
  const mid = (face: 1 | -1) => { const l = painted('stoker', 'fa7', 0, face).filter(d => d[2] === 0); return l.reduce((n, d) => n + d[0], 0) / l.length; }; assert.ok(mid(1) > 200 && mid(-1) < 200);
});
