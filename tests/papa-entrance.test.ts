// How the great ones are met, what breaks in them, and how they end (scenes.ts), and how near one stands to it (lens.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { Forty, CREW } from '../src/papa/forty';
import { Flow } from '../src/papa/flow';
import { aside, BODY, corner, NEAR } from '../src/papa/lens';
import { MOVES, type Who } from '../src/papa/moves';
import * as scenes from '../src/papa/scenes';
import { INK, LASTS, Stark, tone } from '../src/papa/stark';
import type { Frame } from '../src/papa/view';
import { FORGE, HOLD, OUT, REST, World, type Actor, type Beat, type Script } from '../src/papa/world';

const cut = { dmg: 10, from: 0, to: 60, depth: 20, push: 1, stop: 1 };
/** Where each of them stands. */
const WITH = {
  mender: () => new World('wreck', { seed: 1, wave: HOLD.length }), giant: () => new World('church', { seed: 1 }), morrow: () => new World('wheel', { seed: 1 }), sevrin: () => new World('crucible', { seed: 1 }),
  yoke: () => new World('cells', { seed: 1, out: true, wave: OUT.length }), stoker: () => new World('foundry', { seed: 1, wave: FORGE.length }), veyra: () => new World('pier', { seed: 1 }),
} as const;
const { fortySailed, churchIntro, morrowIntro, sevrinIntro, veyraIntro, foundMine, hisChain, tooCold, hearsTheSea, everyChain } = scenes;
const ENTRANCES: readonly (readonly [keyof typeof WITH, string, () => Script])[] = [['mender', 'fortySailed', fortySailed], ['giant', 'churchIntro', churchIntro], ['morrow', 'morrowIntro', morrowIntro], ['sevrin', 'sevrinIntro', sevrinIntro], ['yoke', 'hisChain', () => hisChain()], ['stoker', 'tooCold', () => tooCold()], ['veyra', 'veyraIntro', veyraIntro]];
const HALVES: typeof ENTRANCES = [['giant', 'hearsTheSea', hearsTheSea], ['morrow', 'everyChain', everyChain], ['veyra', 'foundMine', foundMine]];
/** Plays one of them to its end. `each`: before every tick. */
function plays(w: World, script: Script, each: (w: World, i: number) => void = () => {}) { for (let i = 0; i < 30; i++) { if (w.boss) w.boss.wait = 99; w.step(REST); } w.beats = []; w.play(script); const out: (Beat & { at: number })[] = []; let i = 0; for (; i < 1200 && w.scene; i++) { each(w, i); w.step(REST); out.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; } assert.ok(!w.scene, 'it ends'); return { out, ticks: i }; }

