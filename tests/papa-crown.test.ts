// The Crowned One (crown.ts): he looks whether somebody steps back. Whatever he does, the way out is towards him.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLIGHT, HOOK, LIFE, ROUND, SEA, SPOT, type Crown } from '../src/papa/crown';
import type { Ebb } from '../src/papa/ebb';
import { BEFORE } from '../src/papa/omen';
import { crowned } from '../src/papa/scythe';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const own = (l: Beat[], what: string) => l.filter(b => b.k === 'own' && b.what === what).length;
interface At { w: World; e: Ebb; c: Crown; a: Actor; h: Actor }
/** In the fight, so far before him, and this is what he is going to do. */
const before = (gap: number, plan: Crown['plan'], hard: 0 | 1 | 2 = 1, face: 1 | -1 = 1): At => {
  const w = new World('ebb', { seed: 3, gifts: ['bell'], hard, wave: 1 }), e = w.stretch as Ebb, c = e.crown!, a = c.a, h = w.hero; run(w, 1); a.x = 3110; h.x = a.x - gap; h.z = a.z = 34; h.face = face; w.set(h, 'idle'); c.plan = [...plan]; a.wait = 0; return { w, e, c, a, h };
};
/** The same, when the sea has got up behind him. */
const later = (gap: number, plan: Crown['plan'], hard: 0 | 1 | 2 = 1): At => { const q = before(gap, plan, hard); q.a.hp = LIFE / 2; q.c.rises(q.w); q.c.second(q.w); q.e.front = q.h.x - SEA.keeps[hard]; q.c.plan = [...plan]; q.a.wait = 0; return q; };

