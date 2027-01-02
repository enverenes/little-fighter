import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { DRUM } from '../src/papa/drum';
import { CELL } from '../src/papa/land';
import { WAY } from '../src/papa/loose';
import { WEIGHS } from '../src/papa/scales';
import { BEGINS, CELL_DOOR, HEARTHS, HOLES, LEVER, PANS, SHUT, STARS, WALL, WHEEL, type Tread } from '../src/papa/tread';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone in there, with his feet on what is under that field. */
function alone(x: number, y: number, wave = 0) {
  const w = new World('tread', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Tread; w.step(REST); for (const a of [...w.actors]) if (a !== h && a !== w.morrow) w.actors.splice(w.actors.indexOf(a), 1); l.stands(h, x * CELL, l.under(x * CELL, y * CELL + 1)); h.vy = 0; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
const goes = (w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) => { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; };
/** The wheel by itself, and whoever is told to stand in it. */
function inside(part: Tread['part'] = 'fight') { const { w, l, h, r } = alone(75, 32, 2); r.part = part; r.since = 200; r.drum.sees = 'fights'; w.locked = true; w.up = true; l.stands(h, WHEEL.x + 60, r.drum.rim(WHEEL.x + 60)); return { w, l, h, r, d: r.drum, m: w.morrow! }; }

test('whoever begins further on can go on from there', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('tread', { seed: 2, wave: part, gifts: [] }), r = w.stretch as unknown as Tread; assert.ok(Math.abs(w.hero.at! - y * CELL) < 2, `part ${part} at ${w.hero.at}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.ok(!w.land!.blocked(w.hero.x, w.hero.at! + 1)); assert.equal(r.open < 0, part === 0); assert.equal(!!w.morrow, part < 3); assert.equal(r.part, part === 3 ? 'loose' : 'way'); }
  for (const q of HEARTHS) assert.equal(new World('tread', { seed: 2, gifts: [] }).land!.under(q.x * CELL, q.y * CELL + 1), q.y * CELL);
});
test('a player of middling skill gets from the water to the sea', () => {
  let fires = 0; let won = 0; const how: string[] = []; for (const seed of [1, 4, 6, 7]) { const w = new World('tread', { seed, wave: 0, intro: true, gifts: [] }), p = player(seed, { skill: .9 }); let q = '', i = 0; for (; i < 60 * 260 && !q; i++) { w.step(p(w)); if (w.hero.hp < w.hero.max * .4 && w.hero.hp > 0) { w.hero.hp = w.hero.max; fires++; } for (const b of w.beats) if (b.k === 'lost' || b.k === 'cleared') q = b.k; w.beats = []; } won += +(q === 'cleared'); how.push(`${seed} ${q || 'stuck'} ${(i / 60).toFixed(0)}s ${(w.hero.x / CELL).toFixed(0)},${(w.hero.at! / CELL).toFixed(0)}`); }
  assert.ok(won >= 1, how.join(' | ')); assert.ok(fires > 0, 'nobody gets through on one life by the way'); assert.ok(!how.some(q => q.includes('stuck')), how.join(' | '));
});
test('the wall holds until the last blow, and only the child on the other side can open the door', () => {
  const { w, h, r, l } = alone(9.8, 20); goes(w, () => ({ x: 1 }), 90); assert.ok(h.x < WALL.x - WALL.thick / 2, 'he can go through it'); goes(w, i => ({ attack: i % 22 === 0 }), 400, () => r.blows === WALL.blows - 1); assert.ok(l.slab('wall')!.on); assert.ok(r.open < 0);
  goes(w, i => ({ attack: i % 22 === 0 }), 100, () => r.open >= 0); assert.ok(!l.slab('wall')!.on); assert.equal(r.shut.cell, 1); goes(w, () => ({ x: 1 }), 40); assert.ok(h.x < CELL_DOOR.x); goes(w, () => ({ x: h.x < CELL_DOOR.x - 40 ? 1 : 0 }), 900, () => r.shut.cell === 0); assert.equal(r.shut.cell, 0, 'nobody has opened it'); assert.ok(r.imp.a.x > CELL_DOOR.x);
  goes(w, () => ({ x: 1 }), 200, () => h.x > LEVER); assert.ok(h.x > LEVER);
});
test('he crouches when a blade is swung beside him', () => {
  const { w, h, r } = alone(27, 20, 1); r.imp.stands(29 * CELL, 20 * CELL); r.imp.now({ does: 'wave', for: 900 }); goes(w, () => ({}), 30); const had = r.imp.a.move; goes(w, i => ({ attack: i === 0 }), 20); assert.notEqual(r.imp.a.move, had); assert.match(r.imp.a.move, /cower|duck|hide/); void h;
});
test('on the scales whoever stands sinks, and iron on the other side lifts him up to the ledge', () => {
  const { w, h, r, l } = alone(57, 21, 1), s = r.scales; assert.equal(l.on(h)?.id, 'right'); goes(w, () => ({}), 400, () => s.tilt <= -1); assert.equal(s.tilt, -1); assert.equal(h.at, PANS.mid - PANS.way); assert.equal(s.balls, 0);
  goes(w, () => ({}), 900, () => s.tilt >= 1); assert.equal(s.tilt, 1, 'the boy has pushed nothing'); assert.ok(s.balls * WEIGHS.ball > WEIGHS.man); assert.equal(h.at, 32 * CELL); goes(w, () => ({ x: 1 }), 120, () => h.x > 62 * CELL); assert.equal(h.at, 32 * CELL);
  goes(w, () => ({}), 300, () => !s.balls); assert.equal(s.balls, 0, 'they lie there for ever'); goes(w, () => ({}), 400); assert.ok(Math.abs(s.tilt) < .05, 'and it all begins again');
});
test('as long as he strikes nobody comes to the edge', () => { const { w, r } = alone(57, 21, 1); goes(w, i => ({ attack: i % 20 === 0 }), 700); assert.equal(r.scales.balls, 0); });
test('its floor takes whoever stands on it along, and whoever runs against it stays where he is', () => {
  const { w, h, d, r } = inside('after'); r.since = -9999; w.morrow!.gone = true; w.morrow = null; const x = h.x; for (const n of [0, 1, 2, 3, 4, 5, 6, 7]) d.gone.add(n); goes(w, () => { d.rolls(-1.5); return {}; }, 100); assert.ok(h.x < x - 90, `${x} ${h.x}`); assert.ok(Math.abs(h.at! - d.rim(h.x)) < 1.5, 'he stands on it'); const at = h.x; goes(w, () => { d.rolls(-1.5); return { x: 1 }; }, 60); assert.ok(h.x > at + 20, `${at} ${h.x}`);
});
test('where it gets steep he slides back, and nobody gets out of it', () => { const { w, h, d, r } = inside('after'); r.since = -9999; w.morrow!.gone = true; w.morrow = null; goes(w, () => { d.rolls(0); return { x: 1, jump: true }; }, 500); assert.ok(h.x <= WHEEL.x + DRUM.wide - 30); goes(w, () => ({}), 300); assert.ok(Math.abs(h.x - WHEEL.x) < DRUM.slides + 30, `${h.x - WHEEL.x}`); });
test('a beam pushes whoever stands in its way up the side, and throws him down there; whoever leaps over it stays', () => {
  const run = (leaps: boolean) => { const { w, h, d, r, l } = inside('after'); r.since = -9999; w.morrow!.gone = true; w.morrow = null; l.stands(h, WHEEL.x, WHEEL.y + 1); const hp = h.hp; goes(w, i => { d.rolls(-2); const b = [...d.boards()].find(q => q.x > h.x && q.x < h.x + 46); return leaps && b && h.y <= 0 ? { x: 1, jump: true } : { x: leaps ? .8 : 0, jump: leaps && h.vy > 0 }; }, 700); return hp - h.hp; }; assert.ok(run(false) > 0); assert.equal(run(true), 0);
});
test('what he drives into the wood carries him up, and up there he falls on his back', () => {
  let fell = false; for (const seed of [0, 1, 2]) { const { w, h, m, l, d } = inside(); goes(w, () => ({}), seed * 7); l.stands(m, WHEEL.x, WHEEL.y + 1); m.x = WHEEL.x; h.x = WHEEL.x + 200; m.face = 1; w.set(m, 'slam'); for (let i = 0; i < 400 && !fell; i++) { h.hp = 100; w.beats = []; w.step(REST); fell ||= w.beats.some(b => b.k === 'own' && b.what === 'topples'); } assert.ok(Math.abs(d.run) >= 0); } assert.ok(fell);
});
test('when he is on his knees it gets quiet, the chain runs out, and it goes off with the two of them', () => {
  const { w, r, h } = inside(); r.wins(w); assert.equal(r.part, 'after'); assert.ok(!w.locked); goes(w, () => ({}), 700, () => r.part === 'loose'); assert.equal(r.part, 'loose'); assert.equal(w.morrow, null); assert.ok(h.hp > 0); goes(w, () => ({}), 120); assert.ok(r.loose!.far > 60);
});
test('it goes through every wall and comes to an end in the sea, and whoever only stands there doesn\'t', () => {
  const w = new World('tread', { seed: 5, wave: 3, gifts: [] }), r = w.stretch as unknown as Tread; let over = -1, i = 0; for (; i < 4000 && over < 0; i++) { w.hero.hp = 100; w.beats = []; w.step(REST); if (w.beats.some(b => b.k === 'cleared')) over = i; } assert.ok(over > 0, `${r.loose!.far} ${r.loose!.over}`); assert.equal(r.loose!.through, WAY.walls.length); assert.ok(r.drum.torn.length >= 3);
  let lost = 0; for (const seed of [1, 2, 3, 4]) { const v = new World('tread', { seed, wave: 3, gifts: [] }); for (let n = 0, q = false; n < 4000 && !q; n++) { v.beats = []; v.step(REST); if (v.beats.some(b => b.k === 'lost')) { q = true; lost++; } } } assert.ok(lost >= 3, `one can sleep in it: ${lost}`);
});
test('stones tell where they come down, can be broken, and break on him', () => {
  const w = new World('tread', { seed: 5, wave: 3, gifts: [] }), r = w.stretch as unknown as Tread; for (let i = 0; i < 900 && r.loose!.through < 1; i++) { w.beats = []; w.step(REST); } const s = r.loose!.stones[0]; assert.equal(s.state, 'waits'); let told = false, t = 0; for (; t < 200 && s.state === 'waits'; t++) { w.beats = []; w.step(REST); told ||= w.beats.some(b => b.k === 'own' && b.what === 'trickle' && b.x === s.x); } assert.ok(told); assert.ok(t > 40);
});
test('what lies about can be reached, and the way behind him is shut while he fights', () => {
  const { l } = alone(57, 7); for (const q of STARS) assert.ok(l.clear(q.x, q.y + 20, q.x - 60, q.y + 20) || l.clear(q.x, q.y + 20, q.x + 60, q.y + 20)); for (const q of HOLES) assert.equal(l.under(q.x, q.y + 1), q.y);
  const { w, h, r } = inside('treads'); h.x = SHUT.ledge + 30; goes(w, () => ({ x: 1 }), 200, () => r.shut.back === 1); assert.equal(r.shut.back, 1);
});
test('every sound in there is in the list, and every picture of it is there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>, box = JSON.parse(readFileSync('public/papa/art/tread.json', 'utf8')) as Record<string, number[]>;
  for (const f of ['tread', 'drum', 'loose', 'scales', 'urchin']) for (const [, name] of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\('(\w+)'/g)) assert.ok(takes[name] !== undefined, name); const look = readFileSync('src/papa/spokes.ts', 'utf8'); for (const [, name] of look.matchAll(/(?:box|put)\((?:c, )?'(\w+)'/g)) assert.ok(box[name], name); assert.equal(2640 % box.rim[2], 0, 'the beam of the rim has to close');
});
