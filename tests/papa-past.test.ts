// What he remembers (src/papa/past.ts): hide and seek in the golden reeds (hide.ts), flat stones by the water (cove.ts), and the way home with her in his arms, once without her and once with her (carry.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BEAR, COVE, HIDE } from '../src/papa/kin';
import { TALES } from '../src/papa/tale';
import { note, NOTES } from '../src/papa/tune';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { dreamer } from './papa-player';

const run = (w: World, ticks: number, pad: (w: World, i: number) => Partial<Pad> = () => ({}), till: (w: World) => boolean = () => false): Beat[] => { const out: Beat[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step({ ...REST, ...pad(w, i) }); out.push(...w.beats); w.beats = []; } return out; };
const says = (h: Beat[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []), cues = (h: Beat[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []);
const hide = (seed = 3) => { const w = new World('hide', { seed, past: 'hide', from: { x: 2640, z: 20, cam: 2300 } }); return { w, m: w.hide! }; }, cove = (seed = 3) => { const w = new World('cove', { seed, past: 'cove' }); return { w, m: w.cove! }; };
const home = (past: 'lost' | 'carry', seed = 3) => { const w = new World('home', { seed, past }); return { w, m: w.carry! }; };
/** He plays it as somebody would who looks and listens, until he wakes. */
const through = (w: World, most = 6000) => { const bot = dreamer(); let up = false; const h = run(w, most, (q, i) => bot(q, i), q => { up ||= q.past!.shows !== undefined && (q.hide?.part ?? q.cove?.part ?? q.carry?.part) === 'over'; return up; }); return h; };

test('in what he remembers nobody can be hurt, and there is nothing to fight', () => {
  for (const { w } of [hide(), cove(), home('lost'), home('carry')]) { assert.ok(w.quiet && w.past); assert.equal(w.hero.who, w.carry ? 'pair' : 'dad'); const h = through(w); assert.equal(w.hero.hp, w.hero.max); assert.equal(w.foes().length, 0); assert.ok(!w.over); assert.equal(h.filter(b => b.k === 'woke').length, 1); assert.deepEqual(run(w, 60).filter(b => b.k === 'woke'), []); }
});

/* ---------- hide and seek ---------- */
test('he closes his eyes as long as the key is held, and counts to five', () => {
  const { w, m } = hide(); run(w, 60); assert.equal(m.shut, 0); assert.equal(m.part, 'asks'); let dark = 0; const h = run(w, 330, () => { dark = Math.max(dark, m.shut); return { guard: true }; }, () => m.part === 'seeks'); assert.deepEqual(says(h).filter(n => /^papa/.test(n)), ['papa_n1', 'papa_n2', 'papa_n3', 'papa_n4', 'papa_n5']); assert.equal(dark, 1); assert.equal(m.girl.move, 'hid');
  assert.ok(cues(h).includes('titter'), 'he can hear where she is'); assert.equal(m.part, 'seeks', 'and at five he looks, whatever is held');
});
test('whoever looks too early is caught at it, twice, and then he keeps them shut by himself', () => {
  const { w, m } = hide(); let caught = 0; const h: Beat[] = []; for (let k = 0; k < 3; k++) { h.push(...run(w, 400, () => ({ guard: true }), () => m.part === 'counts')); h.push(...run(w, 60, () => ({ guard: true }))); h.push(...run(w, 40, () => ({}), () => m.part === 'peeked')); if (m.part === 'peeked') { caught++; assert.ok(!w.now(m.girl).gone, 'and there she stands'); assert.ok(m.clumps.every(c => Math.abs(c.x - m.girl.x) > 20 || c.z < m.girl.z), 'where one can see her'); h.push(...run(w, 400, () => ({}), () => m.part === 'asks')); } }
  assert.equal(caught, 2); assert.equal(says(h).filter(n => n === 'girl_peeked').length, 2); assert.equal(m.part, 'counts'); run(w, 300, () => ({}), () => m.part === 'seeks'); assert.equal(m.part, 'seeks');
});
test('he finds her twice, the third time she has been behind him the whole time', () => {
  for (const seed of [1, 4]) {
    const { w, m } = hide(seed), h = through(w); h.push(...run(w, 1)); const s = says(h); assert.equal(m.part, 'over'); assert.equal(m.round, 3); assert.equal(s.filter(n => n === 'girl_here').length, 1); assert.ok(s.indexOf('wife_unseen') > 0 && s.indexOf('wife_unseen') < s.indexOf('girl_here'), 'her mother has seen it'); assert.equal(w.hero.who, 'pair'); assert.ok(m.girl.gone); assert.equal(w.hero.move, 'held');
    assert.ok(m.clumps.every(c => Math.abs(c.x - w.hero.x) > 60), 'and nothing stands in front of them');
  }
});
test('when he opens the wrong reeds her mother shows him the right ones', () => {
  const { w, m } = hide(), bot = dreamer(); run(w, 3000, (q, i) => bot(q, i), () => m.part === 'seeks' && m.round === 2 && m.girl.move === 'hid'); const at = m.clumps.find(c => Math.hypot(c.x - 2398, c.z - 8) < 12)!; w.hero.x = at.x + 30; w.hero.z = at.z; w.hero.face = -1; const h = run(w, 60, (_, i) => ({ attack: i === 2 })); assert.ok(says(h).includes('papa_nothere')); assert.equal(m.wife.move, 'call'); assert.ok(m.wife.x === HIDE.wife && m.wife.face === -1);
});
test('what she says there he hears once more on the other side of the wall', () => { const n = TALES.wall.notes.find(q => q.voice === 'girl_here')!; assert.ok(n && n.ghost); assert.ok(n.at > TALES.wall.stops![0].at && n.at < TALES.wall.shots[1].at); });

/* ---------- flat stones ---------- */
test('every touch is the next note of their song, and she counts as well as she can', () => {
  const { w, m } = cove(), bot = dreamer(), h = run(w, 1200, (q, i) => bot(q, i), () => m.part === 'far'); assert.equal(m.part, 'far'); assert.deepEqual(says(h), ['girl_n1', 'girl_n2', 'girl_n3', 'girl_n4', 'girl_n5', 'girl_n6']);
  const harp = h.flatMap(b => b.k === 'cue' && b.name === 'harp' ? [b.pitch] : []); assert.deepEqual(harp, COVE.far.map((_, i) => note(i))); assert.equal(harp.length, NOTES - 1, 'the last one is missing');
  const rest = run(w, 4000, (q, i) => bot(q, i), () => m.part === 'alone'); assert.deepEqual(rest.flatMap(b => b.k === 'cue' && b.name === 'harp' ? [b.pitch] : []), [note(NOTES - 1)], 'until he throws one after hers');
});
test('too early or not at all, and the stone goes down; every one makes it easier', () => {
  const { w, m } = cove(); const once = (press: (left: number) => boolean) => { run(w, 400, () => ({}), () => m.part === 'asks' && !/picks|throws/.test(w.hero.move)); run(w, 20); run(w, 80, (_, i) => ({ attack: i === 1 }), () => !!m.stone); let got = 0; run(w, 200, () => { const s = m.stone; const p = !!s && s.hit === null && press(s.long - s.t); if (p) got++; return { attack: p }; }, () => !m.stone); return m.count; };
  assert.equal(once(() => false), 0); assert.equal(once(l => l === 30), 0, 'a wild press is a lost stone'); let wide = 0; run(w, 60); run(w, 80, (_, i) => ({ attack: i === 1 }), () => !!m.stone); run(w, 60, () => { if (m.now()) wide++; return {}; }, () => !m.stone); assert.ok(wide > 18, `${wide}`);
  for (let k = 0; k < 3; k++) once(() => false); assert.equal(m.part, 'asks'); assert.ok(cove().m.part === 'asks');
});
test('she calls her mother, and nobody answers', () => {
  const { w, m } = cove(), bot = dreamer(); assert.ok(!w.actors.some(a => a.who === 'wife'), 'there is only a hole'); run(w, 1500, (q, i) => bot(q, i), () => m.part === 'calls'); const h = run(w, 2000, () => ({}), () => m.part === 'hers'); assert.deepEqual(says(h), ['girl_look']); assert.ok(h.length < 40); assert.equal(m.tune(w)[1], 0, 'and nobody plays');
  const d = run(w, 700); assert.deepEqual(says(d), ['girl_where', 'papa_down', 'girl_dark']); assert.equal(m.part, 'dark', 'she waits for him'); assert.deepEqual(m.shows(w)!.keys, ['blade']); assert.deepEqual(says(run(w, 600)), [], 'as long as it takes');
  const l = run(w, 900, (_, i) => ({ attack: i === 4 }), () => m.part === 'over'); assert.deepEqual(says(l), ['girl_alone']); assert.equal(w.hero.who, 'pair'); assert.ok(m.girl.gone, 'she has taken his hand');
});
test('he can walk along the water but not into it, and the nearer he comes to where she isn\'t, the quieter it gets', () => {
  const { w, m } = cove(); run(w, 30); const loud = m.tune(w)[1]; run(w, 600, () => ({ x: 1, z: -1 })); assert.ok(w.hero.x <= COVE.wife - 40 && w.hero.x > COVE.wife - 60); assert.ok(w.hero.z >= 3); assert.ok(loud > .5 && m.tune(w)[1] < .05); run(w, 900, () => ({ x: -1, z: 1 })); assert.ok(w.hero.x >= COVE.cam + 34); assert.ok(w.hero.z <= 40);
  run(w, 80, (_, i) => ({ attack: i === 1 }), () => !!m.stone); assert.ok(m.stone!.to[0] > w.hero.x, 'and from everywhere he throws toward the sun');
});

test('when both of them sink he hears once more what she said about the two stones', () => { const n = TALES.sink.notes.find(q => q.voice === 'girl_alone')!, hold = TALES.sink.stops![0].at; assert.ok(n && n.ghost); assert.ok(n.at > hold + 8 && n.at < TALES.sink.len - 3); assert.ok(TALES.sink.notes.every(q => q.cue !== 'beat' || q.at < n.at - .1 || q.at > n.at + 1.75), 'between two heartbeats'); });

/* ---------- the way home ---------- */
test('she asks and he answers, she calls and her mother answers', () => {
  const { w, m } = home('carry'), h = through(w); assert.deepEqual(says(h), ['girl_home', 'papa_almost', 'wife_in', 'girl_mama', 'wife_here']); assert.equal(m.part, 'over'); assert.ok(w.now(w.hero).gone && w.now(m.wife!).gone, 'they are all in there'); assert.ok(h.some(b => b.k === 'cue' && b.name === 'harp' && b.pitch === note(NOTES - 1)), 'and the song has its last note');
});
test('he goes in when whoever plays wants to, not before', () => {
  const { w, m } = home('carry'), bot = dreamer(); run(w, 3000, (q, i) => bot(q, i), () => m.part === 'meets'); assert.equal(m.part, 'meets'); const h = run(w, 1500); assert.deepEqual(says(h), ['girl_mama', 'wife_here']); assert.equal(m.part, 'meets'); assert.equal(m.leaf, 0); assert.deepEqual(m.shows(w)!.keys, ['up']); assert.equal(m.wife!.move, 'idle'); assert.ok(m.back, 'her mother has made room for them');
  run(w, 2, () => ({ z: -1 })); assert.equal(m.part, 'in'); run(w, 200, () => ({}), () => m.part === 'looks'); assert.ok(w.now(w.hero).gone); assert.equal(m.wife!.move, 'watches', 'she looks after them');
});
test('the door closes slowly in front of whoever plays, with the wood falling into it when one hears it, then it gets dark in there', () => {
  const { w, m } = home('carry'), bot = dreamer(); run(w, 3000, (q, i) => bot(q, i), () => m.part === 'looks'); let from = 0, shut = 0, dark = 0, last = 0; const seen: number[] = [];
  for (let i = 1; i < 900 && m.part !== 'over'; i++) { w.step({ ...REST }); for (const b of w.beats) if (b.k === 'cue') { if (b.name === 'latch') from = i; if (b.name === 'harp') last = i; } w.beats = []; if (seen[seen.length - 1] !== m.leaf) seen.push(m.leaf); if (m.leaf > 0 && m.leaf < 8) assert.ok(!w.now(m.wife!).gone, 'she stands in what is left of it'); if (!shut && m.leaf === 8) shut = i; if (!dark && !m.light) dark = i; }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.ok(Math.abs((shut - from) / 60 - 1.15) < .04, `${(shut - from) / 60}`); assert.ok(shut < last && last < dark, 'the note comes through the shut door, before the light goes out');
});
test('the first time he is alone with what he carries: nobody asks, nobody calls, and then he no longer knows whose door that is', () => {
  const { w, m } = home('lost'); assert.ok(!m.wife); assert.deepEqual(m.tune(w), ['', 0, 1]); const bot = dreamer(); run(w, 3000, (q, i) => bot(q, i), () => m.part === 'asks'); assert.ok(m.still && Math.abs(w.hero.x - BEAR.asks) < 3, 'he stops where she asked him'); const x = w.hero.x; run(w, 100, () => ({ x: 1 })); assert.equal(w.hero.x, x);
  const h = run(w, 3000, (q, i) => bot(q, i), () => m.part === 'over'); assert.deepEqual(says(h), []); assert.deepEqual(cues(h).filter(n => n === 'ashen'), ['ashen', 'ashen']); assert.equal(m.gone, 1); assert.equal(w.hero.who, 'dad'); assert.ok(!m.light); assert.ok(w.hero.x < BEAR.he - 80 && w.hero.face === -1 && m.up === 0, 'away from it');
});
test('the step is only in front of the door, and he cannot leave the street', () => {
  for (const past of ['lost', 'carry'] as const) { const { w, m } = home(past); run(w, 300, () => ({ x: -1, z: -1 })); assert.equal(m.part, 'way'); assert.ok(w.hero.x >= BEAR.from - 80); assert.equal(m.up, 0); assert.ok(w.hero.z >= 6); run(w, 2600, () => ({ x: 1, z: 0 })); assert.equal(m.part, 'on'); assert.ok(w.hero.x <= BEAR.he + 24); assert.deepEqual(m.shows(w)!.keys, ['up']); }
});
