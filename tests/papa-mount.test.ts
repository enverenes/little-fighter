import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAFT } from '../src/papa/kin';
import { DRIVE, OPEN, PERCH } from '../src/papa/mount';
import { isSmall, MOVES, type Who } from '../src/papa/moves';
import { setOut } from '../src/papa/run';
import { REST, World, type Actor, type Beat, type Pad, type Place } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), ALL = ['bell', 'chain', 'ember', 'storm'] as const, HIT = { dmg: 20, from: 0, to: 0, depth: 9, push: 1, stop: 0 };
type Opts = NonNullable<ConstructorParameters<typeof World>[1]>;
/** Every big one he can get onto, where it lives, and how it staggers. */
const BIG: readonly (readonly [Who, Place, Opts, readonly string[]])[] = [
  ['giant', 'church', {}, ['hurt']], ['mender', 'wreck', { wave: 2 }, ['hurt', 'stuck']], ['morrow', 'wheel', {}, ['hurt']], ['yoke', 'cells', { wave: 4 }, ['hurt', 'stuck', 'gasp', 'crash']], ['stoker', 'foundry', { wave: 4 }, ['hurt', 'crash']],
  ['sevrin', 'crucible', {}, ['hurt']], ['veyra', 'pier', {}, ['hurt']], ['angler', 'raft', { wave: 3 }, ['gasp']], ['collector', 'shells', { wave: 2 }, ['hurt', 'stuck', 'gasp', 'crash', 'shiver']],
  ['twin', 'deep', { run: { ...setOut(3, 0, 'sword'), lair: true, layer: 4, way: { land: 'sea', gives: 'heart', grim: false } } }, ['hurt']],
];
/** He stands beside it, and it staggers. */
const before = (who: Who, place: Place, o: Opts, move: string, side: -1 | 1 = -1) => {
  const w = new World(place, { seed: 4, gifts: [...ALL], ...o }), h = w.hero; w.scene = null; for (let i = 0; i < 150; i++) { const b = w.boss; if (b) { b.wait = 99; if (i > 100 && who !== 'angler') w.set(b, 'idle'); } w.step(REST); w.scene = null; } const b = w.boss!; assert.equal(b?.who, who, `${place} ${b?.who}`); w.mother.mercy = 0;
  if (who === 'angler') { w.raft!.maw.end = 1; w.set(b, move); for (let i = 0; i < 6; i++) w.step(REST); w.set(b, move); h.x = RAFT.to - 30; h.z = 40; }
  else { b.x = place === 'cells' || place === 'foundry' || place === 'wreck' || place === 'shells' ? w.cam + 320 : 320; b.z = 36; b.y = 0; w.set(b, move); h.x = b.x + side * (w.half(b) + 40); h.z = 40; }
  h.move = ''; w.set(h, 'idle'); h.y = h.vy = 0; h.hp = h.max; h.face = h.x < b.x ? 1 : -1; w.beats = []; return { w, h, b };
};
/** Up and on top of it, and then what `pad` says until he stands on his own feet again. */
const ride = (w: World, pad: (t: number) => Pad = () => REST, each: (t: number) => void = () => {}) => {
  const heard: Beat[] = []; w.step(press({ attack: true })); let t = 0; for (; t < 260 && w.mount.on; t++) { w.step(pad(t)); heard.push(...w.beats); w.beats = []; each(t); } return { heard, t };
};
const each = (f: (who: Who, place: Place, o: Opts, move: string) => void) => { for (const [who, place, o, moves] of BIG) for (const move of moves) f(who, place, o, move); };

