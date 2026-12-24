// What he remembers (src/papa/past.ts): hide and seek in the golden reeds (hide.ts), and flat stones by the water (cove.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COVE, HIDE } from '../src/papa/kin';
import { TALES } from '../src/papa/tale';
import { note, NOTES } from '../src/papa/tune';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { dreamer } from './papa-player';

const run = (w: World, ticks: number, pad: (w: World, i: number) => Partial<Pad> = () => ({}), till: (w: World) => boolean = () => false): Beat[] => { const out: Beat[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step({ ...REST, ...pad(w, i) }); out.push(...w.beats); w.beats = []; } return out; };
const says = (h: Beat[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []), cues = (h: Beat[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []);
const hide = (seed = 3) => { const w = new World('hide', { seed, past: 'hide', from: { x: 2640, z: 20, cam: 2300 } }); return { w, m: w.hide! }; }, cove = (seed = 3) => { const w = new World('cove', { seed, past: 'cove' }); return { w, m: w.cove! }; };
/** He plays it as somebody would who looks and listens, until he wakes. */
const through = (w: World, most = 6000) => { const bot = dreamer(); let up = false; const h = run(w, most, (q, i) => bot(q, i), q => { up ||= q.past!.shows !== undefined && (q.hide?.part ?? q.cove?.part) === 'over'; return up; }); return h; };

test('in what he remembers nobody can be hurt, and there is nothing to fight', () => {
  for (const { w } of [hide(), cove()]) { assert.ok(w.quiet && w.past); assert.equal(w.hero.who, 'dad'); const h = through(w); assert.equal(w.hero.hp, w.hero.max); assert.equal(w.foes().length, 0); assert.ok(!w.over); assert.equal(h.filter(b => b.k === 'woke').length, 1); assert.deepEqual(run(w, 60).filter(b => b.k === 'woke'), []); }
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
