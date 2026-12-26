// Under the shaft (vein.ts, hush.ts): nothing can be seen but what makes a sound, and whoever makes a sound is heard. The great hammer drowns everything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CORE } from '../src/papa/foundry';
import { mend, POINTS, reached } from '../src/papa/save';
import { STRETCHES } from '../src/papa/stretches';
import { CRY, DOOR, END, FORGE, PITS, VEIN, type Vein } from '../src/papa/vein';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';
import { way } from './ways/vein';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const under = (opts: ConstructorParameters<typeof World>[1] = {}): { w: World; s: Vein; h: Actor } => { const w = new World('vein', { seed: 5, gifts: ['bell'], ...opts }); return { w, s: w.stretch as Vein, h: w.hero }; };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** Nobody strikes far away, so it stays dark. */
const still = (s: Vein) => { s.rings = []; (s as unknown as { next: number }).next = 1e9; };
/** Somebody who sleeps, and nobody else. */
const alone = (x: number, who: string, hero: number, z = 40) => { const q = under(), a = q.w.actors.find(o => o.who === who && s0(q.s, o) === 'sleeps')!; for (const o of q.w.actors) if (o !== a && o !== q.h) o.gone = true; still(q.s); run(q.w, 130); a.x = x; a.z = z; q.h.x = hero; q.h.z = z; return { ...q, a }; };
const s0 = (s: Vein, a: Actor) => s.minds.get(a.id)?.s;

