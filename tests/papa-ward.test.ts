import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { CAGE } from '../src/papa/cages';
import { DOOR } from '../src/papa/keys';
import { CELL } from '../src/papa/land';
import { placeAt, pointOf } from '../src/papa/stretches';
import { BEGINS, BLOWS, CELLS, COURT, DOORS, FLOOR, GATES, HEARTHS, STARS, WEIGHT, type Ward } from '../src/papa/ward';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone in the prison, standing in that field; `keeps`: the one with the keys to that chain stays. */
function ward(x: number, y: number, wave = 0, keeps = -1) {
  const w = new World('ward', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Ward; w.step(REST); const k = keeps >= 0 ? r.locks.chains[keeps].keeper! : null; w.actors.splice(0, w.actors.length, h, ...k ? [k] : []); r.birds.all.length = 0;
  l.stands(h, x * CELL, y * CELL); h.y = h.vy = 0; l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r, k };
}
/** Every tick of a way: what he presses, until it says stop. */
function goes(w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; }
const said = (w: World, what: string) => w.beats.some(b => b.k === 'own' && (b as { what?: string }).what === what);

test('the prison with heights takes the place of the old cells in the story, and the way out of it stays', () => { assert.equal(placeAt('cells'), 'ward'); assert.equal(pointOf('ward'), 'cells'); assert.match(readFileSync('src/papa/main.ts', 'utf8'), /w\.place === 'ward'\) begin\('sunk'\)/); });
test('whoever begins further on can go on from there, and what lies behind him is done', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('ward', { seed: 2, wave: part, gifts: [] }), r = w.stretch as unknown as Ward; assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.equal(r.shut.first, part ? 1 : 0); assert.equal(r.land.slab('floor')!.on, part < 4); assert.equal(r.cut >= 0, part > 4); assert.equal(r.shut.foot, part > 4 ? 0 : 1); assert.equal(!!w.yoke, part > 4); }
});
test('a player of middling skill comes from the gate to the other side of the yard', () => {
  for (const seed of [1, 2]) { const w = new World('ward', { seed, wave: 0, intro: true, gifts: [] }), p = player(seed, { skill: .85 }), r = w.stretch as unknown as Ward; let how = '', i = 0; for (; i < 60 * 300 && !how; i++) { w.step(p(w)); if (w.hero.hp < w.hero.max * .4 && w.hero.hp > 0) w.hero.hp = w.hero.max; /* back from the fire */ for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') how = b.k; w.beats = []; } assert.equal(how, 'cleared', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)},${(w.hero.at! / CELL).toFixed(1)}`); assert.ok(i > 60 * 80, 'it is longer than a walk'); assert.equal(r.part, 'over'); }
});
test('the gate falls shut behind him', () => { const { w, l, r } = ward(-3.5, 6); goes(w, () => ({ x: 1 }), 120); assert.equal(r.shut.first, 1); assert.ok(l.slab('first')!.on); goes(w, () => ({ x: -1 }), 200); assert.ok(w.hero.x > GATES.first.x); });
test('whoever has the keys and sees him turns the chain: one door comes down, the other goes up', () => {
  const { w, r, k } = ward(60, 13, 1, 2); w.land!.stands(k!, 70 * CELL, 13 * CELL); const d = DOORS.map((q, i) => ({ ...q, i })).filter(q => q.chain === 2), was = d.map(q => r.locks.open[q.i]); assert.deepEqual(was, d.map(q => q.up ? 1 : 0)); goes(w, () => ({}), 400, () => r.locks.chains[2].turned); assert.ok(r.locks.chains[2].turned); goes(w, () => ({}), 90); assert.deepEqual(d.map(q => r.locks.open[q.i]), d.map(q => q.up ? 0 : 1));
});
test('a dead keeper leaves all his doors open', () => {
  const { w, r, k } = ward(60, 13, 1, 2); k!.hp = 0; goes(w, () => ({}), 200); assert.ok(r.locks.chains[2].free); for (const [i, d] of DOORS.entries()) if (d.chain === 2) assert.equal(r.locks.open[i], 1);
});
test('a door that comes down hurts whoever stands under it, and doesn\'t lie on him', () => {
  const { w, h, r } = ward(DOORS[4].x / CELL, 13, 1), hp = h.hp; r.locks.chains[2].free = false; r.locks.chains[2].turned = false; r.locks.open[4] = 1; r.locks.turns(w, 2); goes(w, () => ({}), 60, () => h.hp < hp); assert.ok(h.hp < hp); goes(w, () => ({}), 60); assert.ok(!r.land.blocked(h.x, h.at! + h.y), 'he is beside it');
});
test('the cages go round on their chain, and on their roofs he goes with them', () => {
  const { w, h, r, l } = ward(77, 20, 2), s = r.round.slab(0); assert.ok(r.round.count > 6); l.stands(h, s.x + CAGE.w / 2, s.top); const x = h.x, at = h.at!; let up = 0, over = 0; goes(w, () => { up = Math.max(up, h.at! - at); over = Math.max(over, Math.abs(h.x - x)); return {}; }, 200); assert.ok(up + over > 60, `${up} ${over}`); assert.ok(l.on(h)?.id.startsWith('cage') || h.y > 0 || r.fell >= 0);
});
test('a leap straight up from a roof that moves comes down on the same roof', () => {
  const { w, h, r, l } = ward(77, 20, 2); let i = 0; for (let k = 0; k < 900 && !i; k++) { w.beats = []; w.step(REST); for (let c = 0; c < r.round.count; c++) { const p = r.round.cage(c), q = r.round.cage(c); if (Math.abs(p.y - 24 * CELL) < 2 && p.x > 84 * CELL && p.x < 86 * CELL && q) { i = c + 1; break; } } } assert.ok(i); const s = r.round.slab(i - 1); l.stands(h, s.x + CAGE.w / 2, s.top); w.set(h, 'idle'); const off = h.x - s.x; goes(w, k => ({ jump: k === 2 }), 80, () => false); assert.equal(l.on(h), s); assert.ok(Math.abs(h.x - s.x - off) < 14, `${h.x - s.x} ${off}`);
});
test('the first iron comes through before his nose, the next one hits whoever only runs, and whoever stands still when the plaster trickles is never hit', () => {
  const runs = ward(BEGINS[3][0], BEGINS[3][1], 3); let hits = 0, hp = runs.h.hp; const n = goes(runs.w, () => ({ x: 1 }), 900, () => { if (runs.h.hp < hp) { hits++; assert.ok(runs.r.ball.t[2] > 0, 'not by the first'); } hp = runs.h.hp; return runs.r.broke >= 0; }); assert.ok(n < 900, 'the floor goes'); assert.ok(hits > 0 && hp > 0, `${hits} ${hp}`); goes(runs.w, () => ({ z: 1 }), 200); assert.equal(runs.h.at, 40 * CELL); assert.ok(runs.h.x > FLOOR.x - 20 && runs.h.x < FLOOR.x + FLOOR.w + 20);
  const { w, h, r } = ward(BEGINS[3][0], BEGINS[3][1], 3), full = h.hp; const m = goes(w, () => { const i = r.ball.t.findIndex(t => t >= 0 && t < 60), b = BLOWS[i]; return b && b.x - h.x < 60 && b.x > h.x - 40 && !b.breaks ? b.x - h.x < 46 ? { x: -1 } : {} : { x: 1 }; }, 1500, () => r.broke >= 0); assert.ok(m < 1500); assert.equal(h.hp, full);
});
test('the plaster trickles before the iron comes', () => { const { w, r } = ward(BEGINS[3][0], BEGINS[3][1], 3); let told = -1, came = -1; goes(w, () => ({ x: 1 }), 400, () => { if (said(w, 'trickles') && told < 0) told = r.ball.t[1]; if (said(w, 'through')) came = r.ball.t[1]; return came >= 0; }); assert.ok(told >= 0 && came - told > 34, `${told} ${came}`); });
test('the stone holds two gates down, and with its rope cut they go up for good', () => {
  const { w, l, r, h } = ward((WEIGHT.x - 40) / CELL, 40, 4); assert.ok(l.slab('row')!.on && l.slab('foot')!.on); goes(w, () => ({ x: -1 }), 160); assert.ok(h.x > GATES.row.x, 'shut'); l.stands(h, WEIGHT.x - 34, 40 * CELL); h.face = 1; w.set(h, 'idle'); goes(w, i => ({ attack: i % 16 === 1 }), 90, () => r.cut >= 0); assert.ok(r.cut >= 0); goes(w, () => ({}), 120); assert.equal(r.shut.row + r.shut.foot, 0); assert.ok(!l.slab('row')!.on && !l.slab('foot')!.on);
});
test('in the yard they wait for him, and nobody gets out until it is over', () => {
  const { w, h, r } = ward(BEGINS[5][0], BEGINS[5][1], 5); assert.ok(w.yoke && w.yoke.at === COURT.at); if (!w.actors.includes(w.yoke!)) w.actors.push(w.yoke!); goes(w, () => ({ x: 1 }), 600, () => r.part === 'yard'); assert.equal(r.part, 'yard'); goes(w, () => ({}), 120); assert.equal(r.shut.into, 1); assert.ok(h.x > COURT.from && h.x < COURT.to); assert.ok(!w.yard!.edge);
});
test('every fire, every door and every light stands where one can get to it', () => {
  const { l } = ward(0, 6); for (const f of HEARTHS) assert.equal(l.under(f.x * CELL, f.y * CELL + 2, 8), f.y * CELL); for (const d of DOORS) assert.ok(l.stone(d.x, d.at - 10) && l.stone(d.x, d.at + d.h + 10), `${d.x / CELL}`); for (const [x, y] of CELLS) assert.equal(l.under(x, y + 2, 8), y); for (const s of STARS) assert.ok(!l.stone(s.x, s.y), `${s.x / CELL}`); for (const g of Object.values(GATES)) assert.ok(l.stone(g.x, g.at - 10) && l.stone(g.x, g.at + g.h + 10), `${g.x / CELL}`); for (const b of BLOWS) assert.ok(b.tears || l.stone(b.x, b.at - 10) || b.breaks); assert.ok(DOOR.thick < 20);
});
test('nothing in the prison asks for a sound that isn\'t there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>, all = new Set([...Object.keys(takes), 'gale', 'gust', 'bark']); for (const f of ['ward', 'irons', 'cages', 'keys', 'ball']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of m.slice(1)) if (n) assert.ok(all.has(n), `${f}: ${n}`);
});
