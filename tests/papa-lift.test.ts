// The way down to the smith (src/papa/lift.ts): those who get on, those who drop onto it, four chains that break, a brake, and what stands at the bottom.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LIFT } from '../src/papa/kin';
import { POINTS } from '../src/papa/save';
import { DECK, REST, World, type Beat, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> }, frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
type Heard = Beat & { at: number };
const run = (w: World, ticks: number, pad: (w: World, i: number) => Pad = () => REST, till: (w: World) => boolean = () => false): Heard[] => { const out: Heard[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step(pad(w, i)); out.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; } return out; };
const says = (h: Heard[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []), cues = (h: Heard[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []);
const lift = (o: ConstructorParameters<typeof World>[1] = {}) => new World('lift', { seed: 3, gifts: ['bell', 'chain'], ...o });
/** Somebody who does what he is shown, as far as this part of the way. */
const upTo = (part: string, seed = 3, o: ConstructorParameters<typeof World>[1] = { intro: true }) => { const w = lift({ seed, ...o }), play = player(seed), heard = run(w, 9000, q => play(q), q => q.lift!.part === part); assert.equal(w.lift!.part, part); return { w, l: w.lift!, heard, play }; };
/** The last fight is over, and nobody is left on it but him. */
const alone = () => { const w = lift({ wave: 2 }), l = w.lift!; run(w, 130); l.next = 3; l.waits = []; l.at = LIFT.snaps - 6; l.v = 0; l.part = 'snaps'; l.t = 0; return { w, l }; };

test('nothing moves until he pulls the lever', () => {
  const w = lift({ intro: true }), l = w.lift!; assert.ok(w.quiet); assert.equal(w.lad, null, 'the boy has stayed above'); run(w, 300); assert.equal(l.at, 0); assert.equal(l.part, 'top');
  const play = player(3), h = run(w, 500, q => play(q), () => l.part === 'down'); assert.ok(cues(h).includes('clift')); const on = run(w, 120); assert.ok(l.at > 40); assert.equal(cues(on).filter(n => n === 'toll').length, 3, 'the bells up there begin to ring');
});
test('somebody already waits behind the railing, and gets on where it stops', () => {
  const { w, l } = upTo('down'); const there = l.waits.filter(q => q.on === 0); assert.equal(there.length, DECK[0].foes.length); assert.deepEqual(w.foes(), []); run(w, 900, () => REST, () => l.part === 'stop'); assert.equal(l.at, LIFT.stops[0]); assert.equal(l.v, 0); assert.ok(w.locked && !w.quiet);
  run(w, 14); const f = w.foes(); assert.equal(f.length, 2, 'the first two of them at once'); assert.ok(f.every(a => a.y > 0 && there.some(q => Math.abs(q.x - a.x) < 24)), 'over the railing, from where they stood'); run(w, 60); assert.ok(f.every(a => a.y === 0)); assert.equal(l.waits.filter(q => q.on === 0).length, 2, 'the others still watch');
});
test('it stands still until the first of them are down, and takes the next ones along', () => {
  const { w, l, play } = upTo('stop'); run(w, 4000, q => play(q), () => { if (l.part === 'stop') assert.equal(l.at, LIFT.stops[0]); return l.part !== 'stop'; }); assert.equal(l.part, 'down'); assert.ok(w.quiet); assert.equal(l.next, 1);
  run(w, 1200, q => play(q), () => l.part === 'stop'); assert.equal(l.at, LIFT.stops[1]); run(w, 900, q => play(q), () => l.part === 'ride'); assert.ok(w.locked && w.foes().length > 0, 'they are on it when it goes on'); const from = l.at; run(w, 200, q => play(q)); assert.ok(l.at > from + 20);
});
test('however long a fight takes, it never gets too far down', () => {
  for (const wave of [1, 2]) { const w = lift({ wave }), l = w.lift!; run(w, 9000, () => { w.hero.hp = w.hero.max; return REST; }); assert.equal(l.part, 'ride'); assert.ok(l.at < LIFT.snaps + 1, String(l.at)); assert.ok(l.v < .02 && l.v >= 0); assert.ok(l.at + LIFT.back + 20 < LIFT.loop[1], 'the painted wall must not run out before the chains break'); }
});
test('shut in its iron it comes down like iron, and one can see where', () => {
  const drop = (dx: number) => { const w = lift({ wave: 2 }), l = w.lift!; run(w, 900, () => REST, () => l.part === 'ride'); const f = () => w.foes().find(a => a.who === 'husk'); run(w, 60, () => REST, () => !!f()); const a = f()!; assert.ok(a.y > 250 && l.drops.has(a.id)); w.hero.x = a.x + dx; w.hero.z = a.z; const h = run(w, 120, () => REST, () => a.y === 0); assert.ok(cues(h.concat(run(w, 1))).includes('uslam')); assert.equal(w.now(a).pic, 'ub0', 'and only then it opens'); return w.hero; };
  const under = drop(4); assert.ok(under.hp < under.max); const beside = drop(70); assert.equal(beside.hp, beside.max);
});
test('nobody stands beside it', () => {
  for (const seed of [2, 9]) { const { w, l, play } = upTo('stop', seed); run(w, 7000, q => { w.hero.hp = Math.max(w.hero.hp, 60); return play(q); }, q => { for (const a of q.actors) if (a.y <= 0 && !a.gone) assert.ok(a.x >= LIFT.from - 1 && a.x <= LIFT.to + 1, `${a.who} ${a.move} ${a.x | 0}`); return l.part === 'falls'; }); assert.equal(l.part, 'falls'); }
});
test('whoever is thrown over the end goes all the way down, but he doesn\'t', () => {
  const { w, l } = upTo('stop', 4); run(w, 80); const f = w.foes()[0], h = w.hero; f.x = LIFT.to - 20; f.y = 8; f.vy = 5; f.vx = 4; w.set(f, 'thrown'); run(w, 60, () => REST, () => f.gone); assert.ok(f.gone); assert.equal(l.over, 1); assert.equal(l.lost.length, 1); run(w, 200); assert.equal(l.lost.length, 0);
  h.x = LIFT.to - 20; h.y = 8; h.vy = 5; h.vx = 6; w.set(h, 'thrown'); run(w, 60); assert.ok(h.x <= LIFT.hi && h.y === 0);
});
test('something runs over where it is hot, but never while nobody fights', () => {
  const w = lift({ wave: 2 }), l = w.lift!; let hot = 0; run(w, 1200, () => { w.hero.hp = w.hero.max; return REST; }, () => { if (l.part === 'ride') hot = Math.max(hot, w.slag.blobs.filter(b => !b.by).length); else assert.equal(w.slag.blobs.length, 0); return false; }); assert.ok(hot > 0);
});
test('when the last of them is down it is quiet for a moment. Then one chain breaks, and then all of them', () => {
  const { w, l } = alone(); run(w, 80); assert.deepEqual(l.broke, [-1, -1, -1, -1]); const from = l.at; const h = run(w, 60); assert.deepEqual(cues(h).filter(n => n === 'chainsnap').length, 1); assert.ok(l.broke[0] > 0 && l.broke[1] < 0); assert.ok(l.at > from + 4 && l.at < from + 40, 'it drops a little and hangs'); assert.ok(l.v < .5);
  const rest = run(w, 60, () => REST, () => l.part === 'falls'); assert.equal(l.part, 'falls'); assert.equal(cues(rest).filter(n => n === 'chainsnap').length, 3); run(w, 60); assert.ok(l.v > 10); assert.equal(l.left, Infinity, 'and there is no bottom yet');
});
test('the brake does nothing before it is needed, and holds when he pulls hard enough', () => {
  const { w, l } = alone(), h = w.hero; h.x = LIFT.brake; h.z = 6; run(w, 60); assert.equal(w.yard!.at(w), null); run(w, 200, () => REST, () => l.part === 'falls'); run(w, 3); assert.equal(w.yard!.at(w)?.name, 'brake'); const was = h.hp;
  const heard = run(w, 400, (_, i) => ({ ...REST, attack: i % 12 === 0 }), () => l.part === 'brakes'); assert.equal(l.part, 'brakes'); assert.ok(cues(heard).filter(n => n === 'liftbrake').length >= 14); assert.ok(l.left > 560 && l.left < 1500, `there is room enough: ${l.left | 0}`);
  let last = l.v; run(w, 900, () => REST, () => { assert.ok(l.v <= last + 1e-9); last = l.v; return l.part === 'bottom'; }); assert.equal(l.part, 'bottom'); assert.equal(l.at, l.end); assert.equal(l.left, 0); assert.equal(h.hp, was);
});
test('and if he is too slow, the bottom isn\'t', () => {
  const { w, l } = alone(); run(w, 1500, () => REST, () => l.part === 'bottom'); assert.equal(l.part, 'bottom'); assert.equal(w.hero.move, 'thrown'); assert.equal(w.hero.hp, w.hero.max - 34); assert.equal(l.at, l.end); const b = alone(); b.w.hero.hp = 9; run(b.w, 1500, () => REST, () => b.l.part === 'bottom'); assert.equal(b.w.hero.hp, 1, 'he has had worse'); assert.ok(!b.w.over);
});
test('at the bottom stands what was cast there last, and he doesn\'t pass it by', () => {
  const w = lift({ wave: 2 }), l = w.lift!, play = player(3); run(w, 9000, q => { q.hero.hp = q.hero.max; return play(q); }, () => l.part === 'bottom'); assert.equal(l.part, 'bottom'); run(w, 90); const y = w.yard!; assert.ok(w.quiet); assert.ok(y.get('mould')); assert.equal(y.get('gate'), undefined, 'first the mould'); const h = run(w, 2400, q => play(q), () => w.over); assert.ok(l.seen && l.open); assert.deepEqual(says(h), ['papa_breathe'], 'he has no word for it');
  assert.ok(cues(h).indexOf('under') > 0, 'something turns over far below'); assert.ok(h.some(b => b.k === 'cleared'));
});
test('he tries again from where he was', () => {
  for (const [wave, near] of [[1, LIFT.stops[1]], [2, LIFT.hot]] as const) { const w = lift({ wave }), l = w.lift!; assert.ok(l.at < near && l.at > near - 140); assert.equal(l.next, wave); assert.ok(l.waits.every(q => q.on >= wave)); run(w, 700, () => REST, () => w.locked); assert.equal(w.wave, wave); }
  assert.equal(POINTS[POINTS.indexOf('lift') - 1], 'mill'); assert.equal(POINTS[POINTS.indexOf('lift') + 1], 'crucible');
});
test('everything there has a picture and a sound', () => {
  for (const n of ['beam', 'chain', 'rail0l', 'rail0r', 'rail1l', 'rail1r']) assert.ok(frames.lift[n], n); for (const n of ['mould', 'brake', 'lever', 'iron', 'iron1']) assert.ok(frames.props[n], n);
  for (const n of ['clift', 'gchain', 'gstep', 'toll', 'jkeys', 'uslam', 'land', 'lscoop', 'chainsnap', 'weight', 'liftbrake', 'liftstop', 'creak', 'under', 'flit', 'body', 'cgate', 'effort']) assert.ok(n in list.takes, n); for (const n of ['lift', 'shaft', 'plunge', 'forge']) assert.ok(n in list.loops, n);
});
test('all the way down with somebody who plays it', () => {
  let won = 0; for (const seed of [11, 12, 13, 14]) { const w = lift({ seed, intro: true, rung: true, roped: true, arm: 'shard' }), play = player(seed, { skill: .9 }), h = run(w, 14000, q => play(q), q => q.over || q.hero.hp <= 0); if (h.some(b => b.k === 'cleared')) won++; } assert.ok(won >= 3, String(won));
});
