// What is left of the films, the voices and the scenes until the new ones are here (hung.ts): somebody comes, somebody goes, and the rest is played.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DREAMS, GROAN, HUNG, speaks, WHOLE } from '../src/papa/hung';
import * as omen from '../src/papa/omen';
import * as scenes from '../src/papa/scenes';
import { TALES } from '../src/papa/tale';
import { FORGE, HOLD, OUT, REST, World, type Beat, type Script } from '../src/papa/world';

const cues = Object.keys((JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, unknown> }).takes);
/** Every scene there is, as it is told when nothing special has happened before. */
const ALL: [string, Script][] = []; for (const [name, f] of Object.entries({ ...scenes, ...omen } as Record<string, unknown>)) { if (typeof f !== 'function' || name === 'onlyWood' || name === 'farCry') continue; const s = (f as () => Script)(); if (s && Array.isArray(s.beats)) ALL.push([name, s]); } ALL.push(['onlyWood', scenes.onlyWood(20)]);
const lasts = (s: Script) => (s.brief ?? []).reduce((n, [from, to]) => n + to - from, 0);

test('nothing hangs yet that isn\'t made anew: no film, no walk through what he remembers, and nobody is heard but his breath', () => {
  assert.equal(HUNG.size, 0); assert.equal(DREAMS, false); assert.equal(WHOLE, false); const voices = cues.filter(n => n.startsWith('voice_')).map(n => n.slice(6)); assert.ok(voices.length > 60); assert.deepEqual(voices.filter(speaks), ['papa_breathe']); assert.ok(cues.includes(GROAN.name), 'and what answers instead of a voice is there');
  for (const name of HUNG) assert.ok(name in TALES);
});
test('where a film has hung the story knows how it goes on', () => {
  const main = readFileSync('src/papa/main.ts', 'utf8'), after = main.slice(main.indexOf('const AFTER'), main.indexOf('const AFTER') + 4200); for (const name of Object.keys(TALES)) assert.match(after, new RegExp(`\\b${name}:`), name);
});
test('of every scene only a few seconds are left, one after another and each of them long enough to be seen', () => {
  assert.ok(ALL.length > 70, `${ALL.length}`); for (const [name, s] of ALL) {
    let was = -30; for (const [from, to] of s.brief ?? []) { assert.ok(from >= was + 30 || from === 0, `${name}: ${from} is no pause worth leaving out after ${was}`); assert.ok(to - from >= 20, `${name}: ${from} to ${to} is too short to be seen`); assert.ok(from >= 0 && to <= s.len, `${name}: ${from} to ${to} of ${s.len}`); was = to; }
    assert.ok(lasts(s) <= 360, `${name} still takes ${(lasts(s) / 60).toFixed(1)} s`);
  }
  assert.ok(ALL.reduce((n, [, s]) => n + lasts(s), 0) < ALL.reduce((n, [, s]) => n + s.len, 0) * .45, 'less than half of all of it');
});

/** Where each of them stands, and what happens there. */
const PLACES: readonly (readonly [string, () => World, () => Script])[] = [
  ['mender comes', () => new World('wreck', { seed: 1, wave: HOLD.length, lean: true }), scenes.fortySailed], ['mender ends', () => new World('wreck', { seed: 1, wave: HOLD.length, lean: true }), scenes.theFortieth],
  ['giant comes', () => new World('church', { seed: 1, lean: true }), scenes.churchIntro], ['giant half', () => new World('church', { seed: 1, lean: true }), scenes.hearsTheSea], ['giant ends', () => new World('church', { seed: 1, lean: true }), scenes.bellFalls],
  ['morrow comes', () => new World('wheel', { seed: 1, lean: true }), scenes.morrowIntro], ['morrow half', () => new World('wheel', { seed: 1, lean: true }), scenes.everyChain], ['morrow ends', () => new World('wheel', { seed: 1, lean: true }), scenes.heldOut],
  ['sevrin comes', () => new World('crucible', { seed: 1, lean: true }), scenes.sevrinIntro], ['yoke comes', () => new World('cells', { seed: 1, out: true, wave: OUT.length, lean: true }), () => scenes.hisChain()], ['stoker comes', () => new World('foundry', { seed: 1, wave: FORGE.length, lean: true }), () => scenes.tooCold()],
  ['stoker ends', () => new World('foundry', { seed: 1, wave: FORGE.length, lean: true }), () => scenes.fireGoesOut(false)], ['veyra comes', () => new World('pier', { seed: 1, lean: true }), scenes.veyraIntro], ['veyra half', () => new World('pier', { seed: 1, lean: true }), scenes.foundMine],
];
/** Plays it to its end, and what is said meanwhile. */
function plays(w: World, s: Script) { for (let i = 0; i < 40; i++) { if (w.boss) w.boss.wait = 99; w.step(REST); } w.scene = null; w.lens = null; w.lead = null; w.beats = []; w.play(s); const said: (Beat & { at: number })[] = [], xs: number[] = [w.hero.x], cut: boolean[] = [true]; let i = 0; for (; i < 1200 && w.scene; i++) { const near = !!w.lens, cam = w.cam; w.step(REST); said.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; xs.push(w.hero.x); cut.push(near !== !!w.lens || Math.abs(w.cam - cam) > 30); } assert.ok(!w.scene, 'it ends'); return { said, ticks: i, xs, cut }; }
const state = (w: World) => ({ mood: w.mood, hero: w.hero.move, lead: w.lead, lens: w.lens, braces: w.braces, over: w.over, boss: w.boss?.who ?? null, stands: w.boss?.move ?? null });

