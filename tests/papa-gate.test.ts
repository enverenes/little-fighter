// The gate under the tower (gate.ts, winch.ts): the boy turns the wheel, they come for him, and it comes down on whoever stands under it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { ARCH, COMES, GATE, JAM, NOTCH, SPOUTS, TEETH, YARD, type Gate } from '../src/papa/gate';
import { along } from '../src/papa/lad';
import { POINTS } from '../src/papa/save';
import { fight } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n) as Extract<Beat, { k: 'cue' }>[];
const own = (l: Beat[], n: string) => l.filter(b => b.k === 'own' && b.what === n).length;
/** Nobody comes unless a test sends them. */
type Bare = { calls: unknown[]; runs: number; cool: number; does(h: string): void };
/** The wheel turns, in the fight before which so many are over. He stands out of the way, and nobody is there. */
const turning = (part = 0, hard: 0 | 1 | 2 = 1) => {
  const w = new World('gate', { seed: 5, hard, wave: part, gifts: ['bell'] }), g = w.stretch as Gate, h = w.hero, bare = g as unknown as Bare; run(w, 700, () => ({ x: part || h.x > YARD.gate + 60 ? 0 : 1 }), () => g.part === 'turns'); assert.equal(g.part, 'turns');
  bare.calls = []; bare.runs = 1e6; h.x = YARD.cam + 60; h.z = 60; return { w, g, h, bare, boy: w.lad!.a };
};
/** One of them, who goes for the boy, or doesn't. */
const send = (w: World, g: Gate, x: number, boy = true, z = 6): Actor => { const a = w.drown(x, z, undefined, 'fisher'); a.y = 0; a.x = x; a.z = z; w.set(a, 'walk'); if (boy) g.hunts.set(a.id, a.hp); return a; };
/** All three fights are over, and both of them stand before the open gate. */
const last = () => { const q = turning(2); q.g.up = q.g.best = TEETH - .05; run(q.w, 900, () => ({}), () => q.g.part === 'both'); assert.equal(q.g.part, 'both'); return q; };

