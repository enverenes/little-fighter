// What the sea lends him: src/papa/lent.ts, what hangs for it in the corner (buoys.ts), and how he chooses (growth.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { World, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { BEAST, KEEPERS, LENT, LOANS, type Loan } from '../src/papa/lent';
import { ORB, SPEAR } from '../src/papa/tides';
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
    run(w, 3); w.rage = LENT[loan].price + 5; w.step(F); assert.equal(h.move, LENT[loan].move); assert.ok(Math.abs(w.rage - 5) < .5, `${loan} left ${w.rage}`); let seen = false; for (let i = 0; i < 40; i++) { w.step(R); seen ||= loan === 'harpoons' ? w.lent.tides.spears.length === SPEAR.at.length : loan === 'undertow' ? !!w.lent.tides.orb : !!w.lent.beast; } assert.ok(seen, loan);
  }
});
test('each of them strikes as hard as it says, and gives him nothing back for it', () => {
  for (const [loan, dmg, n] of [['harpoons', SPEAR.hit.dmg, SPEAR.at.length], ['undertow', ORB.hit.dmg, 1], ['beast', BEAST.hit.dmg, 1]] as const) {
    const { w, all: [f] } = roof(loan, [['fisher', 110, 900]]); w.step(F); const left = w.rage; f.daze = 0; for (let i = 0; i < 150; i++) { f.daze = 0; w.hero.hp = w.hero.max; w.step(R); if (!w.lent.tides.any && !w.lent.beast && i > 60) break; }
    const did = 900 - f.hp; assert.ok(did >= dmg * n * .95 && did <= dmg * n * 1.35, `${loan}: ${did}`); assert.ok(w.rage <= left + .01 || w.hero.hp < w.hero.max, `${loan}: ${left} to ${w.rage}`);
  }
});
test('the harpoons look for different ones, also behind him, and stick in them before they break', () => {
  const { w, all } = roof('harpoons', [['fisher', 100, 300], ['hound', 170, 300], ['wretch', -90, 300]]); w.step(F); let stuck = 0, breaks = 0; for (let i = 0; i < 120; i++) { w.step(R); stuck = Math.max(stuck, w.lent.tides.spears.filter(q => q.st === 'sticks').length); breaks += w.lent.tides.ends.filter(q => q.k === 'breaks').length; } assert.deepEqual(all.map(f => f.hp < 300), [true, true, true]); assert.ok(stuck > 1); assert.equal(breaks, 3); assert.equal(w.lent.tides.any, false);
});
test('the ball takes in whoever is small, carries them along, and only when it bursts does it hurt them, each of them once', () => {
  const { w, h, all } = roof('undertow', [['fisher', 110, 300], ['hound', 150, 300]]); w.step(F); let held = 0, high = 0, at = 0, x = 0; for (let i = 0; i < 160; i++) { const q = w.lent.tides.orb; if (q?.has.length === 2) { held++; if (!x) x = q.x; at = q.x; high = Math.max(high, Math.min(...all.map(f => f.y))); assert.ok(all.every(f => f.hp === 300), 'hurt while it holds them'); assert.ok(all.every(f => Math.abs(f.x - q.x) < ORB.r + 30)); } w.step(R); }
  assert.ok(held > ORB.holds * .6, `${held}`); assert.ok(high > 6, `${high}`); assert.ok(at > x + 20, `${x} to ${at}`); for (const f of all) assert.ok(300 - f.hp >= ORB.hit.dmg * .9 && 300 - f.hp <= ORB.hit.dmg * 1.35 + 20, `${300 - f.hp}`); assert.equal(w.lent.tides.orb, null); assert.ok(all.every(f => f.x > h.x && f.y === 0 && f.at === h.at), 'they stand where they fell');
});
test('at somebody large, at a wall and after a while it bursts by itself, and it never gets into the ground', () => {
  const { w, all: [g] } = roof('undertow', [['giant', 170, 900]]); w.step(F); let t = 0; for (let i = 0; i < 120; i++) { w.step(R); const q = w.lent.tides.orb; if (q) { t = q.t; assert.equal(q.has.length, 0); } } assert.ok(g.hp < 900); assert.ok(t < ORB.flies, `${t}`);
  const o = roof('undertow', [['fisher', 700, 300]]); o.w.step(F); let most = 0; for (let i = 0; i < 140; i++) { o.w.step(R); const q = o.w.lent.tides.orb; if (q) { most = Math.max(most, q.t); assert.ok(!o.w.land!.stone(q.x, -q.s), 'in the stones'); } } assert.ok(most >= ORB.flies - 1 && most <= ORB.flies + ORB.shuts + 1, `${most}`);
});
test('the beast takes everybody before him at once, just when its jaws close', () => {
  const { w, all } = roof('beast', [['fisher', 60, 400], ['hound', 120, 400]]); w.step(F); let at = 0; for (let i = 0; i < 90 && !at; i++) { const b = w.lent.beast; w.step(R); if (all.some(f => f.hp < 400)) at = b ? b.t : -1; } assert.equal(at, BEAST.bites); assert.ok(all.every(f => f.hp < 400));
});
test('a keeper feels less of it than others', () => { assert.ok(!isSmall('giant')); assert.ok(KEEPERS < 1); const { w, all: [g] } = roof('beast', [['giant', 90, 2000]]); w.step(F); run(w, 60); const did = 2000 - g.hp; assert.ok(did > 0 && did < BEAST.hit.dmg, `${did}`); });
test('up and the key for the other blade: the next one. It is kept', () => {
  const { w } = roof('harpoons', [['fisher', 260, 300]]), seen: string[] = []; for (let i = 0; i < 3; i++) { w.beats = []; w.step({ ...R, swap: true, z: -1 }); for (const b of w.beats) if (b.k === 'loan') seen.push(b.of); run(w, 5); } assert.deepEqual(seen, ['undertow', 'beast', 'harpoons']);
  const one = new World('roofs', { seed: 3, wave: 3, lent: ['harpoons'] }); run(one, 90); one.lent.next(one); assert.equal(one.lent.loan, 'harpoons');
});
test('with a full bar the key is for the great blow as before, if he has learned it, and with up for this', () => {
  const a = roof('harpoons', [['fisher', 100, 300]], 100, { sworn: ['great'] }), b = roof('harpoons', [['fisher', 100, 300]], 100); assert.ok(a.w.knows('great')); a.w.step({ ...R, rage: true }); assert.ok(a.h.move !== 'idle' && !a.h.move.startsWith('lent'), a.h.move); const c = roof('harpoons', [['fisher', 100, 300]], 100, { sworn: ['great'] }); c.w.step(F); assert.equal(c.h.move, 'lent1'); b.w.step({ ...R, rage: true }); assert.equal(b.h.move, 'lent1');
});
test('the sea lends him the first by the village, the second in the wreck, the third in the church; what he chose stays', () => {
  const s = mend({ ...structuredClone(FRESH) })!; reached(s, 'village'); assert.deepEqual(s.lent, ['harpoons']); assert.equal(s.loan, 'harpoons'); reached(s, 'wreck'); reached(s, 'church'); assert.deepEqual(s.lent, [...LOANS]); assert.equal(s.loan, 'harpoons'); s.loan = 'beast'; lends(s, 'harpoons'); assert.equal(s.loan, 'beast');
  const t = mend(JSON.parse(JSON.stringify(s)))!; assert.equal(t.loan, 'beast'); assert.deepEqual(t.lent, [...LOANS]); const odd = mend({ ...JSON.parse(JSON.stringify(s)), lent: ['moon', 'undertow'], loan: 'moon' }); assert.ok(!odd || !odd.lent.includes('moon' as never) && odd.loan !== 'moon' as never);
  const old = mend({ ...JSON.parse(JSON.stringify(s)), lent: ['lights', 'breaker'], loan: 'breaker' })!; assert.deepEqual(old.lent, ['harpoons', 'undertow']); assert.equal(old.loan, 'undertow');
});
test('by the fire he chooses it: to the side, or with the key', () => {
  const w = roof('harpoons').w, g = new Growth(fresh(), w.purse, ['sword'], true, [], LOANS, 'harpoons'), press = (p: Partial<Pad>) => { g.tick({ ...R, ...p }); const gave = g.gives; g.tick(R); return gave; }; for (let i = 0; i < 30; i++) g.tick(R); while (g.row !== 'sea') press({ z: 1 }); assert.equal(press({ x: 1 }), 'loan'); assert.equal(g.loan, 'undertow'); assert.equal(press({ attack: true }), 'loan'); assert.equal(g.loan, 'beast'); press({ x: -1 }); assert.equal(g.loan, 'undertow'); assert.equal(g.costs('sea'), null); assert.ok(g.purse instanceof Purse);
  assert.ok(!new Growth(fresh(), w.purse, ['sword'], true).rows.includes('sea'));
});
test('he is shown the key once, when there is enough in him and somebody near, and never again after he has used it', () => {
  const { w } = roof('harpoons', [['fisher', 90, 300]], 50), l = new Lessons(LESSONS.filter(q => q !== 'lent')); l.watch(w); assert.equal(l.shown?.of, 'lent'); w.step({ ...R, rage: true }); l.watch(w); assert.ok(l.learned.includes('lent'));
});
test('every one has its drawings, its sign, its moves and its sounds', () => {
  const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as Record<string, unknown>, names = JSON.stringify(list), code = readFileSync('src/papa/buoys.ts', 'utf8'); for (const l of LOANS) { assert.ok(MOVES.hero[LENT[l].move], l); assert.ok(MOVES.hero[LENT[l].move].steps.some(s => s.act === 'lends'), l); assert.ok(code.includes(`${LENT[l].sign}: [`), l); assert.ok(LENT[l].price < 100); }
  for (const n of ['lentcall', 'lentring', 'lentshot', 'lentstick', 'lentsplit', 'lentcast', 'lentgulp', 'lentpool', 'lentshut', 'lentcrash', 'lentbeast', 'lentbite', 'lentnext']) assert.ok(names.includes(`"${n}"`), n); for (const p of ['harpoon', 'darts', 'ball', 'burst', 'gather', 'beast', 'buoy']) assert.ok(readFileSync(`public/papa/art/${p}.webp`).length > 500);
});
