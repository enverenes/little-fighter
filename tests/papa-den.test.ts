// The three cells (src/papa/den.ts) and the boy from the last one (src/papa/lad.ts): behind his wall somebody small is crying.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEN } from '../src/papa/kin';
import { along, Lad, rests } from '../src/papa/lad';
import { MOVES } from '../src/papa/moves';
import { mend, POINTS, reached } from '../src/papa/save';
import { HEARD, REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
type Heard = Beat & { at: number };
/** Lets it run, and keeps what there was to be seen and heard. */
const run = (w: World, ticks: number, pad: (w: World, i: number) => Pad = () => REST, till: (w: World) => boolean = () => false): Heard[] => { const out: Heard[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step(pad(w, i)); out.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; } return out; };
const says = (h: Heard[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []);
/** As far as this part of it, by somebody who does what he is shown. */
const upTo = (part: string, seed = 3) => { const w = new World('den', { seed, intro: true }), play = player(seed); const heard = run(w, 9000, q => play(q), q => q.den!.part === part); assert.equal(w.den!.part, part); return { w, heard, play }; };

test('he comes back up through the hole in the floor of his own cell, and there is no way out of it', () => {
  const w = new World('den', { intro: true }), d = w.den!; assert.ok(w.quiet); assert.ok(d.low > 60); let low = d.low; run(w, 60, () => { assert.ok(d.low <= low); low = d.low; return REST; }); assert.ok(d.low < 8); run(w, 70); assert.equal(d.low + d.back, 0); assert.equal(w.scene, null); assert.equal(d.part, 'cries');
  run(w, 300, () => ({ ...REST, x: 1 })); assert.ok(w.hero.x < DEN.walls[0] - DEN.thick, 'the wall holds'); run(w, 300, () => ({ ...REST, x: -1 })); assert.ok(w.hero.x > 20 && w.hero.x < 40); assert.equal(w.foes().length, 0);
});
test('behind his wall a child is crying, and after the first blow nobody cries any more', () => {
  const w = new World('den', { seed: 3, intro: true }), d = w.den!, sobs = (h: Heard[]) => h.filter(b => b.k === 'cue' && b.name === 'sob') as (Heard & { k: 'cue' })[]; run(w, 120); const first = sobs(run(w, 700)); assert.ok(first.length >= 3); for (const b of first) assert.ok(b.x > DEN.walls[0] + DEN.thick, 'from the other side'); assert.equal(d.part, 'cries', 'as long as he waits'); assert.equal(says(first).length, 0);
  const play = player(3), h = run(w, 900, q => play(q), q => q.den!.blows[0] > 0); assert.equal(d.part, 'strike'); assert.ok(h.some(b => b.k === 'cue' && b.name === 'boygasp')); assert.equal(sobs(run(w, 500)).length, 0, 'whoever is in there has heard him');
});
test('it takes five blows, and behind it is a room that only slowly gets any light', () => {
  const { w, play } = upTo('strike'), d = w.den!; assert.ok(d.edge() < DEN.walls[0]); const h = run(w, 900, q => play(q), () => d.open[0]); assert.equal(d.blows[0], 5); assert.equal(h.filter(b => b.k === 'cue' && b.name === 'rcrack').length, 4, 'one has fallen already'); assert.ok(d.lit[1] < .1); run(w, 80); assert.equal(d.lit[1], 1); assert.equal(d.lit[2], 0); assert.ok(d.edge() > DEN.walls[0]);
});
test('it is a boy. He hides, and he comes when the blade sinks', () => {
  const { w, play } = upTo('boy', 4), a = w.lad!.a; assert.ok(!w.actors.includes(a)); assert.equal(a.x, DEN.bed); assert.equal(a.move, 'duck'); let sank = 0, came = 0, t = 0;
  const h = run(w, 1200, q => { t++; if (!sank && q.hero.move === 'lower') { sank = t; assert.ok(Math.abs(a.x - DEN.bed) < 2, 'until then he stays where he is'); } if (!came && a.x < DEN.bed - 90) came = t; return play(q); }, q => q.den!.part === 'out'); assert.ok(sank > 0 && came > sank); assert.deepEqual(says(h), ['papa_where'], 'only that');
  const cry = h.findIndex(b => b.k === 'cue' && b.name === 'farcry'); assert.ok(cry > h.findIndex(b => b.k === 'voice'), 'and that is the answer'); assert.equal(h.filter(b => b.k === 'cue' && b.name === 'farcry').length, 1); assert.equal(h.filter(b => b.k === 'seen').length, 0, 'no picture comes in between'); assert.equal(w.den!.lit[2], 0);
});
test('the way out is behind the next wall, and somebody has heard them', () => {
  const { w, play } = upTo('out', 4), d = w.den!, h = run(w, 2000, q => play(q), () => d.part === 'fight'), first = (n: string) => h.findIndex(b => b.k === 'cue' && b.name === n); assert.equal(d.blows[1], 3); assert.ok(d.open[1]); assert.ok(first('jkeys') > first('rbreak') && first('jstep') > first('jkeys') && first('jdoor') > first('jstep')); assert.deepEqual(says(h), []); assert.equal(d.lit[2], 1); assert.equal(w.quiet, false); assert.equal(w.locked, true); assert.equal(w.wave, 1);
});
test('they come through the door and out of the floor behind him, and nobody ever looks at the boy', () => {
  assert.ok(HEARD.slice(1).every(v => v.foes.some(f => f[0] < 0) && v.foes.some(f => f[0] > 0)), 'from both sides');
  for (const seed of [1, 2, 3]) { const w = new World('den', { seed, wave: 1 }), play = player(seed), a = w.lad!.a; run(w, 6000, q => play(q), q => { assert.equal(a.hp, 30); assert.ok(!q.foes().includes(a)); assert.ok(a.x > 10 && a.x < DEN.wide - 10); return q.den!.part === 'free' || q.hero.hp <= 0; }); assert.equal(w.den!.part, 'free'); assert.equal(w.wave, HEARD.length - 1); assert.ok(w.quiet); }
});
test('he warns him when somebody is about to strike him from behind, but not all the time: once in words, after that he whistles', () => {
  const stands = (place: 'bridge' | 'sea' = 'bridge') => { const w = new World(place, { seed: 5 }); run(w, 70); w.hero.face = 1; return w; }, cues = (h: Heard[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []), comes = (w: World, x: number) => { const h = w.hero, f = w.drown(h.x + x, h.z, 40, 'jailer'); f.y = 0; f.x = h.x + x; f.face = x > 0 ? -1 : 1; w.set(f, 'lash'); };
  const w = stands(), h = (comes(w, -60), run(w, 40)); assert.ok(cues(h).includes('whistle')); assert.deepEqual(says(h), [], 'he has done it in words before he came here'); assert.equal(w.lad!.warned, 1); w.hero.face = 1; comes(w, -60); run(w, 30); assert.equal(w.lad!.warned, 1, 'not twice in a row');
  const s = stands('sea'), once = (comes(s, -60), run(s, 40)); assert.ok(says(once).includes('boy_behind')); run(s, 700, () => { s.hero.hp = s.hero.max; return REST; }, () => (s.lad as unknown as { calls: number }).calls <= 0); s.hero.face = 1; s.hero.y = 0; comes(s, -60); assert.ok(!says(run(s, 40)).includes('boy_behind'));
  const e = stands(); comes(e, 60); run(e, 30); assert.equal(e.lad!.warned, 0, 'what he can see himself nobody has to tell him');
});
test('after a fight he brings him something, and it is worth what the rest was worth before', () => {
  const w = new World('bridge', { seed: 2 }), h = w.hero; run(w, 60); h.hp = 40; w.lad!.bring(rests(w)); const got = run(w, 400, () => REST, () => h.hp > 40); assert.equal(h.hp, 40 + rests(w)); assert.ok(got.some(b => b.k === 'taken' && b.pic === 'bread')); assert.equal(w.lad!.gave, 1);
  h.hp = 40; w.lad!.a.x = Math.max(20, h.x - 300); w.lad!.bring(rests(w)); w.locked = true; run(w, 3); assert.equal(h.hp, 40 + rests(w), 'and nothing of it is lost when the next one comes too soon');
});
test('he keeps up with him, sits down when nothing happens, and stands by him when he falls', () => {
  const w = new World('bridge', { seed: 2 }); w.waves = []; w.quiet = true; const h = w.hero, a = w.lad!.a; run(w, 60); run(w, 500, () => ({ ...REST, x: 1 })); assert.ok(Math.abs(h.x - a.x) < 170, String(h.x - a.x)); run(w, 200); assert.ok(Math.abs(h.x - a.x) < 80); run(w, 420); assert.equal(a.move, 'sit'); run(w, 60, () => ({ ...REST, x: 1 })); assert.notEqual(a.move, 'sit');
  h.hp = 0; w.set(h, 'dying'); run(w, 90); assert.equal(a.move, 'sad'); assert.ok(Math.abs(h.x - a.x) < 40);
});
test('he is with him from there to the end of the sea, except where nobody should take a child', () => {
  const has = (place: ConstructorParameters<typeof World>[0], o: ConstructorParameters<typeof World>[1] = {}) => { const w = new World(place, { seed: 1, ...o }); assert.equal(!!w.lad, along(w), place); return !!w.lad; };
  assert.deepEqual([has('wheel'), has('cells', { out: true }), has('gate'), has('bridge'), has('pier'), has('sea'), has('deep')], [true, true, true, true, true, true, true]); assert.deepEqual([has('village'), has('cells'), has('foundry'), has('mill'), has('crucible'), has('night'), has('flooded')], [false, false, false, false, false, false, false]);
  const w = new World('bridge', { wave: 1 }); assert.ok(w.lad instanceof Lad); assert.ok(w.actors.length === 1);
});
test('everything he does can be heard, and everything one sees there exists', () => {
  for (const [name, m] of Object.entries(MOVES.boy)) assert.ok(m.steps.some(s => s.cue?.length), name); const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>; for (const m of Object.values(MOVES.boy)) for (const s of m.steps) assert.ok(frames.boy[s.pic], s.pic); assert.ok(frames.props.bread);
  for (const f of ['den-far', 'den-floor', 'den-gaps', 'den-wall', 'boy']) assert.ok(existsSync(`public/papa/art/${f}.webp`), f); const code = ['den', 'lad', 'rooms'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join(''); for (const m of code.matchAll(/\bcue\('(\w+)'/g)) assert.ok(list.takes[m[1]] !== undefined, m[1]); for (const m of code.matchAll(/\bvoice\('(\w+)'/g)) assert.ok(existsSync(`public/papa/sound/voice_${m[1]}.mp3`), m[1]);
});
test('it is written down, and whoever was further before there was such a place still is', () => {
  const s = mend(null); reached(s, 'den', 2); assert.deepEqual([s.at, s.wave], ['den', 2]); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s); for (const [p, was] of [['wheel', 7], ['mill', 10], ['keeper', 21], ['cells', 5]] as const) assert.equal(mend({ v: 7, at: 'home', reach: was }).reach, POINTS.indexOf(p), p);
  assert.equal(mend({ v: 8, at: 'home', reach: 1, far: 'bridge' }).reach, POINTS.indexOf('bridge'), 'by its name'); assert.equal(mend({ v: 7, at: 'home', reach: 21, finished: 22 }).finished, POINTS.length);
});
test('a fair player gets through all of it, however it goes', () => {
  for (const seed of [1, 2, 3, 4]) { const w = new World('den', { seed, intro: true }), play = player(seed), h = run(w, 14000, q => play(q), q => q.over); assert.ok(h.some(b => b.k === 'cleared'), `${seed} ${w.den!.part} ${w.hero.hp}`); } let won = 0; for (let s = 1; s <= 12; s++) if (fight('den', s, { wave: 1 }).how === 'cleared') won++; assert.ok(won >= 11, String(won));
});
