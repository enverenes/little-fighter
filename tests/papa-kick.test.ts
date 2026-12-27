import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Kicks, rattles } from '../src/papa/kick';
import { MOVES } from '../src/papa/moves';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
type Kick = Extract<Beat, { k: 'kick' }>;
/** He on an open street with one who only stands there, so and so far away. */
function street(far: number, face: 1 | -1 = 1) {
  const w = new World('village', { seed: 5, gifts: [] }), h = w.hero; w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); h.x = 900; h.z = 36; h.face = face; w.cam = 580;
  const f = w.drown(900, 36, undefined, 'fisher'); while (f.move === 'rise') w.step(REST); f.hp = f.max = 900; f.x = 900 + face * far; f.y = 0; f.vx = 0; w.set(f, 'stand'); w.beats = []; return { w, h, f };
}
/** Every picture of one push, from the one in which the blow lands. */
const swings = (dir: number, v: number, up = 0) => { const k = new Kicks(), all: [number, number][] = []; k.hit(dir, v, up); for (let i = 0; i < 60; i++) { k.tick(); all.push([k.x, k.y]); } return all; };
const lasts = (all: [number, number][]) => all.reduce((n, [x, y], i) => x || y ? i + 1 : n, 0);

test('the picture goes the way the blow goes, at once, swings back past where it was, and is still', () => {
  for (const dir of [1, -1]) for (const v of [2, 2.8, 4, 6]) {
    const all = swings(dir, v); assert.equal(all[0][0], dir * Math.round(v), `${v}: the first picture carries all of it`); assert.ok(all.some(([x]) => x * dir < 0), `${v}: it swings back`);
    assert.ok(all.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y)), 'whole dots'); assert.ok(all.every(([x]) => Math.abs(x) <= Math.round(v)), 'and never farther than at first');
  }
});
test('a light blow is over in a tenth of a second, a hard one is felt for longer, and none for half a second', () => {
  const light = lasts(swings(1, 2.7)), hard = lasts(swings(1, 5)); assert.ok(light >= 5 && light <= 10, `light ${light}`); assert.ok(hard > light && hard <= 20, `hard ${hard}`); assert.ok(lasts(swings(1, 9)) < 30);
});
test('down from above it goes down first, and up where somebody is lifted off his feet', () => { assert.ok(swings(1, 5, 1)[0][1] > 1); assert.ok(swings(1, 5, -1)[0][1] < -1); });
test('three struck by one blow are one blow, and a whole hail of them never throws the picture out of its frame', () => {
  const one = swings(1, 3)[0][0], k = new Kicks(); for (let i = 0; i < 3; i++) k.hit(1, 3); k.tick(); assert.ok(k.x <= one + 1, `${k.x} instead of ${one}`);
  const hail = new Kicks(); for (let i = 0; i < 200; i++) { hail.hit(i % 3 ? 1 : -1, 9, i % 2 ? 1 : 0); hail.tick(); assert.ok(Math.abs(hail.x) <= 9 && Math.abs(hail.y) <= 9); } for (let i = 0; i < 40; i++) hail.tick(); assert.deepEqual([hail.x, hail.y], [0, 0]);
});
test('whoever is struck shakes while they stand, on his feet to the sides and in the air up and down, less and less', () => {
  const at = (freeze: number, flash: number, y = 0) => rattles({ freeze, flash, y } as Actor), far = (n: number) => Math.abs(at(n, 6)[0]);
  assert.deepEqual(at(0, 6), [0, 0]); assert.deepEqual(at(8, 0), [0, 0], 'the one who strikes stands still'); assert.ok(far(11) >= far(5) && far(5) >= far(1) && far(1) > 0); assert.equal(at(6, 6)[1], 0); const [x, y] = at(6, 6, 20); assert.equal(x, 0); assert.ok(y !== 0);
  for (let n = 2; n < 12; n++) assert.ok(at(n, 6)[0] * at(n - 1, 6)[0] < 0, `${n}: from one side to the other`);
});

