// The one in the village who only wants to go home (homing.ts), and the heaps of stones on the beach (surf.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { DOOR } from '../src/papa/homing';
import { MOVES } from '../src/papa/moves';
import { FRESH, mend } from '../src/papa/save';
import { OTHERS, SURF } from '../src/papa/surf';
import { REST, World, type Beat, type Pad } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const go = (w: World, ticks: number, pad: (w: World, i: number) => Pad = () => REST, till: () => boolean = () => false) => { const out: Beat[] = []; for (let i = 0; i < ticks && !till(); i++) { w.step(pad(w, i)); out.push(...w.beats); w.beats = []; } return out; };
/** The third fight is over, and he has walked on. */
const after = (x = 1600) => { const w = new World('village', { seed: 5, wave: DOOR.after + 1 }); w.hero.x = x; w.hero.z = 50; w.cam = w.camGoal(); w.set(w.hero, 'idle'); go(w, 90); return w; };
const cut = { dmg: 9, from: 0, to: 60, depth: 20, push: 1, stop: 1 }, lights = (b: Beat[]) => b.filter(q => q.k === 'leaves').length, homed = (b: Beat[]) => b.filter((q): q is Extract<Beat, { k: 'homed' }> => q.k === 'homed').map(q => q.is);

test('after the third fight one of them gets up who doesn\'t even look at him, goes to his door and is a man there', () => {
  const w = after(), a = w.homing!.a!; assert.ok(a && a.meek && a.x > w.hero.x); const way: number[] = []; const b = go(w, 900, q => { way.push(a.x); assert.ok(!/^(hook|spring)$/.test(a.move), 'he never lifts his hook'); return press({ x: a.x - q.hero.x > 40 && !q.scene ? 1 : 0 }); }, () => a.move === 'homes');
  assert.ok(way.every((x, i) => !i || x >= way[i - 1]), 'straight home'); assert.equal(a.move, 'homes'); assert.deepEqual(homed(b), [true]); assert.equal(w.hero.hp, w.hero.max); assert.ok(w.scene && !w.locked, 'and he is shown it'); assert.equal(w.foes().length, 0, 'he is nobody\'s enemy any more');
  const pics = new Set<string>(); let near = 0; const s = go(w, 700, () => { pics.add(MOVES.fisher.homes.steps[a.step].pic); if (w.lens) near++; return REST; }); assert.ok(!w.scene && !w.lens && near > 200); assert.equal(lights(s), 1, 'one light leaves him'); assert.equal(s.filter(q => q.k === 'voice').length, 0, 'nobody says a word about it'); for (let i = 0; i < 10; i++) assert.ok(pics.has('home' + i), 'home' + i); assert.equal(MOVES.fisher.homes.steps[a.step].pic, 'home9');
  assert.equal(w.hurt(a, cut, w.hero, 1), false, 'nobody can do anything to him now'); go(w, 3000); assert.equal(MOVES.fisher.homes.steps[a.step].pic, 'home9', 'there he stays');
});
test('whoever strikes him sees him get up and go on; whoever strikes him down sees what he always sees', () => {
  const w = after(), a = w.homing!.a!, hp = w.hero.hp; go(w, 10); assert.ok(w.hurt(a, cut, w.hero, 1)); assert.equal(a.move, 'hurt'); const b = go(w, 900, () => REST, () => a.move === 'homes'); assert.deepEqual(homed(b), [true], 'he still gets there'); assert.equal(w.hero.hp, hp);
  const k = after(), d = k.homing!.a!; go(k, 10); for (let i = 0; i < 40 && d.hp > 0; i++) { k.hurt(d, cut, k.hero, 1); go(k, 8); } const e = go(k, 900); assert.ok(d.hp <= 0 && !k.actors.includes(d)); assert.equal(lights(e), 0, 'no light'); assert.ok(!k.scene); assert.equal(k.yard!.get('house')!.pic, 'house', 'the door is still there'); const seen = new World('village', { seed: 5, wave: DOOR.after + 1, homed: false }); seen.hero.x = 1600; go(seen, 200); assert.equal(seen.homing!.a, null, 'and he doesn\'t come again');
});
test('the next fight begins without him and ends without him', () => {
  const w = after(1640), a = w.homing!.a!; w.hero.x = 1960; w.cam = w.camGoal(); go(w, 6); assert.ok(w.locked && w.wave === DOOR.after + 1); a.x = Math.max(a.x, 1700); let fights = 0; go(w, 1500, () => { w.hero.hp = w.hero.max; for (const f of w.foes()) if (f !== a && f.move !== 'rise') { fights++; f.hp = 0; w.set(f, 'dying'); } return REST; }, () => !w.locked); assert.ok(fights > 1 && !w.locked, 'nobody waits for him to fall'); assert.ok(a.hp > 0 && !w.scene, 'and in a fight nobody is made to look');
});
test('it is remembered: on the way back through the empty village he still kneels there', () => {
  const w = new World('village', { seed: 1, empty: true, homed: true }), a = w.homing!.a!; assert.equal(MOVES.fisher.homes.steps[a.step].pic, 'home9'); go(w, 60); assert.equal(a.x, DOOR.at); assert.equal(new World('village', { seed: 1, empty: true, homed: false }).homing!.a, null); assert.equal(new World('village', { seed: 1, empty: true }).homing!.a, null);
  assert.equal(FRESH.homed, null); assert.equal(mend({ ...FRESH, homed: true }).homed, true); assert.equal(mend({ homed: 'yes' }).homed, null);
});
test('the sword stands in one of seven heaps, and when he has taken it all of them are empty', () => {
  const w = new World('village', { seed: 1, intro: true }), heaps = () => w.yard!.things.filter(t => /^(sword|cairn)/.test(t.pic)); assert.equal(heaps().length, OTHERS.length + 1); assert.equal(heaps().filter(t => t.pic === 'sword').length, 1); go(w, 600, (_, i) => press({ x: 1, attack: i % 30 === 0 }), () => !w.quiet);
  assert.ok(w.yard!.bag.has('sword')); assert.ok(heaps().every(t => t.pic !== 'sword'), heaps().map(t => t.pic).join()); assert.ok(OTHERS.some(([, x]) => x < SURF.sword) && OTHERS.some(([, x]) => x > SURF.sword)); assert.equal(w.yard!.next(w)?.pic.startsWith('cairn') ?? false, false, 'no key is shown for them');
});
