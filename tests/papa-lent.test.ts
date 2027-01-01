// What the sea lends him: src/papa/lent.ts, what hangs for it in the corner (buoys.ts), and how he chooses (growth.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { World, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { BEAST, BREAKER, KEEPERS, LENT, LIGHTS, LOANS, type Loan } from '../src/papa/lent';
import { MOVES, isSmall } from '../src/papa/moves';
import { Growth } from '../src/papa/growth';
import { fresh } from '../src/papa/grown';
import { Purse } from '../src/papa/coins';
import { LESSONS, Lessons } from '../src/papa/lesson';
import { FRESH, lends, mend, reached } from '../src/papa/save';

const R: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false }, F: Pad = { ...R, rage: true, z: -1 };
/** He stands on the widest roof, and whoever is wanted stands where he is wanted. */
function roof(loan: Loan, foes: readonly (readonly [who: string, dx: number, hp: number])[] = [], rage = 100, more: ConstructorParameters<typeof World>[1] = {}) {
  const w = new World('roofs', { seed: 3, wave: 3, sworn: [], lent: [...LOANS], loan, ...more }), h = w.hero; for (let i = 0; i < 90; i++) w.step(R); w.actors.splice(0, w.actors.length, h); w.land!.stands(h, 190 * CELL, 24 * CELL); h.face = 1;
  const all = foes.map(([who, dx, hp]) => { const f = w.spawn(who as never, h.x + dx, h.z, dx > 0 ? -1 : 1, hp); w.land!.stands(f, h.x + dx, h.at!); f.daze = 400; return f; }); for (let i = 0; i < 4; i++) w.step(R); w.rage = rage; w.beats = []; return { w, h, all };
}
const run = (w: World, n: number, p: Pad = R) => { for (let i = 0; i < n; i++) w.step(p); };

