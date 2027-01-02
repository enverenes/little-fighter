import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Arm, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import type { Belfry } from '../src/papa/belfry';
import { LEVELS } from '../src/papa/hard';
import { DEALS, kneels, WORN } from '../src/papa/lastblow';
import { KNEELS, MOVES, type Who } from '../src/papa/moves';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He in the nave of the church, and somebody beside him who thinks nothing. */
function nave(who: Who = 'fisher', away = 52, hp = 400, arm: Arm = 'sword', side: 1 | -1 = 1) {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: [] }), l = w.land!, h = w.hero; w.actors.splice(0, w.actors.length, h); w.arm = arm; const r = w.stretch as unknown as Belfry; for (const t of r.thorns.all) r.thorns.bent.add(t);
  l.stands(h, 98 * CELL, 5 * CELL); h.y = h.vy = 0; w.set(h, 'idle'); h.face = side; const f = w.person(who, h.x + away * side, 0, -side as 1 | -1, hp); w.actors.push(f); l.stands(f, h.x + away * side, 5 * CELL); f.y = f.vy = 0; f.hp = f.max = hp; f.wait = 9999; w.beats = [];
  return { w, l, h, f };
}
const BLOW = { dmg: 12, from: 0, to: 0, depth: 0, push: 2, stop: 4 };
const go = (w: World, n: number, pad: Pad = REST, until?: () => boolean) => { let i = 0; for (; i < n && !until?.(); i++) w.step(pad); return i; };
/** He meets a blow in the very moment it lands. */
const meets = (w: World, f: ReturnType<typeof nave>['f']) => { w.step(press({ guard: true })); w.step(press({ guard: true })); assert.equal(w.hurt(w.hero, BLOW, f, -w.hero.face), true); };

