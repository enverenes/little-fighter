import test from 'node:test';
import assert from 'node:assert/strict';
import { FINDS, WORTH } from '../src/papa/ends';
import { mend } from '../src/papa/save';
import { LANDS, setOut, ways } from '../src/papa/run';
import { TALES, TALLY, tallyAt } from '../src/papa/tale';
import { REST, World, type Beat, type Pad, type Place } from '../src/papa/world';
import { hands, walksOut } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
type Opts = ConstructorParameters<typeof World>[1];
/** A place in which nobody is left. */
function empty(place: Place, x: number, opts: Opts = {}) { const w = new World(place, { seed: 3, ...opts }), h = w.hero; for (let i = 0; i < 60; i++) w.step(REST); w.actors = [h]; w.quiet = true; w.locked = false; h.x = x; h.z = 8; on(w, 200); return { w, h, y: w.yard! }; } // until the picture has followed him
function on(w: World, ticks: number, pad: (i: number) => Pad = () => REST) { const out: Beat[] = []; for (let i = 0; i < ticks; i++) { w.step(pad(i)); out.push(...w.beats); w.beats = []; } return out; }
const has = (b: Beat[], k: Beat['k']) => b.some(q => q.k === k);

test('a way out leads into the wall: he has to turn to it and walk up, running past it is not enough', () => {
  for (const [place, x] of [['village', 2778], ['wreck', 1694], ['cells', 2560]] as [Place, number][]) {
    const { w, h, y } = empty(place, x); assert.ok(!has(on(w, 60, () => press({ x: 1 })), 'cleared'), place); h.x = y.things.find(t => t.how === 'go')!.x; const b = on(w, 90, () => press({ z: -1 })); assert.ok(has(b, 'cleared') && w.over, place);
  }
});
test('while somebody still fights there, nothing opens', () => {
  const w = new World('village', { seed: 3 }), h = w.hero; h.x = 2778; h.z = 0; w.step(REST); assert.equal(w.yard!.at(w), null); assert.ok(!has(on(w, 60, () => press({ z: -1 })), 'cleared'));
});
test('a shut door wants to be pushed for a while, and gives a little back to whoever stops too early', () => {
  const { w, h, y } = empty('cells', 2560, { out: true }), gate = y.things.find(t => t.name === 'gate')!; h.x = gate.x; on(w, 40, () => press({ attack: true })); const half = gate.part; assert.ok(half > .3 && half < 1 && h.move === 'drag'); on(w, 10); assert.ok(gate.part < half && !gate.gone && h.move !== 'drag'); on(w, 90, () => press({ attack: true })); assert.ok(gate.gone && gate.pic === 'door1'); assert.ok(has(on(w, 90, () => press({ z: -1 })), 'cleared'));
});
test('the anvil: he lays the iron down, four blows, and what was a shackle is a blade', () => {
  const { w, h, y } = empty('foundry', 2150, { first: true }), gate = y.things.find(t => t.name === 'gate')!; assert.equal(gate.needs!(w), 'i_shard', 'the way on wants the blade'); h.z = 6; const b: Beat[] = []; for (let i = 0; i < 900 && !y.bag.has('shard'); i++) { w.step(hands(w, i) ?? REST); b.push(...w.beats); w.beats = []; }
  assert.equal(w.arm, 'shard'); assert.equal(b.filter(q => q.k === 'cue' && q.name === 'anvil').length, 4); assert.ok(b.some(q => q.k === 'won' && q.arm === 'shard')); assert.equal(gate.needs!(w), '');
  const again = empty('foundry', 2150, { arm: 'shard' }); assert.equal(again.y.things.find(t => t.name === 'gate')!.needs!(again.w), '', 'whoever has it already may simply go on'); assert.ok(walksOut(again.w).some(q => q.k === 'cleared'));
});
test('the key hangs in the air: with a click it is his, and without it the bars stay down', () => {
  const w = new World('wheel', { seed: 3 }), m = w.morrow!, h = w.hero; for (let i = 0; i < 70; i++) { m.wait = 99; w.step(REST); } w.phase = 2; m.hp = 3; h.x = m.x - 50; w.hurt(m, { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 1 }, h, 1); on(w, 900); const y = w.yard!, bars = y.things.find(t => t.name === 'bars')!, key = y.get('key')!; assert.ok(w.quiet && key.hangs);
  h.x = bars.x; h.z = 4; assert.equal(bars.needs!(w), 'i_key'); on(w, 200, () => press({ attack: true })); assert.equal(bars.part, 0); h.x = key.x; h.z = key.z; on(w, 4); const b = on(w, 6, i => press({ attack: i < 2 })); assert.ok(b.some(q => q.k === 'cue' && q.name === 'gkey') && b.some(q => q.k === 'taken' && q.pic === 'key')); assert.ok(y.bag.has('key'));
  assert.ok(walksOut(w).some(q => q.k === 'cleared'));
});
test('what was hers makes him stronger, once, and is remembered', () => {
  const { w, h, y } = empty('village', 706), most = h.max; h.hp = 40; h.z = 4; const b = on(w, 20, i => press({ attack: i === 0 })); assert.ok(b.some(q => q.k === 'found' && q.name === 'shoe')); assert.equal(h.max, most + WORTH); assert.equal(h.hp, 70); assert.equal(y.get('shoe'), undefined);
  const later = new World('village', { seed: 3, finds: ['shoe', 'doll'] }); assert.equal(later.hero.max, 100 + 2 * WORTH); assert.equal(later.yard!.get('shoe'), undefined);
  assert.deepEqual(mend({ v: 7, finds: ['doll', 'shoe', 'gold'] }).finds, ['shoe', 'doll']); assert.deepEqual(mend(null).finds, []); assert.equal(new Set(FINDS).size, 6);
});
test('a run has no yard, and nothing in it waits to be taken', () => { const r = setOut(5, 200, 'sword'), way = ways(r)[0]; assert.equal(new World(LANDS[way.land].street, { seed: 3, run: { ...r, way } }).yard, null); });
test('a picture waits for his hands in the right order, and what he does there is heard', () => {
  for (const [name, t] of Object.entries(TALES)) for (const [i, s] of (t.stops ?? []).entries()) { assert.ok(s.at > .2 && s.at < t.len && (!i || s.at > t.stops![i - 1].at), `${name} ${s.at}`); assert.ok(s.cue, name); }
  const d = TALES.deal, take = d.stops![0].at, said = d.notes.find(n => n.voice === 'papa_take')!.at, price = d.notes.find(n => n.voice === 'demon_price')!.at; assert.ok(price < take && take < said, 'he hears the price, then he takes the hand, then he says so');
  for (let i = 1; i < TALLY.groups; i++) assert.ok(tallyAt(i) > tallyAt(i - 1)); assert.ok(tallyAt(TALLY.groups - 1) < TALES.cell.shots[2].at);
});
