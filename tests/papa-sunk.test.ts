// The drowned cellar under the cells (breath.ts, sunk.ts, eel.ts): he has air and nothing else, the dead give him theirs, and what lives there is blind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { AIR, BARS, DEPTH, EEL, PASSES, POCKETS, SOULS, STUMPS, SUNK, TIDE, TIDES } from '../src/papa/breath';
import { MOUTH, type Eel } from '../src/papa/eel';
import { mercy, type Sunk } from '../src/papa/sunk';
import { mend, POINTS, reached } from '../src/papa/save';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const cellar = (opts: ConstructorParameters<typeof World>[1] = {}) => new World('sunk', { seed: 5, gifts: ['bell'], ...opts });
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** He floats at `x`, so high, in the part that begins before it. */
const at = (x: number, y = 128, hard: 0 | 1 | 2 = 1): { w: World; s: Sunk; h: Actor } => { const w = cellar({ wave: SUNK.from.filter(f => f <= x).length - 1, hard }), h = w.hero; h.x = x; h.y = y; return { w, s: w.sunk!, h }; };
/** Before the drain. The gate that is down is the one at BARS.at[0]. */
const lair = (bands = 3, hard: 0 | 1 | 2 = 1): { w: World; s: Sunk; e: Eel; h: Actor } => { const w = cellar({ wave: 4, hard }), s = w.sunk!, e = s.eel; e.bands = bands; e.a.hp = bands * EEL.band; run(w, 40); return { w, s, e, h: w.hero }; };
/** Lets it come from one side, at the height he is at. */
const send = (w: World, e: Eel, dir: 1 | -1) => { e.pass(w, dir); run(w, 200, () => ({}), () => e.state === 'rushes'); };