test('whoever has his own blow come back to him goes down on his knees, and gets up again if nobody ends him', () => {
  for (const who of Object.keys(KNEELS) as Who[]) {
    const { w, f } = nave(who); meets(w, f); assert.equal(f.move, 'kneels', who); go(w, 60, REST, () => kneels(f)); assert.ok(kneels(f), who); const n = go(w, 400, REST, () => f.move !== 'kneels'); assert.ok(n > 60 && n < 300, `${who} ${n}`); assert.ok(f.hp > 0);
    f.wait = 9999; meets(w, f); assert.notEqual(f.move, 'kneels', 'not at once again');
  }
});
test('heavy blows in a row bring him down too, slow or light ones do not', () => {
  const run = (gap: number, breaks = true) => { const { w, h, f } = nave('jailer', 40, 50); w.set(h, 'cut1'); for (let i = 0; i < 4 && f.move !== 'kneels'; i++) { w.hurt(f, { ...BLOW, dmg: 9, breaks }, h, 1); if (f.move !== 'kneels') go(w, gap); f.wait = 9999; } return f.move === 'kneels'; };
  assert.ok(run(12)); assert.equal(run(WORN.lets + 20), false); assert.equal(run(12, false), false);
});
test('whoever is only struck at strikes back through it, and a heavy blow stops him', () => {
  const { w, h, f } = nave('fisher', 40, 90); w.set(h, 'cut1'); for (let i = 0; i < 3; i++) { w.hurt(f, { ...BLOW, dmg: 6, breaks: false }, h, 1); f.freeze = h.freeze = 0; } assert.equal(f.move, 'hook'); w.hurt(f, { ...BLOW, dmg: 6, breaks: false }, h, 1); assert.equal(f.move, 'hook', 'nothing light'); w.hurt(f, { ...BLOW, dmg: 6, breaks: true }, h, 1); assert.notEqual(f.move, 'hook');
});
test('a blow is heard under its hiss: what ends somebody and what is heavy goes into the ground, and many small ones stay small', () => {
  const heard = (w: World, name: string) => w.beats.flatMap(b => b.k === 'cue' && b.name === name ? [b.level ?? 1] : []);
  { const { w, h, f } = nave(); w.set(h, 'cut1'); w.hurt(f, { ...BLOW, dmg: 6 }, h, 1); assert.deepEqual([heard(w, 'thews'), heard(w, 'fells')], [[1], []]); w.hurt(f, { ...BLOW, dmg: 6 }, h, 1); assert.deepEqual(heard(w, 'thews'), [1, .5]); w.hurt(f, { ...BLOW, dmg: 26 }, h, 1); assert.equal(heard(w, 'fells').length, 1); }
  { const { w, h, f } = nave('fisher', 52, 4); w.set(h, 'cut1'); w.hurt(f, { ...BLOW, dmg: 6 }, h, 1); assert.equal(heard(w, 'fells').length, 1, 'the last one'); }
  { const { w, f } = nave(); w.step(press({ guard: true })); w.step(press({ guard: true })); w.beats = []; w.hurt(w.hero, BLOW, f, -w.hero.face); assert.equal(heard(w, 'clasp').length, 1); }
});
test('a raised blade throws back only in the first moment, and then he stands there open', () => {
  for (const [late, held] of [[2, true], [LEVELS[1].parry + 4, false], [40, false]] as const) { const { w, h, f } = nave('fisher'); f.wait = 999; h.hp = 100; for (let i = 0; i < late; i++) w.step(press({ guard: true })); w.hurt(h, BLOW, f, -h.face); assert.equal(h.hp === 100, held, `${late}`); assert.equal(w.beats.some(b => b.k === 'spark' && !!b.met), held, 'and only then the iron bursts'); }
  const { w, h, f } = nave('fisher', 160); f.wait = 999; const seen = new Set<string>(); for (let i = 0; i < 120; i++) { w.step(press({ guard: true })); seen.add(h.move); } assert.ok(seen.has('lowers')); assert.equal(h.move, 'idle', 'to hold the key is nothing');
});
test('he ends whoever kneels, on either side, with each weapon in its own way', () => {
  for (const side of [1, -1] as const) for (const [arm, move] of [['sword', 'ends1'], ['shard', 'ends2'], ['anchor', 'ends3']] as const) for (const who of Object.keys(KNEELS) as Who[]) {
    const { w, h, f } = nave(who, 52, 400, arm, side); meets(w, f); go(w, 90, REST, () => kneels(f) && h.move === 'idle'); h.hp = 50; const at = f.x; w.step(press({ attack: true })); const seen = [h.move]; go(w, 6, REST, () => { seen.push(h.move); return /^ends/.test(h.move); });
    assert.equal(h.move, move, `${arm} ${who}: ${seen}`); const n = go(w, 200, REST, () => f.hp <= 0); assert.ok(n < 80, `${arm} ${who} ${n}`); assert.ok(h.hp >= 50 + DEALS.heals); go(w, 200, REST, () => h.move === 'idle'); assert.equal(h.move, 'idle'); assert.ok((f.x - at) * side > -30, `${arm} ${who} falls away from him`);
  }
});
test('whoever was given more lives on after it', () => {
  const { w, h, f } = nave('jailer', 52, 120); f.grim = true; meets(w, f); go(w, 90, REST, () => kneels(f) && h.move === 'idle'); w.step(press({ attack: true })); go(w, 120); assert.ok(f.hp > 0 && f.hp <= 120 - DEALS.grim * w.keen + 1, `${f.hp}`);
});
test('nobody kneels on the street, and nobody great does', () => { assert.equal('kneels' in MOVES.giant, false); const w = new World('gate', { seed: 3, wave: 1, gifts: [] }); const f = w.person('fisher', w.hero.x + 40, w.hero.z, -1, 100); w.actors.push(f); if (!w.land) assert.equal(w.last.breaks(w, f, 1), false); });
test('the dead go the way they were struck, and the heavier the weapon the farther', () => {
  const far = (arm: Arm, dir: 1 | -1) => { const { w, h, f } = nave('fisher', 40, 5, arm), at = f.x; w.set(h, arm === 'anchor' ? 'haul1' : arm === 'shard' ? 'quick1' : 'cut1'); w.hurt(f, { ...BLOW, dmg: 13 }, h, dir); go(w, 70); assert.ok(f.hp <= 0); return (f.x - at) * dir; };
  for (const dir of [1, -1] as const) { const [s, d, a] = [far('sword', dir), far('shard', dir), far('anchor', dir)]; assert.ok(d > 0 && d < s && s < a, `${d} ${s} ${a}`); }
  const { w, h, f } = nave('fisher', 20, 5), at = f.x; w.set(h, 'dive'); w.hurt(f, { ...BLOW, dmg: 13 }, h, 1); go(w, 40); assert.ok(Math.abs(f.x - at) < 4, 'driven into the ground');
});
test('the last blow to a great one stands still for a moment, and then the story goes on', () => {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: [] }), l = w.land!, h = w.hero; l.stands(h, 131 * CELL, 78 * CELL); h.y = h.vy = 0; go(w, 400, press({ x: 1 }), () => !!w.giant); const g = w.giant!; assert.ok(g); go(w, 600, REST, () => !w.scene); w.phase = 2; g.hp = 1; g.wait = 60; l.stands(h, g.x - 40, g.at!);
  w.set(h, 'cut1'); w.hurt(g, { ...BLOW, dmg: 50 }, h, 1); assert.ok(g.hp <= 0); assert.ok(g.freeze >= 20 && h.freeze >= 20); assert.equal(g.move, 'dying'); go(w, 60); assert.ok(h.freeze <= 0 && g.freeze <= 0); go(w, 900); assert.ok(!w.over);
});
test('spikes find him with his guard up, and nothing breaks', () => {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Belfry, t = r.thorns.all.find(q => !q.way)!; l.stands(h, t.x + t.w / 2, t.y); h.y = h.vy = 0; w.set(h, 'hold'); const was = h.hp; for (let i = 0; i < 60 && h.hp === was; i++) { if (!/hold|guard/.test(h.move) && h.hp === was) w.set(h, 'hold'); w.step(press({ guard: true })); } assert.ok(h.hp < was);
});