test('a scythe stands in the sand, and until he has seen it nobody is there', () => {
  const w = new World('ebb', { seed: 3, gifts: ['bell'] }), e = w.stretch as Ebb, h = w.hero; h.x = SPOT.seen - 60; w.cam = h.x - 300; w.lad!.a.x = h.x + 40; run(w, 5); assert.equal(e.crown!.a.move, 'shut'); assert.equal(w.foes().length, 0); assert.ok(!e.crown!.up);
  const l = run(w, 900, () => ({ x: w.scene ? 0 : 1 }), () => e.crown!.up); assert.ok(e.crown!.up, 'he has come'); assert.equal(own(l, 'rings'), 1); assert.equal(own(l, 'crown'), 1); assert.ok(h.x < e.crown!.a.x - 100); assert.equal(h.hp, h.max); assert.equal(w.wave, 1); assert.ok(w.locked, 'and now nobody goes on');
});
test('whoever skips how he comes stands before him all the same', () => {
  const w = new World('ebb', { seed: 3, gifts: ['bell'] }), e = w.stretch as Ebb; w.hero.x = SPOT.seen - 20; run(w, 200, () => ({ x: 1 }), () => !!w.scene); assert.ok(w.scene); w.skip(); run(w, 2); const a = e.crown!.a; assert.ok(e.crown!.up); assert.ok(!w.scene); assert.ok(w.hero.x < a.x - 60 && a.face < 0); assert.ok(w.foes().includes(a));
});
test('his blade comes down behind him and takes home whoever stays where he is', () => {
  const { w, c, a, h } = before(70, ['hook']), l = run(w, 200, () => ({}), () => c.caught > 0 || a.move === 'stuck'); assert.equal(c.caught, 1); assert.ok(h.hp < h.max); assert.equal(own(l, 'point'), 1); run(w, 60, () => ({}), () => a.move === 'back'); assert.ok(Math.abs(h.x - a.x) < HOOK.home + 14, 'now he lies at his feet'); assert.ok(h.x < a.x);
});
test('towards him it comes down on nobody, and then he hangs on his own blade', () => {
  const { w, c, a, h } = before(70, ['hook']); run(w, 260, () => ({ x: a.x - h.x > 26 ? 1 : 0 }), () => a.move === 'stuck'); assert.equal(a.move, 'stuck'); assert.equal(c.caught, 0); assert.equal(h.hp, h.max); assert.ok(c.furrows.length > 0, 'the sand keeps it');
});
test('one can jump over it when it comes home', () => {
  const { w, c, a, h } = before(70, ['hook']); run(w, 260, () => ({ jump: a.move === 'hook' && w.beat(a) === 5 && w.into(a) > 4 }), () => a.move === 'stuck'); assert.equal(c.caught, 0); assert.equal(h.hp, h.max);
});
test('for whoever steps back he waits, with the blade up there, and then it is behind him again', () => {
  const still = before(70, ['hook']), flees = before(70, ['hook']), long = (q: At, x: number) => { let n = 0; run(q.w, 260, () => { if (q.a.move === 'hook' && q.w.beat(q.a) < 3) n++; return { x: q.a.move === 'hook' ? x : 0 }; }, () => q.a.move === 'hook' && q.w.beat(q.a) > 3); return n; };
  const a = long(still, 0), b = long(flees, -1); assert.ok(b > a + 12, `${b} ticks, not ${a}`); assert.ok((flees.a.x - flees.h.x) < HOOK.tip, 'he has gone after him'); run(flees.w, 60, () => ({}), () => flees.c.caught > 0 || flees.a.move === 'stuck'); assert.ok(flees.h.hp < flees.h.max);
});
test('he never takes a step back by himself', () => {
  for (const gap of [24, 60, 140]) { const { w, a, h } = before(gap, ['hook', 'sweep', 'butt', 'hook']); let was = a.x; run(w, 500, () => { assert.ok(/^(glide|gone|forms|fade)$/.test(a.move) || a.x <= was + .01 || h.x > a.x, a.move); was = a.x; return {}; }); }
});
test('as smoke he goes through him and doesn’t touch him: what comes after him does', () => {
  const { w, c, a, h } = before(120, ['lean']); let passed = 0; run(w, 200, () => { if (a.move === 'glide' && a.x < h.x && !passed) { passed = w.tick; assert.equal(h.hp, h.max, 'not he'); } return {}; }, () => c.caught > 0 || a.move === 'halts'); assert.equal(c.caught, 1); assert.ok(w.tick - passed >= Math.floor((FLIGHT.back - FLIGHT.wide) / FLIGHT.fast) - 1);
  const q = before(120, ['lean']); run(q.w, 200, () => ({ jump: q.a.move === 'glide' && q.c.tip !== null && q.c.tip - q.h.x < 70 }), () => q.a.move === 'halts'); assert.equal(q.a.move, 'halts'); assert.equal(q.h.hp, q.h.max, 'whoever jumps lets it go by below'); assert.ok(q.a.x < q.h.x, 'and he stands on the other side');
});
test('something goes round him, and it is open only where he will stand again', () => {
  const { w, c, a, h } = before(80, ['fade']); a.hp = LIFE * .7; run(w, 100, () => ({}), () => !!c.ring); const r = c.ring!, side = r.side; assert.ok(c.inside(r, h.x, h.z)); run(w, ROUND.runs + 1); assert.ok(c.open(r, r.x + side * ROUND.x * .9, r.z)); assert.ok(!c.open(r, r.x - side * ROUND.x * .9, r.z)); assert.ok(a.x * side > h.x * side, 'that is where he is');
  const l = run(w, 90, () => ({}), () => !c.ring); assert.equal(own(l, 'reaped'), 1); assert.ok(h.hp < h.max, 'whoever is still in there is reaped');
});
test('whoever goes towards him has him before him with both hands full', () => {
  const { w, c, a, h } = before(80, ['fade']); a.hp = LIFE * .7; run(w, 300, () => { const r = c.ring; return r ? { x: r.t > 14 ? r.side : 0, z: Math.abs(h.z - r.z) > 6 ? Math.sign(r.z - h.z) : 0 } : {}; }, () => a.move === 'gasp'); assert.equal(a.move, 'gasp'); assert.equal(h.hp, h.max); assert.ok(Math.abs(a.x - h.x) < 70); w.hurt(a, { dmg: 10, from: 0, to: 60, depth: 20, push: 0, stop: 0 }, h, 1); assert.ok(LIFE * .7 - a.hp > 12, 'and it counts for more');
});
test('through the smoke nobody goes', () => {
  const { w, c, a, h } = before(80, ['fade']); a.hp = LIFE * .7; run(w, 100, () => ({}), () => !!c.ring); const r = c.ring!, side = r.side; run(w, ROUND.comes - 4, () => ({ x: -side })); assert.ok(c.inside(r, h.x, h.z) || h.hp < h.max); assert.ok(h.hp < h.max);
});
test('his blade can be turned back from where it is, and then he is on his knee', () => {
  for (const plan of ['hook', 'lean'] as const) { const { w, c, a, h } = before(plan === 'hook' ? 66 : 120, [plan], 0, plan === 'hook' ? -1 : 1); run(w, 260, () => { const near = c.tip !== null && Math.abs(c.tip - h.x) < 34 && (a.move === 'glide' || w.beat(a) === 6); return { guard: near }; }, () => a.move === 'hurt'); assert.equal(a.move, 'hurt', plan); assert.equal(h.hp, h.max); assert.equal(c.tip, null); }
});
test('at half his life the shaft goes down once, and the sea gets up behind the father', () => {
  const { w, e, c, a, h } = before(40, []); a.hp = LIFE / 2 + 3; w.hurt(a, { dmg: 20, from: 0, to: 60, depth: 20, push: 0, stop: 0 }, h, 1); assert.equal(a.hp, LIFE / 2, 'not below it before the sea is there'); assert.ok(w.scene); const l = run(w, 600, () => ({}), () => !w.scene); assert.equal(own(l, 'told'), 1); assert.ok(c.half); assert.ok(e.front < h.x - 100); assert.ok(a.x > h.x, 'he stands before him'); assert.equal(h.hp, h.max);
  const q = before(40, []); q.a.hp = LIFE / 2 + 3; q.w.hurt(q.a, { dmg: 20, from: 0, to: 60, depth: 20, push: 0, stop: 0 }, q.h, 1); q.w.skip(); run(q.w, 3); assert.ok(q.c.half); assert.ok(!q.w.scene); assert.equal(q.w.phase, 2); assert.ok(q.e.front < q.h.x - 100);
});
test('now a blow drives him, and the sea keeps what has been won', () => {
  const { w, e, a, h } = later(40, []), x = a.x, was = e.front; a.wait = 9999; for (let n = 0; n < 8; n++) { w.hurt(a, { dmg: 12, from: 0, to: 60, depth: 20, push: 0, stop: 0 }, h, 1); run(w, 12, () => ({ x: a.x - h.x > 40 ? 1 : 0 })); a.poise = 0; a.wait = 9999; } assert.ok(a.x > x + 30, `driven ${a.x - x}`); assert.ok(e.front > was + 10); let front = e.front; run(w, 400, () => { assert.ok(e.front >= front - .01, 'it never goes back'); front = e.front; a.wait = 9999; return {}; });
});
test('it waits for his blows, but not for long, and whoever it reaches is thrown out of it again', () => {
  const { w, e, a, h } = later(90, []); a.wait = 9999; e.friends = 0; const from = e.front; run(w, SEA.waits - 20, () => { a.wait = 9999; return {}; }); assert.ok(e.front - from < 24); const near = () => h.x < e.front + 17; run(w, 1600, () => { a.wait = 9999; a.x = h.x + 200; return {}; }, near); assert.ok(near(), 'it has come'); run(w, 70, () => { a.wait = 9999; return {}; }); assert.ok(h.hp < h.max && h.hp > 0, `${h.hp}`); assert.ok(h.x > e.front + 30, 'and he lies before it');
});
test('when he flies towards the sea he goes into it, and it comes nearer', () => {
  const { w, e, a, h } = later(-60, ['lean']); h.x = e.front + 150; a.x = h.x + 60; const l = run(w, 200, () => ({ jump: a.move === 'glide' }), () => a.move === 'gone'); assert.equal(own(l, 'dives'), 1); const was = e.front; run(w, 120, () => ({}), () => a.move === 'forms'); assert.equal(a.move, 'forms'); assert.ok(a.x > h.x, 'he comes back before him'); assert.ok(e.front > was);
});
test('the last blow drives him so far that both stand there, and he lays down his crown', () => {
  for (const skip of [false, true]) { const { w, e, c, a, h } = later(30, []); a.wait = 9999; h.hp = 1; w.hurt(a, { dmg: 900, from: 0, to: 60, depth: 20, push: 0, stop: 0 }, h, 1); assert.equal(a.hp, 0); assert.ok(w.scene); if (skip) w.skip(); else { run(w, 100); assert.ok(Math.abs(Math.abs(a.x - h.x) - BEFORE) < 8, `${a.x - h.x}`); run(w, 500, () => ({}), () => !w.scene); assert.ok(h.x > a.x, 'he has gone past him'); } run(w, 2); assert.equal(e.part, 'run'); assert.ok(c.laid && Math.abs(c.laid.x - a.x) < 40); assert.ok(a.gone); assert.equal(w.foes().length, 0); assert.ok(!w.locked); assert.equal(h.hp, 1, 'nobody dies in a scene'); assert.ok(h.x > e.front + 60); }
});
test('driven against the sea he stops, and the father takes the few steps himself', () => {
  const { w, e, a, h } = later(-30, []); h.x = e.front + 180; a.x = h.x - 40; a.wait = 9999; w.hurt(a, { dmg: 900, from: 0, to: 60, depth: 20, push: 0, stop: 0 }, h, -1); run(w, 96); assert.ok(a.x > e.front + 60, 'not into it'); assert.ok(h.x - a.x > BEFORE - 16, `${h.x - a.x}`); run(w, 500, () => ({}), () => !w.scene); assert.equal(e.part, 'run');
});
test('whoever falls stands before him again, and the boy is already where nobody finds him', () => {
  const w = new World('ebb', { seed: 3, gifts: ['bell'], wave: 1 }), e = w.stretch as Ebb; run(w, 2); assert.ok(e.crown!.up); assert.ok(w.hero.x < e.crown!.a.x - 120); assert.ok(w.lad!.a.x > e.crown!.a.x + 100, `${w.lad!.a.x}`); assert.equal(e.crown!.a.hp, LIFE);
});
test('all he has is drawn and heard', () => {
  const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')).crowned as Record<string, number[]>, list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; let n = 0;
  for (const [m, d] of Object.entries(crowned)) { assert.ok(d.steps.some(s => s.cue?.length), m); for (const s of d.steps) { assert.ok(frames[s.pic], `${m} ${s.pic}`); n++; for (const c of s.cue ?? []) assert.ok(list[c] !== undefined, c); } } assert.ok(n > 90); for (const p of ['He0', 'Cr0', 'Ga0']) assert.ok(frames[p]);
  const uses = new Set(Object.values(crowned).flatMap(d => d.steps.map(s => s.pic))); assert.deepEqual(Object.keys(frames).filter(p => !uses.has(p) && !/^(He0|Cr0)$/.test(p)), [], 'and nothing has been drawn for nobody');
});
test('whoever has understood him wins, and it takes him about a minute', () => {
  let won = 0, secs = 0; for (let s = 1; s <= 10; s++) { const w = new World('ebb', { seed: s, gifts: ['bell', 'chain', 'ember'], wave: 1 }), e = w.stretch as Ebb, play = player(s, { skill: .85 }); let i = 0; for (; i < 60 * 150 && w.hero.hp > 0 && e.part !== 'run'; i++) { w.step(play(w)); w.beats = []; } if (e.part === 'run') { won++; secs += i / 60; } } assert.ok(won >= 8, `${won} of 10`); assert.ok(secs / won > 30 && secs / won < 90, `${secs / won} s`);
});

