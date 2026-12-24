// The way back up (rise.ts): lights on threads, each a note of his half, and a hand that feels every one he cuts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ARMS, CLAW, EMBER, LIGHTS, LOOSE, REACH, RISE, SLAG, type Rise } from '../src/papa/rise';
import { mend, POINTS, reached } from '../src/papa/save';
import { hers, note } from '../src/papa/tune';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n) as (Beat & { k: 'cue' })[];
const water = (opts: ConstructorParameters<typeof World>[1] = {}): { w: World; r: Rise; h: Actor } => { const w = new World('rise', { seed: 5, gifts: ['bell'], ...opts }); return { w, r: w.rise!, h: w.hero }; };
/** He floats at this height, and nothing is after him. */
const at = (high: number, x = 320, hard: 0 | 1 | 2 = 1) => { const q = water({ wave: RISE.from.filter(f => f <= high).length - 1, hard }), calm = Math.max(0, Math.min(RISE.up, high - RISE.eye)); q.r.up = calm; q.h.x = x; q.h.y = high - calm; if (q.r.floor) { q.r.floor = 0; q.w.set(q.h, 'idle'); } return q; };
/** Every ninth tick he pushes. */
const push = (i: number) => ({ attack: i % 9 === 0 });
/** Under the hole, with all of them around him or only some, and the hand has him. */
const last = (left = 0, hard: 0 | 1 | 2 = 1) => { const q = at(RISE.shuts + 20, 320, hard); q.r.lights.forEach(l => { l.s = l.iron ? 'gone' : 'near'; l.t = 90; }); q.r.lights = q.r.lights.filter(l => l.iron || l.n < LOOSE - left); run(q.w, 260, () => ({}), () => q.r.shut > 90); return q; };