test('one press takes him up onto every big one that staggers, down into it and back to his feet', () => each((who, place, o, move) => {
  const { w, h, b } = before(who, place, o, move), at = `${who} ${move}`; const hp = b.hp, x = h.x; let top = 0; const { heard, t } = ride(w, () => REST, () => { top = Math.max(top, h.y); }); assert.equal(w.mount.on, null, at); assert.ok(t > 90 && t < 190, `${at} ${t}`); assert.equal(w.mount.times, 1, at);
  assert.equal(h.y, 0); assert.ok(top > (PERCH[MOVES[who][move]?.steps.map(s => s.pic).find(p => PERCH[p]) ?? '']?.[1] ?? 0) + 40, `${at} ${top}`); assert.equal(h.move, 'alight', at); assert.ok(h.x < b.x === x < b.x, `${at}: back where he came from`);
  assert.ok(heard.filter(q => q.k === 'stab').length === 2, at); const off = hp - b.hp; assert.ok(off > 40 && off < 70, `${at} ${off}`); for (const c of ['skewer', 'wrench']) assert.ok(heard.some(q => q.k === 'cue' && q.name === c), `${at} ${c}`);
}));
test('on top of it he can drive the sword deeper three times, and every time it goes in', () => each((who, place, o, move) => {
  const one = before(who, place, o, move), a = one.b.hp; ride(one.w); const most = before(who, place, o, move), c = most.b.hp, { heard } = ride(most.w, t => press({ attack: t % 6 < 2 })); const stabs = heard.filter(q => q.k === 'stab').map(q => (q as { n: number }).n);
  assert.deepEqual(stabs, [0, 1, 2, 3, 9], `${who} ${move}`); assert.ok(c - most.b.hp > a - one.b.hp + DRIVE.more * 3, `${who} ${move} ${c - most.b.hp} ${a - one.b.hp}`);
}));
test('nothing can touch him while he is up there', () => each((who, place, o, move) => {
  const { w, h, b } = before(who, place, o, move); let n = 0; ride(w, () => REST, () => { if (!w.mount.on) return; n++; assert.equal(w.hurt(h, HIT, b, -1), false, `${who} ${h.move}`); w.shove(); assert.ok(w.mount.on, who); }); assert.ok(n > 80); assert.equal(h.hp, h.max, `${who} ${move}`);
}));
test('all he could still win back is his when he tears it out', () => {
  const { w, h, b } = before('giant', 'church', {}, 'hurt'); h.hp = 60; w.owed.left = 24; const seen: number[] = []; ride(w, () => REST, () => { seen.push(h.hp); w.owed.left = Math.max(w.owed.left, h.hp < 84 ? 24 : 0); }); assert.ok(h.hp >= 84 - 1e-6, String(h.hp)); assert.equal(w.owed.left, 0); assert.ok(b.hp > 0); assert.ok(seen[60] < 78, 'a part of it with the first thrust, the rest only then');
});
test('once for every time it staggers, and not again before it has stood', () => {
  const { w, h, b } = before('morrow', 'wheel', {}, 'hurt'); ride(w); assert.ok(OPEN.test(b.move)); assert.equal(w.mount.ready(w), null); h.x = b.x - 50; for (let i = 0; i < 6; i++) w.step(press({ attack: i % 2 === 0 })); assert.equal(w.mount.on, null);
  for (let i = 0; i < 200 && OPEN.test(b.move); i++) { b.wait = 99; w.step(REST); } b.wait = 99; w.step(REST); w.set(b, 'hurt'); h.move = ''; w.set(h, 'idle'); h.x = b.x - 60; h.z = b.z; h.y = 0; assert.equal(w.mount.ready(w), b);
});
test('he has to be near it, on his feet, and it has to stagger', () => {
  const { w, h, b } = before('giant', 'church', {}, 'hurt'); assert.equal(w.mount.ready(w), b); h.x = b.x - w.half(b) - 90; assert.equal(w.mount.ready(w), null); h.x = b.x - w.half(b) - 40; h.z = b.z + 42; assert.equal(w.mount.ready(w), null); h.z = b.z; h.y = 20; assert.equal(w.mount.ready(w), null); h.y = 0; assert.equal(w.mount.ready(w), b);
  w.set(b, 'idle'); assert.equal(w.mount.ready(w), null); w.set(b, 'hurt'); w.scene = { t: 0, len: 9, beats: [] } as never; assert.equal(w.mount.ready(w), null);
});
test('not onto the small ones, not onto the iron, and never onto her', () => {
  const pics = new Set<string>(); for (const who of Object.keys(MOVES) as Who[]) if (isSmall(who) || /^(child|ram|eel)$/.test(who)) for (const m of Object.values(MOVES[who])) for (const s of m.steps) pics.add(s.pic); for (const p of Object.keys(PERCH)) assert.ok(!pics.has(p), p);
  const w = new World('deep', { seed: 3, gifts: [...ALL] }), h = w.hero; w.scene = null; for (let i = 0; i < 140; i++) { w.child!.wait = 99; w.step(REST); } const c = w.child!; w.set(c, 'hurt'); h.x = c.x - 40; h.z = c.z; assert.equal(w.mount.ready(w), null); w.step(press({ attack: true })); assert.equal(w.mount.on, null);
});
test('every picture in which one of them waits for him is drawn', () => {
  const sheets = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, unknown>>, all = new Set(Object.values(sheets).flatMap(s => Object.keys(s))); for (const p of Object.keys(PERCH)) assert.ok(all.has(p), p); for (const m of ['mount', 'pierce', 'deeper', 'wrest', 'vault', 'alight']) for (const q of MOVES.hero[m].steps) assert.ok(q.gone || q.pic in sheets.hero, `${m} ${q.pic}`);
});
test('only the blow that tears it out can be the end of one of them, and then he still lands on his feet', () => each((who, place, o, move) => {
  const { w, h, b } = before(who, place, o, move), at = `${who} ${move}`; if (who === 'sevrin' || who === 'veyra') w.phase = 2; if (who === 'twin') w.himself.stage = 3; b.hp = 12; let low = 99, y = 0; w.step(press({ attack: true })); for (let i = 0; i < 260 && w.mount.on?.part !== 'off'; i++) { w.step(press({ attack: i % 6 < 2 })); if (w.mount.on?.part === 'in') low = Math.min(low, b.hp); }
  assert.ok(low >= 1, `${at} ${low}`); assert.ok(b.hp <= 0 || w.scene || w.gaol.plea, `${at} ${b.hp}`); for (let i = 0; i < 120 && w.mount.on; i++) { w.step(REST); y = Math.max(y, h.y); } assert.equal(w.mount.on, null, at); for (let i = 0; i < 40; i++) w.step(REST); assert.equal(h.y, 0, at); assert.ok(!/^(vault|wrest|pierce|deeper|mount)$/.test(h.move), `${at} ${h.move}`);
}));
test('and what lies between two halves of a fight still comes', () => {
  for (const [who, place] of [['sevrin', 'crucible'], ['veyra', 'pier']] as const) { const { w, h, b } = before(who, place, {}, 'hurt'); b.hp = b.max / 2 + 3; ride(w, t => press({ attack: t % 6 < 2 })); assert.ok(b.hp > 0); const l: string[] = []; for (let i = 0; i < 300 && !w.scene && w.phase === 1; i++) { w.step(REST); l.push(h.move); } assert.ok(w.scene || w.phase === 2 || w.smith.grasp, `${who} ${b.hp} ${l.slice(-1)}`); }
});
test('from the edge of the picture and on the raft he always comes down where there is a floor', () => {
  for (const side of [-1, 1] as const) { const { w, h, b } = before('giant', 'church', {}, 'hurt', side); b.x = side < 0 ? 60 : w.wide - 60; h.x = side < 0 ? 24 : w.wide - 24; for (let i = 0; i < 60; i++) { w.set(b, 'hurt'); w.step(REST); } ride(w); assert.ok(h.x > w.cam + 16 && h.x < w.cam + 624 && h.x > 20 && h.x < w.wide - 20, `${side} ${h.x} ${w.cam}`); assert.ok(Math.abs(h.x - b.x) > w.half(b), 'not inside it'); }
  const { w, h } = before('angler', 'raft', { wave: 3 }, 'gasp'); ride(w); assert.ok(h.x > w.raft!.port && h.x < w.raft!.shore, String(h.x)); assert.ok(!w.over);
});
