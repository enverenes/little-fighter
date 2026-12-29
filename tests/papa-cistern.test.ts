import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { MOVES } from '../src/papa/moves';
import { AIR, BODY } from '../src/papa/swim';
import { BEGINS, BOUND, CRANE, GATES, HEARTHS, LAIR, LOCK, STANDS, STARS, STONE, VALVE, type Cistern } from '../src/papa/cistern';
import { CELL } from '../src/papa/land';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone down there, with his feet at that field. */
function under(x: number, y: number, wave = 0) {
  const w = new World('cistern', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Cistern; w.step(REST); w.actors.splice(0, w.actors.length, h); const at = l.under(x * CELL, y * CELL + 1);
  l.stands(h, x * CELL, at); h.y = y * CELL - at; h.vy = 0; l.safe = { x: h.x, at }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
const goes = (w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) => { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; };

test('whoever begins further on can go on from there, and what lies behind him is done', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('cistern', { seed: 2, wave: part, gifts: [] }), r = w.stretch as unknown as Cistern; assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.ok(!w.land!.blocked(w.hero.x, w.hero.at!)); assert.equal(r.shut.foot, part > 1 ? 0 : 1); assert.equal(r.dome.state, part > 1 ? 'rests' : 'hangs'); }
});
test('a player of middling skill finds his way through the black water to the last gate', () => {
  const w = new World('cistern', { seed: 3, wave: 0, intro: true, gifts: [] }), p = player(3, { skill: .85 }); let how = '', i = 0; for (; i < 60 * 330 && !how; i++) { w.step(p(w)); for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') how = b.k; w.beats = []; } assert.equal(how, 'cleared', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)},${((w.hero.at! + w.hero.y) / CELL).toFixed(1)}`);
});
test('over his chest he swims, and where it gets shallow he is on his feet again', () => {
  const { w, h, r } = under(8, 44); goes(w, () => ({ x: 1 }), 300, () => r.swims); assert.ok(r.swims); assert.ok(STANDS.open - h.at! - h.y >= BODY.deep - 4); goes(w, () => ({ x: -1 }), 300, () => !r.swims && h.y <= 0); assert.ok(!r.swims); assert.equal(h.y, 0); assert.ok(h.x > 0);
});
test('under water his breath goes, at its skin it comes back, and without any he drowns slowly', () => {
  const { w, h, r } = under(18, 33); goes(w, () => ({}), 60); assert.ok(r.swims && !r.swim.breathes); const had = r.swim.air; goes(w, () => ({ z: 1 }), 300); assert.ok(r.swim.air < had - 20, `${had} ${r.swim.air}`); goes(w, () => ({ z: -1 }), 900, () => r.swim.air === AIR.most); assert.equal(r.swim.air, AIR.most);
  r.swim.air = 1; goes(w, () => ({ z: 1 }), 260); const hp = h.hp; goes(w, () => { r.swim.air = 0; return { z: 1 }; }, 60); assert.ok(h.hp < hp && h.hp > hp - 20, `${hp} ${h.hp}`);
});
test('without a hand on anything he rises to the skin and stays there', () => { const { w, h, r } = under(18, 41); goes(w, () => ({}), 500); assert.ok(r.swim.breathes); assert.ok(Math.abs(h.at! + h.y - (STANDS.open - BODY.floats)) < 3); });
test('a kick with everything he has takes him further than a stroke, and not twice in a row', () => {
  const far = (jump: boolean) => { const { w, h } = under(24, 32); goes(w, () => ({ x: 1 }), 20); const x = h.x; goes(w, i => ({ x: 1, jump: jump && i % 4 === 0 }), 30); return h.x - x; }; assert.ok(far(true) > far(false) + 30, `${far(true)} ${far(false)}`); assert.ok(far(true) < 190);
});
test('his rope cut, the bell goes down with the air still in it, and in it he can breathe', () => {
  const { w, h, r, l } = under((CRANE.tied.x - 30) / CELL, 44, 1); goes(w, i => ({ attack: i % 16 === 2 }), 60, () => r.dome.state !== 'hangs'); assert.notEqual(r.dome.state, 'hangs'); goes(w, () => ({}), 1500, () => r.dome.state === 'rests'); assert.equal(r.dome.state, 'rests'); assert.ok(r.dome.y < STANDS.open - 200);
  const at = l.under(r.dome.x, r.dome.y + 1); l.stands(h, r.dome.x, at); h.y = 2; r.swim.air = 20; goes(w, () => ({}), 40); assert.ok(r.swim.breathes, 'under it'); assert.ok(r.swim.air > 80);
});
test('whoever is cut loose leaves him the last breath he had', () => {
  const s = BOUND[2], { w, h, r } = under(s.x / CELL - 1.6, (s.y + s.long) / CELL, 0); r.swim.air = 40; goes(w, () => ({}), 6); const n = r.bound.souls.length; assert.ok(n); goes(w, i => ({ attack: i % 24 === 2 }), 60, () => r.bound.freed > 0); assert.equal(r.bound.freed, 1); const b = r.bound.breaths[0]; assert.ok(b); goes(w, () => { h.vx = (b.x - h.x) * .1; return { x: Math.sign(b.x - h.x), z: b.y > h.at! + h.y + 28 ? -1 : 1 }; }, 200, () => !!b.spent); assert.ok(r.swim.air > 60, String(r.swim.air));
});
test('one of them who can\'t rest holds him, and he tears himself away', () => {
  const s = BOUND.findIndex(b => b.wakes), b = BOUND[s], { w, r } = under(b.x / CELL + .6, (b.y + b.long) / CELL + .6); r.swim.soft = 0; goes(w, () => ({}), 260, () => r.swim.held); assert.ok(r.swim.held); const n = goes(w, i => ({ jump: i % 8 === 1 }), 90, () => !r.swim.held); assert.ok(n < 60); assert.ok(!r.swim.held);
});
test('the wheel lets the chamber run out, he climbs what he has swum through, and it fills again', () => {
  const { w, r } = under(VALVE.x / CELL - 2.4, 2.6, 2); r.bound.souls.splice(0); goes(w, i => ({ attack: i % 26 === 2 }), 90, () => r.runs); assert.ok(r.runs); goes(w, () => ({}), 800, () => r.pools[2].top <= STANDS.empty); assert.equal(r.pools[2].top, STANDS.empty); goes(w, () => ({}), LOCK.rests + 30); assert.ok(!r.runs); const low = r.pools[2].top; goes(w, () => ({}), 200); assert.ok(r.pools[2].top > low + 60);
});
test('whom he hasn\'t cut loose gets up when the water is gone, whom he has cut loose doesn\'t', () => {
  const run = (free: boolean) => { const { w, r } = under(VALVE.x / CELL - 2.4, 2.6, 2); if (free) for (let i = r.bound.souls.length; i--;) if (r.bound.souls[i].x > LOCK.x0 * CELL && r.bound.souls[i].x < LOCK.x1 * CELL) r.bound.souls.splice(i, 1); r.runs = true; r.pools[2].top = STANDS.empty; goes(w, () => ({}), 90); return w.actors.filter(a => a.who === 'wretch').length; }; assert.ok(run(false) >= 4); assert.equal(run(true), 0);
});
test('his blade cuts the stone loose, and the gate at the foot of the shaft goes up for good', () => {
  const { w, r, l } = under((STONE.x - 40) / CELL, (STONE.y - 30) / CELL, 1); assert.ok(l.slab('foot')!.on); goes(w, i => ({ attack: i % 24 === 2 }), 80, () => r.cut >= 0); assert.ok(r.cut >= 0); goes(w, () => ({}), 200); assert.equal(r.shut.foot, 0); assert.ok(!l.slab('foot')!.on);
});
test('nobody gets out of its water before it is over', () => { const { w, h, r } = under(LAIR.drain / CELL, 40, 3); goes(w, () => ({ z: 1 }), 400, () => r.part === 'lair'); assert.equal(r.part, 'lair'); goes(w, () => { h.hp = h.max; r.swim.air = 100; return { x: 1 }; }, 200); assert.ok(h.x < LAIR.x1); assert.ok(!w.yard!.edge); });
test('every fire, every light and every one in his chains is where one can get to', () => {
  const { l, r } = under(0, 44); for (const f of HEARTHS) assert.equal(l.under(f.x * CELL, f.y * CELL + 2, 8), f.y * CELL); for (const s of STARS) assert.ok(!l.stone(s.x, s.y), `${s.x / CELL}`); for (const b of BOUND) { assert.ok(!l.blocked(b.x, b.y + b.long + BODY.low, 8, BODY.tall), `${b.x / CELL},${b.y / CELL}`); assert.ok(r.swim.top(b.x, b.y + 4) !== null || b.y < STANDS.full, `${b.x / CELL}`); } for (const g of Object.values(GATES)) assert.ok(l.stone(g.x, g.at - 10) && l.stone(g.x, g.at + g.h + 10), `${g.x / CELL}`);
});
test('nothing down there asks for a sound that isn\'t there, or for a drawing', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; for (const f of ['cistern', 'murk', 'swim', 'dome', 'chained', 'serpent']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of m.slice(1)) if (n) assert.ok(n in takes, `${f}: ${n}`);
  const sheet = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')).hero; for (const m of ['swims', 'treads', 'kicks', 'scythe', 'sinks']) for (const s of MOVES.hero[m].steps) assert.ok(s.pic in sheet, `${m} ${s.pic}`);
});
