// The night they came (night.ts): he has nothing in his hands but hers. They hide, then he carries her and runs, and nobody can be beaten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES } from '../src/papa/moves';
import { across, COVERS, NIGHT, PACE, patience, WAY, type Guard, type Night } from '../src/papa/night';
import { mend, POINTS, reached } from '../src/papa/save';
import { TALES } from '../src/papa/tale';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';

const night = (opts: ConstructorParameters<typeof World>[1] = {}) => new World('night', { seed: 5, ...opts });
/** Plays on and collects what was heard. */
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({})) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over; i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length, said = (l: Beat[], n: string) => l.filter(b => b.k === 'voice' && b.name === n).length;
/** An empty street, he stands at `x`, and one of them stands with his lantern `off` away from him and looks at him. */
const alone = (x: number, off: number, hard: 0 | 1 | 2 = 1): { w: World; n: Night; g: Guard } => {
  const w = night({ hard }), n = w.night!; w.skip(); n.fires = []; n.beams = []; const g = n.guards[0]; n.guards.slice(1).forEach(o => { o.a.gone = true; }); n.guards = [g];
  w.hero.x = x; w.hero.z = 20; Object.assign(g, { from: x + off, to: x + off, doubt: 0 }); Object.assign(g.a, { x: x + off, z: 9, face: off > 0 ? -1 : 1 }); w.step(REST); w.beats = []; return { w, n, g };
};
/** Only he, carrying her, with nothing in his way and all of them far behind. */
const bare = (x: number, behind = 300, hard: 0 | 1 | 2 = 1) => { const w = night({ wave: 3, hard }), n = w.night!; run(w, 3); n.fires = []; n.beams = []; (n as unknown as { next: number }).next = WAY.length; w.hero.x = x; n.edge = x - behind; return { w, n }; };

