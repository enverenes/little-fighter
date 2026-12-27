import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World, type Pad } from '../src/papa/world';

// The picture goes after the father softly, and the rules don't know of it.
const REST: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false } as Pad;
function street() { const w = new World('village', { seed: 5 }), h = w.hero; w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); w.actors = [h]; w.quiet = true; w.locked = false; h.x = 1400; for (let i = 0; i < 300; i++) w.step(REST); return { w, h }; }
/** The places of both, tick by tick. */
function goes(w: World, ticks: number, pad: (i: number) => Partial<Pad>) { const out: { cam: number; pane: number }[] = []; for (let i = 0; i < ticks; i++) { w.step({ ...REST, ...pad(i) }); w.beats = []; out.push({ cam: w.cam, pane: w.pane }); } return out; }
/** The hardest change of speed from one tick to the next. */
const jerk = (l: readonly number[]) => Math.max(...l.slice(2).map((x, i) => Math.abs(x - 2 * l[i + 1] + l[i])));

test('when he turns round, the walls of the rules leap to the other side, and the picture takes its time', () => {
  const { w } = street(), l = goes(w, 480, i => ({ x: i % 160 < 80 ? 1 : -1, z: 0 })); assert.ok(jerk(l.map(q => q.cam)) > 1.5, 'as ever ' + jerk(l.map(q => q.cam))); assert.ok(jerk(l.map(q => q.pane)) < .8, String(jerk(l.map(q => q.pane))));
  const felt = (of: number[]) => of.slice(2).reduce((n, x, i) => n + (x - 2 * of[i + 1] + of[i]) ** 2, 0), a = felt(l.map(q => q.pane)), b = felt(l.map(q => q.cam)); assert.ok(a < b * .4, `${a} ${b}`);
});
test('behind a small step it does not creep to and fro', () => {
  const { w, h } = street(); goes(w, 60, () => ({ x: 1 })); goes(w, 200, () => ({})); const x = h.x, step = (i: number) => { h.x = x + (i % 2 ? 5 : -5); goes(w, 40, () => ({})); }; for (let i = 0; i < 4; i++) step(i); const at = w.pane, cam = w.cam; for (let i = 0; i < 6; i++) { step(i); assert.ok(Math.abs(w.pane - at) < .01, `${w.pane} ${at}`); } step(0); assert.ok(Math.abs(w.cam - cam) > 5);
});
test('he never runs out of it, and once he stands it is where he is', () => {
  const { w, h } = street(); for (const x of [1, -1, 1]) for (let i = 0; i < 150; i++) { w.step({ ...REST, x }); const at = h.x - w.pane; assert.ok(at > 200 && at < 440, String(at)); } goes(w, 240, () => ({})); assert.ok(Math.abs(w.pane - w.cam) <= 9.5, `${w.pane} ${w.cam}`);
});
test('in a fight both of them end in the same place', () => { const { w } = street(); w.wave = 1; w.locked = true; w.quiet = true; goes(w, 420, () => ({})); assert.ok(Math.abs(w.pane - w.cam) < 1, `${w.pane} ${w.cam}`); });
test('a cut is a cut, and whoever is put somewhere far away is soon to be seen there', () => {
  const { w, h } = street(); w.cam = 600; goes(w, 1, () => ({})); assert.ok(Math.abs(w.pane - 600) < 9); w.cuts(); assert.equal(w.pane, w.cam);
  h.x = 2500; goes(w, 40, () => ({})); assert.ok(h.x - w.pane > 0 && h.x - w.pane < 700, `${w.pane} ${w.cam}`);
});
test('the painter works where the picture is, and the rules get their own place back, whatever happens', () => {
  const { w } = street(); goes(w, 40, () => ({ x: -1 })); const { cam, pane } = w; assert.notEqual(cam, pane); assert.equal(w.painted(() => w.cam), pane); assert.equal(w.cam, cam); assert.throws(() => w.painted(() => { throw new Error('no'); })); assert.equal(w.cam, cam);
});
