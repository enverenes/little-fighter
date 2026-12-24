// The other side of the wall (src/papa/wait.ts), played as her: she knocks, he shouts, he is taken, she knocks again, and somebody else answers.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MOVES } from '../src/papa/moves';
import { TALES } from '../src/papa/tale';
import { note, NOTES } from '../src/papa/tune';
import { CELL, DRAWN, type Wait } from '../src/papa/wait';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { dreamer } from './papa-player';

const cell = (seed = 3) => { const w = new World('hers', { seed, past: 'hers' }); return { w, m: w.wait! }; };
const run = (w: World, ticks: number, pad: (w: World, i: number) => Partial<Pad> = () => ({}), till: (m: Wait) => boolean = () => false): Beat[] => { const out: Beat[] = []; for (let i = 0; i < ticks && !till(w.wait!); i++) { w.step({ ...REST, ...pad(w, i) }); out.push(...w.beats); w.beats = []; } return out; };
/** She does what she is shown, as far as this part. */
const upto = (w: World, part: Wait['part']) => run(w, 9000, dreamer(), m => m.part === part);
const cues = (h: Beat[], name: string) => h.flatMap(b => b.k === 'cue' && b.name === name ? [b] : []), says = (h: Beat[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []);
const mash = (_: World, i: number): Partial<Pad> => ({ attack: i % 9 === 0 });

test('nothing goes on by itself: whoever does nothing is only shown the key, and it is her who is played', () => {
  const { w, m } = cell(); const h = run(w, 2400); assert.equal(w.hero.who, 'girl'); assert.equal(m.part, 'taps'); assert.equal(m.knocked, 0); assert.deepEqual(m.shows(w)!.keys, ['off'], 'the way to the wall'); assert.deepEqual(says(h), []); assert.equal(cues(h, 'tap').length, 0); assert.equal(m.candle, 5);
});
test('every press at the wall is the next note of what he used to sing', () => {
  const { w } = cell(), h = upto(w, 'glad'), taps = cues(h, 'tap'); assert.equal(taps.length, NOTES); assert.deepEqual(taps.map(b => b.pitch), Array.from({ length: NOTES }, (_, i) => note(i)));
});
test('he hears it on the other side and lifts his head, and that is all he does', () => {
  const { w, m } = cell(); assert.equal(m.him.move, 'crouches'); const h = run(w, 900, dreamer(), q => q.knocked === 1); assert.equal(m.him.move, 'hears'); assert.equal(cues(h, 'chains').length, 1); assert.deepEqual(says([...h, ...upto(w, 'second')]), [], 'nobody says a word in the first night');
});
test('far from the wall a press does nothing, however often', () => { const { w, m } = cell(); run(w, 400, mash); assert.equal(m.knocked, 0); assert.equal(m.part, 'taps'); });
test('she draws herself first, and him only when he is gone', () => {
  const { w, m } = cell(); upto(w, 'done'); assert.equal(m.child, DRAWN.child.of); assert.equal(m.father, 0); upto(w, 'calls'); assert.equal(m.father, 0); assert.equal(m.him.gone, true); upto(w, 'burns'); assert.equal(m.father, DRAWN.father.of);
});
test('in the second night he shouts in the middle of it, and after that she doesn\'t knock any more', () => {
  const { w, m } = cell(); upto(w, 'second'); const h = upto(w, 'sits'); assert.equal(cues(h, 'tap').length, 5); assert.ok(5 < NOTES); assert.deepEqual(says(h), ['papa_quiet']); const g = run(w, 500, mash, q => q.part === 'alone'); assert.equal(cues(g, 'tap').length, 0); assert.equal(m.part, 'alone'); assert.equal(w.hero.move, 'sits');
});
test('they sit with their backs to the same wall, and she could be anywhere in the world', () => { const { w, m } = cell(); upto(w, 'alone'); run(w, 60); assert.ok(m.him.x < 307 && w.hero.x > 405, 'the wall is between them'); assert.equal(m.him.face, -1); assert.equal(w.hero.face, 1); });
test('the third night takes him: chains, one tears, the other, the floor, the water, and then nothing', () => {
  const { w, m } = cell(); upto(w, 'third'); const h = upto(w, 'calls'), at = (n: string) => h.findIndex(b => b.k === 'cue' && b.name === n); const order = ['chains', 'snap', 'chainbreak', 'rbreak', 'seaplunge'].map(at); assert.ok(order.every(i => i >= 0)); assert.deepEqual([...order].sort((a, b) => a - b), order); assert.equal(m.open, true); assert.ok(!w.actors.includes(m.him)); assert.deepEqual(says(h), [], 'he doesn\'t cry out');
});
test('she knocks all of it, and longer and longer she listens, and nobody answers', () => {
  const { w } = cell(); upto(w, 'calls'); let i = 0; const at: number[] = [], pad = dreamer(), h = run(w, 4000, (q, k) => { i = k; return pad(q, k); }, m => { if (m.knocked > at.length) at.push(i); return m.part === 'father'; }); assert.equal(cues(h, 'tap').length, NOTES); assert.deepEqual(says(h), []); assert.equal(cues(h, 'chains').length, 0); const gaps = at.slice(1).map((t, k) => t - at[k]); assert.ok(gaps[gaps.length - 1] > gaps[0] + 20, gaps.join());
});
test('the light only ever gets less, until it is dark, and in the dark she knocks once more, softly', () => {
  const { w, m } = cell(); let least = 9; const bot = dreamer(); run(w, 9000, bot, q => { assert.ok(q.candle <= least); least = q.candle; return q.part === 'last'; }); assert.equal(m.candle, 0); assert.equal(m.shine, 0); const h = upto(w, 'voice'), taps = cues(h, 'tap'); assert.equal(taps.length, 1); assert.ok(taps[0].level! < .5);
});
test('somebody has heard her: it promises him, she asks whether it is him, and whoever plays has to go into the light', () => {
  const { w, m } = cell(); upto(w, 'voice'); const h = run(w, 2000, () => ({})); assert.deepEqual(says(h), ['demon_him', 'girl_papa']); assert.equal(m.part, 'light'); assert.deepEqual(m.shows(w)!.keys, ['on']); const g = upto(w, 'over'); assert.ok(Math.abs(w.hero.x - CELL.light) < 6); assert.deepEqual(['pact', 'burst', 'ocry'].map(n => cues(g, n).length), [1, 1, 1]); assert.equal(g.filter(b => b.k === 'woke').length, 1); run(w, 200, mash); assert.equal(m.part, 'over'); assert.equal(MOVES.girl[w.hero.move].steps[0].gone, true, 'nobody is in there any more');
});
test('it takes a good minute, and any order of keys comes to its end', () => {
  const { w } = cell(); const n = { i: 0 }, bot = dreamer(); run(w, 9000, (q, i) => { n.i = i; return bot(q, i); }, m => m.part === 'over'); assert.ok(n.i > 3300 && n.i < 6000, String(n.i));
  for (let s = 1; s < 6; s++) { const { w, m } = cell(s); let r = s * 77 + 5; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let x = 0, z = 0, left = 0; run(w, 24000, () => { if (left-- <= 0) { left = 10 + rnd() * 70; x = Math.floor(rnd() * 3) - 1; z = Math.floor(rnd() * 3) - 1; } return { x, z, attack: rnd() < .12, jump: rnd() < .03, guard: rnd() < .03 }; }, q => q.part === 'over'); assert.equal(m.part, 'over', 'seed ' + s + ' stuck in ' + m.part); }
});
test('the picture tale is gone, what it did for the game is still done, and everything it needs is there', () => {
  assert.ok(!('waited' in TALES)); const src = readFileSync('src/papa/main.ts', 'utf8'); assert.match(src, /her: \(\) => remember\('hers', \(\) => \{ reached\(save, 'song'\); enter\('deep', \{ half: 'song', intro: true \}\); \}\)/); for (const f of ['cold', 'warm', 'moon', 'after', 'chalk']) assert.ok(existsSync(`public/papa/art/hers-${f}.webp`), f);
  const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes, used = [...readFileSync('src/papa/wait.ts', 'utf8').matchAll(/(?:cue\('|name: ')(\w+)'/g)].map(m => m[1]); assert.ok(used.length > 14); for (const n of used) assert.ok(n in list, n);
});