test('the gate stands before the fire under the tower, and into the fire the boy doesn\'t come along', () => {
  const i = POINTS.indexOf('gate'); assert.ok(i > POINTS.indexOf('raft')); assert.equal(POINTS[i + 1], 'foundry'); assert.ok(along(new World('gate'))); assert.ok(!along(new World('foundry'))); assert.equal(new World('foundry').lad, null);
});
test('nothing moves until he is there: then the boy runs to the wheel, and tooth by tooth it goes up, each one a little higher in tone', () => {
  const w = new World('gate', { seed: 5 }), g = w.stretch as Gate; run(w, 200); assert.equal(g.part, 'comes'); assert.equal(g.up, 0); run(w, 900, () => ({ x: 1 }), () => g.hands === 'runs'); assert.ok(w.hero.x > YARD.sees); const l = run(w, 700, () => ({}), () => g.up >= 5), t = cues(l, 'clack'); assert.ok(t.length >= 4); assert.ok(t.every((c, k) => !k || c.pitch! > t[k - 1].pitch!)); assert.ok(Math.abs(w.lad!.a.x - YARD.wheel) < 50); assert.equal(w.lad!.a.move, 'pull');
});
test('whoever goes for the boy doesn\'t see the father; he takes hold of him, tears him off, and all of it comes down', () => {
  const { w, g, h, boy } = turning(); g.up = g.best = 6; const a = send(w, g, YARD.cam + 90); h.x = a.x + 30; h.z = 20; const had = h.hp, l = run(w, 900, () => ({}), () => g.hands === 'gripped'); assert.equal(g.by, a.id); assert.equal(h.hp, had, 'he went past him'); assert.equal(boy.move, 'dangle'); assert.equal(own(l, 'crash'), 0); const top = g.best;
  const t = run(w, 200, () => ({}), () => g.crash < 5); assert.equal(own(t, 'torn'), 1); assert.equal(own(t, 'crash'), 1); assert.ok(cues(t, 'gslam').length > 0); assert.equal(g.up, 0); assert.ok(Math.abs(top - g.best - 2) < .05, String(top - g.best)); assert.equal(g.hands, 'torn'); assert.equal(boy.hp > 0, true);
  let off = 0; run(w, 66, () => { off = Math.max(off, Math.abs(boy.x - YARD.wheel)); return {}; }); assert.ok(off > 100, `he runs off: ${off}`); assert.match(boy.move, /^(hide|duck)$/); a.hp = 0; w.actors = w.actors.filter(q => q !== a); run(w, 600, () => ({}), () => g.hands === 'turns'); let took = 0; run(w, 400, i => { took = i; return {}; }, () => g.up >= g.best - .05); assert.ok(took > 20 && took < 60, `what he has had already he winds up quickly: ${took}`);
});
test('there is time to help him: one stroke, and he lets go of the boy', () => {
  for (const hard of [0, 1, 2] as const) { const { w, g, h } = turning(0, hard); g.up = g.best = 5; const a = send(w, g, YARD.wheel - 80); run(w, 300, () => ({}), () => g.hands === 'gripped'); run(w, hard === 2 ? 18 : 40); assert.equal(g.hands, 'gripped', 'and he holds on for a while'); h.x = a.x - 34; h.z = a.z; h.face = 1; const l = run(w, 30, i => ({ attack: i < 3 }), () => g.hands !== 'gripped'); assert.equal(g.hands, 'turns'); assert.equal(own(l, 'torn'), 0); assert.ok(!g.hunts.has(a.id)); assert.ok(g.up >= 5); }
});
test('it comes down on whoever stands under it, on the father as well, but on him not with all its weight', () => {
  const { w, g, h, bare } = turning(); g.up = g.best = 7; const a = send(w, g, YARD.gate - 20, false, 6), b = send(w, g, YARD.gate - 20, false, 60); a.daze = b.daze = 400; h.x = YARD.gate + 20; h.z = 6; const had = h.hp, much = b.hp; bare.does('torn'); run(w, 60, () => ({}), () => g.crash < 3); assert.ok(a.hp <= 0); assert.equal(b.hp, much, 'who stands out in the street has nothing to fear'); assert.ok(h.hp < had && h.hp > had - 25, String(h.hp)); assert.ok(h.z > ARCH.deep, 'and nobody is left standing in the bars');
});
test('the boy sees who stands under the points: he whistles, and then he lets go, but never while the father stands there', () => {
  const one = turning(); one.g.up = one.g.best = 8; one.bare.cool = 0; const a = send(one.w, one.g, YARD.gate, false, 6); a.daze = 400; one.h.x = YARD.gate - 10; one.h.z = 8; run(one.w, 90, () => { a.x = YARD.gate; a.z = 6; one.h.x = YARD.gate - 10; one.h.z = 8; one.h.hp = 100; return {}; }); assert.notEqual(one.g.hands, 'lets'); assert.ok(one.g.up >= 7.9);
  one.h.x = YARD.cam + 60; one.h.z = 60; let warned = 0; const l = run(one.w, 200, () => { a.x = YARD.gate; a.z = 6; if (one.g.hands === 'lets') warned++; return {}; }, () => one.g.crash < 3); assert.equal(own(l, 'lets'), 1); assert.ok(warned >= 38, String(warned)); assert.ok(a.hp <= 0); assert.ok(one.g.best >= 7, 'that costs him next to nothing');
});
test('the second time something sits across in the chain, too high for the boy: four blows, one row of his', () => {
  const { w, g, h } = turning(1); g.up = g.best = JAM.at - .1; const l = run(w, 300, () => ({}), () => g.jam === 'stuck'); assert.equal(own(l, 'jam'), 1); run(w, 200); assert.ok(g.up < JAM.at + .3, 'nothing goes up any more'); assert.equal(w.lad!.a.move, 'point'); assert.ok(w.locked);
  h.x = JAM.x - 34; h.z = 8; h.face = 1; const t = run(w, 600, i => ({ attack: i % 16 < 5 }), () => g.jam === 'out'); assert.equal(g.jam, 'out'); assert.equal(own(t, 'loose'), 1); assert.ok(cues(t, 'dclang').length >= JAM.blows); h.x = YARD.cam + 60; run(w, 200); assert.ok(g.up > JAM.at + .3);
});
test('when the gutter runs over one hears it and sees it long before it is down', () => {
  const { w, g, h, bare } = turning(2); bare.runs = 2; h.hp = h.max; let first = 0, i = 0; const l = run(w, 200, () => { i++; if (!first && w.beats.length === 0 && w.slag.pools.length) first = i; return {}; }); assert.equal(own(l, 'spill'), 1); assert.ok(cues(l, 'cpour').length === 1); assert.ok(first > 45, String(first)); assert.ok(w.slag.pools.every(p => SPOUTS.some(s => Math.abs(p.x - s) < 4))); assert.equal(g.part, 'turns');
});
test('each of the three fights can be gone back to, a third higher each time, and he is there with him', () => {
  for (const part of [1, 2]) { const w = new World('gate', { seed: 3, wave: part }), g = w.stretch as Gate; assert.equal(g.up, NOTCH[part - 1]); assert.ok(g.wedge); assert.equal(w.hero.x, GATE.starts[part]); assert.ok(w.lad); run(w, 700, () => ({}), () => g.part === 'turns'); assert.equal(g.part, 'turns'); assert.equal(g.stage, part); assert.ok(g.up >= NOTCH[part - 1] - .01); assert.ok(w.locked); }
  assert.equal(COMES.length, GATE.starts.length); assert.equal(NOTCH.at(-1), TEETH);
});
test('only as long as somebody holds it: the wedge breaks, he hangs on the wheel, and the father goes in alone', () => {
  const { w, g, h, boy } = last(); run(w, 900, () => ({ x: h.x < YARD.gate - 40 ? 1 : 0 }), () => g.part === 'breaks'); assert.equal(g.part, 'breaks'); const l = run(w, 900, () => ({}), () => g.part === 'open'); assert.equal(own(l, 'crash'), 1, 'it has come down once more'); assert.ok(g.up > TEETH - .02); run(w, 1200); assert.equal(boy.move, 'hang'); assert.ok(g.up > TEETH - .02, 'he holds it as long as it takes');
  const had = h.hp; run(w, 900, () => ({ x: Math.abs(YARD.gate - h.x) < 6 ? 0 : Math.sign(YARD.gate - h.x), z: Math.abs(YARD.gate - h.x) < 12 ? -1 : 0 }), () => g.part === 'goes'); assert.equal(g.part, 'goes'); let looked = 0; const t = run(w, 900, () => { if (g.part === 'goes' && h.face > 0 && h.move === 'idle') looked++; return {}; }); assert.ok(looked > 60, 'he looks back at him'); assert.equal(own(t, 'crash'), 1); assert.ok(t.some(b => b.k === 'cleared')); assert.equal(h.hp, had); assert.equal(g.up, 0); assert.equal(boy.move, 'sit'); assert.ok(boy.x > YARD.gate - ARCH.half && boy.x < YARD.gate + ARCH.half);
});
test('a fair player gets through on every level, in less than three minutes', () => {
  const won = ([0, 1, 2] as const).map(hard => [1, 2, 3, 4, 5, 6].map(s => fight('gate', s, { hard, gifts: ['bell'] })).filter(r => { assert.notEqual(r.how, 'stuck'); assert.ok(r.sec < 180, String(r.sec)); return r.how === 'cleared'; }).length); assert.ok(won[0] >= 5 && won[1] >= 5 && won[2] >= 2, String(won));
});
test('everything one hears there exists, everything one sees there exists, and nothing is written', () => {
  const rules = readFileSync('src/papa/gate.ts', 'utf8'), look = readFileSync('src/papa/winch.ts', 'utf8'), art = JSON.parse(readFileSync('public/papa/art/gate.json', 'utf8')) as Record<string, number[]>; for (const m of rules.matchAll(/\bcue\((?:\w+ \? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of [m[1], m[2]]) if (n) assert.ok(list.takes[n] !== undefined, n); assert.ok(!rules.includes('Math.random') && !/fillText|strokeText/.test(look));
  for (const n of Object.keys(GATE.beds)) assert.ok(list.loops[n] !== undefined, n); for (const [n] of GATE.far) assert.ok(list.takes[n] !== undefined, n); for (let i = 0; i < 6; i++) assert.ok(art['wheel' + i]); for (const n of ['frame', 'bars', 'chain', 'lain', 'stand', 'roll', 'wedge', 'wedge1', 'wedge2', 'bolt', 'bolt1']) assert.ok(art[n], n); for (const f of ['gate-far', 'gate-floor', 'gate']) assert.ok(existsSync(`public/papa/art/${f}.webp`), f);
});
