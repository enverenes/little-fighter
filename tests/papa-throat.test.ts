// One throat, two feet: nobody says the same thing thirty times a second, and nobody twitches between standing and walking.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Lad } from '../src/papa/lad';
import { MOVES } from '../src/papa/moves';
import { RUIN } from '../src/papa/ruin';
import { REST, World, type Actor, type Beat, type Pad, type Place } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const on = (w: World, ticks: number, each: (i: number) => Pad = () => REST) => { const l: Beat[] = []; for (let i = 0; i < ticks; i++) { w.step(each(i)); l.push(...w.beats); w.beats = []; } return l; };
const heard = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** What is to be seen of somebody. */
const seen = (a: Actor) => a.paused?.move ?? a.move;
/** An empty street with one fisher on it who does nothing by himself. */
function alone() { const w = new World('village', { seed: 5 }), h = w.hero; w.scene = null; w.wave = 4; on(w, 80); const f = w.drown(900, 36, undefined, 'fisher'); while (f.move === 'rise') w.step(REST); h.x = 300; f.wait = 9999; w.set(f, 'stand'); on(w, 10); return { w, f }; }

test('whoever is told to do the same thing at every tick makes its sound now and then, and a breath is taken away only once in a while', () => {
  const { w, f } = alone(), cue = MOVES.fisher.hurt.steps[0].cue![0], l = on(w, 60, () => { w.set(f, 'hurt'); return REST; }); assert.ok(heard(l, cue) >= 5 && heard(l, cue) <= 10, String(heard(l, cue)));
  const lad = w.lad = new Lad(w, 500, 20), boy = lad.a; lad.does(w, 'idle'); const b = on(w, 120, () => { w.set(boy, 'start'); return REST; }); assert.ok(heard(b, 'boygasp') >= 1 && heard(b, 'boygasp') <= 3, String(heard(b, 'boygasp')));
  const g = on(w, 300, () => { w.gapes(boy); return REST; }); assert.equal(heard(g, 'boygasp'), 0, 'he has just drawn it in'); assert.equal(boy.move, 'gapes'); on(w, 200); w.set(boy, 'idle'); assert.equal(heard(on(w, 90, () => { w.gapes(boy); return REST; }), 'boygasp'), 1, 'after a while it can be taken away again');
});
test('the bridge falls with him, and the boy draws in his breath once', () => {
  const w = new World('bridge', { fall: true, seed: 5 }), r = w.ruin!; w.hero.x = RUIN.from + 900; r.edge = w.hero.x - 300; on(w, 40); r.holes = []; r.holes.push({ x0: w.hero.x - 30, x1: w.hero.x + 30, z0: -1, z1: 75, t: 0, wait: 0, id: 1 }); let l: Beat[] = []; for (let i = 0; i < 90 && !r.down; i++) l = on(w, 1); assert.ok(r.down); l.push(...on(w, 60)); assert.ok(heard(l, 'boygasp') <= 1, String(heard(l, 'boygasp')));
});
test('whoever stops and goes on at every other tick is seen walking, and the step goes on where it was', () => {
  const { w, f } = alone(); w.set(f, 'walk'); const steps = new Set<number>(), shown = new Set<string>(), sole = (l: Beat[]) => l.filter(b => b.k === 'cue' && MOVES.fisher.walk.steps.some(s => s.cue?.includes(b.name))).length, plain = sole(on(w, 120, () => { f.wait = 9999; w.set(f, 'walk'); f.x += 1; return REST; })); let l: Beat[] = [];
  for (let i = 0; i < 120; i++) { w.set(f, i % 2 ? 'stand' : 'walk'); f.x += 1; l.push(...on(w, 1)); f.wait = 9999; shown.add(seen(f)); if (f.move === 'walk') steps.add(f.step); }
  assert.deepEqual([...shown], ['walk']); assert.ok(steps.size > 4, `${steps.size} pictures of the walk`); assert.ok(sole(l) <= plain + 1, `${sole(l)} steps, and ${plain} for somebody who walks the same way without stopping`);
  w.set(f, 'stand'); let still = 0; while (seen(f) !== 'stand' && still < 30) { on(w, 1); still++; } assert.ok(still > 2 && still < 9, `and he stands ${still} ticks after he has stopped`);
});
test('the man himself stands as soon as nobody asks him to walk', () => { const { w } = alone(), h = w.hero; on(w, 30, () => press({ x: .5 })); assert.equal(h.move, 'walk'); on(w, 2); assert.notEqual(h.move, 'walk'); assert.equal(h.paused, undefined); });
test('the boy doesn’t run after every hand’s breadth: he lets the picture go ahead, and then he catches up', () => {
  const { w } = alone(), lad = new Lad(w, 500, 6), a = lad.a; let turns = 0, was = false, far = 0; for (let i = 0; i < 900; i++) { const at = 500 + i * .8, there = lad.keeps(w, at, 6, 2.95); if (there !== was) turns++; was = there; far = Math.max(far, Math.abs(at - a.x)); } assert.ok(turns < 60, `${turns} times in fifteen seconds`); assert.ok(far < 34, String(far));
});
/** Everybody, everywhere, while he only holds a direction. */
const PLACES: readonly (readonly [Place, Record<string, unknown>])[] = [['home', {}], ['village', {}], ['village', { empty: true }], ['reeds', {}], ['wreck', {}], ['church', {}], ['church', { flood: true }], ['causeway', {}], ['cells', {}], ['cells', { out: true }], ['sunk', {}], ['den', {}], ['wheel', {}], ['raft', {}], ['gate', {}], ['foundry', {}], ['mill', {}], ['rails', {}], ['lift', {}], ['vein', {}], ['crucible', {}], ['sluice', {}], ['night', {}], ['rise', {}], ['flooded', {}], ['shells', {}], ['frost', {}], ['bridge', {}], ['pier', {}], ['bridge', { fall: true }], ['ebb', {}], ['sea', {}], ['deep', { half: 'keeper' }], ['deep', { half: 'turned' }]];
test('nobody twitches between two moves, in no place and in no part of it', () => {
  const bad: string[] = []; let bodies = 0; for (const [place, o] of PLACES) for (const wave of [0, 1, 2]) for (const x of [1, .5]) {
    let w: World; try { w = new World(place, { seed: 9, wave, ...o }); } catch { continue; } // not every place has three parts
    const by = new Map<Actor, number[]>(), set = w.set.bind(w); w.set = (a, m) => { const was = seen(a); set(a, m); if (seen(a) !== was) { const l = by.get(a) ?? []; l.push(w.tick); by.set(a, l); } };
    for (let i = 0; i < 800 && !w.over; i++) { w.hero.hp = Math.max(w.hero.hp, w.hero.max); w.step(press({ x })); w.beats = []; } bodies += by.size;
    for (const [a, l] of by) for (let i = 0; i + 10 < l.length; i++) if (l[i + 10] - l[i] < 32) { bad.push(`${place} ${JSON.stringify(o)} ${wave}: ${a.who} ${a.move} at ${l[i]}`); break; }
  }
  assert.ok(bodies > 200, String(bodies)); assert.deepEqual(bad, []);
});