test('the cellar lies under his cell, and that is where he comes out', () => {
  const i = POINTS.indexOf('sunk'); assert.equal(POINTS[i - 1], 'cells'); assert.equal(POINTS[i + 1], 'den');
});
test('the arrows carry him in every direction, and let go he floats and sinks a little', () => {
  const go = (p: Partial<Pad>) => { const { w, h } = at(560, 128); run(w, 60, () => p); return [Math.round(h.x - 560), Math.round(h.y - 128)]; };
  assert.ok(go({ x: 1 })[0] > 70); assert.ok(go({ x: -1 })[0] < -70); assert.ok(go({ z: -1 })[1] > 55); assert.ok(go({ z: 1 })[1] < -55); const [x, y] = go({}); assert.equal(x, 0); assert.ok(y < 0 && y > -12, String(y));
});
test('he never leaves the water, except with his head under a grating', () => {
  const p = POCKETS[1], lit = at(p), dark = at(1500); run(lit.w, 200, () => ({ z: -1 })); run(dark.w, 200, () => ({ z: -1 })); assert.ok(Math.abs(lit.h.y - DEPTH.air) < 3); assert.ok(lit.s.breathes); assert.ok(dark.h.y <= DEPTH.top + .01); assert.equal(dark.s.breathes, false);
  run(dark.w, 300, () => ({ z: 1 })); assert.equal(dark.h.y, DEPTH.low);
});
test('his air goes, on every level a little faster, and once it is gone the water comes in', () => {
  const left = ([0, 1, 2] as const).map(hard => { const { w, s } = at(560, 128, hard); run(w, 600); return s.air; }); assert.ok(left[0] > left[1] && left[1] > left[2] && left[2] > 35, String(left));
  const { w, s, h } = at(560); s.air = 2; const l = run(w, 300); assert.equal(s.air, 0); assert.equal(cues(l, 'seachoke'), 1); assert.ok(h.hp < 90 && h.hp > 20, String(h.hp)); assert.equal(h.move, 'choke'); assert.ok(run(w, 1500).some(b => b.k === 'lost'));
});
test('under a grating he gets all of it back, and the first time he also gets better', () => {
  const p = POCKETS[1], { w, s, h } = at(p, 250); s.air = 20; h.hp = 50; const l = run(w, 90, () => ({ z: -1 })); assert.ok(s.air >= AIR.most - 1); assert.ok(h.hp > 55); assert.equal(cues(l, 'seagasp'), 1); const had = h.hp; run(w, 80, () => ({ z: 1 })); run(w, 200, () => ({ z: -1 })); assert.equal(h.hp, had, 'only once');
});
test('a dart is quick, costs air, and he can\'t do it again at once', () => {
  const { w, s, h } = at(560), air = s.air; const l = run(w, 24, i => ({ x: 1, guard: i === 0 || i === 20 })); assert.ok(h.x > 610, String(h.x)); assert.ok(air - s.air > 5 && air - s.air < 9); assert.equal(cues(l, 'seadart'), 1);
});
test('whoever he cuts loose gives him his last breath', () => {
  const [x, high] = SOULS[2], { w, s, h } = at(x - 34, high + 20); s.air = 30; const l = run(w, 30, i => ({ attack: i === 0 })); assert.equal(s.freed, 2); assert.equal(cues(l, 'seachain'), 1); assert.equal(cues(l, 'seachoir'), 1); assert.equal(s.breaths.length, 1); const b = s.breaths[0];
  run(w, 400, () => ({ x: Math.sign(b.x - h.x) * +(Math.abs(b.x - h.x) > 5), z: -Math.sign(b.y - h.y) }), () => !!b.spent); assert.ok(b.spent > 0); assert.ok(s.air > 60, String(s.air));
});
test('a breath nobody takes is gone', () => {
  const { w, s } = at(1500); s.exhale(w, 1600, 90); s.air = 60; run(w, 800); assert.equal(s.breaths.length, 0); assert.ok(s.air < 50);
});
test('some of them reach out for him: they can be cut, and shaken off with a few quick presses', () => {
  const n = SOULS.findIndex(o => o[3]), [x, high] = SOULS[n], held = () => { const q = at(x - 16, high + 34); run(q.w, 120, () => ({}), () => q.h.move === 'held'); assert.equal(q.h.move, 'held'); return q; };
  const a = held(), air = a.s.air; run(a.w, 100); assert.equal(a.h.move, 'held', 'nobody lets go of him'); assert.ok(air - a.s.air > 12, 'and he loses his air twice as fast');
  const b = held(); run(b.w, 60, i => ({ attack: i % 8 === 0 }), () => b.h.move !== 'held'); assert.notEqual(b.h.move, 'held'); const c = b.s.souls.find(o => o.x === x)!; run(b.w, 2); assert.equal(c.state, 'dazed'); run(b.w, 30, i => ({ attack: i === 26 }), () => c.state === 'free');
  const d = at(x - 34, high + 20); run(d.w, 20, i => ({ attack: i === 0 })); assert.equal(d.s.souls.find(o => o.x === x)!.state, 'free'); assert.ok(mercy.slow.every(t => t > 15), 'there is time for it');
});
test('the sea pushes him back, can be heard first, and does nothing behind a broken pillar', () => {
  const drift = (x: number, y: number) => { const { w, s, h } = at(x, y); let warned = -1, felt = -1, i = 0; run(w, TIDE.calm + TIDE.swell + TIDE.run + 60, () => { i++; if (s.flow > .2 && felt < 0) felt = i; return {}; }, () => { if (w.beats.length === 0 && s.swell > .1 && warned < 0) warned = i; return false; }); return { by: h.x - x, warned, felt }; };
  const open = drift(1600, 150), safe = drift(STUMPS[1] - 28, 60); assert.ok(open.by < -110, String(open.by)); assert.ok(open.felt - open.warned > 40); assert.ok(Math.abs(safe.by) < 4, String(safe.by));
  for (const [x0, x1] of TIDES) assert.ok(STUMPS.filter(p => p > x0 && p < x1).length >= 3);
});
test('against the stream he can hardly swim, and only on the calm level at all', () => {
  const against = (hard: 0 | 1 | 2) => { const { w, s, h } = at(1600, 150, hard); run(w, 400, i => i > 220 ? { x: 1 } : {}, () => s.flow > .97); const from = h.x; run(w, 40, () => ({ x: 1 })); return h.x - from; }; const [a, b, c] = ([0, 1, 2] as const).map(against); assert.ok(a > 0 && a < 20, `${a}`); assert.ok(b < 0 && c < b, `${b} ${c}`);
});
test('the gate stays down until the chain of its weight is cut', () => {
  const { w, s, h } = at(SUNK.gate - 60, 40); run(w, 90, () => ({ x: 1 })); assert.ok(h.x <= SUNK.gate - 15 + .01); assert.ok(s.weighs); h.x = SUNK.weight - 26; h.y = 150; const l = run(w, 30, i => ({ x: +(i === 0), attack: i === 0 })); assert.equal(s.weighs, false); assert.equal(cues(l, 'seagate'), 1);
  run(w, 60); h.vx = 0; run(w, 90, () => ({ x: 1 })); assert.ok(h.x > SUNK.gate, String(h.x));
});
test('it comes past him before he meets it, and whoever leaves its lane is not hurt', () => {
  const pass = (away: boolean) => { const { w, s, h } = at(PASSES[0][0] - 4, 128); h.x = PASSES[0][0] + 1; run(w, 900, () => away && /^(aims|rushes)$/.test(s.eel.state) ? { z: -1 } : {}, () => s.eel.passed > 1); assert.equal(s.eel.passed, 2, 'once behind the pillars and once here'); return h.hp; }; assert.ok(pass(false) < 100); assert.equal(pass(true), 100);
});
test('her boat floats under a grating, and he takes it once', () => {
  const { w, s, h } = at(SUNK.boat - 30, 256); run(w, 60, () => ({ x: .5, z: -1 }), () => !!w.scene); assert.ok(w.scene); const l = run(w, 370); assert.ok(l.every(b => b.k !== 'voice' || !b.ghost), 'only what he finds, and nobody calls'); assert.ok(s.boat >= 0); assert.equal(w.scene, null); run(w, 60); assert.equal(w.scene, null); assert.ok(h.hp > 0);
});
test('with iron between them it bites into the gate and hangs there, and there its head can be reached', () => {
  const { w, e, h } = lair(); h.x = BARS.at[0] + 104; h.y = 128; send(w, e, 1); run(w, 200, () => ({}), () => e.state === 'hangs'); assert.equal(e.state, 'hangs'); assert.equal(h.hp, 100); const had = e.a.hp; h.x = e.x + 60; h.y = e.y + 33; h.face = -1; run(w, 16, i => ({ attack: i === 0 })); assert.equal(had - e.a.hp, 24);
  run(w, 300, () => ({}), () => e.state === 'gone'); assert.equal(e.state, 'gone', 'it tears itself out'); assert.equal(e.caught, 1);
});
test('low down there is room under the gate, for him and for it', () => {
  const { w, e, h } = lair(); h.x = BARS.at[0] - 40; h.y = 150; run(w, 60, () => ({ x: 1 })); assert.ok(h.x < BARS.at[0]); h.x = BARS.at[0] - 40; h.y = 34; run(w, 60, () => ({ x: 1, z: .2 })); assert.ok(h.x > BARS.at[0], 'under it'); h.x = BARS.at[1]; h.y = 34; send(w, e, 1); run(w, 200, () => ({}), () => e.passed > 0); assert.equal(e.caught, 0);
});
test('without the iron its rush hurts, on every level more', () => {
  const lost = ([0, 1, 2] as const).map(hard => { const { w, e, h } = lair(3, hard); h.x = BARS.at[0] - 60; h.y = 128; send(w, e, 1); run(w, 60); return 100 - h.hp; }); assert.ok(lost[0] > 8 && lost[0] < lost[1] && lost[1] < lost[2] && lost[2] < 30, String(lost));
});
test('each band ends where it should, and never two at once', () => {
  const { w, e, h } = lair(); h.x = BARS.at[0] + 104; h.y = 128; send(w, e, 1); run(w, 200, () => ({}), () => e.state === 'hangs'); e.a.hp = 2 * EEL.band + 3; h.x = e.x + 60; h.y = e.y + 33; h.face = -1; run(w, 40, i => ({ attack: i === 0 || i === 26 })); assert.equal(e.a.hp, 2 * EEL.band); assert.equal(e.bands, 2);
});
test('from the second band its face comes to the drain and drinks the water: far away or with a kick he gets free of it', () => {
  const drinks = (away: boolean) => { const { w, e, h } = lair(2); let kicks = 0; run(w, 4000, i => { if (e.state !== 'sucks' && e.state !== 'peers') { h.x = SUNK.drain + 90; h.y = 210; h.hp = 100; w.sunk!.air = 100; return {}; } return away ? { x: 1, guard: i % 36 === 0 && ++kicks > 0 } : {}; }, () => e.state === 'snaps'); assert.equal(e.state, 'snaps'); return { hp: h.hp, d: Math.hypot(h.x - SUNK.drain, h.y - DEPTH.drain), w, e, h }; };
  const stay = drinks(false), gone = drinks(true); assert.ok(stay.hp < 85, String(stay.hp)); assert.equal(gone.hp, 100); assert.ok(gone.d > MOUTH.near); run(gone.w, 30, () => ({}), () => gone.e.state === 'gasps'); assert.equal(gone.e.state, 'gasps'); assert.ok(gone.w.sunk!.breaths.length > 0, 'and it loses a breath of air');
  const { w, e, h } = gone, had = e.a.hp; h.x = e.x + 34; h.y = e.y + 8; h.vx = h.vy = 0; h.face = -1; run(w, 16, i => ({ attack: i === 0 })); assert.ok(e.a.hp < had || e.bands < 2);
});
test('near its end it turns round and comes a second time at once', () => {
  const { w, e, h } = lair(1); let turned = false, last = 0; run(w, 3000, () => { h.y = 34; h.x = BARS.at[0] - 90; h.hp = 100; w.sunk!.air = 100; return {}; }, () => { if (e.state === 'rushes') last = e.dir; if (e.state === 'aims' && last && e.dir === -last && e.passed % 2 === 1) turned = true; return turned; }); assert.ok(turned);
});
test('at the end the ones he has freed hold it back and carry him up', () => {
  const { w, s, e, h } = lair(1); e.bands = 0; e.a.hp = 0; const l = run(w, 1200); assert.ok(l.some(b => b.k === 'end')); assert.equal(s.souls.filter(o => o.state === 'grips').length, 5); assert.ok(h.y > 200, 'up'); assert.ok(cues(l, 'seagrab') >= 5); assert.equal(l.some(b => b.k === 'lost'), false);
});
test('every place he remembers begins where it should, with what he had done before it', () => {
  SUNK.from.forEach((x, wave) => { const w = cellar({ wave }), s = w.sunk!; assert.ok(Math.abs(w.hero.x - x) < 1); assert.equal(s.weighs, wave < 2); assert.equal(s.boat >= 0, wave > 3); assert.equal(w.up, wave > 3); assert.ok(s.souls.every(o => o.x > x - 41)); assert.equal(s.air, AIR.most); });
  const { w, h } = at(SUNK.from[2] - 5, 128); w.sunk!.gate = 200; run(w, 30, () => ({ x: 1 })); assert.equal(w.wave, 2); assert.ok(h.x > SUNK.from[2]);
});
test('who had been further than the cellar before there was one still is', () => {
  for (const [p, was] of [['wheel', 6], ['out', 7], ['mill', 9], ['night', 11], ['song', 20]] as const) assert.equal(mend({ v: 6, at: p, reach: was }).reach, POINTS.indexOf(p), p); assert.equal(mend({ v: 6, at: 'cells', reach: 5 }).reach, POINTS.indexOf('cells')); assert.equal(mend({ v: 6, at: 'home', reach: 20, finished: 21 }).finished, POINTS.length);
  const s = mend(null); reached(s, 'sunk', 3); assert.deepEqual([s.at, s.wave], ['sunk', 3]); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s);
});
test('everything one hears and sees down there exists', () => {
  const code = ['breath', 'sunk', 'eel', 'silt'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join(''), frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>; for (const m of code.matchAll(/\bcue\('(\w+)'/g)) assert.ok(list.takes[m[1]] !== undefined, m[1]);
  assert.ok(list.loops.sunk > 5); for (let i = 0; i < 16; i++) assert.ok(frames.diver['dv' + i], `dv${i}`); for (let i = 0; i < 8; i++) assert.ok(frames.eel['eh' + i], `eh${i}`); for (const f of ['sunk-far', 'sunk-dark', 'sunk', 'diver', 'eel', 'gaol-stairs', 'gaol-lifted']) assert.ok(existsSync(`public/papa/art/${f}.webp`), f);
});
test('a fair player gets through all of it, and whoever only swims on and strikes about does not', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], part = (wave: number) => seeds.filter(s => { const w = cellar({ seed: s, wave }), play = player(s, {}); run(w, 60 * 120, () => play(w), () => w.wave > wave); return w.wave > wave && w.hero.hp > 0; }).length;
  for (const wave of [0, 1, 2, 3]) assert.ok(part(wave) >= 9, `${wave}`); const r = seeds.map(s => fight('sunk', s, { gifts: ['bell'], wave: 4 })); assert.ok(r.every(x => x.how !== 'stuck'), JSON.stringify(r)); assert.ok(r.filter(x => x.how === 'end').length >= 7);
  const mash = seeds.filter(s => { const w = cellar({ seed: s, wave: 4 }); return run(w, 6000, i => ({ x: i % 240 < 120 ? 1 : -1, attack: i % 14 < 5 })).some(b => b.k === 'end'); }).length; assert.ok(mash <= 3, `${mash}`);
});
