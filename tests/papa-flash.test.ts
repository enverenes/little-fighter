import assert from 'node:assert/strict';
import test from 'node:test';
import { FLIT, flies } from '../src/papa/flash';
import { MOVES, type Small } from '../src/papa/moves';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
type Foe = readonly [who: Small, x: number, z: number, hp: number];
/** He on an open street, and in front of him or behind him whoever is asked for. They only stand there. */
function street(foes: readonly Foe[], o: { rage?: number; gifts?: string[] } = {}) {
  const w = new World('village', { seed: 5, gifts: o.gifts ?? ['storm'] }), h = w.hero; w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); h.x = 900; h.z = 36; w.cam = 580;
  const l = foes.map(([who, , , hp]) => { const f = w.drown(900, 36, undefined, who); while (f.move === 'rise') w.step(REST); f.hp = f.max = hp; return f; }); foes.forEach(([, x, z], i) => { l[i].x = 900 + x; l[i].z = 36 + z; l[i].y = 0; w.set(l[i], 'stand'); l[i].wait = 9999; }); h.x = 900; h.z = 36; h.hp = 100; h.face = 1; w.cam = 580; w.rage = o.rage ?? 90; w.beats = []; w.set(h, 'idle'); return { w, h, l };
}
/** One tick after the other, with everything that was to be seen and heard. */
function goes(w: World, l: readonly Actor[], ticks: number, pad: (i: number) => Pad) { const out: { i: number; b: Beat; hp: number[] }[] = []; for (let i = 0; i < ticks; i++) { for (const f of l) f.wait = 9999; w.step(pad(i)); for (const b of w.beats) out.push({ i, b, hp: l.map(f => f.hp) }); w.beats = []; } return out; }
/** A roll to the right, and S so many ticks after the first of them. */
const rolls = (...s: number[]) => (i: number) => press({ guard: i === 0, x: i === 0 ? 1 : 0, jump: s.some(t => i === t || i === t + 1) });
const of = (l: ReturnType<typeof goes>, k: Beat['k']) => l.filter(q => q.b.k === k), heard = (l: ReturnType<typeof goes>, name: string) => l.filter(q => q.b.k === 'cue' && q.b.name === name).length;