test('so near that a dot is as large as in the pictures: twice, never beyond the edge, and always whole dots', () => {
  const of = { x: 500, z: 40, y: 0 }; assert.deepEqual(NEAR, { w: 320, h: 180 }); assert.deepEqual(corner({ of, up: 40, on: 0, t: 0 }, 200, 262), [140, 172]);
  assert.deepEqual(corner({ of: { x: 210, z: 0, y: 200 }, up: 90, on: -60, t: 0 }, 200, 262), [0, 0]); assert.deepEqual(corner({ of: { x: 900, z: 70, y: 0 }, up: 0, on: 0, t: 0 }, 200, 262), [320, 180]);
  const l = { of, up: 60, on: -10, to: [100, 30, 50] as const, t: 0 }; let was = corner(l, 200, 262); const first = was; for (; l.t < 60; l.t++) { const c = corner(l, 200, 262); for (const k of [0, 1] as const) { assert.ok(Number.isInteger(c[k])); assert.ok(Math.abs(c[k] - was[k]) <= 2, 'it glides'); } was = c; } assert.deepEqual([was[0] - first[0], was[1] - first[1]], [40, -40]);
});
test('nobody stands half in a close picture: he is all in it, or not in it at all', () => {
  const half = (x: number, left: number) => Math.min(Math.abs(x - left), Math.abs(left + NEAR.w - x)) < BODY; for (let x = 0; x <= 640; x += 3) for (const left of [0, 90, 160, 320]) { const by = aside(x, left, 0, 320); if (!half(x, left)) assert.equal(by, 0); else { assert.ok(!half(x, left + by) && left + by >= 0 && left + by <= 320 && Math.abs(by) <= BODY * 2, `${x} ${left} ${by}`); } }
  const at: readonly (readonly [string, () => World, () => Script])[] = [['mender', WITH.mender, () => scenes.theFortieth()], ['giant', WITH.giant, hearsTheSea], ['giant', WITH.giant, () => scenes.bellFalls()], ['morrow', WITH.morrow, everyChain], ['morrow', WITH.morrow, () => scenes.heldOut()], ['stoker', WITH.stoker, () => scenes.fireGoesOut(false)], ['collector', () => new World('shells', { seed: 1, wave: 2 }), () => scenes.hisOwn()]];
  for (const [who, make, script] of at) for (let d = -210; d <= 210; d += 42) {
    const w = make(); for (let i = 0; i < 30; i++) { if (w.boss) w.boss.wait = 99; w.step(REST); } const b = w.boss ?? w.actors.find(a => a !== w.hero)!, h = w.hero; h.hp = h.max; if (b.x + d < 60 || b.x + d > w.wide - 60 || !d) continue; h.x = b.x + d; h.face = d > 0 ? -1 : 1; w.set(h, 'idle'); w.cam = w.camGoal(); w.beats = []; w.play(script());
    let was = h.x, cut = 0, near = 0; for (let i = 0; i < 900 && w.scene; i++) { w.step(REST); w.beats = []; if (w.lens && w.lens.of !== h && Math.abs(h.x - was) < .3) { near++; if (Math.min(Math.abs(h.x - w.cam - corner(w.lens, w.cam, 262)[0]), Math.abs(corner(w.lens, w.cam, 262)[0] + NEAR.w - h.x + w.cam)) < BODY - 6) cut++; } was = h.x; } assert.equal(cut, 0, `${who} from ${d}: ${cut} of ${near}`);
  }
});
test('whoever is met first is seen from near, and before he may strike the whole street is seen again', () => {
  for (const [who, name, script] of [...ENTRANCES, ...HALVES]) {
    const w = WITH[who](); let near = 0, last = 0; const { ticks } = plays(w, script(), (q, i) => { if (q.lens) { near++; last = i; assert.ok(Math.abs(q.lens.of.x + q.lens.on - q.cam - 320) < 330, `${name}: whoever is looked at is there`); } });
    assert.ok(near > 40, `${name} ${near}`); assert.equal(w.lens, null, name); if (w.over) continue; assert.ok(ticks - last >= 8, `${name}: ${ticks - last} ticks to find oneself again`); // or a picture of the story follows
    const cam = w.cam; w.step(REST); assert.ok(Math.abs(w.cam - cam) < 9, name + ': the street doesn\'t jump afterwards');
  }
});
test('whoever skips an entrance stands in the same fight', () => {
  const state = (w: World) => { const b = w.boss!; return [b.who, b.move, b.face, b.poise, w.hero.move, w.hero.face, w.mood, w.phase, w.locked, w.quiet, !!w.lens, w.lead, w.furnace.heat]; };
  for (const [who, name, script] of [...ENTRANCES, ...HALVES]) { const seen = WITH[who](), not = WITH[who](); plays(seen, script()); for (let i = 0; i < 30; i++) { not.boss!.wait = 99; not.step(REST); } not.play(script()); not.step(REST); not.beats = []; not.skip(); assert.equal(not.beats.filter(b => b.k === 'voice').length, 0, name); not.step(REST); assert.deepEqual(state(not), state(seen), name); assert.ok(Math.abs(not.boss!.wait - seen.boss!.wait) < 3, name); }
});
test('none of them speaks of the girl, and most of them don\'t speak at all', () => {
  const says = (n: string, s: Script) => plays(WITH[ENTRANCES.concat(HALVES).find(e => e[1] === n)![0]](), s).out.filter(b => b.k === 'voice').map(b => (b as { name: string }).name);
  for (const [who, name, script] of [...ENTRANCES, ...HALVES]) { const his = says(name, script()).filter(v => !v.startsWith('papa_')); assert.ok(his.length <= (who === 'sevrin' ? 3 : 1), `${name}: ${his}`); assert.ok(!his.some(v => /girl|daughter|please|turn|sorry/.test(v)), `${name}: ${his}`); }
  for (const n of ['churchIntro', 'hearsTheSea', 'hisChain', 'tooCold', 'everyChain']) assert.deepEqual(says(n, ENTRANCES.concat(HALVES).find(e => e[1] === n)![2]()), [], n);
});
test('thirty-nine lights go up out of the torn net, one behind the other, and the last one waits before it follows', () => {
  const w = WITH.mender(); const { out } = plays(w, scenes.theFortieth()), lit = out.filter((b): b is Extract<Beat, { k: 'leaves' }> & { at: number } => b.k === 'leaves'); assert.equal(CREW, 40); assert.deepEqual(lit.map(b => b.n), Array.from({ length: CREW }, (_, i) => i + 1)); assert.ok(lit[39].at - lit[38].at > 40, `${lit[38].at} ${lit[39].at}`);
  const f = new Forty(), lives = (n: number) => { f.fresh(); f.leaves(100, 300, n); let i = 0; const all = f as unknown as { lit: unknown[] }; for (; i < 2000 && all.lit.length; i++) f.tick(); return i; }; assert.ok(lives(40) > lives(3) * 1.3, 'it takes its time'); assert.ok(lives(40) < 900, 'and gets there');
});
test('the gate comes down behind him: whoever has gone in to the one with the chains doesn\'t go back out', () => {
  const w = WITH.morrow(), shut = () => w.yard!.get('shut')!; assert.ok(shut()); let open = 0; plays(w, morrowIntro(), () => { open = Math.max(open, shut().part); }); assert.ok(open > .5, 'it stood open'); assert.equal(shut().part, 0); assert.ok(shut().x < w.hero.x, 'behind him');
});
test('the old smith knows the blade by its sound: he strikes three times, and from the second stroke on it answers him', () => {
  const { out } = plays(WITH.sevrin(), sevrinIntro()), hums = out.filter((b): b is Extract<Beat, { k: 'hums' }> & { at: number } => b.k === 'hums'); assert.equal(out.filter(b => b.k === 'cue' && b.name === 'vcount').length, 3); assert.equal(hums.length, 2); assert.ok(hums[1].n > hums[0].n, 'louder and louder'); for (const h of hums) assert.ok(out.some(b => b.k === 'cue' && Math.abs(b.at - h.at) < 12), 'and it is heard');
});
test('for a moment lightning leaves only two colours of a place, then three, then four, and the ground takes less light than the sky', () => {
  const many = (of: number, ground: boolean) => new Set(Array.from({ length: 256 }, (_, v) => tone(v, v, v, of, ground))).size; for (const ground of [false, true]) assert.deepEqual([0, 1, 2].map(k => many(k, ground)), [2, 3, 4]); assert.equal('#' + tone(0, 0, 0, 0).toString(16).padStart(6, '0'), INK); assert.ok(tone(24, 24, 24, 0, true) > tone(24, 24, 24, 0));
  for (let k = 0; k < 3; k++) for (let v = 1; v < 256; v++) assert.ok((tone(v, v, v, k) >> 8 & 255) >= (tone(v - 1, v - 1, v - 1, k) >> 8 & 255), 'never darker where it was lighter');
  const s = new Stark(); assert.equal(s.now, -1); s.strikes(); const row: number[] = []; while (s.now >= 0) { row.push(s.now); s.tick(); } assert.deepEqual([0, 1, 2].map(k => row.filter(v => v === k).length), [...LASTS]);
  const { out } = plays(WITH.veyra(), veyraIntro()); assert.equal(out.filter(b => b.k === 'stark').length, 1, 'once, when her wings open');
});
test('whoever kneels is never shown standing between two drawings of kneeling', () => {
  const all = new Proxy({} as Record<string, Frame>, { has: (_, n) => typeof n === 'string' && n.includes('>') }), bow = (who: Who, moves: readonly string[]) => { const f = new Flow(() => all), up = new Set([MOVES[who].idle.steps[0].pic, MOVES[who].walk?.steps[0].pic]), seen: string[] = []; for (const move of moves) { const steps = MOVES[who][move].steps; for (let step = 0; step < steps.length; step++) for (let t = 0; t < Math.min(24, steps[step].ticks); t++) { seen.push(f.pic({ who, move, step, t } as Actor, MOVES[who][move])); f.tick(); } } return seen.filter(p => [...up].some(u => u && (p === u || p.startsWith(u + '>') || p.includes('>' + u + '.')))); };
  assert.deepEqual(bow('morrow', ['kneel', 'sinks', 'give', 'holds', 'sinks']).slice(4), [], 'the jailer');
});
test('whoever has fallen lies there: his last drawing stays, however long one looks', () => {
  for (const who of ['yoke', 'stoker', 'veyra', 'sevrin'] as const) { const w = WITH[who](), b = w.boss!; for (let i = 0; i < 30; i++) { b.wait = 99; w.step(REST); } b.hp = 0; b.y = 0; w.set(b, 'dying'); w.scene = null; const last = MOVES[who].dying.steps.length - 1; let there = 0; for (let i = 0; i < 1500; i++) { w.step(REST); w.scene = null; w.beats = []; if (b.move !== 'dying') break; if (there) assert.ok(b.step === last && b.t >= there - 1, `${who} ${b.step} ${b.t}`); if (b.step === last) there = Math.max(there, b.t); } }
});
test('the one who carries his brother is found on his knees before him, and two heads get up', () => {
  const w = WITH.yoke(), moves: string[] = []; const { out } = plays(w, hisChain(), q => { if (moves.at(-1) !== q.yoke!.move) moves.push(q.yoke!.move); }); assert.ok(!out.some(b => b.k === 'cue' && /roar|growl/.test(b.name)), 'nobody roars'); assert.ok(moves.length >= 4, moves.join()); assert.ok(out.some(b => b.k === 'cue' && /chain/.test(b.name) && b.at > 100 && b.at < 200), 'he hears the chain on the other\'s leg');
});
test('the one who is never warm opens his door, and the fight begins in its pull', () => {
  const w = WITH.stoker(); for (let i = 0; i < 30; i++) { w.stoker!.wait = 99; w.step(REST); } w.play(tooCold()); while (w.scene) w.step(REST); assert.equal(w.stoker!.move, 'suck'); const x = w.hero.x; for (let i = 0; i < 40; i++) w.step(REST); assert.ok((w.hero.x - x) * (w.stoker!.x - x) > 0, 'it draws him in'); assert.ok(w.furnace.heat >= 2, 'and there is something left in him');
  const again = WITH.stoker(); for (let i = 0; i < 300 && again.stoker!.move !== 'suck'; i++) again.step(REST); assert.equal(again.stoker!.move, 'suck', 'as it does for whoever comes back');
});