test('sunk to the ground he remembers that night, and only then the being finds him', () => {
  const at = POINTS.indexOf('night'); assert.equal(POINTS[at - 1], 'sluice'); assert.equal(POINTS[at - 2], 'crucible'); assert.equal(POINTS[at + 1], 'rise'); assert.ok(!TALES.sinks.shots.some(s => s.pic === 'deep-being'), 'he sinks'); assert.equal(TALES.deep.shots[0].pic, 'deep-being');
  assert.ok(TALES.slip.shots[0].living?.includes('grip')); assert.ok(!TALES.sinks.notes.some(n => n.voice), 'nobody calls him back');
});
test('that night he has neither blade nor coat nor anything he won later', () => {
  const w = night({ intro: true }); assert.equal(w.hero.who, 'pair'); assert.ok(w.scene, 'first one sees where they are'); w.skip(); assert.equal(w.scene, null); run(w, 400, i => ({ attack: i % 9 === 0, rage: i % 50 === 0 })); assert.equal(w.rage, 0); assert.equal(w.hero.hp, 100, 'nobody wounds him here');
});
test('in the light of a lantern he is seen after a while, sooner on the harder levels', () => {
  const till = [0, 1, 2].map(h => { const { w, n } = alone(560, 120, h as 0 | 1 | 2); let i = 0; while (!n.seen && i < 300) { w.step(REST); i++; } return i; });
  assert.ok(till[0] > till[1] && till[1] > till[2], till.join()); assert.ok(till[2] >= 25, 'never at once'); const { w, g } = alone(560, 190), l: Beat[] = []; l.push(...run(w, 5)); g.a.x -= 60; l.push(...run(w, 90)); const heard = l.flatMap(b => b.k === 'cue' ? [b.name] : []); assert.equal(cues(l, 'palarm'), 1); assert.ok(heard.indexOf('pnotice') >= 0 && heard.indexOf('pnotice') < heard.indexOf('palarm'), 'one hears it before it happens');
});
test('behind somebody, beside the light and out of its reach nobody sees him', () => {
  const back = alone(560, 60); back.g.a.face = 1; run(back.w, 200); assert.equal(back.n.seen, 0, 'behind him'); const far = alone(560, 190); run(far.w, 200); assert.equal(far.n.seen, 0, 'too far'); const side = alone(560, 90); side.w.hero.z = 68; run(side.w, 200); assert.equal(side.n.seen, 0, 'at the edge of the street');
});
test('crouched behind something they are not seen, crouched in the open they are', () => {
  const c = COVERS[0], safe = alone(c.x + 20, 100); run(safe.w, 300, () => ({ guard: true })); assert.equal(safe.w.hero.move, 'hide'); assert.ok(Math.abs(safe.w.hero.x - c.x) < 3, 'he slips behind it by himself'); assert.equal(safe.n.seen, 0);
  const open = alone(600, 100); run(open.w, 120, () => ({ guard: true })); assert.ok(open.n.seen > 0);
});
test('whoever runs behind somebody is heard', () => {
  const walk = alone(560, 100), go = (o: ReturnType<typeof alone>, guard: boolean) => { o.g.a.face = 1; const l = run(o.w, 12, () => ({ x: 1, guard })); return cues(l, 'pnotice'); }; assert.equal(go(walk, false), 0); assert.ok(go(alone(560, 100), true) >= 1);
});
test('her legs are short: hand in hand they run only so far, then she falls', () => {
  const w = alone(560, 3000).w, l = run(w, PACE.breath + 5, () => ({ x: 1, guard: true })); assert.equal(w.hero.move, 'trip'); assert.equal(cues(l, 'ptrip'), 1); assert.ok(cues(l, 'ppant') >= 1, 'one hears it coming'); run(w, 90); assert.equal(w.hero.move, 'idle');
});
test('a shove throws somebody on his back, but only for a while', () => {
  const { w, n, g } = alone(560, 34); w.hero.z = 12; w.step({ ...REST, attack: true }); assert.equal(w.hero.move, 'shove'); run(w, 120); assert.equal(g.state, 'down'); assert.equal(n.grabs, 0); run(w, 260); assert.notEqual(g.state, 'down'); assert.ok(!g.a.gone, 'nobody dies here');
});
test('somebody who holds her lets go when he fights, and takes her when he does not', () => {
  const held = () => { const o = alone(560, 60); o.w.hero.z = 12; let i = 0; while (o.w.hero.move !== 'seized' && i++ < 400) o.w.step(REST); o.w.beats = []; return o; };
  const a = held(); assert.equal(a.w.hero.move, 'seized'); run(a.w, 60, i => ({ attack: i % 6 === 0 })); assert.notEqual(a.w.hero.move, 'seized'); assert.equal(a.g.state, 'down'); assert.equal(a.w.over, false);
  const b = held(), l = run(b.w, 240); assert.ok(b.w.over); assert.ok(l.some(q => q.k === 'lost')); assert.equal(b.w.hero.move, 'empty'); const once = held(); run(once.w, 60, () => ({ attack: true })); assert.equal(once.w.hero.move, 'seized', 'holding the button is not enough');
});
test('when the march goes by she cries out of fear, and he has to hush her every time', () => {
  const at = (hush: boolean) => { const w = night({ wave: 2 }), n = w.night!, c = COVERS[COVERS.length - 1]; w.hero.x = c.x; w.hero.z = c.z + 13; const l = run(w, 1500, i => n.past ? {} : { guard: true, attack: hush && n.cries > 20 && i % 2 === 0 }); return { n, l }; };
  const good = at(true); assert.equal(good.n.cried, 3); assert.equal(cues(good.l, 'sob'), 3); assert.equal(said(good.l, 'papa_hush'), 1, 'he says it only once'); assert.equal(good.n.seen, 0); assert.ok(good.n.past, 'they are gone'); const bad = at(false); assert.ok(bad.n.seen > 0 && cues(bad.l, 'palarm') > 0);
});
test('then the last house falls, he takes her up, and all of them turn round', () => {
  const w = night({ wave: 2 }), n = w.night!; n.past = true; n.march = 1; w.hero.x = NIGHT.fall - 4; const l = run(w, 230, () => ({ x: 1 })); assert.ok(n.arms && n.loose); assert.equal(w.wave, 3); assert.ok(cues(l, 'pcrash') >= 1); assert.ok(/held|carry/.test(w.hero.move)); assert.ok(w.hero.x - n.edge > 200, 'with a head start');
});
test('they are never faster than he is, but they take whoever stands still', () => {
  for (const hard of [0, 1, 2] as const) { const { w, n } = bare(3000, 300, hard); let least = 999; for (let i = 0; i < 900; i++) { w.step({ ...REST, x: 1 }); least = Math.min(least, w.hero.x - n.edge); } assert.ok(least > 120, `level ${hard}: ${Math.round(least)}`); }
  const s = bare(3000), l = run(s.w, 60 * 6); assert.ok(s.w.over && l.some(b => b.k === 'lost'));
});
test('fire and beams only cost time, and a leap takes both of them over', () => {
  const go = (jump: boolean) => { const { w, n } = bare(3000); n.beams.push({ x: 3100, t: 0, wait: 0 }); run(w, 90, () => ({ x: 1, jump: jump && across(n.beams[0], w.hero.z) - w.hero.x < 34 })); return { n, w }; };
  const a = go(false); assert.equal(a.n.falls, 1); assert.equal(a.w.hero.hp, 100); const b = go(true); assert.equal(b.n.falls, 0); assert.ok(b.w.hero.x > 3110);
  const f = bare(3000); f.n.fires.push({ x: 3100, z: 37, shape: 'ash' }); f.w.hero.z = 37; run(f.w, 70, () => ({ x: 1 })); assert.equal(f.n.falls, 1); const g = bare(3000); g.n.fires.push({ x: 3100, z: 37, shape: 'ash' }); g.w.hero.z = 60; run(g.w, 70, () => ({ x: 1 })); assert.equal(g.n.falls, 0, 'around it');
});
test('everything on his way can be passed: side by side they always leave a lane free', () => {
  const xs = WAY.map(t => t.x); assert.deepEqual(xs, [...xs].sort((a, b) => a - b), 'in the order in which he meets them'); assert.ok(xs[xs.length - 1] < NIGHT.shore - 200);
  for (const t of WAY) { if (t.k === 'beam') { if (t.near !== undefined) assert.ok(t.wait! >= 40, 'one sees it burning before it falls'); continue; } const wide = WAY.filter(o => o.k !== 'beam' && Math.abs(o.x - t.x) < 60) as { z: number }[], free = [4, 12, 20, 28, 37, 46, 54, 62, 70].filter(z => wide.every(o => Math.abs(o.z - z) > 14)); assert.ok(free.length, `at ${t.x}`); }
  for (const x of NIGHT.from.slice(2)) assert.ok(!WAY.some(t => Math.abs(t.x - x) < 120), 'where he begins again there is ground');
});
test('somebody who plays fairly gets her to the shore, from every place he remembers', () => {
  const all = [0, 1, 2, 3, 4].map(wave => Array.from({ length: 8 }, (_, i) => fight('night', i + 1, { wave }))); for (const [i, l] of all.entries()) assert.ok(l.filter(r => r.how === 'end').length >= 7, `${i}: ${l.map(r => r.how).join()}`); assert.ok(all[0].every(r => r.sec > 70 && r.sec < 200), 'about two minutes');
});
test('on the calm level everybody gets through, on the wild one nearly everybody does', () => {
  const won = (hard: 0 | 2) => Array.from({ length: 10 }, (_, i) => fight('night', i + 1, { hard })).filter(r => r.how === 'end').length; assert.equal(won(0), 10); assert.ok(won(2) >= 7); const p = [0, 1, 2].map(h => patience(h as 0 | 1 | 2)); assert.ok(p[0].cries > p[1].cries && p[1].cries > p[2].cries && p[2].hold > p[0].hold);
});
test('where the boat lay there is only water, they come out of it, and he reaches for her', () => {
  const { w, n } = bare(NIGHT.shore - 100), seen = new Set<string>(), l: Beat[] = []; for (let i = 0; i < 700 && !w.over; i++) { w.step({ ...REST, x: 1 }); seen.add(w.hero.move); l.push(...w.beats); w.beats = []; }
  assert.ok(n.done && l.some(b => b.k === 'end')); assert.ok(['down', 'shield', 'reach'].every(m => seen.has(m)), [...seen].join()); assert.equal(said(l, 'girl_papa'), 1); assert.equal(said(l, 'girl_scream'), 0, 'she only screams when it slips'); assert.equal(n.guards.filter(g => g.state === 'hold').length, 4); assert.ok(w.hero.x < NIGHT.shore);
});
test('every picture of theirs has something to be heard with it', () => { for (const [name, m] of Object.entries(MOVES.pair)) assert.ok(m.steps.some(s => s.cue?.length), name); });
test('the place he has reached is remembered, and who had been further than this before still is', () => {
  const w = night({ wave: 1 }); w.hero.x = NIGHT.from[2] + 5; w.step(REST); assert.equal(w.wave, 2); const s = mend(null); reached(s, 'night', 2); assert.deepEqual([s.at, s.wave], ['night', 2]); assert.ok(!s.gifts.includes('ember'), 'the fire on his sword comes after it');
  for (const [at, was] of [['risen', 10], ['bridge', 11], ['ruin', 15], ['keeper', 18]] as const) assert.equal(mend({ v: 4, at, reach: was }).reach, POINTS.indexOf(at), at); assert.equal(mend({ v: 4, at: 'crucible', reach: 9 }).reach, POINTS.indexOf('crucible')); assert.equal(mend({ v: 4, at: 'home', reach: 18, finished: 19 }).finished, POINTS.length);
  assert.equal(mend({ v: 3, at: 'song', reach: 17 }).reach, POINTS.indexOf('keeper'), 'and an even older one'); const again = mend({ v: 4, at: 'sea', reach: 16 }); assert.deepEqual(mend(JSON.parse(JSON.stringify(again))), again);
});
