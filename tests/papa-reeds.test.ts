// The way through the reeds (src/papa/reeds.ts): a blade makes the way, the tips give away who sits in there, something comes through the field (reaper.ts), and somebody with a lantern looks for a child (seeker.ts).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { REED } from '../src/papa/kin';
import { MOVES } from '../src/papa/moves';
import { mend, POINTS, reached } from '../src/papa/save';
import { threat } from '../src/papa/warn';
import { REST, SEDGE, World, type Beat, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> }, frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
/** Lets it run, and keeps what there was to be seen and heard. */
const run = (w: World, ticks: number, pad: (w: World, i: number) => Pad = () => REST, till: (w: World) => boolean = () => false): Beat[] => { const out: Beat[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step(pad(w, i)); out.push(...w.beats); w.beats = []; } return out; };
const says = (h: Beat[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []), cues = (h: Beat[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []);
/** He stands there, and nobody comes. */
const calm = (x: number, z = 40) => { const w = new World('reeds', { seed: 3, intro: true }); run(w, 90); w.wave = SEDGE.length - 1; w.hero.x = x; w.hero.z = z; w.hero.face = 1; run(w, 2); return w; };
/** One of the fights, and nothing in front of the first reeds any more. */
const fight = (wave: number, seed = 3) => { const w = new World('reeds', { seed, ...(wave ? { wave } : { intro: true }) }); if (!wave) for (const c of w.reeds!.clumps) if (c.x < 800) c.cut = 99; w.hero.max = w.hero.hp = 900; run(w, 800, q => ({ ...REST, x: 1, attack: false }), q => q.locked); assert.ok(w.locked); assert.equal(w.wave, wave); return w; };
const cut = (_: World, i: number): Pad => ({ ...REST, attack: i === 2 });

test('nobody runs through them, but a blade does, and birds have sat in there', () => {
  const w = calm(380), r = w.reeds!, wall = r.clumps.filter(c => Math.abs(c.x - 420) < 9); assert.equal(wall.length, 3); run(w, 60, () => ({ ...REST, x: 1 })); assert.ok(w.hero.x < 404, `${w.hero.x}`); assert.ok(wall.some(c => c.stirs > 0), 'they only shake');
  const b = run(w, 30, cut); assert.ok(wall.some(c => c.cut)); assert.ok(r.felled > 0); assert.ok(b.some(q => q.k === 'reeds' && q.n > 0)); for (const n of ['reedcut', 'birds']) assert.ok(cues(b).includes(n), n); run(w, 60, () => ({ ...REST, x: 1 })); assert.ok(w.hero.x > 440, 'and now he does');
});
test('who comes there is not seen, only the tips move where he sits', () => {
  const w = fight(0), r = w.reeds!; let moved = 0; run(w, 110); const in_ = w.foes().filter(a => a.move === 'lurk'); assert.ok(in_.length >= 2); for (const a of in_) { assert.ok(w.now(a).gone); assert.ok(r.clumps.some(c => c.by === a.id && c.x === a.x)); } run(w, 90, () => REST, () => { if (r.clumps.some(c => c.by && c.stirs > 0)) moved++; return false; }); assert.ok(moved > 12, `${moved}`);
});
test('whoever strikes first has him on the ground', () => {
  const w = fight(0), r = w.reeds!; run(w, 60); const a = w.foes().find(q => q.who === 'fisher' && q.move === 'lurk')!, h = w.hero, was = a.hp; h.x = a.x - 44; h.z = a.z; h.face = 1; run(w, 14, cut); assert.equal(r.caught, 1); assert.ok(was - a.hp > MOVES.hero.cut1.steps.find(s => s.hit)!.hit!.dmg * 1.4, `${was - a.hp}`); assert.equal(a.move, 'thrown'); assert.ok(r.clumps.every(c => c.by !== a.id));
});
test('whoever only walks up to him is jumped at, and sees it coming', () => {
  const w = fight(0), r = w.reeds!; run(w, 60); const a = w.foes().find(q => q.move === 'lurk')!; w.hero.x = a.x - 50; w.hero.z = a.z; let warned = 0; run(w, 120, () => REST, () => { if (r.waking(a) !== null) { if (r.waking(a)! > 0) assert.ok(threat(a, w)); warned++; } return a.move !== 'lurk'; }); assert.ok(warned > 15, `${warned}`); assert.notEqual(a.move, 'lurk'); assert.equal(r.waking(a), null);
});
test('the one with the lantern comes out by itself, looks into his face, and asks for somebody', () => {
  const w = calm(REED.lamp - 50), r = w.reeds!, s = r.seeker, way: string[] = [], hp = w.hero.hp; assert.ok(s.hidden); assert.ok(!w.foes().includes(s.a)); const b = run(w, 1100, () => REST, () => { if (way[way.length - 1] !== s.part) way.push(s.part); assert.equal(w.scene, null, 'he may go whenever he wants to'); if (s.part === 'looks' && s.t > 2) assert.ok(s.a.x < w.hero.x && w.hero.face < 0, 'nothing stands before them'); return s.part === 'away'; });
  assert.deepEqual(way, ['in', 'comes', 'looks', 'shows', 'goes', 'away']); assert.deepEqual(says(b), ['seek_name', 'seek_name2']); assert.equal(w.hero.hp, hp); assert.equal(s.struck, 0);
});
test('and whoever strikes at it only frightens it', () => {
  const w = calm(REED.lamp - 44), s = w.reeds!.seeker; const b = run(w, 30, cut); assert.equal(s.a.move, 'cower'); assert.ok(cues(b).includes('seekfear')); assert.equal(s.struck, 1); run(w, 300, () => REST, () => s.part === 'looks' && s.a.move === 'look'); assert.equal(s.part, 'looks', 'it still wants to know'); s.a.x = w.hero.x + 30; s.a.z = w.hero.z; w.hero.face = 1; run(w, 20, cut); assert.equal(s.struck, 2); assert.equal(s.a.hp, s.a.max);
});
test('something comes through the whole field, and one row after the other falls', () => {
  const w = fight(1), r = w.reeds!, fell: number[] = []; w.hero.x = 1600; run(w, 12); const a = w.actors.find(q => q.who === 'mower')!; assert.equal(r.part, 'field'); assert.equal(r.runs, a.id); run(w, 240, () => REST, () => { for (const c of r.clumps) if (c.cut === 1 && !fell.includes(Math.round(c.x / 80))) fell.push(Math.round(c.x / 80)); return !r.runs; });
  assert.deepEqual(fell.slice(0, 2), [24, 23]); assert.ok(fell.length > 2); assert.equal(a.move, 'leap'); assert.ok(r.clumps.some(c => c.x > 1700 && c.x < 1920 && !c.cut), 'but the last of them stay, for the others');
});
/** Only one of them, right before him. */
const one = (move: string, gap = 70) => { const w = fight(1), a = w.actors.find(q => q.who === 'mower') ?? (run(w, 12), w.actors.find(q => q.who === 'mower')!); w.reeds!.runs = 0; for (const c of w.reeds!.clumps) c.cut ||= 99; for (const o of w.actors) if (o !== w.hero && o !== a) o.gone = true; w.actors = w.actors.filter(o => !o.gone); w.hero.x = 1600; w.hero.z = 40; w.hero.face = 1; a.x = 1600 + gap; a.z = 40; a.y = 0; a.vx = a.vy = 0; a.face = -1; a.wait = 0; a.move = ''; w.set(a, move); return { w, a, h: w.hero }; };
test('both sickles come down where he stands, and if he doesn\'t stand there any more they are stuck', () => {
  const hit = one('mow'); run(hit.w, 60); assert.ok(hit.h.hp < 900); const { w, a, h } = one('mow'); run(w, 60, (_, i) => ({ ...REST, z: i > 24 ? 1 : 0, guard: i === 26 }), () => a.move === 'open'); assert.equal(h.hp, 900); assert.equal(a.move, 'open'); const was = a.hp, dmg = { dmg: 10, from: 0, to: 1, depth: 1, push: 0 }; w.hurt(a, dmg, h, 1); assert.ok(was - a.hp > 11, 'that is his moment');
});
test('low over the ground it runs through him, unless he jumps', () => {
  const hit = one('shear', 60); run(hit.w, 60); assert.ok(hit.h.hp < 900); const { w, h } = one('shear', 60); run(w, 60, (_, i) => ({ ...REST, jump: i === 16 })); assert.equal(h.hp, 900);
});
test('they go back into the reeds, but not for ever', () => {
  const { w, a } = one('walk', 150), r = w.reeds!; let times = 0, was = ''; for (const c of r.clumps) if (c.x > 1640) c.cut = 0; run(w, 2600, () => { w.hero.hp = 900; w.hero.x = 1500; return REST; }, () => { if (a.move === 'lurk' && was !== 'lurk') times++; was = a.move; return false; }); assert.ok(times >= 1 && times <= 2, `${times}`);
});
test('behind the reeds nobody has to cut lies a piece of bread', () => {
  const w = calm(REED.bread - 40, 6); w.hero.hp = 50; assert.ok(!w.yard!.get('bread')); run(w, 30, cut); assert.ok(w.yard!.get('bread')); w.quiet = true; run(w, 60, (q, i) => ({ ...REST, x: q.hero.x < REED.bread ? 1 : 0, attack: i > 30 && i % 14 === 0 })); assert.ok(w.hero.hp > 60);
});
test('at the post its light falls on something he has made himself, and without it he does not go into the ship', () => {
  const w = new World('reeds', { seed: 3, wave: 2 }), r = w.reeds!, y = w.yard!, h = w.hero; run(w, 120); w.wave = 2; r.won(w); for (const c of r.clumps) c.cut ||= 99; h.x = REED.hull; h.z = 4; const way = y.get('way')!; assert.equal(way.needs!(w), 'i_twig'); const no = run(w, 60, () => ({ ...REST, z: -1 })); assert.ok(!no.some(b => b.k === 'cleared')); assert.ok(says(no).includes('seek_name2'), 'it comes from behind'); assert.ok(!y.get('twig'), 'it is too dark there');
  h.x = REED.post + 20; run(w, 1200, () => REST, () => !!y.get('twig')); assert.ok(y.get('twig')); assert.ok(y.get('red'), 'and the shoe hangs there'); const t = run(w, 280, (_, i) => ({ ...REST, attack: i % 20 === 5 })); assert.deepEqual(t.filter(b => b.k === 'past').map(b => b.k === 'past' && b.of), ['hide'], 'it comes over him'); assert.deepEqual(says(t), []); assert.equal(r.part, 'free'); assert.equal(w.mood, 'hope'); assert.equal(way.needs!(w), '');
  h.x = REED.hull; h.z = 4; assert.ok(run(w, 90, () => ({ ...REST, z: -1 })).some(q => q.k === 'cleared'));
});
test('when something so big comes down nothing stays standing, only its light does', () => {
  const w = calm(1240), r = w.reeds!; w.rage = 100; run(w, 30, (_, i) => ({ ...REST, rage: i === 2 })); assert.ok(w.great); const near = r.clumps.filter(c => c.x > w.cam && c.x < w.cam + 640); assert.ok(near.length > 5); for (const c of near) assert.equal(!c.cut, Math.abs(c.x - REED.lamp) < 20, `${c.x} ${c.z}`); assert.equal(r.seeker.part, 'in');
});
test('whoever looks and strikes gets through, and can begin again at every fight', () => {
  for (const seed of [1, 2]) { const w = new World('reeds', { seed, intro: true }), play = player(seed, { skill: .9 }), b = run(w, 9000, q => play(q), q => q.over); assert.ok(b.some(q => q.k === 'cleared'), `${seed} ${w.reeds!.part} ${w.hero.x | 0}`); assert.equal(w.reeds!.seeker.struck, 0); }
  for (const wave of [1, 2]) { const w = new World('reeds', { seed: 5, wave }), play = player(5, { skill: .9 }); assert.ok(w.reeds!.seeker.hidden); assert.ok(run(w, 9000, q => play(q), q => q.over).some(q => q.k === 'cleared'), `${wave}`); }
});
test('it lies between the village and the ship, also for whoever had been further before', () => {
  assert.deepEqual(POINTS.slice(1, 4), ['village', 'reeds', 'wreck']); const s = mend(null); reached(s, 'reeds', 2); assert.deepEqual([s.at, s.wave], ['reeds', 2]); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s); assert.equal(mend({ v: 7, at: 'wreck', reach: 2 }).reach, POINTS.indexOf('wreck'));
});
test('everything one hears and sees in there exists', () => {
  const code = ['reeds', 'stand', 'seeker', 'reaper', 'straw', 'sedge'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join(''); for (const m of code.matchAll(/\bcue\('(\w+)'/g)) assert.ok(list.takes[m[1]] !== undefined, m[1]); for (const m of code.matchAll(/cue: \['(\w+)'/g)) assert.ok(list.takes[m[1]] !== undefined, m[1]);
  assert.ok(list.loops.marsh > 5 && list.loops.hope > 30); for (let i = 0; i < 12; i++) { assert.ok(frames.sedge['r' + i], `r${i}`); } for (const who of ['mower', 'searcher'] as const) for (const [name, m] of Object.entries(MOVES[who])) for (const q of m.steps) if (!q.gone) assert.ok(frames[who][q.pic], `${who} ${name} ${q.pic}`); for (const p of ['post', 'twig', 'twig0', 'shoe0', 'hull', 'bread']) assert.ok(frames.props[p], p); assert.ok(frames.ui.i_twig);
  for (const f of ['reeds-far', 'reeds-floor', 'sedge', 'searcher', 'mower']) assert.ok(existsSync(`public/papa/art/${f}.webp`), f);
});
