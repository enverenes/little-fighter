// The market of shells (src/papa/market.ts): what strangers have lost, buyers who hear and don't see (ears.ts), a laugh he doesn't know any more, and the one who comes to get it (hoard.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LIFE } from '../src/papa/hoard';
import { MART } from '../src/papa/kin';
import { MOVES } from '../src/papa/moves';
import { mend, POINTS, reached } from '../src/papa/save';
import { REST, STALLS, World, type Beat, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> }, frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
type Heard = Beat & { at: number };
/** Lets it run, and keeps what there was to be seen and heard. */
const run = (w: World, ticks: number, pad: (w: World, i: number) => Pad = () => REST, till: (w: World) => boolean = () => false): Heard[] => { const out: Heard[] = []; for (let i = 0; i < ticks && !till(w); i++) { w.step(pad(w, i)); out.push(...w.beats.map(b => ({ ...b, at: i }))); w.beats = []; } return out; };
const says = (h: Heard[]) => h.flatMap(b => b.k === 'voice' ? [b.name] : []), cues = (h: Heard[]) => h.flatMap(b => b.k === 'cue' ? [b.name] : []);
const GIFTS = ['bell', 'chain', 'ember'];
/** Somebody who does what he is shown, as far as this part of the market. */
const upTo = (part: string, seed = 3) => { const w = new World('shells', { seed, intro: true, gifts: GIFTS }), play = player(seed, { skill: .9 }); const heard = run(w, 14000, q => play(q), q => q.market!.part === part && !q.scene); assert.equal(w.market!.part, part); return { w, heard, play }; };
/** The Collector, awake, and what he does first. */
const lord = (want: string, x = 1900, seed = 4) => { const w = new World('shells', { seed, wave: 2, gifts: GIFTS }), m = w.market!.hoard, a = m.a; run(w, 130, () => { a.wait = 60; return REST; }); a.x = 1660; a.z = 40; a.face = 1; w.hero.x = x; w.hero.z = 40; w.hero.face = -1; a.move = ''; w.set(a, want); return { w, m, a, h: w.hero }; };
const wound = (w: World, a: World['hero'], to: number) => { a.hp = to + 1; w.hurt(a, { dmg: 4, from: 0, to: 1, depth: 1, push: 0 }, w.hero, 1); };