test('he goes through everybody who stands in his way, and nobody else, and stands beyond the last of them', () => {
  const { w, h, l } = street([['fisher', 120, 0, 90], ['whaler', 190, 9, 90], ['fisher', 260, -8, 90], ['fisher', 180, 34, 90], ['fisher', -90, 0, 90]]), seen = goes(w, l, 60, rolls(8));
  assert.ok(h.x > l[2].x + 30, `${h.x} ${l[2].x}`); assert.deepEqual(l.map(f => f.hp < 90), [true, true, true, false, false]); const b = of(seen, 'flit')[0].b as Extract<Beat, { k: 'flit' }>; assert.ok(b.met && b.n === 1 && b.to > l[2].x); assert.equal(of(seen, 'opens').length, 3);
});
test('until it thunders they stand still and nothing has happened to them; then all of them come apart on one tick', () => {
  const { w, l } = street([['fisher', 120, 0, 90], ['whaler', 190, 6, 90]]), at = l.map(f => f.x), seen = goes(w, l, 60, rolls(8)), there = of(seen, 'flit')[0], torn = of(seen, 'rends')[0], open = of(seen, 'opens');
  assert.deepEqual(there.hp, [90, 90]); assert.ok(torn.i - there.i >= FLIT.thunder - 1, `${there.i} ${torn.i}`); assert.deepEqual(open.map(q => q.i), [torn.i, torn.i]); assert.ok(open[1].hp.every(hp => hp < 90)); assert.equal(heard(seen, 'fthunder'), 1); assert.equal(heard(seen, 'zap'), 1);
  const again = street([['fisher', 120, 0, 90]]); goes(again.w, again.l, there.i + 6, rolls(8)); assert.ok(Math.abs(again.l[0].x - at[0]) < 2, 'not a step'); assert.ok(again.l[0].freeze > 0);
});
test('three times in a row he goes to and fro through them; the lines tear one after the other, and the last throws them down with the lightning on top of it. A fourth time there is not', () => {
  const { w, h, l } = street([['fisher', 120, 0, 200], ['whaler', 180, 6, 200]]), side: number[] = [], poses = new Set<string>(); let low = 90; const seen = goes(w, l, 120, i => { low = Math.min(low, w.rage); if (flies(h)) poses.add(h.move); return rolls(8, 21, 34, 47)(i); });
  for (const q of of(seen, 'flit')) { const b = q.b as Extract<Beat, { k: 'flit' }>; side.push(Math.sign(b.to - l[0].x)); } assert.deepEqual(side, [1, -1, 1]); assert.deepEqual([...poses], ['flit', 'flit2', 'flit3'], 'and no two of them end alike'); assert.equal(Math.round(90 - low), FLIT.price + FLIT.again * 2);
  const open = of(seen, 'opens').map(q => q.b as Extract<Beat, { k: 'opens' }>); assert.deepEqual(open.map(b => b.n), [1, 1, 2, 2, 3, 3]); assert.deepEqual(open.map(b => b.big), [false, false, false, false, true, true]); assert.deepEqual(open.filter((_, i) => i % 2 === 0).map(b => b.dir), [1, -1, 1]);
  assert.equal(heard(seen, 'fcrack'), 2); assert.equal(heard(seen, 'fboom'), 1); assert.equal(heard(seen, 'fthunder'), 0); assert.ok(l.every(f => 200 - f.hp > 38 && 200 - f.hp < 50), l.map(f => f.hp).join());
});
test('as soon as he does anything else it thunders, and a cut without a direction goes back to those he has been through', () => {
  const { w, h, l } = street([['fisher', 120, 0, 200]]), seen = goes(w, l, 60, i => press({ ...rolls(8)(i), attack: i >= 24 && i < 26 })), cut = seen.findIndex(q => q.b.k === 'cue' && q.b.name === 'slash'); assert.ok(cut > 0); assert.equal(h.face, -1);
  assert.ok(200 - l[0].hp > 20, `the thunder and the cut: ${l[0].hp}`); assert.ok(of(seen, 'rends')[0].i - of(seen, 'flit')[0].i <= FLIT.thunder);
});
test('nobody there: he goes straight on. With nobody ahead but somebody behind him he turns round, unless he heads somewhere', () => {
  const on = street([]); goes(on.w, [], 60, rolls(8)); assert.ok(on.h.x > 900 + FLIT.far, `${on.h.x}`);
  const back = street([['fisher', -120, 0, 90]]); goes(back.w, back.l, 60, rolls(8)); assert.ok(back.h.x < back.l[0].x - 20 && back.l[0].hp < 90, `${back.h.x} ${back.l[0].x}`);
  const heads = street([['fisher', -120, 0, 90]]); goes(heads.w, heads.l, 60, i => press({ ...rolls(8)(i), x: i < 12 ? 1 : 0 })); assert.ok(heads.h.x > 900 + FLIT.far && heads.l[0].hp === 90);
});
test('out of the air he comes down on the ground behind them; with nobody there he stays up and gets farther than any jump', () => {
  const twice = (i: number) => press({ jump: i === 0 || i === 1 || i === 16 || i === 17 }), { w, h, l } = street([['fisher', 130, 0, 90]]), poses = new Set<string>(); goes(w, l, 70, i => { poses.add(h.move); return twice(i); }); assert.ok(poses.has('flitdown') && h.x > l[0].x + 30 && h.y === 0 && l[0].hp < 90);
  const over = street([]), up: number[] = []; goes(over.w, [], 70, i => { if (over.h.move === 'flitover') up.push(over.h.y); return twice(i); }); assert.ok(up.length > 10 && Math.min(...up) > 20, up.join()); assert.ok(over.h.x > 900 + FLIT.far);
});
test('somebody in the air is in his way too', () => {
  const { w, l } = street([['fisher', 120, 0, 90]]); l[0].y = 60; l[0].freeze = 60; const seen = goes(w, l, 40, rolls(8)), b = of(seen, 'flit')[0].b as Extract<Beat, { k: 'flit' }>; assert.ok(b.over && Math.abs(b.over.x - l[0].x) < 40 && b.over.y > 60); assert.ok(l[0].hp < 90);
});
test('with too little left there are only sparks: the roll goes on, and nothing is spent', () => {
  const { w, h, l } = street([['fisher', 160, 0, 90]], { rage: FLIT.price - 4 }), seen = goes(w, l, 40, i => { assert.ok(!flies(h)); return rolls(8)(i); }); assert.equal(of(seen, 'fizz').length, 1); assert.equal(heard(seen, 'fizz'), 1); assert.ok(w.rage >= FLIT.price - 4); assert.equal(l[0].hp, 90);
  const none = street([['fisher', 160, 0, 90]], { gifts: [] }); assert.equal(of(goes(none.w, none.l, 40, rolls(8)), 'fizz').length, 0, 'whoever has not won it hears nothing');
});
test('whatever has to be struck is struck when it stands in his way, and by the thunder', () => {
  const { w } = street([]), blows: number[] = []; w.yard!.put({ name: 'door', x: 1000, z: 36, how: 'strike', need: 3, near: 20, each: (_, __, n) => { blows.push(n); } }); const seen = goes(w, [], 60, rolls(8)); assert.deepEqual(blows, [1]); assert.equal(of(seen, 'rends').length, 1);
  const aside = street([]); let hit = 0; aside.w.yard!.put({ name: 'door', x: 1300, z: 36, how: 'strike', need: 3, near: 20, each: () => { hit++; } }); goes(aside.w, [], 60, rolls(8)); assert.equal(hit, 0, 'he never got that far');
});
test('nothing can touch him before he stands there again, and every way of it has its drawings', () => {
  for (const n of ['flit', 'flit2', 'flit3', 'flitdown', 'flitover'] as const) { const l = MOVES.hero[n].steps; assert.ok(l.some(s => s.gone && s.act === 'appears') && l.every(s => s.safe || s.free), n); assert.ok(new Set(l.map(s => s.pic)).size > 12, n); }
});