test('he pays for it, calls, and it comes; without enough nothing happens but that the corner shows it', () => {
  for (const loan of LOANS) {
    const { w, h } = roof(loan, [['fisher', 120, 500]], LENT[loan].price - 1); w.step(F); assert.ok(!h.move.startsWith('lent'), loan); assert.ok(w.lent.lack < 3); assert.equal(Math.round(w.rage), LENT[loan].price - 1);
    run(w, 3); w.rage = LENT[loan].price + 5; w.step(F); assert.equal(h.move, LENT[loan].move); assert.ok(Math.abs(w.rage - 5) < .5, `${loan} left ${w.rage}`); let seen = false; for (let i = 0; i < 40; i++) { w.step(R); seen ||= loan === 'lights' ? w.lent.lights.length === LIGHTS.n : loan === 'breaker' ? !!w.lent.breaker : !!w.lent.beast; } assert.ok(seen, loan);
  }
});
test('each of them strikes as hard as it says, and gives him nothing back for it', () => {
  for (const [loan, dmg, n] of [['lights', LIGHTS.hit.dmg, LIGHTS.n], ['breaker', BREAKER.hit.dmg, 1], ['beast', BEAST.hit.dmg, 1]] as const) {
    const { w, all: [f] } = roof(loan, [['fisher', 110, 900]]); w.step(F); const left = w.rage; f.daze = 0; for (let i = 0; i < 150; i++) { f.daze = 0; w.hero.hp = w.hero.max; w.step(R); if (w.lent.lights.length + +!!w.lent.breaker + +!!w.lent.beast === 0 && i > 60) break; }
    const did = 900 - f.hp; assert.ok(did >= dmg * n * .95 && did <= dmg * n * 1.35, `${loan}: ${did}`); assert.ok(w.rage <= left + .01 || w.hero.hp < w.hero.max, `${loan}: ${left} to ${w.rage}`);
  }
});
test('the lights look for different ones, also above him and behind him', () => {
  const { w, all } = roof('lights', [['fisher', 100, 300], ['hound', 170, 300], ['wretch', -90, 300]]); w.step(F); run(w, 120); assert.deepEqual(all.map(f => f.hp < 300), [true, true, true]);
});
test('the wave goes along the ground and falls apart where the ground ends', () => {
  const { w, h } = roof('breaker', [['fisher', 400, 300]]), from = h.x; w.step(F); let most = 0, broke = false; for (let i = 0; i < 130; i++) { w.step(R); const b = w.lent.breaker; if (b) { most = Math.max(most, b.x - from); broke ||= b.broke > 0; assert.ok(b.broke > 0 || w.land!.under(b.x, -b.s + 12, 6) > -b.s - 40, 'over nothing'); } } assert.ok(broke); assert.ok(most > 90 && most < BREAKER.ahead + BREAKER.fast * (BREAKER.rolls + 2), `${most}`); assert.equal(w.lent.breaker, null);
});
test('where its lip comes down the wave strikes whoever it has not met yet, and nobody twice', () => {
  const end = BREAKER.ahead + BREAKER.fast * BREAKER.rolls, { w, all: [f, near] } = roof('breaker', [['fisher', Math.round(end + 88), 900], ['fisher', 110, 900]]); w.step(F); let at = -1; for (let i = 0; i < 130; i++) { f.daze = near.daze = 90; w.step(R); const b = w.lent.breaker; if (at < 0 && f.hp < 900) at = b?.broke ? b.t - b.broke : 0; }
  assert.ok(at >= BREAKER.lands && at <= BREAKER.lands + 8, `${at}`); assert.ok(900 - near.hp < BREAKER.hit.dmg * 1.5, `${near.hp}`);
});
test('the beast takes everybody before him at once, just when its jaws close', () => {
  const { w, all } = roof('beast', [['fisher', 60, 400], ['hound', 120, 400]]); w.step(F); let at = 0; for (let i = 0; i < 90 && !at; i++) { const b = w.lent.beast; w.step(R); if (all.some(f => f.hp < 400)) at = b ? b.t : -1; } assert.equal(at, BEAST.bites); assert.ok(all.every(f => f.hp < 400));
});
test('a keeper feels less of it than others', () => { assert.ok(!isSmall('giant')); assert.ok(KEEPERS < 1); const { w, all: [g] } = roof('beast', [['giant', 90, 2000]]); w.step(F); run(w, 60); const did = 2000 - g.hp; assert.ok(did > 0 && did < BEAST.hit.dmg, `${did}`); });
test('up and the key for the other blade: the next one. It is kept', () => {
  const { w } = roof('lights', [['fisher', 260, 300]]), seen: string[] = []; for (let i = 0; i < 3; i++) { w.beats = []; w.step({ ...R, swap: true, z: -1 }); for (const b of w.beats) if (b.k === 'loan') seen.push(b.of); run(w, 5); } assert.deepEqual(seen, ['breaker', 'beast', 'lights']);
  const one = new World('roofs', { seed: 3, wave: 3, lent: ['lights'] }); run(one, 90); one.lent.next(one); assert.equal(one.lent.loan, 'lights');
});
test('with a full bar the key is for the great blow as before, if he has learned it, and with up for this', () => {
  const a = roof('lights', [['fisher', 100, 300]], 100, { sworn: ['great'] }), b = roof('lights', [['fisher', 100, 300]], 100); assert.ok(a.w.knows('great')); a.w.step({ ...R, rage: true }); assert.ok(a.h.move !== 'idle' && !a.h.move.startsWith('lent'), a.h.move); const c = roof('lights', [['fisher', 100, 300]], 100, { sworn: ['great'] }); c.w.step(F); assert.equal(c.h.move, 'lent1'); b.w.step({ ...R, rage: true }); assert.equal(b.h.move, 'lent1');
});
test('the sea lends him the first by the village, the second in the wreck, the third in the church; what he chose stays', () => {
  const s = mend({ ...structuredClone(FRESH) })!; reached(s, 'village'); assert.deepEqual(s.lent, ['lights']); assert.equal(s.loan, 'lights'); reached(s, 'wreck'); reached(s, 'church'); assert.deepEqual(s.lent, [...LOANS]); assert.equal(s.loan, 'lights'); s.loan = 'beast'; lends(s, 'lights'); assert.equal(s.loan, 'beast');
  const t = mend(JSON.parse(JSON.stringify(s)))!; assert.equal(t.loan, 'beast'); assert.deepEqual(t.lent, [...LOANS]); const odd = mend({ ...JSON.parse(JSON.stringify(s)), lent: ['moon', 'breaker'], loan: 'moon' }); assert.ok(!odd || !odd.lent.includes('moon' as never) && odd.loan !== 'moon' as never);
});
test('by the fire he chooses it: to the side, or with the key', () => {
  const w = roof('lights').w, g = new Growth(fresh(), w.purse, ['sword'], true, [], LOANS, 'lights'), press = (p: Partial<Pad>) => { g.tick({ ...R, ...p }); const gave = g.gives; g.tick(R); return gave; }; for (let i = 0; i < 30; i++) g.tick(R); while (g.row !== 'sea') press({ z: 1 }); assert.equal(press({ x: 1 }), 'loan'); assert.equal(g.loan, 'breaker'); assert.equal(press({ attack: true }), 'loan'); assert.equal(g.loan, 'beast'); press({ x: -1 }); assert.equal(g.loan, 'breaker'); assert.equal(g.costs('sea'), null); assert.ok(g.purse instanceof Purse);
  assert.ok(!new Growth(fresh(), w.purse, ['sword'], true).rows.includes('sea'));
});
test('he is shown the key once, when there is enough in him and somebody near, and never again after he has used it', () => {
  const { w } = roof('lights', [['fisher', 90, 300]], 50), l = new Lessons(LESSONS.filter(q => q !== 'lent')); l.watch(w); assert.equal(l.shown?.of, 'lent'); w.step({ ...R, rage: true }); l.watch(w); assert.ok(l.learned.includes('lent'));
});
test('every one has its drawings, its sign, its moves and its sounds', () => {
  const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as Record<string, unknown>, names = JSON.stringify(list), code = readFileSync('src/papa/buoys.ts', 'utf8'); for (const l of LOANS) { assert.ok(MOVES.hero[LENT[l].move], l); assert.ok(MOVES.hero[LENT[l].move].steps.some(s => s.act === 'lends'), l); assert.ok(code.includes(`${LENT[l].sign}: [`), l); assert.ok(LENT[l].price < 100); }
  for (const n of ['lentlight', 'lentburst', 'lentwave', 'lentcrash', 'lentbeast', 'lentbite', 'lentnext']) assert.ok(names.includes(`"${n}"`), n); for (const p of ['lure', 'breaker', 'beast', 'buoy']) assert.ok(readFileSync(`public/papa/art/${p}.webp`).length > 500);
});