test('what is left of it takes as long as its stretches, nobody jumps in it, and the street is whole again when it is over', () => {
  for (const [name, make, script] of PLACES) {
    const w = make(), s = script(), { ticks, xs, cut } = plays(w, s); assert.ok(Math.abs(ticks - lasts(s)) <= 3, `${name}: ${ticks} ticks instead of ${lasts(s)}`); assert.equal(w.lens, null, name); assert.equal(w.lead, null, name); assert.equal((w as unknown as { hush: boolean }).hush, false, name);
    for (let i = 1; i < xs.length; i++) if (!cut[i]) assert.ok(Math.abs(xs[i] - xs[i - 1]) < 9, `${name}: he is ${(xs[i] - xs[i - 1]).toFixed(0)} away within a tick, at ${i}`);
  }
});
test('it ends as it does for somebody who skips it', () => {
  for (const [name, make, script] of PLACES) { const a = make(), b = make(); plays(a, script()); for (let i = 0; i < 40; i++) { if (b.boss) b.boss.wait = 99; b.step(REST); } b.scene = null; b.lens = null; b.lead = null; b.play(script()); b.skip(); b.step(REST); assert.deepEqual(state(a), state(b), name); }
});
test('in what is left out nobody makes a sound', () => {
  for (const [name, make, script] of PLACES) {
    const s = script(), { said } = plays(make(), s), whole = make(); (whole as { lean: boolean }).lean = false; const all = plays(whole, script()).said; const loud = (l: typeof said) => l.filter(b => b.k === 'cue' || b.k === 'voice').length; assert.ok(loud(said) <= loud(all), `${name}: ${loud(said)} of ${loud(all)}`);
  }
});
test('where nothing comes and nothing goes he can walk at once', () => {
  for (const place of ['village', 'wreck', 'cells', 'foundry', 'bridge', 'sea', 'mill'] as const) { const w = new World(place, { seed: 3, intro: true, lean: true }); w.step(REST); w.step(REST); assert.equal(w.scene, null, place); assert.equal(w.lead, null, place); const x = w.hero.x; for (let i = 0; i < 60; i++) w.step({ ...REST, x: 1 }); assert.ok(w.hero.x > x + 40, `${place}: he runs`); }
});
test('a world that isn\'t lean still plays all of it', () => { for (const [name, make, script] of PLACES) { const w = make(), s = script(); (w as { lean: boolean }).lean = false; const { ticks } = plays(w, s); assert.ok(ticks >= s.len && ticks <= s.len + 3, `${name}: ${ticks} of ${s.len}`); } });
test('the look back from the causeway keeps its fires', () => { const s = (new World('causeway', { seed: 1, lean: true }).stretch as unknown as { back(): Script }).back(); assert.ok(lasts(s) > 240 && lasts(s) <= 360, `${lasts(s)}`); });
test('whoever skips the moment in which he is taken still gets to what comes after it', () => {
  for (const lean of [true, false]) { const w = new World('deep', { seed: 2, half: 'keeper', lean }); w.scene = null; w.beats = []; w.play(scenes.itIsDue()); for (let i = 0; i < 30; i++) w.step(REST); w.beats = []; w.skip(); assert.ok(w.beats.some(b => b.k === 'seen' && b.pic === 'parts'), `${lean}`); assert.ok(!w.beats.some(b => b.k === 'cue'), 'and hears nothing of what is left out'); }
});
