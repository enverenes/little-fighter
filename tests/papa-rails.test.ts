// The rails between the hammers and the shaft (rails.ts, cart.ts): the wagon stands still in the picture, the mountain runs past it, and whatever can hurt him hurts the others too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { BRAKE, CART, END, ends, GAP, IRON, LEAN, RAILS, WAGON, type Rails } from '../src/papa/rails';
import { POINTS } from '../src/papa/save';
import { fight } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const track = (opts: ConstructorParameters<typeof World>[1] = {}) => new World('rails', { seed: 5, gifts: ['bell'], ...opts });
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** He stands on it while it rolls, in the piece of the way before the fight `next`, and nobody has come yet. */
const rides = (next = 1, v = 8): { w: World; r: Rails; h: Actor } => { const w = track({ wave: next }), r = w.stretch as Rails; r.leg = 'lull'; r.t = 1000; r.v = v; w.hero.x = 320; w.hero.z = 37; return { w, r, h: w.hero }; };
/** Somebody stands on it with him. */
const guest = (w: World, x: number, z = 37) => { const a = w.spawn('fisher', x, z, 1, 60); a.wait = 9999; w.quiet = false; return a; };

test('the rails lie between the hammers and the shaft', () => {
  const i = POINTS.indexOf('rails'); assert.equal(POINTS[i - 1], 'mill'); assert.equal(POINTS[i + 1], 'lift');
});
test('nothing moves until he strikes the brake off, and then nothing stops it any more', () => {
  const w = track(), r = w.stretch as Rails, h = w.hero; run(w, 300); assert.equal(r.leg, 'stands'); assert.equal(r.v, 0); run(w, 400, () => ({ x: Math.sign(BRAKE.x - 24 - h.x), z: Math.sign(BRAKE.z - h.z) }), () => h.x > BRAKE.x - 26);
  const l = run(w, 300, i => ({ x: +(i === 0), attack: i % 20 === 4 }), () => r.leg !== 'stands'); assert.equal(r.leg, 'rolls'); assert.ok(cues(l, 'dclang') >= 2); assert.equal(cues(l, 'chainsnap'), 1); let last = 0; run(w, 200, () => { assert.ok(r.v >= last - .01); last = r.v; return {}; }); assert.ok(r.v > 3.5, String(r.v)); assert.equal(h.x, Math.max(WAGON.from, Math.min(WAGON.to, h.x)));
});
test('what hangs from the roof is heard and marked first, strikes only its own lanes, and he can roll under it', () => {
  const pass = (z: number, rolls: boolean) => { const { w, r, h } = rides(); h.z = z; const had = h.hp; r.iron(w, [1]); let rang = 0, met = -1; const l = run(w, 200, i => { if (h.hp < had && met < 0) met = i; const near = r.irons[0]?.x - h.x; return { guard: rolls && near < r.v * 9 && near > 0 && h.move !== 'guard', x: rolls ? 1 : 0 }; }); rang = cues(l, 'toll'); return { lost: had - h.hp, met, rang }; };
  const hit = pass(37, false); assert.ok(hit.lost > 10 && hit.lost < 24, String(hit.lost)); assert.ok(hit.met > 80, String(hit.met)); assert.ok(hit.rang >= 3); assert.ok(IRON.warns > 60); assert.equal(pass(37, true).lost, 0); assert.equal(pass(12, false).lost, 0);
});
test('the first ones only push him', () => {
  const { w, r, h } = rides(); r.iron(w, [0, 1, 2], true); run(w, 260); assert.ok(h.hp >= 98); assert.equal(r.irons.length, 0);
});
test('the iron comes along with him, only slower: he sees it for a long time before it is there, also at full speed', () => {
  for (const v of [6.4, 11.6]) { const { w, r, h } = rides(1, v); r.next = v > 9 ? 3 : 0; r.iron(w, [0, 1, 2]); let seen = 0, met = 0; const at = r.irons[1].x; run(w, 1); assert.ok(at - r.irons[1].x < r.v * .7, 'slower than the ground'); run(w, 260, () => { if (!met && r.irons[1]?.x < 640 + 30) seen++; if (h.hp < 100) met ||= 1; return {}; }, () => met > 0); assert.ok(met); assert.ok(seen >= 40, `${v}: ${seen}`); }
});
test('in front it is wider than at the back board, and he can stand there', () => {
  assert.ok(ends(74)[1] > ends(0)[1] + 20); assert.ok(ends(74)[0] < ends(0)[0] - 20); const { w, h } = rides(); h.z = 74; run(w, 200, () => ({ x: 1 })); assert.ok(h.x > WAGON.to, String(h.x)); run(w, 200, () => ({ z: -1 })); assert.ok(h.x <= ends(h.z)[1], String(h.x));
});
test('some of them hang in the tubs, are seen in there for a while, and jump out onto the wagon', () => {
  for (const hard of [0, 1, 2] as const) {
    const w = track({ wave: 2, hard }), r = w.stretch as Rails, seen = new Map<object, number>(), out: number[] = []; let last = 0; const ids = new Set<number>();
    run(w, 900, () => { w.hero.hp = 100; w.hero.x = 200; w.hero.z = 5; for (const i of r.irons) if (i.rides && i.x < 650) seen.set(i, (seen.get(i) ?? 0) + 1); for (const a of w.foes()) if (!ids.has(a.id)) { ids.add(a.id); const i = r.irons.find(q => seen.has(q) && !q.rides && q.met.includes(a.id)); if (i) { out.push(a.id); assert.ok(a.y >= CART.tub - 3, String(a.y)); assert.equal(a.z, WAGON.lanes[i.lane]); assert.ok(Math.abs(a.x - i.x) < 14); assert.ok((seen.get(i) ?? 0) >= 40, String(seen.get(i))); last = a.hp; } } return {}; });
    assert.equal(out.length, 3, `${hard}`); assert.ok(last > 0); assert.ok(r.irons.every(i => !i.rides || i.x > 320), 'nobody is left in there');
  }
});
test('whoever stands in the way of the iron is swept away by it', () => {
  const { w, r, h } = rides(); h.z = 12; const a = guest(w, 250), had = a.hp; r.iron(w, [1]); run(w, 170, () => { if (r.irons[0] && !r.irons[0].met.length) { a.x = 250; a.z = 37; } return {}; }); assert.ok(a.hp <= had - 30, String(a.hp)); assert.equal(h.hp, 100);
});
test('where a piece of the way is missing he has to be in the air when the wagon comes down', () => {
  const over = (jumps: boolean, bare = false) => { const { w, r, h } = rides(); r.break(w, bare); let flew = 0; const l = run(w, 260, () => { if (r.air) flew++; return { jump: jumps && r.air === GAP.air - 18 }; }); assert.ok(flew >= GAP.air - 1 && flew <= GAP.air + 1, String(flew)); assert.equal(cues(l, 'uslam'), 1); assert.equal(r.gap, null); return 100 - h.hp; };
  assert.equal(over(true), 0); const fell = over(false); assert.ok(fell > 6 && fell < 18, String(fell)); assert.ok(over(false, true) <= 1.5);
});
test('the others don\'t jump', () => {
  const { w, r } = rides(), a = guest(w, 250), had = a.hp; r.break(w); run(w, 240, () => ({ jump: r.air === GAP.air - 18 })); assert.ok(a.hp < had);
});
test('where it goes down everything slides: he can walk against it, and whoever gives in is dragged but never dies of it', () => {
  const slope = (x: number, hp = 100) => { const { w, r, h } = rides(); h.hp = hp; r.tilt(w, 1, 220); run(w, 300, () => ({ x })); return { x: h.x, hp: h.hp, lean: r.lean }; }; const stands = slope(0), walks = slope(-1); assert.ok(stands.hp < 100 && stands.hp > 60, String(stands.hp)); assert.equal(walks.hp, 100); assert.ok(walks.x < 320); assert.equal(walks.lean, 0); assert.ok(slope(0, 3).hp >= 1); assert.ok(LEAN.holds > 24);
});
test('and they go over the edge', () => {
  const { w, r } = rides(), a = guest(w, 470); r.tilt(w, 1, 260); const l = run(w, 200, () => ({ x: -1 }), () => !w.actors.includes(a)); assert.equal(w.actors.includes(a), false); assert.equal(r.lost.length, 1); assert.ok(cues(l, 'flit') > 0);
});
test('a blow that throws one of them over the end is the last one', () => {
  const { w, r } = rides(), a = guest(w, WAGON.to - 14); a.hp = 90; a.vx = 7; a.vy = 3; a.y = 1; w.set(a, 'thrown'); run(w, 60); assert.equal(w.actors.includes(a), false); assert.equal(r.lost.length + +(r.lost.length === 0), 1);
});
test('they come on the other track, can be seen for a while, and jump over', () => {
  const { w, r } = rides(1); r.comes(w, 1); assert.ok(r.carts.length >= 2); run(w, 90); assert.equal(w.foes().length, 0); const near = r.carts.filter(c => c.due < 60); assert.ok(near.length && near.every(c => Math.abs(c.x - c.to) < 30), 'the first are already beside him'); run(w, CART.comes - 80 + 10); assert.ok(w.locked); assert.equal(r.leg, 'fight'); const a = w.foes()[0]; assert.ok(a.y > 0); run(w, 60, () => ({ guard: true })); assert.equal(a.y, 0); assert.ok(a.x > WAGON.from && a.x < WAGON.to);
});
test('in the end the rails stop, and he has to let go of it', () => {
  const end = (jumps: boolean) => { const w = track({ wave: 3 }), r = w.stretch as Rails, h = w.hero; r.leg = 'ends'; r.next = 4; r.t = 0; r.v = 11; w.quiet = true; guest(w, 250); const l = run(w, 500, () => ({ jump: jumps && r.fell === 12 }), () => r.leg === 'there'); assert.equal(r.leg, 'there'); assert.equal(r.alone, jumps); assert.equal(w.foes().length, 0, 'everybody else goes down with it'); assert.ok(cues(l, 'toll') > 4); const hp = h.hp; l.length = 0; l.push(...run(w, END.falls + 20)); assert.equal(cues(l, 'under'), 1, 'and much later it is down there'); assert.ok(!w.yard!.edge, 'nobody leaves before he has heard it'); assert.ok(l.some(q => q.k === 'own' && q.what === 'below')); assert.ok(h.x > r.brink); return { w, h, hp }; };
  const a = end(true), b = end(false); assert.equal(a.hp, 100); assert.ok(b.hp > 70 && b.hp < 95, String(b.hp)); const l = run(a.w, 400, () => ({ x: 1 })); assert.ok(l.some(q => q.k === 'cleared')); run(b.w, 200, () => ({ x: -1 })); assert.ok(b.h.x > (b.w.stretch as Rails).brink, 'nobody falls in afterwards');
});
test('it waits for that until his great strike is over', () => {
  const w = track({ wave: 3 }), r = w.stretch as Rails; r.leg = 'ends'; r.next = 4; r.t = 0; r.v = 11; guest(w, 420); w.rage = 100; let great = 0; run(w, 900, () => { if (w.great) { great++; assert.equal(r.leg, 'ends'); assert.ok(r.fell < 2); } return { rage: r.end < 9e3 && r.end - WAGON.first < 90 && !great }; }, () => r.leg === 'there'); assert.ok(great > 60, String(great)); assert.equal(r.leg, 'there'); assert.ok(w.hero.hp > 0);
});
test('every place he remembers begins on the wagon while it rolls, and can be won from there', () => {
  assert.equal(RAILS.starts.length, RAILS.parts); for (const wave of [1, 2, 3]) { const w = track({ wave }), r = w.stretch as Rails; assert.equal(r.leg, 'again'); assert.ok(r.v > 6); assert.ok(Math.abs(w.hero.x - RAILS.starts[wave]) < 1); const f = [1, 2, 3].map(s => fight('rails', s, { gifts: ['bell'], wave })); assert.ok(f.filter(q => q.how === 'cleared').length >= 2, JSON.stringify(f)); assert.ok(f.every(q => q.how !== 'stuck')); }
});
test('a fair player gets through all of it on every level, and whoever only strikes about does not', () => {
  for (const [hard, least] of [[0, 12], [1, 10], [2, 4]] as const) { const f = Array.from({ length: 12 }, (_, i) => i + 1).map(s => fight('rails', s, { gifts: ['bell'], hard })); assert.ok(f.filter(q => q.how === 'cleared').length >= least, `${hard} ${JSON.stringify(f)}`); }
  const mash = [1, 2, 3, 4].filter(seed => { const w = track({ seed, wave: 1, hard: 2 }); return run(w, 7000, i => ({ x: i % 200 < 100 ? 1 : -1, attack: i % 14 < 5 })).some(b => b.k === 'cleared'); }).length; assert.ok(mash <= 2, String(mash));
});
test('everything one hears and sees there exists', () => {
  const code = readFileSync('src/papa/rails.ts', 'utf8'), look = readFileSync('src/papa/cart.ts', 'utf8'), pieces = JSON.parse(readFileSync('public/papa/art/rails.json', 'utf8')) as Record<string, number[]>; for (const m of code.matchAll(/\bcue\((?:\w+ \? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of [m[1], m[2]]) if (n) assert.ok(list.takes[n] !== undefined, n); for (const n of ['chase', 'mill', 'plunge', 'forge', 'shaft']) assert.ok(list.loops[n] > 1, n);
  for (const m of look.matchAll(/this\.cut\('(\w+)'/g)) assert.ok(pieces[m[1]], m[1]); for (const n of ['cup', 'crate', 'tub', 'nearu', 'nearl', 'hot', 'cart0', 'cart1', 'cart2', 'ore0', 'ore1', 'ore2', ...[0, 1, 2, 3, 4, 5].map(i => 'wheel' + i)]) assert.ok(pieces[n], n); for (const n of ['rails', 'rails-far', 'rails-wall', 'rails-floor', 'rails-fast']) assert.ok(existsSync(`public/papa/art/${n}.webp`), n); assert.equal(/Math\.random/.test(code), false);
});
