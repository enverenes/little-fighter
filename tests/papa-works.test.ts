import assert from 'node:assert/strict';
import test from 'node:test';
import { EMBER, REST, World, type Pad } from '../src/papa/world';
import { CRUST, MELT } from '../src/papa/crust';
import { GATE, STONE, WHEEL } from '../src/papa/hoist';
import { CELL } from '../src/papa/land';
import { MAUL } from '../src/papa/maul';
import { STAMP } from '../src/papa/stamps';
import { BEGINS, HALL, HAMMERS, HEARTHS, LEVEL, LOFT, SEAL, SHOWERS, STARS, VALVES, type Works } from '../src/papa/works';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), GIFTS = ['chain'] as never[];
const goes = (w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) => { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; };
/** Nobody else is there but the boy, the cold one and the hammer, and he stands on what is under that field. */
function alone(x: number, y: number, wave = 0) {
  const w = new World('works', { seed: 3, wave, gifts: GIFTS }), l = w.land!, h = w.hero, r = w.stretch as unknown as Works; w.step(REST); for (const a of [...w.actors]) if (a !== h && a.who !== 'ram' && a.who !== 'stoker' && a.who !== 'boy') w.actors.splice(w.actors.indexOf(a), 1);
  l.stands(h, x * CELL, l.under(x * CELL, y * CELL + 1)); h.vy = 0; w.set(h, 'idle'); h.face = 1; return { w, l, h, r };
}
/** The greatest of them is awake, and nobody has touched it yet. */
function awake() { const q = alone(180.4, 36, 4); goes(q.w, () => ({ x: 1 }), 200, () => q.r.part === 'maul'); assert.equal(q.r.part, 'maul'); q.h.hp = q.h.max; return { ...q, m: q.r.maul }; }