test('after that night he comes up himself, and then he stands before the smith again', () => {
  const i = POINTS.indexOf('rise'); assert.equal(POINTS[i - 1], 'night'); assert.equal(POINTS[i + 1], 'risen'); const s = mend({}); reached(s, 'rise', 2); assert.equal(s.at, 'rise'); assert.equal(s.wave, 2); assert.equal(mend(JSON.parse(JSON.stringify(s))).at, 'rise');
});
test('four hands hold him where he lies, and as long as he does nothing, nothing happens to him', () => {
  const { w, r, h } = water(), l = run(w, 900); assert.equal(h.move, 'held'); assert.equal(r.floor, 4); assert.equal(h.hp, h.max); assert.equal(cues(l, 'clawrise').length, 0); run(w, 60, push); assert.equal(r.floor, 0); assert.notEqual(h.move, 'held'); assert.ok(r.high(h) > 40);
});
test('the arrows carry him in every direction, and let go he sinks a little', () => {
  const go = (p: Partial<Pad>) => { const { w, r, h } = at(400), from = r.high(h); run(w, 50, () => p); return [Math.round(h.x - 320), Math.round(r.high(h) - from)]; };
  assert.ok(go({ x: 1 })[0] > 60); assert.ok(go({ x: -1 })[0] < -60); assert.ok(go({ z: -1 })[1] > 40); assert.ok(go({ z: 1 })[1] < -40); const [x, y] = go({}); assert.equal(x, 0); assert.ok(y < 0 && y > -30, String(y));
});
test('every light he cuts is the next note of his half, burns in his blade and does him good', () => {
  const { w, r, h } = water(), heard: number[] = []; let i = 0; run(w, 40, push); h.hp = 50; const had = w.rage; assert.equal(had, EMBER.first);
  for (const [x, high, iron] of LIGHTS) { if (iron) continue; const up = Math.min(RISE.up, high - RISE.eye); r.up = up; h.x = x - 30; h.y = high - 30 - up; h.face = 1; h.vx = h.vy = 0; r.claw.s = 'rests'; (r as unknown as { next: number }).next = 9e9; w.set(h, 'idle'); const l = run(w, 40, k => ({ attack: k === 2 })), n = cues(l, 'harp').map(b => b.pitch); assert.equal(n.length, 1, `light ${i}`); assert.equal(cues(l, 'thread').length, 1); heard.push(n[0]!); i++; }
  assert.deepEqual(heard, Array.from({ length: LOOSE }, (_, n) => note(n))); assert.equal(w.rage, Math.min(100, EMBER.first + EMBER.each * LOOSE)); assert.ok(h.hp > 70, String(h.hp)); assert.equal(r.own.length, LOOSE);
});
test('the hand feels it: one sees and hears it gather, on every level long enough to get out of its way', () => {
  for (const hard of [0, 1, 2] as const) { const { w, r, h } = at(900, 262, hard); h.x = 232; h.y -= 60; h.face = 1; run(w, 20, k => ({ attack: k === 1 })); assert.equal(r.own.length >= 4, true); const l = run(w, 200, () => ({}), () => r.claw.s === 'gathers'); assert.equal(cues(l, 'clawrise').length, 1); let t = 0; run(w, 200, i => ({ x: 1, guard: hard === 2 && i === 44 }), () => { t++; return r.claw.s === 'open'; }); assert.ok(t >= CLAW.gathers[hard] + CLAW.shoots - 1 && t > 60, String(t)); const hp = h.hp; run(w, 60, () => ({ x: 1 })); assert.equal(h.hp, hp); assert.equal(r.caught, 0); assert.ok(r.missed > 0); }
});
test('whoever stays is taken back down, and only pushing helps', () => {
  const { w, r, h } = at(640); (r as unknown as { next: number }).next = 2; run(w, 200, () => ({}), () => h.move === 'held'); assert.equal(h.move, 'held'); assert.equal(r.caught, 1); assert.equal(h.hp, h.max - CLAW.dmg[1]); const high = r.high(h); run(w, 90); assert.ok(r.high(h) < high - 40); assert.equal(h.move, 'held'); assert.ok(h.hp > 60);
  run(w, 80, push, () => h.move !== 'held'); assert.notEqual(h.move, 'held'); assert.equal(r.claw.s === 'holds' || r.claw.s === 'struck', true); const hp = h.hp; run(w, 40); assert.equal(h.hp, hp, 'it does not get him twice at once');
});
test('further up the dark stands on both sides too: from there it comes across, at his height, and it never reaches the other side', () => {
  const next = (r: Rise, n: number) => { (r as unknown as { next: number }).next = n; }, low = at(500, 150); for (let i = 0; i < 4; i++) { next(low.r, 2); run(low.w, 40, () => ({ z: low.r.high(low.h) < 500 ? -1 : 0 }), () => low.r.claw.s === 'gathers'); assert.equal(low.r.claw.way, 0); low.r.claw.s = 'rests'; low.h.hp = 100; }
  for (const x of [150, 490]) for (const hard of [0, 1, 2] as const) {
    const stay = at(1000, x, hard); next(stay.r, 2); run(stay.w, 200, () => ({}), () => stay.r.claw.s === 'open'); assert.equal(stay.r.claw.way, x < 320 ? 1 : -1); assert.ok(x < 320 ? stay.r.claw.x <= CLAW.side.far : stay.r.claw.x >= 640 - CLAW.side.far); run(stay.w, 20); assert.equal(stay.h.move, 'held'); run(stay.w, 120, push, () => stay.h.move !== 'held'); assert.notEqual(stay.h.move, 'held');
    const goes = at(1000, x, hard); next(goes.r, 2); let t = 0; run(goes.w, 200, i => ({ z: -1, guard: i === 46 }), () => { t++; return goes.r.claw.s === 'open'; }); assert.ok(t > 60, String(t)); run(goes.w, 30, () => ({ z: -1 })); assert.equal(goes.h.hp, goes.h.max, `${x} ${hard}`); assert.equal(goes.r.caught, 0); run(goes.w, 200, () => ({ z: -.3 }), () => goes.r.claw.s === 'rests'); assert.equal(goes.r.claw.s, 'rests');
  }
});
test('held long enough he dies of it, and comes back at the height he had reached', () => {
  const { w, r, h } = at(1000); h.hp = 16; (r as unknown as { next: number }).next = 2; const l = run(w, 1200); assert.ok(l.some(b => b.k === 'lost')); assert.equal(w.wave, 1); const again = water({ wave: 1 }); assert.equal(again.r.high(again.h), RISE.from[1]); assert.equal(again.r.own.length, LIGHTS.filter(q => q[1] < RISE.from[1] && !q[2]).length); assert.equal(again.h.hp, again.h.max); assert.notEqual(again.h.move, 'held');
});
test('while it shoots up it can be struck, and then it lets go of him', () => {
  const { w, r, h } = at(1000); (r as unknown as { next: number }).next = 2; run(w, 200, () => ({}), () => r.claw.s === 'shoots' && r.claw.t > 6); const l = run(w, 30, i => ({ attack: i === 0 })); assert.equal(r.struck, 1); assert.equal(cues(l, 'clawcry').length, 1); assert.equal(h.hp, h.max); run(w, 80); assert.equal(r.caught, 0);
});
test('hands reach out of the ruins for whoever keeps too near, a cut or a few pushes and they are gone', () => {
  const [side, high] = ARMS[2], spot = (hard: 0 | 1 | 2) => at(high, side < 0 ? 70 : 570, hard); for (const hard of [0, 1, 2] as const) { const { w, r, h } = spot(hard); let t = 0; const l = run(w, 300, () => ({ z: -.32 }), () => { t++; return h.move === 'held'; }); assert.equal(h.move, 'held', `level ${hard}`); assert.ok(t > 30, `${hard}: ${t}`); assert.ok(cues(l, 'ghands').length > 0); assert.equal(h.hp, h.max); run(w, 80, push, () => h.move !== 'held'); assert.notEqual(h.move, 'held'); run(w, 90, () => ({ z: -.32 })); assert.equal(r.arms.find(a => a.high === high || a.s === 'burnt')!.s, 'burnt'); }
  assert.equal(REACH.pushes.length, 3);
});
test('his own hangs on iron: it plays her half, no blade gets through, and it goes back down', () => {
  const iron = LIGHTS.findIndex(l => l[2]), [x, high] = LIGHTS[iron], { w, r, h } = at(high - 40, x - 32); h.face = 1; let l = run(w, 420, i => ({ attack: i > 200 && i % 40 === 0, z: r.high(h) < high - 40 ? -.6 : 0 }), () => r.bereft >= 0); assert.ok(cues(l, 'harp').some(b => hers(4).some(n => n.pitch === b.pitch))); assert.ok(cues(l, 'block').length > 0); assert.ok(r.bereft >= 0); assert.equal(r.own.some(q => q.iron), false); l = run(w, 200); assert.equal(cues(l, 'harp').length, 0);
  const by = at(high - 150, 470); (by.r as unknown as { next: number }).next = 9e9; run(by.w, 900, () => ({ z: -1 }), () => by.r.bereft >= 0); assert.ok(by.r.bereft >= 0, 'also when he only swims past');
});
test('iron drips only near the smith, glows before it falls and can be cut out of the way', () => {
  const low = at(1000); low.r.bereft = 999; run(low.w, 400); assert.equal(low.r.drops.length, 0); const { w, r, h } = at(1500); r.bereft = 999; r.claw.s = 'rests'; (r as unknown as { next: number }).next = 9e9; run(w, 300, () => ({ z: r.high(h) < 1500 ? -1 : 0 }), () => r.drops.length > 0); const d = r.drops[0]; assert.ok(d); d.x = h.x; run(w, SLAG.glows - 1, () => ({ z: r.high(h) < 1500 ? -1 : 0 })); assert.ok(d.high > r.up + 280, 'it still hangs up there'); d.x = h.x; d.high = r.high(h) + 58; d.t = 99; h.vx = 0; const hp = h.hp; run(w, 1, () => ({ attack: true })); run(w, 14); assert.ok(d.spent > 0); assert.equal(h.hp, hp);
});
test('under the hole the hand closes for the last time, and from that one nobody gets away', () => {
  const { w, r, h } = at(RISE.shuts - 60); (r as unknown as { next: number }).next = 9e9; r.bereft = 10; const l = run(w, 400, i => ({ z: -1, x: i % 80 < 40 ? 1 : -1, guard: i % 30 === 0 }), () => r.shut > 100); assert.ok(r.shut > 100); assert.equal(h.move, 'held'); assert.equal(cues(l, 'clawshut').length, 1); assert.equal(h.hp, h.max); assert.equal(r.pushing, false); run(w, 60, push); assert.equal(r.force, 0, 'first it says what it has to say');
});
test('it says it once, then every push lights one of his, note by note, and those left behind are missing', () => {
  for (const left of [0, 3]) { const { w, r, h } = last(left), l = run(w, 900, push, () => r.out >= 0); assert.equal(l.filter(b => b.k === 'voice' && b.name === 'demon_letgo').length, 1); assert.equal(r.force, LOOSE - left + left * 2); const n = cues(l, 'harp').map(b => b.pitch); assert.deepEqual(n, r.own.map(q => note(q.n))); assert.equal(n.length, LOOSE - left); assert.equal(w.rage, 100); const more = run(w, 400); assert.ok(more.some(b => b.k === 'cleared')); assert.ok(h.hp > 0); }
});
test('from the ground and from both later points the test player gets through on every level, and the same way every time', () => {
  for (const hard of [0, 1, 2] as const) for (const wave of [0, 1, 2]) { const all = [1, 2, 3, 4, 5, 6].map(s => fight('rise', s, { hard, wave, gifts: ['bell'] })); assert.ok(all.filter(q => q.how === 'cleared').length >= [6, 5, 2][hard], `${hard} ${wave}: ${all.map(q => q.how)}`); assert.ok(all.every(q => q.how !== 'stuck')); }
  const play = () => { const { w, h } = water({ seed: 9 }), bot = player(9); for (let i = 0; i < 2400 && !w.over; i++) w.step(bot(w)); return [h.x, h.y, h.hp, w.rise!.up].map(v => v.toFixed(4)).join(); }; assert.equal(play(), play());
});
test('everything that happens there is heard, and its pictures are there', () => {
  const src = readFileSync('src/papa/rise.ts', 'utf8'), names = [...src.matchAll(/w\.cue\('([a-z]+)'/g)].map(m => m[1]); assert.ok(names.length > 15); for (const n of new Set(names)) assert.ok(n in list.takes, n); assert.ok('voice_demon_letgo' in list.takes); for (const f of ['rise-far', 'claw-sea', 'diver', 'hands']) assert.ok(existsSync(`public/papa/art/${f}.webp`), f); assert.doesNotMatch(readFileSync('src/papa/rise.ts', 'utf8'), /Math\.random/);
});