test('the boy looks on, and keeps still: he runs only when the picture has left him behind', () => {
  const { w, e, a, h } = later(90, []); let runs = 0, was = ''; const l = w.lad!.a, all = run(w, 900, i => { a.wait = 9999; e.friends = 0; a.x = h.x + 150; h.hp = h.max; return { x: i % 200 < 60 ? 1 : 0 }; }, () => { if (l.move === 'run' && was !== 'run') runs++; was = l.move; return false; });
  const gasps = all.filter(b => b.k === 'cue' && b.name === 'boygasp').length; assert.ok(gasps <= 3, `he gasps ${gasps} times`); assert.ok(runs >= 1 && runs <= 12, `he sets out ${runs} times`); assert.ok(l.x > w.cam + 480 && l.x < w.cam + 600, 'and one sees him');
});

test('whoever makes himself at home at his feet never gets the same answer twice', () => {
  const { w, e, a, h } = before(30, []); const did: string[] = []; let was = ''; a.max = a.hp = 1e6; run(w, 2400, () => { h.hp = h.max; e.crown!.plan = []; a.wait = Math.max(a.wait, 40); if (a.move === 'idle') { h.x = a.x + (h.x < a.x ? -30 : 30); } return {}; }, () => { if (a.move !== was && /^(butt|lean|fade|hook|sweep)$/.test(a.move)) did.push(a.move); was = a.move; return false; });
  assert.ok(did.includes('butt') && did.length > 3, did.join(' ')); did.forEach((m, i) => assert.ok(m !== did[i - 1], did.join(' ')));
});