test('whoever begins further on can go on from there', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('works', { seed: 2, wave: part, gifts: GIFTS }), r = w.stretch as unknown as Works; assert.ok(Math.abs(w.hero.at! - y * CELL) < 2, `part ${part} at ${w.hero.at}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.equal(r.hoist.up >= 1, part > 0); assert.equal(!!w.stoker, part < 3); assert.equal(r.shut.seal, part > 1 ? 0 : 1); assert.equal(r.shut.behind, part > 2 ? 0 : 1); }
  for (const q of HEARTHS) assert.equal(new World('works', { seed: 2, gifts: GIFTS }).land!.under(q.x * CELL, q.y * CELL + 1), q.y * CELL); assert.equal(STARS.length, 2);
});
test('a player of middling skill gets from the quay to the floor that breaks', () => {
  let fires = 0; let won = 0; const how: string[] = []; for (const seed of [41, 44, 46]) { const w = new World('works', { seed, wave: 0, intro: true, gifts: GIFTS }), p = player(seed, { skill: .85 }); let q = '', i = 0; for (; i < 60 * 300 && !q; i++) { w.step(p(w)); if (w.hero.hp < w.hero.max * .4 && w.hero.hp > 0) { w.hero.hp = w.hero.max; fires++; } for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') q = b.k; w.beats = []; } won += +(q === 'cleared'); how.push(`${seed} ${q || 'stuck'} ${(i / 60).toFixed(0)}s ${(w.hero.x / CELL).toFixed(0)},${(w.hero.at! / CELL).toFixed(0)}`); }
  assert.ok(won >= 1, how.join(' | ')); assert.ok(fires > 0, 'nobody gets through on one life by the way'); assert.ok(!how.some(q => q.includes('stuck')), how.join(' | '));
});
test('only the boy can lift the gate, and he does it faster when somebody hangs on the stone', () => {
  const turned = (on: boolean) => { const { w, h, r, l } = alone(4, 12); r.imp.stands(WHEEL.x - 26, 12 * CELL); r.imp.now({ until: () => r.part === 'in' }); goes(w, () => ({}), 5); assert.equal(r.part, 'turns'); (r as unknown as { calls: unknown[] }).calls = []; goes(w, () => ({ x: h.x < 20 * CELL && !on ? 1 : 0 }), 60); if (on) l.stands(h, STONE.x, r.hoist.stone.top); const from = r.hoist.up; goes(w, () => ({}), 240, () => { (r as unknown as { calls: unknown[] }).calls = []; return false; }); return r.hoist.up - from; };
  const by = turned(false), with_ = turned(true); assert.ok(by > .05, `alone ${by}`); assert.ok(with_ > by * 2, `alone ${by}, with him ${with_}`);
  const { w, h } = alone(24, 12); goes(w, () => ({ x: 1 }), 200); assert.ok(h.x < GATE.x, 'he gets through under it');
});
test('whoever comes too near makes him let go, and it falls back to the last wedge', () => {
  const { w, r, l } = alone(4, 12); r.imp.stands(WHEEL.x - 26, 12 * CELL); r.imp.now({ until: () => r.part === 'in' }); goes(w, () => { (r as unknown as { calls: unknown[] }).calls = []; return {}; }, 400); const up = r.hoist.up; assert.ok(up > .1); const q = w.person('fisher', r.imp.a.x - 20, 0, 1, 38); w.actors.push(q); l.stands(q, q.x, 12 * CELL); w.set(q, 'stand'); goes(w, () => { (r as unknown as { calls: unknown[] }).calls = []; q.x = r.imp.a.x - 20; return {}; }, 40); assert.ok(!r.turning); assert.ok(r.hoist.up < up, `${up} → ${r.hoist.up}`);
});
test('the melt throws him out and costs him something, but whoever dives into it has a blade that burns', () => {
  { const { w, h, r, l } = alone(50, 9, 1); void r; l.stands(h, 58 * CELL, 9 * CELL); h.y = 1; h.off = 99; const had = h.hp; goes(w, () => ({}), 60, () => h.vy > 6); assert.equal(h.hp, had - MELT.costs); assert.equal(w.hot, 0); let top = 0; goes(w, () => { top = Math.max(top, h.at! + h.y); return {}; }, 50); assert.ok(top > 9 * CELL + 20, `only up to ${top}`); }
  const { w, h, l } = alone(50, 9, 1); l.stands(h, 58 * CELL, 12 * CELL); h.y = 60; h.off = 99; h.vy = 1; const had = h.hp; w.set(h, 'dive'); goes(w, () => ({}), 80, () => w.hot > 0); assert.ok(w.hot > EMBER.burns - 5); assert.equal(h.hp, had); assert.ok(h.vy > 6); assert.ok(h.at! + h.y >= LEVEL);
});
test('water makes a crust on the river that bears him for a while, then it cracks and sinks', () => {
  const { w, h, r, l } = alone(51.4, 9, 1), slab = l.slab('crust0')!; assert.ok(!slab.on); goes(w, i => ({ attack: i % 22 === 0 }), 200, () => r.crust.t[0] >= 0); assert.ok(r.crust.t[0] >= 0, 'the valve stays shut'); goes(w, () => ({}), CRUST.pours + CRUST.sets + 10); assert.ok(slab.on); l.stands(h, 57 * CELL, LEVEL + CRUST.thick); goes(w, () => ({}), 60); assert.equal(h.at, slab.top); assert.equal(h.y, 0);
  goes(w, () => ({}), CRUST.bears + CRUST.cracks, () => r.crust.cracks(0) > 0); assert.ok(slab.on); assert.ok(r.crust.cracks(0) > 0); goes(w, () => ({}), CRUST.cracks + CRUST.sinks + 20, () => !slab.on); assert.ok(!slab.on); goes(w, () => ({}), 700, () => r.crust.t[0] < 0); assert.ok(r.crust.t[0] < 0, 'nobody can open it again'); assert.ok(VALVES[0].x < VALVES[0].from);
});
test('lead laughs at a cold blade and runs away from a hot one', () => {
  const { w, h, r } = alone(92.6, 9, 1); goes(w, i => ({ attack: i % 26 === 0, x: h.x < SEAL.x - 36 ? 1 : 0 }), 120); assert.equal(r.lead, 0); assert.ok(r.cold > 0); assert.ok(h.x < SEAL.x); w.hot = EMBER.burns; goes(w, i => ({ attack: i % 26 === 0, x: h.x < SEAL.x - 36 ? 1 : 0 }), 300, () => r.melted >= 0); assert.ok(r.melted >= 0); goes(w, () => ({ x: 1 }), 200, () => h.x > SEAL.x + 40); assert.ok(h.x > SEAL.x + 40);
});
test('the water over him puts out the one who is cold, and nobody leaves before it is over', () => {
  const { w, h, r } = alone(110, 9, 2), a = w.stoker!; goes(w, () => ({ x: h.x < HALL.feels + 8 ? 1 : 0 }), 200, () => r.part === 'cold'); assert.equal(r.part, 'cold'); goes(w, () => ({}), 900, () => w.up && !w.scene); assert.ok(w.up); h.hp = h.max = 9999; w.furnace.heat = 4; a.hp = 500; const v = SHOWERS[0]; w.land!.stands(h, v.x, 13 * CELL); h.face = 1; const had = w.furnace.heat; r.rains[0] = 0; goes(w, () => { a.x = v.falls; a.y = 0; return {}; }, 60, () => w.furnace.heat < had); assert.ok(w.furnace.heat < had, 'he burns on');
  goes(w, () => ({ x: -1 }), 200); assert.ok(h.x >= HALL.from + 25); assert.equal(w.land!.stays, HALL.from);
  { const q = alone(110, 13, 2); q.r.rains[0] = -1; q.w.land!.stands(q.h, SHOWERS[0].x - 26, 13 * CELL); goes(q.w, i => ({ attack: i % 24 === 0 }), 120, () => q.r.rains[0] >= 0); assert.ok(q.r.rains[0] >= 0, 'his blade does not reach the valve from the plank'); }
});
test('once the fire is out he can fight again', () => {
  const { w, h, r } = alone(110, 9, 2); goes(w, () => ({ x: h.x < HALL.feels + 8 ? 1 : 0 }), 200, () => r.part === 'cold'); goes(w, () => ({}), 900, () => w.up && !w.scene); w.quiet = true; w.locked = false; w.stoker!.hp = 0; goes(w, () => ({}), 5, () => r.part === 'in'); assert.equal(r.part, 'in'); assert.ok(!w.quiet); goes(w, () => ({}), 300, () => r.shut.behind === 0); assert.equal(r.shut.behind, 0);
});
test('a hammer takes him up with it, and it does not care who stands under it', () => {
  const { w, h, r, l } = alone(146, 9, 3), s = HAMMERS[0]; goes(w, () => ({}), 400, () => r.stamps.c[0] === 4); l.stands(h, s.x, s.at + STAMP.block); goes(w, () => ({}), STAMP.lies + STAMP.up + 4); assert.ok(h.at! > s.at + STAMP.block + STAMP.high - 6, `only ${h.at}`); assert.ok(h.at! + 20 > 18 * CELL - 86, 'he can not get to the next floor');
  const q = w.person('husk', s.x, 0, -1, 60); w.actors.push(q); l.stands(q, s.x, s.at); goes(w, () => { q.x = s.x; return {}; }, 200, () => r.stamps.c[0] === 2); assert.ok(q.hp <= 0 || q.gone, `${q.hp}`);
});
test('there is no corner in which the greatest of them does not find him, and no gallery holds it', () => {
  const { w, h, r, l, m } = awake(), was = h.hp; assert.ok(l.slab('gal0')!.on); let hurt = false; goes(w, () => ({ x: h.x > LOFT.x0 + 60 ? -1 : 0 }), 1400, () => { hurt ||= h.hp < was; return hurt && !l.slab('gal0')!.on; }); assert.ok(!l.slab('gal0')!.on, 'the gallery is still there'); assert.ok(m.broke[0] >= 0); assert.ok(hurt); goes(w, () => ({}), 40, () => h.move === 'floor'); assert.ok(Math.abs(h.x - m.a.x) > MAUL.half, 'he lies inside it'); void r;
});
test('one can only hurt it while it lies there, or from on top of it', () => {
  const { w, h, l, m } = awake(); goes(w, () => ({ x: Math.abs(h.x - m.a.x) < 120 ? Math.sign(h.x - m.a.x) || 1 : 0 }), 400, () => m.state === 'up' && m.t > 60); const hp = m.a.hp; assert.ok(!m.bangs(w, m.a, { dmg: 9, from: 0, to: 40, depth: 9, push: 0, stop: 3 }, h, 1)); assert.equal(m.a.hp, hp);
  l.stands(h, m.a.x, LOFT.at + m.a.y + MAUL.tall); goes(w, () => ({}), 1); assert.equal(l.on(h), m.slab); goes(w, i => ({ attack: i % 20 === 0 }), 60, () => m.a.hp < hp); assert.ok(m.a.hp < hp, 'not even from up there');
});
test('three bands, and the floor goes with the last', () => {
  const { w, h, r, l, m } = awake(); let i = 0; for (; i < 6000 && r.part === 'maul'; i++) { h.hp = h.max; if (m.state === 'lies' && m.t === 4) m.bangs(w, m.a, { dmg: 60, from: 0, to: 40, depth: 9, push: 0, stop: 3 }, h, 1); w.beats = []; w.step(REST); } assert.equal(r.part, 'over'); assert.equal(m.bands, 0); goes(w, () => ({}), 100, () => !l.slab('floor')!.on); assert.ok(!l.slab('floor')!.on); if (h.x < 184 * CELL || h.x > 200 * CELL) l.stands(h, 192 * CELL, 30 * CELL); goes(w, () => ({}), 400, () => w.over); assert.ok(w.over);
});
