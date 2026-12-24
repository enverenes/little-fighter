// The night on the raft (src/papa/raft.ts) and what lives under it (maw.ts): a question he can't answer, those who climb, and a light that isn't a window.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { facing, GLOWS } from '../src/papa/angler';
import { RAFT } from '../src/papa/kin';
import { MOVES } from '../src/papa/moves';
import { mend, POINTS, reached } from '../src/papa/save';
import { BOARD, REST, World, type Beat, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> }, frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
type Heard = Beat & { at: number };
/** Lets it run, and keeps what there was to be seen and heard. */
const run = (w: World, ticks: number, pad: (w: World, i: number) => Pad = () => REST, till: (w: World) => boolean = () => false): Heard[] => { const out: Heard[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step(pad(w, i)); out.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; } return out; };
const says = (h: Heard[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []), cues = (h: Heard[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []);
/** Somebody who does what he is shown, as far as this part of the night. */
const upTo = (part: string, seed = 3) => { const w = new World('raft', { seed, intro: true, gifts: ['bell', 'chain'] }), play = player(seed); const heard = run(w, 14000, q => play(q), q => q.raft!.part === part); assert.equal(w.raft!.part, part); return { w, heard, play }; };
/** The beast, at once, and what it does first. */
const beast = (want: string, end: -1 | 1 = 1, seed = 4) => { const w = new World('raft', { seed, wave: 3 }), m = w.raft!.maw; run(w, 50); m.want = want as never; m.end = end; m.a!.wait = 50; return { w, m, h: w.hero, r: w.raft! }; };

test('it is quiet on the water, and then the mast comes loose, and he has a piece of wood on him that fits', () => {
  const w = new World('raft', { intro: true }), r = w.raft!; assert.ok(w.quiet); assert.equal(w.mood, 'hope'); assert.ok(w.lad); assert.equal(w.boss, null); const h = run(w, 600, () => REST, () => r.part === 'loose' && r.t > 330); assert.deepEqual(says(h), []); assert.ok(r.loose); assert.ok(cues(h).filter(n => n === 'creak').length >= 2, 'it knocks, again and again'); assert.equal(w.lad.a.move, 'point'); assert.equal(w.lad.a.face, -1, 'he points at it'); const t = w.yard!.get('mast')!; assert.equal(t.with, 'i_twig', 'what he does it with');
  w.hero.x = RAFT.mast; w.hero.z = 20; const s = run(w, 700, (_, i) => ({ ...REST, attack: i === 2 }), q => q.raft!.part === 'asks'); assert.deepEqual(says(s), [], 'nobody says again, again, papa'); for (const n of ['splint', 'clack']) assert.ok(cues(s).includes(n), n); assert.equal(r.wood, 'broken'); assert.ok(!r.loose, 'and now it holds');
});
test('the boy picks up what is left of it, and then he asks what she is like', () => {
  const { w } = upTo('asks'), r = w.raft!, l = w.lad!, y = w.yard!; assert.ok(y.get('hilt')); assert.equal(y.get('hilt')!.y, 0, 'it lies there'); const h = run(w, 90); assert.ok(r.kept); assert.equal(y.get('hilt'), undefined); assert.equal(l.a.move, 'sad'); assert.deepEqual(says(h), []); assert.deepEqual(says(run(w, 150)), ['boy_like']); assert.ok(Math.abs(l.a.x - w.hero.x) < 90); assert.equal(Math.sign(w.hero.x - l.a.x), l.a.face, 'he looks at him'); assert.ok(r.way > .04, 'and they are on their way');
});
test('and if he leaves the mast alone he goes to it all the same, after a while', () => { const w = new World('raft', { intro: true }), r = w.raft!; run(w, 3000, () => REST, () => r.part === 'asks'); assert.equal(r.part, 'asks'); assert.equal(r.wood, 'broken'); assert.ok(Math.abs(w.hero.x - RAFT.mast - 20) < 16, `${w.hero.x}`); });
test('as long as he holds the key he says what he still knows, and where the rest should be there is only the sea', () => {
  const { w } = upTo('asks'), r = w.raft!; run(w, 330); const t = w.yard!.get('says')!; assert.equal(t.how, 'guard'); assert.ok(t.need < 400); const h = run(w, 700, () => ({ ...REST, guard: true }), () => r.part === 'told'); assert.deepEqual(says(h), ['papa_small'], 'once, however long he holds it'); const on = run(w, 420); assert.deepEqual(on.filter(b => b.k === 'past').map(b => b.k === 'past' && b.of), ['cove'], 'he sees her for a while'); assert.deepEqual(says(on), ['papa_like'], 'and nobody buys anything here'); assert.equal(w.lad!.a.move, 'sad');
});
test('and if he says nothing at all, the boy doesn\'t ask again', () => {
  const { w } = upTo('asks'), r = w.raft!; const h = run(w, 1600, () => REST, () => r.part === 'told'); assert.equal(r.part, 'told'); h.push(...run(w, 420)); assert.deepEqual(says(h), ['boy_like', 'papa_like']); assert.equal(w.lad!.a.move, 'sad'); assert.equal(w.yard!.get('says'), undefined);
});
test('something knocks from below, and then they climb over both edges', () => {
  assert.ok(BOARD.slice(1).every(v => v.foes.some(f => f[1] < 30) && v.foes.some(f => f[1] >= 30) && v.foes.some(f => f[0] < 0) && v.foes.some(f => f[0] > 0)), 'from behind and from the front, from the left and from the right');
  const { w } = upTo('told'), r = w.raft!, h = run(w, 900, () => REST, () => r.part === 'board'); assert.equal(cues(h).filter(n => n === 'under').length, 3); assert.equal(w.quiet, false); assert.equal(w.wave, 1);
  let low = 0; const seen = new Set<boolean>(); run(w, 160, () => REST, () => { for (const a of w.foes()) { low = Math.min(low, a.y); const c = r.climbs.get(a.id); if (c) { seen.add(c.back); assert.equal(a.move, 'rise'); } else assert.ok(a.y >= 0, 'and nobody hangs on the edge for good'); } return false; }); assert.deepEqual([...seen].sort(), [false, true]); assert.ok(low < -30);
});
test('nobody walks on water', () => {
  for (const seed of [2, 5]) { const { w, play } = upTo('board', seed), r = w.raft!; run(w, 5000, q => play(q), q => { for (const a of [...q.foes(), q.hero, q.lad!.a]) if (!r.climbs.has(a.id)) assert.ok(a.x >= RAFT.from - 1 && a.x <= RAFT.to + 1 && a.z >= RAFT.back - 3 && a.z <= RAFT.front + 3, `${a.who} ${a.move} ${a.x | 0} ${a.z | 0}`); return r.part === 'calm'; }); assert.equal(r.part, 'calm'); assert.ok(w.quiet); }
});
test('whoever is thrown over the end falls in, but he doesn\'t', () => {
  const w = new World('raft', { seed: 2, wave: 1 }), r = w.raft!; run(w, 160); const h = w.hero, f = w.foes().find(a => !r.climbs.has(a.id) && a.y >= 0)!; f.x = RAFT.to - 30; f.y = 6; f.vy = 5; f.vx = 3; w.set(f, 'thrown'); const heard = run(w, 60); assert.ok(f.gone); assert.equal(r.over, 1); assert.ok(cues(heard).includes('seaplunge'));
  h.x = RAFT.to - 30; h.y = 6; h.vy = 5; h.vx = 5; w.set(h, 'thrown'); run(w, 60); assert.ok(h.x <= r.hi && h.hp > 0);
});
test('a light comes over the water like a window at home, the boy waves, and he reaches for it', () => {
  const { w } = upTo('light'), r = w.raft!; assert.ok(w.quiet); let last = -1; const h = run(w, 470, () => REST, () => { if (r.shine !== null) { assert.ok(r.shine >= last); last = r.shine; } return false; }); assert.equal(r.shine, 1); assert.equal(w.lad!.a.move, 'wave'); assert.deepEqual(says(h), []); const t = w.yard!.get('light')!; assert.equal(t.pose, 'grasp');
  const play = player(3); run(w, 700, q => play(q), () => r.part === 'dark'); assert.ok(w.scene); run(w, 40); assert.equal(r.shine, null, 'it goes out'); const s = run(w, 400, () => REST, () => !w.scene); assert.ok(cues(s).includes('mawcry')); assert.equal(r.part, 'maw'); assert.equal(w.hero.hp, w.hero.max); assert.equal(w.boss, r.maw.a); assert.equal(r.maw.a!.move, 'over');
});
test('and if he doesn\'t trust it, it comes all the same', () => { const { w } = upTo('light'), r = w.raft!; run(w, 2000, () => REST, () => r.part === 'dark'); assert.equal(r.part, 'dark'); });
test('it bites into the end of the raft: whoever stands there is hit, and whoever doesn\'t can reach it while its teeth are stuck', () => {
  const { w, m, h } = beast('bite'); h.x = 740; run(w, 200, () => REST, () => m.a!.move === 'stuck'); assert.ok(h.hp < h.max, 'he stood there');
  const b = beast('bite'); b.h.x = 640; run(b.w, 200, () => REST, () => b.m.a!.move === 'stuck'); assert.equal(b.h.hp, b.h.max); const was = b.m.a!.hp; run(b.w, 110, (_, i) => ({ ...REST, x: i < 70 ? 1 : 0, attack: i > 34 && i % 12 === 0 })); assert.ok(b.m.a!.hp < was - 20, String(was - b.m.a!.hp)); assert.ok(b.h.x <= b.m.a!.x - 80, 'nobody walks through its teeth');
});
test('before it comes one sees and hears at which end', () => {
  const { w, m } = beast('bite', -1); const h = run(w, 60, () => REST, () => m.a!.move !== 'idle'); assert.ok(cues(h).includes('creak')); const b = beast('bite', -1); run(b.w, 25); assert.ok(b.m.told); assert.equal(b.w.lad!.a.move, 'point'); assert.equal(b.w.lad!.a.face, -1);
});
test('it breathes in and takes everything along, unless something gets stuck in its throat', () => {
  const pull = beast('suck'); pull.h.x = 600; run(pull.w, 130, () => REST, () => pull.m.a!.move === 'suck' && pull.m.a!.step === 1); const from = pull.h.x; run(pull.w, 60); assert.ok(pull.h.x > from + 50, 'he is drawn in'); const held = beast('suck'); held.h.x = 600; run(held.w, 130, () => REST, () => held.m.a!.move === 'suck' && held.m.a!.step === 1); const at = held.h.x; run(held.w, 60, () => ({ ...REST, guard: true })); assert.ok(held.h.x - at < pull.h.x - from, 'whoever braces himself less');
  const cut = beast('suck'); cut.h.x = 740; run(cut.w, 130, () => REST, () => cut.m.a!.move === 'suck' && cut.m.a!.step === 1); run(cut.w, 104, (_, i) => ({ ...REST, attack: i % 12 === 0 }), () => cut.m.a!.move === 'gasp'); assert.equal(cut.m.a!.move, 'gasp');
});
test('twice it takes a piece of the raft along, and puts out the lantern', () => {
  const { w, m, h, r } = beast('bite'); const wound = (to: number) => { const a = m.a!; a.hp = to + 1; w.hurt(a, { dmg: 4, from: 0, to: 1, depth: 1, push: 0 }, h, 1); }; h.x = 640; run(w, 200, () => REST, () => m.a!.move === 'stuck'); wound(400); assert.equal(m.third, 1); assert.equal(m.a!.move, 'hurt'); run(w, 700, () => REST, () => r.lost[0] || r.lost[1]); assert.equal(Number(r.lost[0]) + Number(r.lost[1]), 1); run(w, 90); assert.ok(h.x > r.lo - 1 && h.x < r.hi + 1); assert.ok(r.lamp);
  run(w, 900, () => { h.hp = h.max; return REST; }, () => m.a!.move === 'stuck' || m.a!.move === 'crash'); wound(200); assert.equal(m.third, 2); run(w, 60); assert.equal(r.lamp, false); run(w, 260); assert.ok(r.dark > .4); run(w, 3000, () => { h.hp = h.max; return REST; }, () => r.lost[0] && r.lost[1]); assert.ok(r.lost[0] && r.lost[1]); assert.ok(r.hi - r.lo > 300, 'the middle holds');
});
test('in the dark there is only its lantern, and whoever strikes that has it', () => {
  const { w, m, h } = beast('lure'); m.third = 2; h.x = 730; run(w, 100, () => REST, () => m.a!.move === 'lure' && m.a!.step === 1); assert.equal(h.hp, h.max); run(w, 90, (q, i) => ({ ...REST, x: q.hero.x < 745 ? 1 : 0, attack: i % 12 === 5 }), () => m.a!.move !== 'lure'); assert.equal(m.a!.move, 'gasp');
  const late = beast('lure'); late.m.third = 2; late.h.x = 770; run(late.w, 220, () => REST, () => late.m.a!.move === 'stuck'); assert.ok(late.h.hp < late.h.max, 'whoever only looks at it is bitten');
});
test('his great blow isn\'t wasted on water', () => {
  const { w, m } = beast('bite'); w.rage = 100; run(w, 6, (_, i) => ({ ...REST, rage: i === 2 })); assert.ok(m.deep); assert.equal(w.great, null); run(w, 200, () => REST, () => m.a!.move === 'stuck'); run(w, 6, (_, i) => ({ ...REST, rage: i === 2 })); assert.ok(w.great); run(w, 400, () => REST, () => !w.great); assert.equal(m.a!.move, 'gasp', 'and it lies there afterwards');
  const f = beast('over'); f.w.rage = 100; run(f.w, 300, () => REST, () => f.m.a!.move === 'crash'); f.h.hp = f.h.max; run(f.w, 60, () => REST, () => /^(idle|hand)$/.test(f.h.move)); run(f.w, 6, (_, i) => ({ ...REST, rage: i === 2 })); if (f.w.great) { run(f.w, 60, () => REST, () => f.m.a!.move === 'recoil'); assert.ok(facing(f.m.a!.move), 'it lies there as it lay'); }
});
test('what is left of it is a lantern, he hangs it on the mast, the boy sleeps, and they land', () => {
  const { w, heard, play } = upTo('won', 5), r = w.raft!; assert.ok(heard.length); assert.equal(r.lamp, false); run(w, 3000, q => play(q), () => r.carries); assert.ok(r.carries); run(w, 900, q => play(q), () => r.lamp); assert.ok(r.lamp && !r.carries); run(w, 700, q => play(q), () => r.part === 'lands'); assert.equal(w.lad!.a.move, 'sleep'); assert.ok(w.yard!.get('hilt'), 'it lies next to him'); assert.equal(w.over, false);
  const h = run(w, 2000, q => play(q), () => w.over); assert.ok(cues(h).includes('raftbump')); assert.ok(h.some(b => b.k === 'cleared')); assert.ok(w.hero.x > RAFT.right + 100, 'on his own feet');
});
test('a player gets through the whole night, and from every fight he had reached', () => {
  for (const wave of [0, 1, 2, 3]) for (const seed of [1, 2]) { const w = new World('raft', { seed, gifts: ['bell', 'chain'], ...(wave ? { wave } : { intro: true }) }), play = player(seed + wave * 7, { skill: .85 }); const h = run(w, 20000, q => play(q), q => q.over); assert.ok(h.some(b => b.k === 'cleared'), `${wave} ${seed}: ${w.raft!.part} ${w.hero.hp | 0}`); }
});
test('it lies between the prison and the tower, and old saves find their place', () => {
  assert.equal(POINTS[POINTS.indexOf('out') + 1], 'raft'); assert.equal(POINTS[POINTS.indexOf('raft') + 1], 'foundry'); const s = mend({}); reached(s, 'raft', 3); assert.equal(s.at, 'raft'); assert.equal(s.wave, 3); assert.equal(mend(JSON.parse(JSON.stringify(s))).at, 'raft');
});
test('everything on it is painted, and everything can be heard', () => {
  for (const n of ['left', 'mid', 'right', 'sl', 'sr', 'mast', 'lamp']) assert.equal(frames.raft[n]?.length, 6, n); for (const n of ['maw', 'raft', 'evening']) assert.ok(list.loops[n] > 5, n); for (const n of ['raftbump', 'spurt', 'plank', 'mawopen', 'mawsnap', 'mawcry', 'mawhurt', 'mawtear', 'mawslap', 'mawsigh']) assert.ok(n in list.takes, n);
  for (const [name, m] of Object.entries(MOVES.angler)) for (const s of m.steps) if (!s.gone) assert.ok(frames.angler[s.pic], `${name} ${s.pic}`); for (const pic of Object.keys(GLOWS)) assert.ok(frames.angler[pic], pic);
});
