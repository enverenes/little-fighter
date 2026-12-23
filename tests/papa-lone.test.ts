// The two who wait at the end of a street: the one who carries his brother (bond.ts) and the one who is never warm (furnace.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { CHOKE, LOADS } from '../src/papa/furnace';
import { LANDS, setOut, ways, mendRun } from '../src/papa/run';
import { FORGE, OUT, REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const cut = { dmg: 10, from: 0, to: 60, depth: 20, push: 1, stop: 1 };
/** Alone with one of them, right after he has met him. */
function meet(who: 'yoke' | 'stoker', set: (w: World, h: Actor, a: Actor) => void = () => {}, seed = 3) {
  const w = new World(who === 'yoke' ? 'cells' : 'foundry', { seed, out: who === 'yoke' ? true : null, wave: who === 'yoke' ? OUT.length : FORGE.length }), h = w.hero, a = w[who]!; for (let i = 0; i < 100; i++) { a.wait = 99; w.step(REST); }
  h.x = a.x - 150; h.z = a.z = 40; h.face = 1; a.face = -1; a.wait = 9999; w.set(a, 'idle'); w.set(h, 'idle'); w.beats = []; set(w, h, a); return { w, h, a };
}
/** Plays on for so many ticks and collects what happened. */
function on(w: World, ticks: number, pad: (i: number) => Pad = () => REST, still = true) { const seen = new Set<string>(), beats: Beat[] = [], a = (w.yoke ?? w.stoker)!; for (let i = 0; i < ticks; i++) { w.step(pad(i)); seen.add(a.move); beats.push(...w.beats); w.beats = []; if (still && /^(idle|pant)$/.test(a.move)) a.wait = 999; } return { seen, beats }; }

test('they wait at the end of the street: he sees them before they see him, and whoever falls there stands there again', () => {
  for (const [place, who, waves] of [['cells', 'yoke', OUT], ['foundry', 'stoker', FORGE]] as const) {
    const w = new World(place, { seed: 2, out: place === 'cells' ? true : null, wave: waves.length - 1 }), h = w.hero; let beats: Beat[] = [];
    for (let i = 0; i < 2600 && !w[who]; i++) { h.hp = 40; w.step(press({ x: 1 })); for (const f of w.foes()) if (f.who !== who && f.move !== 'rise') { f.hp = 0; w.set(f, 'dying'); } }
    const a = w[who]!; assert.ok(a, 'he is there'); assert.ok(!w.up && !w.boss, 'but nobody knows yet who he is'); const where = a.x; for (let i = 0; i < 900 && !w.up; i++) { w.step(press({ x: 1 })); beats.push(...w.beats); w.beats = []; if (!w.locked) assert.equal(a.x, where); }
    assert.ok(w.up && w.locked && w.boss === a); assert.equal(w.wave, waves.length); assert.equal(h.hp, h.max, 'he goes in rested, as he would after a fall'); assert.ok(Math.abs(h.x - a.x) > 90, `${h.x} ${a.x}`);
    const again = new World(place, { seed: 2, out: place === 'cells' ? true : null, wave: w.wave }); assert.ok(again.boss?.who === who && again.locked && again.wave === w.wave && Math.abs(again.hero.x - again.boss.x) < 400); beats = [];
  }
});
test('whoever strikes the one with two heads from behind strikes his brother, and he turns around at once', () => {
  const at = (side: number) => { const s = meet('yoke', (w, h, a) => { h.x = a.x + side * 44; h.face = side < 0 ? 1 : -1; a.face = -1; }); s.w.hurt(s.a, cut, s.h, -side); return { ...s, ...on(s.w, 60) }; };
  const front = at(-1), back = at(1); assert.ok(!front.seen.has('back') && front.h.hp === 100, [...front.seen].join()); assert.ok(back.seen.has('back') && back.a.face === 1 && back.h.hp < 100, `${[...back.seen]} ${back.h.hp}`);
  const { w, h, a } = meet('yoke', (_, h, a) => { h.x = a.x + 44; h.face = -1; a.face = -1; }); w.hurt(a, cut, h, -1); on(w, 70); w.set(a, 'idle'); a.face = -1; h.x = a.x + 44; w.set(h, 'idle'); w.hurt(a, cut, h, -1); assert.equal(a.move, 'idle', 'not twice in a row');
});
test('the iron comes down where he stood and stays there for a while', () => {
  const drop = (pad: (i: number) => Pad) => { const { w, h, a } = meet('yoke', (w, h, a) => { h.x = a.x - 44; w.set(a, 'slam'); }); const { seen } = on(w, 76, pad); return { hp: h.hp, seen, open: a.move === 'stuck' }; };
  const stay = drop(() => REST), roll = drop(i => press({ guard: i === 26, z: 1 })); assert.ok(stay.hp < 90); assert.ok(roll.hp === 100 && roll.open, `${roll.hp} ${[...roll.seen]}`);
});
/** After he has laid his brother down. */
const parted = (set: (w: World, h: Actor, a: Actor) => void = () => {}) => { const s = meet('yoke'); s.a.hp = s.a.max / 2 + 4; s.w.hurt(s.a, cut, s.h, 1); on(s.w, 460); assert.ok(!s.w.scene && s.w.phase === 2 && s.w.bond.kin, `${s.w.scene?.t} ${s.w.phase}`); s.h.hp = 100; s.a.wait = 999; s.w.set(s.a, 'pant'); s.w.set(s.h, 'idle'); set(s.w, s.h, s.a); return { ...s, kin: s.w.bond.kin! }; };
test('at half he carries his brother to the wall, and near him he holds back the iron', () => {
  const near = parted((w, h) => { const k = w.bond.kin!; h.x = k.x + 40; h.z = k.z + 14; }); assert.ok(near.kin.z < 12 && near.kin.move === 'kin' && near.kin.hp === 0, 'nobody can fight him'); assert.ok(!near.w.foes().includes(near.kin));
  near.a.wait = 0; const a = on(near.w, 420, () => { near.h.x = near.kin.x + 40; near.h.z = near.kin.z + 14; near.h.hp = 100; return REST; }, false).seen; assert.ok(a.has('shove') && !['whip', 'coil', 'spin'].some(m => a.has(m)), [...a].join());
  const far = parted((_, h, a) => { h.x = a.x + (a.x > 2300 ? -230 : 230); h.z = 66; }); far.a.wait = 0; const x = far.h.x, b = on(far.w, 1100, () => { far.h.x = x; far.h.z = 66; far.h.hp = 100; return REST; }, false).seen; assert.ok(['whip', 'coil', 'spin'].some(m => b.has(m)), [...b].join()); assert.ok(b.has('ward'), 'and between two attacks he goes back to him');
});
test('a blade that finds the brother takes away everything that held him back', () => {
  const { w, h, a, kin } = parted((w, h, a) => { const k = w.bond.kin!; h.x = k.x - 40; h.z = k.z + 4; h.face = 1; a.x = k.x + 170; a.z = 50; w.set(h, 'cut1'); }); const { seen, beats } = on(w, 40, () => REST, false); assert.equal(kin.move, 'felled'); assert.ok(w.bond.mad > 300 && seen.has('scream'), [...seen].join()); assert.ok(beats.some(b => b.k === 'cue' && b.name === 'qroar')); assert.equal(kin.hp, 0);
  const after = on(w, 400, () => { h.hp = 100; h.x = kin.x - 40; h.z = kin.z + 12; return REST; }, false).seen; assert.ok(['whip', 'coil', 'spin'].some(m => after.has(m)), `even beside him: ${[...after]}`); assert.ok(a.hp > 0);
});
test('beaten, he crawls to his brother and holds him; then the way out is open', () => {
  const s = parted(); s.a.hp = 3; s.w.hurt(s.a, cut, s.h, 1); const { seen, beats } = on(s.w, 700); assert.ok(['fallen', 'crawl', 'dying'].every(m => seen.has(m)), [...seen].join()); assert.ok(beats.some(b => b.k === 'cue' && b.name === 'qdie')); assert.ok(Math.abs(s.a.x - s.kin.x) < 40 && !s.w.actors.includes(s.kin), 'there is only one picture of them now');
  assert.ok(!s.w.locked && !s.w.boss?.hp); on(s.w, 200); let end = false; for (let i = 0; i < 500 && !end; i++) { s.w.step(press({ x: 1 })); end = s.w.beats.some(b => b.k === 'cleared'); s.w.beats = []; } assert.ok(end);
  const quick = parted(); quick.a.hp = 3; quick.w.hurt(quick.a, cut, quick.h, 1); quick.w.step(REST); quick.w.skip(); assert.equal(quick.a.move, 'dying', 'also when nobody watches');
});

test('without coal he can only shake: whoever scatters the heaps keeps him cold', () => {
  const cold = meet('stoker', (w, _, a) => { w.furnace.heat = 0; a.wait = 0; for (const p of w.furnace.heaps) p.n = 0; }), c = on(cold.w, 190, () => REST, false).seen; assert.deepEqual([...c].filter(m => !/^(idle|shiver)$/.test(m)), []); assert.ok(c.has('shiver')); on(cold.w, 200, () => REST, false); assert.ok(cold.w.furnace.heat > 0 || cold.a.move !== 'shiver', 'but not for ever');
  const warm = meet('stoker', (w, h, a) => { w.furnace.heat = 0; a.wait = 0; h.x = w.cam + 40; }), full = warm.w.furnace.heaps.reduce((n, p) => n + p.n, 0), f = on(warm.w, 600, () => { warm.h.hp = 100; warm.h.x = warm.w.cam + 40; warm.h.z = 60; return REST; }, false).seen; assert.ok(f.has('feed')); assert.ok(warm.w.furnace.heaps.reduce((n, p) => n + p.n, 0) < full);
  const { w, h } = meet('stoker', (w, h, a) => { const p = w.furnace.heaps[0]; a.x = p.x + 330; h.x = p.x - 40; h.z = p.z + 6; h.face = 1; }), p = w.furnace.heaps[0]; assert.equal(p.n, LOADS); const { beats } = on(w, 170, i => press({ attack: i % 30 === 0 })); assert.ok(p.n < LOADS && beats.some(b => b.k === 'cue' && b.name === 'tcoal'), String(p.n)); p.n = 0; on(w, 950, () => { h.hp = 100; h.x = w.cam + 600; return REST; }); assert.ok(p.n > 0, 'the chute brings more');
});
test('struck with the shovel in the coal he drops it', () => {
  const { w, h, a } = meet('stoker'), p = w.furnace.heaps[1]; w.furnace.at = p; w.set(a, 'feed'); w.hurt(a, cut, h, 1); assert.equal(a.move, 'spilt'); assert.equal(p.n, LOADS - 1);
});
test('the open door draws him in and burns whoever stands there; it can be rolled past, held out against, and struck into', () => {
  const door = (pad: (w: World, i: number) => Pad, gap = 150) => { const s = meet('stoker', (w, h, a) => { h.x = a.x - gap; w.furnace.heat = 3; w.set(a, 'suck'); }), from = s.h.x; let near = 0; const seen = new Set<string>(); for (let i = 0; i < 150; i++) { s.w.step(pad(s.w, i)); seen.add(s.a.move); if (s.a.move === 'suck') near = s.h.x - from; if (s.a.move === 'idle') s.a.wait = 999; } return { hp: s.h.hp, near, seen, foe: s.a, heat: s.w.furnace.heat }; };
  const stay = door(() => REST); assert.ok(stay.near > 70 && stay.hp < 82, `${stay.near} ${stay.hp}`); assert.equal(stay.heat, 1, 'it costs him his heat'); const held = door((_, i) => press({ guard: i > 2 })); assert.ok(held.near < stay.near * .6, `${held.near}`);
  const past = door((_, i) => press({ x: i < 74 ? 1 : 0, guard: i === 62 }), 120); assert.ok(past.hp === 100, `${past.hp}`); const choke = door((_, i) => press({ attack: i > 24 && i % 8 === 0 }), 56); assert.ok(choke.seen.has('hurt') && !choke.seen.has('blast') && choke.hp === 100, `${[...choke.seen]} ${choke.hp}`); assert.ok(choke.foe.max - choke.foe.hp >= CHOKE);
});
test('he throws himself on the floor, and the floor passes it on: it can be jumped', () => {
  const flop = (pad: (w: World) => Pad) => { const s = meet('stoker', (w, h, a) => { h.x = a.x - 200; w.set(a, 'coil'); }); let rings = 0; s.a.wait = 999; const x = s.h.x; for (let i = 0; i < 150; i++) { if (s.a.move === 'bound') s.a.vx = 0; s.w.step(pad(s.w)); rings = Math.max(rings, s.w.rings.length); } void x; return { hp: s.h.hp, rings }; };
  const near = (w: World) => w.rings.some(r => !r.spent && Math.abs(Math.hypot(w.hero.x - r.x, (w.hero.z - r.z) / .3) - r.r) < 42); const stay = flop(() => REST), jump = flop(w => press({ jump: near(w) })); assert.equal(stay.rings, 1); assert.ok(stay.hp < 100); assert.equal(jump.hp, 100);
});
test('at half his coals fall out and he stuffs them back; when the fire goes out he stops shaking, and the anvil waits', () => {
  const { w, h, a } = meet('stoker'); a.hp = a.max / 2 + 4; w.hurt(a, cut, h, 1); const { seen } = on(w, 266); assert.ok(seen.has('stuff') && w.phase === 2 && w.furnace.heat === 4, `${[...seen]} ${w.furnace.heat}`); a.hp = 3; w.hurt(a, cut, h, 1); assert.equal(a.move, 'dying'); const { beats } = on(w, 800);
  assert.ok(beats.some(b => b.k === 'cue' && b.name === 'tcold') && beats.filter(b => b.k === 'cue' && b.name === 'vcount').length === 3); assert.equal(w.now(a).pic, 'fc11'); assert.ok(!w.locked && h.hp > 0); let end = false; for (let i = 0; i < 500 && !end; i++) { w.step(press({ x: 1 })); end = w.beats.some(b => b.k === 'cleared'); w.beats = []; } assert.ok(end);
});
test('on a run they stand in for the keepers now and then, and leave the same behind', () => {
  let other = 0, all = 0; for (let s = 1; s < 120; s++) for (const w of ways(setOut(s * 31, 200, 'sword'))) if (LANDS[w.land].other) { all++; if (w.other) other++; } else assert.equal(w.other, undefined); assert.ok(other > all * .3 && other < all * .7, `${other} of ${all}`);
  for (const land of ['gaol', 'forge'] as const) {
    const run = { ...setOut(5, 200, 'sword'), layer: 1, lair: true, way: { land, gives: 'scar' as const, grim: false, other: true } }; assert.ok(mendRun(run)); const w = new World(LANDS[land].lair, { seed: 4, run }), k = w.boss!; assert.equal(k.who, LANDS[land].other); w.hero.x = 60; const seen = on(w, 420, () => { w.hero.hp = 100; return REST; }, false).seen; assert.ok(!w.scene && seen.size > 3 && seen.has('walk'), `he gets up by himself: ${[...seen]}`); w.set(k, 'idle'); k.wait = 99; k.y = 0;
    k.hp = k.max / 2 - 1; w.hurt(k, cut, w.hero, 1); on(w, 470); assert.equal(w.phase, 2); k.hp = 1; w.hurt(k, cut, w.hero, 1); on(w, 700); assert.equal(w.lights.length, 3, 'three things');
  }
  assert.equal(mendRun({ ...setOut(5, 0, 'sword'), way: { land: 'shore', gives: 'scar', grim: false, other: true } }), null);
});
test('a fair player gets past both of them', () => {
  const seeds = Array.from({ length: 12 }, (_, i) => i + 1), y = seeds.map(s => fight('cells', s, { out: true, gifts: ['bell', 'chain'], wave: OUT.length })), t = seeds.map(s => fight('foundry', s, { gifts: ['bell', 'chain'], wave: FORGE.length }));
  for (const r of [y, t]) assert.ok(r.filter(x => x.how === 'cleared').length >= 9 && r.every(x => x.how !== 'stuck') && r.some(x => x.lost > 50), JSON.stringify(r));
});