/** What he does until something lands, and every push that comes of it. */
function strikes(far: number, pad: (i: number) => Pad, face: 1 | -1 = 1, ticks = 170) { const { w, h, f } = street(far, face), said: { at: number; move: string; b: Kick }[] = []; for (let i = 0; i < ticks; i++) { w.step(pad(i)); f.x = 900 + face * far; f.y = 0; f.vx = 0; for (const b of w.beats) if (b.k === 'kick') said.push({ at: i, move: h.move, b }); w.beats = []; } return said; }
test('every blow of his that goes home pushes the picture, the last of the four hardest, and one into the air doesn’t', () => {
  const four = (i: number) => press({ attack: i % 6 === 0 && i < 120 });
  for (const face of [1, -1] as const) {
    const all = strikes(46, four, face), of = (m: string) => all.filter(s => s.move === m).map(s => s.b.v); for (const m of ['cut1', 'cut2', 'cut3', 'cut4']) assert.ok(of(m).length, `${m} is felt`);
    assert.ok(all.every(s => s.b.dir === face), 'the way he strikes'); assert.ok(Math.min(...of('cut1')) >= 2.4, 'also the lightest is to be seen'); assert.ok(Math.max(...of('cut4')) > Math.max(...of('cut1')) + 1, 'and the last one is the hardest');
  }
  assert.equal(strikes(420, four).length, 0, 'there was nobody there');
});
test('the pushes grow with what a blow does', () => {
  const { w, h, f } = street(40), felt = (name: string) => { f.hp = 900; f.freeze = h.freeze = 0; w.set(f, 'stand'); w.beats = []; const hit = MOVES.hero[name].steps.find(s => s.hit)!.hit!; w.hurt(f, hit, h, 1); return { dmg: hit.dmg, v: (w.beats.find(b => b.k === 'kick') as Kick).v }; };
  const all = ['cut1', 'cut4', 'haul3'].map(felt); for (let i = 1; i < all.length; i++) assert.ok(all[i].dmg > all[i - 1].dmg && all[i].v > all[i - 1].v, JSON.stringify(all));
});
test('the picture is pushed under the glass, never what stands on it, and whoever wants it still has it still', () => {
  const view = readFileSync('src/papa/view.ts', 'utf8'), hud = readFileSync('src/papa/hud.ts', 'utf8'); assert.ok(/b\.k === 'kick' && !this\.calm/.test(view)); assert.ok(!/kicks/.test(hud)); assert.ok(/b\.k === 'kick'\) \{ if \(save\.shake\)/.test(readFileSync('src/papa/main.ts', 'utf8')));
});
test('iron, water, shells and stone push back as well', () => {
  const said = (w: World) => w.beats.filter((b): b is Kick => b.k === 'kick');
  { const { w, h, f } = street(40); f.who = 'ladler'; f.move = ''; w.set(f, 'stand'); w.beats = []; w.hurt(f, MOVES.hero.cut1.steps.find(s => s.hit)!.hit!, h, 1); assert.equal(said(w).length, 1, 'the iron of the ladlers'); assert.equal(said(w)[0].dir, 1); }
  { const w = new World('sunk', { seed: 5 }); w.scene = null; for (let i = 0; i < 60; i++) w.step(REST); w.scene = null; for (const vx of [4, -4]) { w.beats = []; w.sunk!.soft = 0; w.hero.hp = 90; assert.ok(w.sunk!.hurt(w, 9, vx, 0)); assert.equal(said(w)[0].dir, Math.sign(vx)); assert.ok(said(w)[0].v > 3.5, 'whoever is struck feels it more'); } }
  { const { w, h } = street(420), y = w.yard!; y.put({ name: 'wall', x: h.x + 30, z: h.z, how: 'strike', near: 30, need: 9 }); w.beats = []; for (let i = 0; i < 30; i++) w.step(press({ attack: i === 0 })); assert.equal(said(w).filter(b => b.dir === 1).length, 1, 'what is not alive'); }
});