test('the boy has fallen asleep over a shell, wakes frightened, and then he knows him', () => {
  const w = new World('shells', { intro: true, gifts: GIFTS }), m = w.market!; assert.ok(w.quiet); assert.equal(w.mood, 'hope'); assert.equal(w.foes().length, 0); assert.equal(w.actors.filter(a => a.who === 'listener').length, 4, 'and four are standing there'); run(w, 30); assert.equal(w.lad!.a.move, 'sleep'); assert.equal(m.part, 'waits');
  run(w, 200, () => ({ ...REST, x: 1 }), () => !!w.scene); assert.equal(m.part, 'stalls'); const seen = new Set<string>(); run(w, 400, () => REST, () => { seen.add(w.lad!.a.move); return !w.scene; }); for (const n of ['start', 'smile', 'run']) assert.ok(seen.has(n), n); run(w, 90); assert.equal(w.lad!.a.move, 'listen'); assert.ok(w.actors.filter(a => a.who === 'listener').every(a => a.move === 'wait'));
});
test('in every shell somebody talks as long as he keeps his hand there', () => {
  const w = new World('shells', { intro: true, gifts: GIFTS }), m = w.market!, h = w.hero; run(w, 700, () => ({ ...REST, x: 1 }), () => m.part === 'stalls' && !w.scene); run(w, 30); h.x = MART.ears[0] - 4; h.z = 10; const a = run(w, 60, () => ({ ...REST, attack: true })); assert.deepEqual(says(a), ['lost_piece']); assert.equal(h.move, 'hark'); assert.ok(m.hears);
  const b = run(w, 12); assert.equal(m.hears, null); assert.ok(b.some(q => q.k === 'quiet'), 'he takes it away, and it is quiet'); const t = w.yard!.things.find(q => q.name === 'shell0')!; assert.ok(!t.gone); run(w, 260, () => ({ ...REST, attack: true })); assert.ok(t.gone);
  run(w, 120); h.x = MART.ears[1] - 4; const c = run(w, 420, (_, i) => ({ ...REST, attack: i < 260 })); assert.deepEqual(says(c), ['lost_whistle']); assert.ok(cues(c).includes('whistle'), 'the boy can whistle, too');
});
test('he tiptoes past them, a string tears, and one after the other they turn their heads', () => {
  const { w, heard } = upTo('fight'); assert.ok(cues(heard).includes('shellbreak')); assert.equal(w.quiet, false); assert.equal(w.wave, 0); assert.equal(w.mood, 'cold'); assert.equal(w.foes().filter(a => a.who === 'listener').length, 4); assert.ok(w.yard!.things.find(t => t.name === 'rack' && t.x === MART.racks[MART.slips])!.gone);
});
test('and whoever strikes one of them has woken them himself', () => {
  const w = new World('shells', { intro: true, gifts: GIFTS }), m = w.market!; run(w, 700, () => ({ ...REST, x: 1 }), () => m.part === 'stalls' && !w.scene); const a = w.actors.find(q => q.who === 'listener')!; w.hero.x = a.x - 44; w.hero.z = a.z; w.hero.face = 1; run(w, 200, (_, i) => ({ ...REST, attack: i === 4 }), () => m.part === 'fight'); assert.equal(m.part, 'fight');
});
test('they see nothing: whoever stands still isn\'t there, and whoever runs is where he was heard', () => {
  const w = new World('shells', { wave: 1, gifts: GIFTS }), m = w.market!; run(w, 500, q => ({ ...REST, x: q.hero.x < 1330 ? 1 : 0 }), () => m.part === 'fight'); assert.equal(m.part, 'fight'); run(w, 60); const all = w.foes().filter(q => q.who === 'listener'), a = all[0]; for (const o of w.actors) if (o !== w.hero && o !== a) o.gone = true; w.actors = w.actors.filter(o => !o.gone); w.wave = 1;
  a.y = 0; a.vy = 0; a.move = ''; w.set(a, 'walk'); a.x = w.cam + 470; a.z = 60; w.hero.x = w.cam + 200; w.hero.z = 20; w.ears.forgets(a); w.ears.rings = []; run(w, 200); assert.equal(w.ears.of(a), null); assert.equal(w.hero.hp, w.hero.max);
  a.x = w.cam + 330; a.z = 20; a.move = ''; w.set(a, 'walk'); w.hero.x = w.cam + 200; run(w, 24, () => ({ ...REST, x: 1 })); run(w, 12); const k = w.ears.of(a); assert.ok(k, 'it has heard him'); const at = k!.x; assert.ok(Math.abs(at - w.hero.x) < 70); w.hero.x = w.cam + 60; run(w, 60); assert.equal(w.ears.of(a)!.x, at, 'and it goes there, not to him');
});
test('a ring runs out from every blow, and dies away', () => {
  const w = new World('shells', { wave: 1, gifts: GIFTS }), m = w.market!; run(w, 500, q => ({ ...REST, x: q.hero.x < 1330 ? 1 : 0 }), () => m.part === 'fight'); w.ears.rings = []; run(w, 30, (_, i) => ({ ...REST, attack: i === 2 })); assert.ok(w.ears.rings.some(r => r.loud)); run(w, 90); assert.equal(w.ears.rings.length, 0);
});
test('when a rack breaks everybody has to listen, and stands open', () => {
  const { w } = upTo('fight', 5), h = w.hero; run(w, 60); const rack = w.yard!.things.find(t => t.name === 'rack' && !t.gone && Math.abs(t.x - w.cam - 320) < 260)!; h.x = rack.x - 34; h.z = 12; h.face = 1; const near = w.foes().filter(a => a.who === 'listener'); for (const [i, a] of near.entries()) { a.x = rack.x + 120 + i * 20; a.z = 50; a.y = 0; a.vy = 0; a.wait = 90; a.move = ''; w.set(a, 'walk'); }
  const heard = run(w, 30, (_, i) => ({ ...REST, attack: i === 2 })); assert.ok(rack.gone); assert.equal(rack.pic, 'strings1'); assert.ok(cues(heard).includes('shellbreak')); assert.ok(says(heard).some(n => n.startsWith('lost_'))); assert.ok(near.every(a => a.move === 'open'), near.map(a => a.move).join());
});
test('nobody gets past her shell without having heard her, and he hears a woman who laughs', () => {
  const { w } = upTo('hers', 5), m = w.market!; run(w, 400, () => ({ ...REST, x: 1 })); assert.ok(w.hero.x <= MART.hers + 66); run(w, 400, q => ({ ...REST, x: q.hero.x > MART.hers ? -1 : 0, z: q.hero.z > 12 ? -1 : 0 })); const h = run(w, 320, () => ({ ...REST, attack: true }), () => m.part === 'taken'); assert.deepEqual(says(h), ['wife_laugh', 'wife_in']); assert.ok(w.scene);
  let shown = ''; const s = run(w, 1000, () => REST, () => { shown = w.yard!.things.find(t => t.name === 'hers')!.pic; return !w.scene; }); assert.equal(shown, 'conch1', 'somebody has taken it'); assert.deepEqual(says(s), ['wife_laugh']); assert.ok(cues(s).includes('hoardlaugh')); assert.equal(m.part, 'hoard'); assert.equal(w.boss, m.hoard.a); assert.ok(w.hero.x > m.hoard.a.x + 80); assert.equal(w.hero.hp, w.hero.max);
});
test('his back is hard, and in front he isn\'t', () => {
  const front = lord('idle', 1730), back = lord('idle', 1590); front.a.wait = back.a.wait = 200; const hit = { dmg: 20, from: 0, to: 1, depth: 1, push: 0 }; front.w.hurt(front.a, hit, front.h, 1); back.w.hurt(back.a, hit, back.h, 1); assert.ok(LIFE - front.a.hp > (LIFE - back.a.hp) * 3, `${LIFE - front.a.hp} ${LIFE - back.a.hp}`);
  const open = lord('crash', 1590); open.w.hurt(open.a, hit, open.h, 1); assert.ok(LIFE - open.a.hp > 19, 'unless he lies there');
});
test('a voice goes the whole length of the street, along one line', () => {
  const hit = lord('voice'); const s = run(hit.w, 90, () => REST); assert.ok(hit.h.hp < hit.h.max); assert.ok(says(s).some(n => n.startsWith('lost_')), 'somebody\'s'); const off = lord('voice'); run(off.w, 90, (_, i) => ({ ...REST, z: i > 6 ? 1 : 0 })); assert.equal(off.h.hp, off.h.max);
  const both = lord('both', 1500); run(both.w, 90); assert.ok(both.h.hp < both.h.max, 'and with two of them there is no behind');
});
test('the whole house rolls: whoever stands in its way is run over, and in the end it lies open', () => {
  const hit = lord('curl'); run(hit.w, 80); assert.ok(hit.h.hp < hit.h.max); const off = lord('curl'); let crash = false; run(off.w, 200, () => ({ ...REST, z: 1 }), () => crash ||= off.a.move === 'crash'); assert.equal(off.h.hp, off.h.max); assert.ok(crash); assert.ok(off.a.x > 2200);
  const twice = lord('idle'); twice.m.third = 1; twice.m.want = 'curl'; twice.a.wait = 0; let turns = 0, face = 1; run(twice.w, 400, () => { twice.h.hp = twice.h.max; return { ...REST, z: 1 }; }, () => { if (twice.a.move === 'roll' && twice.a.face !== face) { face = twice.a.face; turns++; } return twice.a.move === 'crash'; }); assert.ok(turns >= 1, 'later it comes back once more');
});
test('what he throws comes down where one can see it coming', () => {
  const { w, m, h } = lord('throw', 1960); run(w, 80, () => REST, () => m.shells.length > 0); assert.equal(m.shells.length, 3); const s = m.shells[0]; assert.ok(Math.abs(s.x - h.x) < 4 && Math.abs(s.z - h.z) < 4, 'the first one where he stands'); run(w, 80); assert.ok(h.hp < h.max); const off = lord('throw', 1960); run(off.w, 80, () => REST, () => off.m.shells.length > 0); const marks = off.m.shells.map(q => q.x); off.h.x = Math.max(...marks) + 60; run(off.w, 90); assert.equal(off.h.hp, off.h.max);
});
test('he tries on him what has never failed: it does nothing to him, and the Collector doesn\'t understand', () => {
  const { w, m, a, h } = lord('idle', 1730); wound(w, a, LIFE * 2 / 3 - 2); assert.equal(m.third, 1); assert.equal(a.move, 'split'); const was = h.hp; let gasps = false; const s = run(w, 700, () => REST, () => gasps ||= a.move === 'gasp'); assert.ok(gasps); assert.deepEqual(says(s).filter(n => n.startsWith('wife')), ['wife_laugh']); assert.equal(h.hp, was, 'he only looks at him');
});
test('and once something small calls: his legs go, unless he stands fast', () => {
  const drawn = lord('lure', 1990); drawn.m.third = 2; const s = run(drawn.w, 150); assert.ok(says(s).includes('lost_dark')); assert.ok(drawn.h.x < 1900, String(drawn.h.x)); run(drawn.w, 160, () => REST, () => drawn.a.move === 'snatch'); assert.equal(drawn.a.move, 'snatch'); run(drawn.w, 40); assert.ok(drawn.h.hp < drawn.h.max);
  const firm = lord('lure', 1990); firm.m.third = 2; run(firm.w, 220, () => ({ ...REST, guard: true }), () => firm.a.move === 'gasp'); assert.equal(firm.a.move, 'gasp'); assert.equal(firm.m.held, 1); assert.ok(firm.h.x > 1960); const near = lord('lure', 1740); near.m.third = 2; run(near.w, 220, () => ({ ...REST, guard: true }), () => /^(gasp|snatch)$/.test(near.a.move)); assert.equal(near.a.move, 'gasp', 'also right in front of him');
});
test('a voice that gets away from him hurts more than any blow', () => {
  const { w, m, a } = lord('idle', 1800); a.wait = 200; const rack = w.yard!.things.find(t => t.name === 'rack' && !t.gone && t.x > MART.lo)!; w.hero.x = rack.x - 34; w.hero.z = 12; w.hero.face = 1; run(w, 26, (_, i) => ({ ...REST, attack: i === 2 })); assert.ok(rack.gone); assert.equal(a.move, 'hurt'); assert.equal(m.third, 0);
});
test('dying he finds his own voice, then everything he has ever taken streams out of him, and one of them doesn\'t go home', () => {
  const { w, m, a, h } = lord('idle', 1760); const k = w.market!; m.third = 2; wound(w, a, 0); if (a.hp > 0) wound(w, a, 0); a.hp = Math.min(a.hp, 0); if (!w.scene) m.wear(w, a); assert.equal(a.move, 'falls'); const own = run(w, 700, () => REST, () => k.part === 'burst'); assert.equal(k.part, 'burst'); assert.deepEqual(says(own), ['lost_whistle'], 'the smallest of them is his'); assert.ok(own.filter(b => b.k === 'cue' && b.name === 'whistle').length >= 2, 'he tries it, and somebody whistles back'); const s = run(w, 1200, () => REST, () => k.part === 'free'); assert.ok(s.filter(b => b.k === 'frees').length > 40); assert.deepEqual(says(s), ['wife_in']); assert.ok(k.her); assert.ok(w.quiet); assert.equal(w.mood, 'hope'); assert.equal(w.now(a).pic, 'xf11');
  run(w, 200, q => ({ ...REST, x: q.hero.x < MART.stops - 60 ? 1 : 0 })); assert.ok(Math.abs(k.her!.x - h.x) < 60, 'it goes along with him'); const e = run(w, 900, () => ({ ...REST, x: 1 }), () => w.over); assert.ok(e.some(b => b.k === 'cleared')); assert.ok(k.her!.stays > 0); assert.ok(k.her!.x < MART.stops + 10 && h.x > k.her!.x + 120, 'as far as here');
});
test('nobody hurts the boy, and during the great fight he isn\'t in the way', () => {
  const { w } = lord('idle'); run(w, 200, () => { w.hero.hp = w.hero.max; return REST; }); assert.ok(w.lad!.a.x > MART.hi); assert.equal(w.lad!.a.hp, w.lad!.a.max);
});
test('a player gets through the whole market, and from every fight he had reached', () => {
  const how: string[] = [], goes = (wave: number, seed: number) => { const w = new World('shells', { seed, gifts: GIFTS, ...(wave ? { wave } : { intro: true }) }), play = player(seed + wave * 5, { skill: .9 }); const h = run(w, 20000, q => play(q), q => q.over); if (h.some(b => b.k === 'cleared')) return true; how.push(`${wave} ${seed}: ${w.market!.part} ${w.hero.hp | 0} ${w.market!.hoard.a.hp | 0}`); return false; };
  for (const wave of [0, 1, 2]) for (const seed of [1, 2]) if (!goes(wave, seed)) assert.ok(goes(wave, seed + 20), how.join(', ')); // whoever falls gets up and tries it again
  assert.ok(how.length < 3, how.join(', '));
});
test('it lies between the flooded cellar and the bridge, and old saves find their place', () => {
  assert.equal(POINTS[POINTS.indexOf('risen') + 1], 'shells'); assert.equal(POINTS[POINTS.indexOf('shells') + 1], 'frost'); const s = mend({}); reached(s, 'shells', STALLS.length); assert.equal(s.at, 'shells'); assert.equal(s.wave, 2); assert.equal(mend(JSON.parse(JSON.stringify(s))).at, 'shells');
});
test('everything in it is painted, and everything can be heard', () => {
  for (const n of ['strings', 'strings1', 'conch', 'conch1', 'shell', 'heap']) assert.equal(frames.props[n]?.length, 4, n); assert.ok(list.loops.shellwind > 5); for (const n of ['chime', 'shellbreak', 'hoardwake', 'hoardroll', 'hoardlaugh', 'hoardburst', 'conchscream', 'conchhark', 'murmur']) assert.ok(n in list.takes, n);
  for (const who of ['listener', 'collector'] as const) for (const [name, m] of Object.entries(MOVES[who])) for (const s of m.steps) if (!s.gone) assert.ok(frames[who][s.pic], `${who} ${name} ${s.pic}`);
});