test('the lift ends above it, and behind it stands the smith', () => { const i = POINTS.indexOf('vein'); assert.equal(POINTS[i - 1], 'lift'); assert.equal(POINTS[i + 1], 'crucible'); });
test('the hammer comes from where he has to go, always after the same time, and dies away', () => {
  const { w, s, h } = under({ wave: 1 }), at: number[] = []; let was = 0; run(w, 900, i => { const n = s.loud(h.x); if (n > .9 && was <= .08) at.push(i); was = n; return {}; }); assert.ok(at.length >= 5); for (let i = 1; i < at.length; i++) assert.equal(at[i] - at[i - 1], FORGE.beat);
  still(s); s.rings.push({ k: 'forge', x: FORGE.x, z: 0, t: 0, far: 1e9, mute: true, n: 1 }); run(w, 90); assert.ok(s.loud(2000) > 0); assert.equal(s.loud(1000), 0); run(w, 74); assert.equal(s.loud(2000), 0); assert.ok(s.loud(1000) > .5);
});
test('it is dark first, and the first blow comes before three seconds are over', () => { const { w, s, h } = under({ intro: true }); let at = 0; run(w, 240, i => { if (!at && s.loud(h.x) > .5) at = i; return {}; }); assert.ok(at > 100 && at < 200, String(at)); });
test('whoever sleeps stirs at the first sound, wakes at the second, and settles if there is none', () => {
  const { w, s, a } = alone(760, 'husk', 690); run(w, 14, () => ({ x: 1 })); run(w, 14); assert.equal(s0(s, a), 'stirs'); run(w, 240); assert.equal(s0(s, a), 'sleeps');
  const b = alone(780, 'husk', 640); run(b.w, 70, () => ({ x: 1 }), () => s0(b.s, b.a) === 'hunts'); assert.equal(s0(b.s, b.a), 'hunts'); assert.ok(b.s.heard === 1);
});
test('while the hammer rings nobody hears him run', () => {
  const { w, s, h, a } = alone(860, 'husk', 630); s.rings.push({ k: 'forge', x: FORGE.x, z: 0, t: Math.ceil((FORGE.x - 860) / 13), far: 1e9, mute: true, n: 1 }); run(w, 20); const from = h.x; run(w, 34, () => ({ x: 1 })); assert.ok(h.x - from > 70); assert.equal(s0(s, a), 'sleeps');
});
test('they go where it came from, not where he is', () => {
  const { w, s, h, a } = alone(600, 'husk', 120, 20); s.minds.set(a.id, { ...s.minds.get(a.id)!, s: 'hunts', at: { x: 760, z: 20 }, t: 0 }); a.move = ''; w.set(a, 'walk'); a.wait = 0; run(w, 60); assert.ok(a.x > 640, String(a.x)); assert.equal(h.hp, 100); run(w, 140); assert.ok(a.x > 690 && Math.abs(a.x - h.x) > 500);
});
test('while it rings they stand, and in the dark they go on', () => {
  const { w, s, a } = alone(600, 'husk', 120, 20), m = s.minds.get(a.id)!; m.s = 'hunts'; m.at = { x: 1000, z: 20 }; m.t = 0; a.move = ''; w.set(a, 'walk'); s.rings.push({ k: 'forge', x: FORGE.x, z: 0, t: Math.ceil((FORGE.x - 600) / 13), far: 1e9, mute: true, n: 1 }); run(w, 4); const x = a.x; run(w, 40); assert.ok(Math.abs(a.x - x) < 2); assert.equal(a.move, 'stand'); run(w, 70); assert.ok(a.x - x > 24, String(a.x - x));
});
test('one blow is enough for somebody who sleeps', () => {
  const { w, s, a } = alone(760, 'husk', 726); run(w, 40, i => ({ attack: i === 2 })); assert.ok(a.hp <= CORE, String(a.hp)); assert.equal(s.silent, 1); const b = alone(760, 'ladler', 726); run(b.w, 40, i => ({ attack: i === 2 })); assert.ok(b.a.hp <= 0);
});
test('a hole costs him a little, never his life, and he comes out where he stood', () => {
  const { w, s, h } = under({ wave: 1 }), p = PITS[0]; still(s); run(w, 60); for (const o of w.actors) if (o !== h) o.gone = true; h.x = p.x - p.half - 26; h.z = 50; h.hp = 5; let fell = false; const l = run(w, 200, () => { if (s.fall) fell = true; return fell ? {} : { x: 1 }; }); assert.ok(fell); assert.equal(h.hp, 1); assert.equal(h.y, 0); assert.ok(h.x < p.x - p.half); assert.ok(cues(l, 'rfall') === 1); assert.ok(!s.pit(h.x, h.z));
  for (const q of PITS) assert.ok(q.z0 >= 18 || q.z1 <= 54, 'there is a way past each of them');
});
test('the blind ones walk into holes', () => {
  const p = PITS[0], { w, s, a } = alone(p.x + 90, 'husk', 100, 50), m = s.minds.get(a.id)!; m.s = 'hunts'; m.at = { x: p.x - 120, z: 50 }; m.t = 0; a.move = ''; w.set(a, 'walk'); const l = run(w, 260); assert.ok(!w.actors.includes(a)); assert.ok(cues(l, 'uhurt') >= 1); assert.ok(!s.minds.has(a.id));
});
test('iron calls them, and the second blow on it brings down the roof', () => {
  const { w, s, h } = under({ wave: 2 }), i = s.irons.find(q => q.ore)!; run(w, 60); h.x = i.x - 34; h.z = i.z; const strike = () => run(w, 40, k => ({ attack: k === 1 })); const a = w.actors.find(o => o.who === 'husk')!; a.x = i.x + 30; a.z = i.z; s.minds.get(a.id)!.s = 'listens'; assert.equal(i.hits, 0); strike(); assert.equal(i.hits, 1); assert.ok(i.falls < 0);
  run(w, 40); h.x = i.x - 34; h.z = i.z; a.x = i.x + 40; a.z = i.z; a.hp = 70; strike(); assert.equal(i.hits, 2); h.x = i.x - 160; const l = run(w, 60); assert.ok(cues(l, 'rbreak') === 1); assert.ok(a.hp <= CORE); assert.equal(h.hp, 100);
});
test('what they strike by mistake does not go on calling them', () => {
  const { w, s, h } = under({ wave: 2 }), a = w.actors.find(o => o.who === 'husk')!, [plain, loose] = s.irons; loose.hits = 2; loose.falls = 400; h.x = 1300;
  for (const i of [plain, loose]) { const was = i.hits; a.x = i.x - 40; a.z = i.z; a.face = 1; a.hp = 70; a.move = ''; w.set(a, 'smash'); const l = run(w, 80); assert.ok(l.length); assert.equal(i.hits, was); assert.ok(!s.rings.some(r => r.k === 'iron')); }
});
test('each part can be begun again, and is kept', () => {
  VEIN.starts.forEach((x, part) => { const { w, h } = under({ wave: part }); assert.equal(h.x, x); assert.ok(!(w.stretch as Vein).pit(x, h.z, 6)); }); const { w, h } = under(); h.x = VEIN.starts[1] + 5; run(w, 4); assert.equal(w.wave, 1); h.x = VEIN.starts[2] + 5; run(w, 4); assert.equal(w.wave, 2);
  const save = mend({}); reached(save, 'vein', 2); assert.equal(mend(JSON.parse(JSON.stringify(save))).at, 'vein'); assert.equal(mend(JSON.parse(JSON.stringify(save))).wave, 2);
});
test('in the last fight the hammer comes more and more rarely', () => { const { w, s, h } = under({ wave: 3 }), at: number[] = []; w.locked = true; let n = 0; run(w, 1500, i => { h.hp = 100; w.locked = true; if (s.rings.filter(r => r.k === 'forge' && r.t < 2).length && i - n > 9) { at.push(i); n = i; } return {}; }); assert.ok(at.length > 4); assert.ok(at[4] - at[3] > at[1] - at[0] + 40, String(at)); });
test('after the last of them it is quiet, then a door opens, and he can go', () => {
  const { w, s, h } = under({ wave: 3 }); h.x = 2300; run(w, 30); for (const a of w.actors) if (a !== h) a.gone = true; w.locked = false; (w as unknown as { queue: unknown[] }).queue = []; s.won(); run(w, 40); const l = run(w, END.still - 50); assert.equal(cues(l, 'anvil'), 0); assert.ok(!w.yard!.get('in')); run(w, 40); assert.ok(s.loud(h.x) === 0); const m = run(w, 160); assert.ok(cues(m, 'anvil') >= 1); assert.ok(w.yard!.get('in')); assert.ok(w.cam + 640 > DOOR + 40);
  const e = run(w, 600, () => ({ x: 1 })); assert.ok(e.some(b => b.k === 'cleared')); assert.ok(Math.abs(h.x - DOOR) < 40 && h.z < 1, 'he goes in there');
});
test('everything it needs is there: pictures and recordings', () => {
  for (const n of ['vein-far', 'vein-floor', 'vein-lines', 'vein-ore', 'vein']) assert.ok(existsSync(`public/papa/art/${n}.webp`), n); assert.equal(STRETCHES.vein, VEIN); const src = readFileSync('src/papa/vein.ts', 'utf8'); for (const m of src.matchAll(/cue\('(\w+)'|k: 'cue', name: '(\w+)'/g)) assert.ok((m[1] ?? m[2]) in list.takes, m[1] ?? m[2]); assert.ok(!/Math\.random/.test(src));
});
test('it can be done, and it can be lost', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], won = (hard: 0 | 1 | 2) => seeds.map(n => fight('vein', n, { gifts: ['bell'], hard })).filter(r => r.how === 'cleared').length; const [calm, rough, wild] = [won(0), won(1), won(2)]; assert.ok(calm >= 7 && rough >= 5 && wild >= 3, `${calm} ${rough} ${wild}`);
});
test('whoever is heard is heard by all of them: one cries, and they come from both sides, more of them on every level', () => {
  const many = ([0, 1, 2] as const).map(hard => {
    const { w, s, h } = under({ hard }), a = w.actors.find(o => o.who === 'husk' && o.x > CRY.from && s0(s, o) === 'sleeps')!; for (const o of w.actors) if (o !== a && o !== h) o.gone = true; still(s); run(w, 130); a.x = 1500; a.z = 40; h.x = 1380; h.z = 40;
    const l = run(w, 200, i => ({ x: i % 30 < 15 ? 1 : -1 }), () => s.alarm > 0); assert.ok(s.alarm > 0, 'heard on ' + hard); assert.equal(cues(l, 'ycry'), 1); assert.ok(s.rings.some(r => r.k === 'cry')); const f = w.foes(); assert.ok(f.some(q => q.x < h.x) && f.some(q => q.x > h.x), 'from both sides'); const n = f.length - 1; assert.equal(n, CRY.more[hard]);
    run(w, 60); assert.ok(w.foes().length <= n + 1, 'and not twice'); return n;
  }); assert.ok(many[0] < many[1] && many[1] < many[2]);
});
test('the first one stands there alone, and nobody comes when he hears him', () => {
  const { w, s, h } = under({ hard: 2 }), n = w.foes().length; still(s); run(w, 130); const a = w.foes().sort((p, q) => p.x - q.x)[0]; assert.ok(a.x < CRY.from); h.x = a.x - 90; h.z = a.z; run(w, 220, i => ({ x: i % 30 < 15 ? 1 : -1 }), () => s0(s, a) === 'hunts'); assert.equal(s0(s, a), 'hunts'); run(w, 20); assert.equal(s.alarm, 0); assert.equal(w.foes().length, n);
});
test('one who hears it coming takes half of it and stands; while the hammer rings he takes all of it', () => {
  const go = (rings: boolean) => { const { w, s, h, a } = alone(1500, 'husk', 1466); w.actors.find(q => q === a)!.face = -1; const m = s.minds.get(a.id)!; m.s = 'hunts'; m.at = { x: h.x, z: h.z }; m.t = 0; w.set(a, 'stand'); a.hp = a.max = 400; s.alarm = 1; let moved = ''; for (let i = 0; i < 40 && a.hp === 400; i++) { if (rings) s.rings = [{ k: 'forge', x: FORGE.x, z: 0, t: (FORGE.x - a.x) / 13 + 2, far: 1e9, mute: true, n: 1 }]; run(w, 1, () => ({ attack: i === 0 })); } run(w, 1); moved = a.move; return { lost: 400 - a.hp, moved }; }, dark = go(false), loud = go(true);
  assert.ok(loud.lost > 0 && dark.lost > 0); assert.ok(Math.abs(dark.lost - loud.lost / 2) < 1.5, dark.lost + ' ' + loud.lost); assert.equal(dark.moved === 'hurt', false);
});
test('whoever goes with the hammer comes through more often than somebody who doesn\'t listen', () => {
  const wins = (deaf: boolean) => { way.deaf = deaf; try { return Array.from({ length: 36 }, (_, i) => i + 1).filter(q => /won|cleared/.test(fight('vein', q, { gifts: ['bell'], hard: 2 }).how)).length; } finally { way.deaf = false; } }, listens = wins(false), deaf = wins(true); assert.ok(listens >= 18, String(listens)); assert.ok(deaf * 2 <= listens, deaf + ' ' + listens); // a handful of fights can't tell them apart
});
