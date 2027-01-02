import test from 'node:test';
import assert from 'node:assert/strict';
import { FINDS, morrowEnds, WORTH } from '../src/papa/ends';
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
  for (const [place, x] of [['wreck', 1694], ['cells', 2560]] as [Place, number][]) {
    const { w, h, y } = empty(place, x); assert.ok(!has(on(w, 60, () => press({ x: 1 })), 'cleared'), place); h.x = y.things.find(t => t.how === 'go')!.x; const b = on(w, 90, () => press({ z: -1 })); assert.ok(has(b, 'cleared') && w.over, place);
  }
});
test('he does not leave the village before he has buried her shawl, and then he cuts his way into the reeds', () => {
  const { w, h, y } = empty('village', 2690), grave = y.things.find(t => t.name === 'grave')!, right = (n: number) => on(w, n, i => press({ x: 1, attack: i % 24 === 3 })); h.z = 34; on(w, 60, () => press({ x: 1 })); assert.ok(h.x < 2730, 'nobody runs through them'); assert.equal(y.at(w)!.how, 'strike');
  let sign = ''; for (let i = 0; i < 20; i++) { assert.ok(!has(right(24), 'cleared'), 'he can cut them'); sign ||= y.at(w)?.needs?.(w) ?? ''; } assert.ok(w.stand!.felled > 3); assert.ok(h.x > 2850, `${h.x}`); assert.equal(sign, 'i_shawl', 'but not without having looked after her'); assert.ok(grave.waits!(w), 'first he has to find it');
  const said: string[] = [], pics = new Set<string>(); let dug = 0, done = false; h.x = 2440; h.z = 30; for (let i = 0; i < 2400 && !done; i++) { w.step(hands(w, i) ?? REST); if (h.move === 'dig') dug++; pics.add(grave.pic); for (const b of w.beats) if (b.k === 'voice') said.push(b.name); done = has(w.beats, 'cleared'); w.beats = []; }
  assert.ok(done); assert.ok(dug > 180, 'with his own hands'); assert.deepEqual([...pics], ['stones', 'mound', 'mound1', 'mound2']); assert.deepEqual(said, ['wife_in'], 'whose shawl it is he hears when he has it in his hands');
});
test('on his way back the village is empty, and he passes the grave and does not know whose it is', () => {
  const w = new World('village', { seed: 3, empty: true }), h = w.hero; assert.equal(h.face, -1); assert.equal(w.waves.length, 0); let scenes = 0, looked = false, had = false; const b: Beat[] = []; for (let i = 0; i < 1500 && !w.over; i++) { w.step(w.scene ? REST : press({ x: -1, attack: i % 90 === 0 })); if (w.scene && !had) scenes++; had = !!w.scene; if (w.scene && h.move === 'idle' && Math.abs(h.x - 2640) < 30) looked = true; b.push(...w.beats); w.beats = []; }
  assert.ok(has(b, 'cleared')); assert.equal(scenes, 1); assert.ok(looked, 'he stops before it'); assert.ok(b.every(q => q.k !== 'voice'), 'he does not say a word'); assert.equal(w.actors.length, 1);
});
test('while somebody still fights there, nothing opens', () => {
  const w = new World('wreck', { seed: 3 }), h = w.hero; h.x = w.yard!.things.find(t => t.how === 'go')!.x; h.z = 0; w.step(REST); assert.equal(w.yard!.at(w), null); assert.ok(!has(on(w, 60, () => press({ z: -1 })), 'cleared'));
});
test('a shut door wants to be pushed for a while, and gives a little back to whoever stops too early', () => {
  const { w, h, y } = empty('cells', 2560, { out: true }), gate = y.things.find(t => t.name === 'gate')!; h.x = gate.x; on(w, 40, () => press({ attack: true })); const half = gate.part; assert.ok(half > .3 && half < 1 && h.move === 'drag'); on(w, 10); assert.ok(gate.part < half && !gate.gone && h.move !== 'drag'); on(w, 90, () => press({ attack: true })); assert.ok(gate.gone && gate.pic === 'door1'); assert.ok(has(on(w, 90, () => press({ z: -1 })), 'cleared'));
});
test('the bars of the great hall want the key and the hook, and the hook costs him a memory', () => {
  const w = new World('wheel', { seed: 3 }), b: Beat[] = []; for (let i = 0; i < 60; i++) w.step(REST); w.skip(); w.actors = [w.hero, w.morrow!]; w.morrow!.hp = 0; morrowEnds(w, true); const y = w.yard!, bars = y.things.find(t => t.name === 'bars')!;
  assert.equal(bars.needs!(w), 'i_key'); y.bag.add('key'); assert.equal(bars.needs!(w), 'i_hook'); y.bag.delete('key'); w.beats = []; for (let i = 0; i < 2400 && !w.over; i++) { w.step(hands(w, i) ?? REST); b.push(...w.beats); w.beats = []; }
  const paid = b.filter(q => q.k === 'mine').map(q => (q as { n: number }).n), won = b.findIndex(q => q.k === 'won'), at = b.findIndex(q => q.k === 'mine'); assert.deepEqual(paid, [2]); assert.ok(won >= 0 && at > won); assert.ok(has(b, 'cleared'));
});
test('the anvil: he lays the iron down, four blows, and what was a shackle is a blade', () => {
  const { w, h, y } = empty('foundry', 2150, { first: true }), gate = y.things.find(t => t.name === 'gate')!; assert.equal(gate.needs!(w), 'i_shard', 'the way on wants the blade'); h.z = 6; const b: Beat[] = []; for (let i = 0; i < 900 && !y.bag.has('shard'); i++) { w.step(hands(w, i) ?? REST); b.push(...w.beats); w.beats = []; }
  assert.equal(w.arm, 'shard'); assert.equal(b.filter(q => q.k === 'cue' && q.name === 'anvil').length, 4); assert.ok(b.some(q => q.k === 'won' && q.arm === 'shard')); assert.equal(gate.needs!(w), '');
  const again = empty('foundry', 2150, { arm: 'shard' }); assert.equal(again.y.things.find(t => t.name === 'gate')!.needs!(again.w), '', 'whoever has it already may simply go on'); assert.ok(walksOut(again.w).some(q => q.k === 'cleared'));
});
test('the key lies where his hand was: with a click it is his, and without it the bars stay down', () => {
  const w = new World('wheel', { seed: 3 }), m = w.morrow!, h = w.hero; for (let i = 0; i < 70; i++) { m.wait = 99; w.step(REST); } w.phase = 2; m.hp = 3; h.x = m.x - 50; w.hurt(m, { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 1 }, h, 1); on(w, 1100); const y = w.yard!, bars = y.things.find(t => t.name === 'bars')!, key = y.get('key')!; assert.ok(w.quiet && key.y < 12 && Math.abs(key.x - m.x) < 70);
  h.x = bars.x; h.z = 4; assert.equal(bars.needs!(w), 'i_key'); on(w, 200, () => press({ attack: true })); assert.equal(bars.part, 0); h.x = key.x; h.z = key.z; on(w, 4); const b = on(w, 24, i => press({ attack: i < 2 })); assert.ok(b.some(q => q.k === 'cue' && q.name === 'gkey') && b.some(q => q.k === 'taken' && q.pic === 'key')); assert.ok(y.bag.has('key'));
  assert.ok(walksOut(w).some(q => q.k === 'cleared'));
});
test('what was hers makes him stronger, once, and is remembered', () => {
  const { w, h, y } = empty('village', 706), most = h.max; h.hp = 40; h.z = 4; const b = on(w, 20, i => press({ attack: i === 0 })); assert.ok(b.some(q => q.k === 'found' && q.name === 'shoe')); assert.equal(h.max, most + WORTH); assert.equal(h.hp, 70); assert.equal(y.get('shoe'), undefined);
  const later = new World('village', { seed: 3, finds: ['shoe', 'doll'] }); assert.equal(later.hero.max, 100 + 2 * WORTH); assert.equal(later.yard!.get('shoe'), undefined);
  assert.deepEqual(mend({ v: 8, finds: ['doll', 'shoe', 'gold'] }).finds, ['shoe', 'doll']); assert.deepEqual(mend(null).finds, []); assert.equal(new Set(FINDS).size, 6);
});
test('a run has no yard, and nothing in it waits to be taken', () => { const r = setOut(5, 200, 'sword'), way = ways(r)[0]; assert.equal(new World(LANDS[way.land].street, { seed: 3, run: { ...r, way } }).yard, null); });
test('a picture waits for his hands in the right order, and what he does there is heard', () => {
  for (const [name, t] of Object.entries(TALES)) for (const [i, s] of (t.stops ?? []).entries()) { assert.ok(s.at > .2 && s.at < t.len && (!i || s.at > t.stops![i - 1].at), `${name} ${s.at}`); assert.ok(s.cue || s.nothing, name); if (s.nothing) assert.ok(!s.cue, 'where nothing happens any more there is nothing to hear'); }
  const d = TALES.chain, pact = d.notes.find(n => n.cue === 'pact')!.at, lives = d.notes.find(n => n.voice === 'demon_lives')!.at, price = d.notes.find(n => n.voice === 'demon_memory')!.at, takes = d.stops!.filter(s => s.at > lives)[0].at; assert.ok(lives < takes && takes < pact && pact < price, 'he hears that she lives, he takes the light, and only then he hears the price');
  for (let i = 1; i < TALLY.groups; i++) assert.ok(tallyAt(i) > tallyAt(i - 1)); assert.ok(tallyAt(TALLY.groups - 1) < TALES.years.shots.find(s => s.pic === 'cell')!.at, 'the years are over before one sees what they did to him');
});
