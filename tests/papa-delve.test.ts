import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { BOWL } from '../src/papa/bowl';
import { BEGINS, FIRST, GONGS, HALL, HEARTHS, SECOND, STARS, type Delve } from '../src/papa/delve';
import { FORGE } from '../src/papa/echoes';
import { CELL } from '../src/papa/land';
import { LIFT, SINKS } from '../src/papa/plumb';
import { DRAG } from '../src/papa/smith';
import { CAR, FACE } from '../src/papa/tram';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p }), GIFTS = ['chain'] as never[];
const goes = (w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) => { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; };
/** Nobody else is there, and he stands on what is under that field. */
function alone(x: number, y: number, wave = 0) {
  const w = new World('delve', { seed: 3, wave, gifts: GIFTS }), l = w.land!, h = w.hero, r = w.stretch as unknown as Delve; w.step(REST); for (const a of [...w.actors]) if (a !== h) w.actors.splice(w.actors.indexOf(a), 1);
  l.stands(h, x * CELL, l.under(x * CELL, y * CELL + 1)); h.vy = 0; w.set(h, 'idle'); h.face = 1; return { w, l, h, r };
}
/** He stands on that train, and its brake is off. */
function rides(second: boolean) { const q = alone(second ? 166 : 32, second ? 174 : 186, +second), t = second ? q.r.second : q.r.first; q.l.stands(q.h, t.front - 50, t.top(t.front - 50)); goes(q.w, () => ({}), 3); assert.ok(t.aboard); goes(q.w, i => ({ attack: i % 24 === 0 }), 60, () => t.s === 'rolls'); assert.equal(t.s, 'rolls'); return { ...q, t }; }

test('whoever begins further on can go on from there', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('delve', { seed: 2, wave: part, gifts: GIFTS }), r = w.stretch as unknown as Delve; assert.ok(Math.abs(w.hero.at! - y * CELL) < 2, `part ${part} at ${w.hero.at}`); assert.equal(r.first.s, part ? 'ends' : 'stands'); assert.equal(r.second.s, part > 1 ? 'gone' : 'stands'); assert.equal(r.lift.s, part > 2 ? 'lies' : 'hangs'); goes(w, () => ({}), 40); assert.ok(w.hero.hp > 0); assert.equal(r.fell, -1); }
  for (const q of HEARTHS) assert.equal(new World('delve', { seed: 2, gifts: GIFTS }).land!.under(q.x * CELL, q.y * CELL + 1), q.y * CELL); assert.equal(STARS.length, 4);
});
test('a player of middling skill gets from the cave to the hands under the floor', () => {
  let won = 0; const how: string[] = []; for (const seed of [41, 44, 46]) { const w = new World('delve', { seed, wave: 0, intro: true, gifts: GIFTS }), p = player(seed, { skill: .85 }); let q = '', i = 0; for (; i < 60 * 300 && !q; i++) { w.step(p(w)); for (const b of w.beats) if (b.k === 'lost' || b.k === 'end') q = b.k; w.beats = []; } won += +(q === 'end'); how.push(`${seed} ${q || 'stuck'} ${(i / 60).toFixed(0)}s ${(w.hero.x / CELL).toFixed(0)},${(w.hero.at! / CELL).toFixed(0)}`); }
  assert.ok(won >= 1, how.join(' | ')); assert.ok(!how.some(q => q.includes('stuck')), how.join(' | '));
});
test('the train takes along whoever stands on it, and whoever leaps on it stays over it', () => {
  const { w, h, t } = rides(false), off = h.x - t.front; goes(w, () => ({}), 90); assert.ok(t.front > 40 * CELL); assert.ok(Math.abs(h.x - t.front - off) < 30, `${h.x - t.front} instead of ${off}`); assert.ok(Math.abs(h.at! - t.top(h.x)) < .01); const from = h.x - t.front; goes(w, i => ({ jump: i < 20 }), 50, () => false); assert.equal(h.y, 0); assert.ok(t.aboard, 'he has come down beside it'); assert.ok(Math.abs(h.x - t.front - from) < 12, `${h.x - t.front} instead of ${from}`);
});
test('it flies over the place where rails are missing, and he with it', () => {
  const { w, h, t } = rides(false), [a, b] = FIRST.gaps[0]; for (const u of t.tubs) u.s = 'gone'; for (const q of t.blocks) q.t = 99; let high = 0, on = 0, n = 0; goes(w, () => { if (h.x > a * CELL && h.x < b * CELL) { n++; on += +(h.y <= 0); high = Math.max(high, h.at! - t.rail(a * CELL)); } return {}; }, 1200, () => t.front > (b + 8) * CELL); assert.ok(n > 10); assert.ok(on === n, 'he comes off it'); assert.ok(high > CAR.high + 4, `only ${high}`); assert.equal(h.hp, h.max);
});
test('what hangs in the way knocks him over, unless he leaps over it or cuts it down', () => {
  const go = (pad: (d: number) => Partial<Pad>) => { const { w, h, t } = rides(false), u = t.tubs[0]; goes(w, () => pad(u.x - h.x), 700, () => t.rear > u.x + 60); return { hp: h.hp, u, on: t.aboard, m: h.max }; }; const none = go(() => ({})); assert.ok(none.hp < none.m); assert.ok(none.on, 'it throws him off the train');
  let up = false; const over = go(d => { if (d < 74) up = true; return { jump: up && d > -70 }; }); assert.equal(over.hp, over.m); const cut = go(d => ({ attack: d < 100 && d > 60 && Math.floor(d / 6) % 2 === 0 })); assert.equal(cut.hp, cut.m); assert.ok(cut.u.s === 'lies' || cut.u.s === 'flies', cut.u.s);
});
test('a barricade stops the train nearly, unless he breaks it in time', () => {
  const go = (strikes: boolean) => { const { w, h, t, l } = rides(false), b = t.blocks[0]; for (const u of t.tubs) u.s = 'gone'; t.front = b.x - 300; l.stands(h, t.front - 24, t.top(t.front - 24)); goes(w, () => ({}), 2); let slow = 99; goes(w, () => { if (b.t >= 0 && b.t < 20) slow = Math.min(slow, t.v); return { attack: strikes && b.x - h.x < 116 && b.x - h.x > 90 }; }, 200, () => b.t > 20); return { slow, hp: h.hp - h.max, crash: b.crash }; }; const no = go(false), yes = go(true); assert.ok(no.crash); assert.ok(no.slow < 2.4, `${no.slow}`); assert.ok(no.hp < 0); assert.ok(!yes.crash); assert.ok(yes.slow > 3, `${yes.slow}`); assert.equal(yes.hp, 0);
});
test('the lever leads on to the upper rails, and what lies there can only be had from there', () => {
  const { w, h, t, l, r } = rides(false), f = FIRST.fork!; for (const u of t.tubs) u.s = 'gone'; for (const b of t.blocks) b.t = 99; t.front = 52 * CELL; l.stands(h, t.front - 40, t.top(t.front - 40)); goes(w, () => ({}), 2); goes(w, () => ({ attack: Math.abs(f.lever * CELL - h.x - 70) < 14 }), 90, () => t.up); assert.ok(t.up, 'he misses the lever'); goes(w, () => ({}), 300, () => h.x > 86 * CELL - 60); assert.ok(h.at! > 183 * CELL, `${h.at! / CELL}`); goes(w, i => ({ jump: i < 24 }), 60, () => r.found[0] >= 0); assert.ok(r.found[0] >= 0, 'he can not reach it'); goes(w, () => ({}), 260, () => h.x > 118 * CELL); assert.ok(t.aboard);
});
test('whoever falls off hears the next train come', () => {
  const { w, h, t, l } = rides(false); goes(w, () => ({}), 90); l.stands(h, 80 * CELL, t.rail(80 * CELL)); t.front = 100 * CELL; t.with.clear(); goes(w, () => ({}), 400, () => t.with.has(h.id)); assert.ok(t.with.has(h.id), 'it never comes'); goes(w, () => ({}), 60, () => t.aboard); assert.ok(t.aboard); assert.equal(h.hp, h.max);
});
test('he falls between the rails, and comes to himself where rails lie', () => { const { w, h, r } = alone(103, 181); goes(w, () => ({ x: h.x < 107 * CELL && h.y <= 0 ? 1 : 0 }), 60, () => h.y > 0); goes(w, () => ({}), 200, () => r.fell > 20); assert.ok(r.fell > 0); goes(w, () => ({}), 60, () => r.fell < 0); assert.equal(h.hp, h.max - 10); assert.ok(h.at! > 170 * CELL); goes(w, () => ({}), 30); assert.equal(h.y, 0); });
test('the iron face comes after the second train, bites off its last wagon, and a blow keeps it away', () => {
  const go = (strikes: boolean) => { const { w, h, t, l } = rides(true), e = t.face; for (const u of t.tubs) u.s = 'gone'; for (const b of t.blocks) b.t = 99; h.max = h.hp = 999; let bites = 0, struck = 0; goes(w, () => { if (!strikes) { if (h.y <= 0 && Math.abs(h.x - t.front + 60) > 30) l.stands(h, t.front - 60, t.top(t.front - 60)); return {}; } if (Math.abs(h.x - t.rear - 18) > 12) return { x: Math.sign(t.rear + 18 - h.x) }; if (h.face > 0) return { x: -.4 }; return { attack: w.tick % 16 === 0 }; }, 900, () => { bites += w.beats.filter(b => b.k === 'own' && b.what === 'bites').length; struck += w.beats.filter(b => b.k === 'own' && b.what === 'struck').length; return t.front > 284 * CELL; }); return { bites, struck, cars: t.cars, s: e.s }; };
  const no = go(false), yes = go(true); assert.ok(no.bites > 0, 'it never catches up'); assert.ok(no.cars < CAR.n); assert.ok(yes.struck > 0, 'his blade never reaches it'); assert.equal(yes.bites, 0); assert.equal(yes.cars, CAR.n); assert.ok(FACE.half > 0);
});
test('from the end of the rails he can leap on to the floor in the shaft, and from the ledge too', () => {
  const { w, h, r } = alone(284, 150, 2); let was = false; goes(w, () => { const j = h.x > 287.2 * CELL && !was || h.y > 0 && h.vy > 0; was = j; return { x: h.x < LIFT.x - 60 ? 1 : 0, jump: j, z: h.grip ? -1 : 0 }; }, 260, () => h.y <= 0 && !h.grip && h.at === LIFT.from); assert.equal(h.at, LIFT.from); assert.equal(r.lift.s, 'hangs'); assert.ok(SECOND.end === 'edge');
});
test('the floor sinks once its brake is off, the chains break, and only blows keep him alive', () => {
  const go = (strikes: boolean) => { const { w, h, r, l } = alone(284, 150, 2), f = r.lift; l.stands(h, LIFT.brake - 30, LIFT.from); goes(w, i => ({ attack: i % 24 === 0 }), 80, () => f.s === 'sinks'); assert.equal(f.s, 'sinks'); goes(w, () => { for (const m of f.moulds) m.s = 'open'; const d = LIFT.brake - 30 - h.x; return Math.abs(d) > 8 ? { x: Math.sign(d) } : h.face < 0 ? { x: .4 } : { attack: strikes && f.s === 'falls' && w.tick % 12 === 0 }; }, 3000, () => f.s === 'lies'); assert.equal(f.s, 'lies'); goes(w, () => ({}), 5); return { hp: h.max - h.hp, blows: f.blows, gone: f.gone, at: h.at! }; };
  const no = go(false), yes = go(true); assert.equal(no.gone, 4); assert.ok(no.hp > 20, `only ${no.hp}`); assert.ok(no.hp < 60, `${no.hp}`); assert.ok(yes.blows >= 4); assert.equal(yes.hp, 0); assert.ok(yes.at < LIFT.to + 1); assert.ok(SINKS.holds > 0);
});
test('whoever falls beside the floor finds himself on it again', () => { const { w, h, r, l } = alone(284, 150, 2); l.stands(h, LIFT.brake - 30, LIFT.from); goes(w, i => ({ attack: i % 24 === 0 }), 80, () => r.lift.s === 'sinks'); goes(w, () => ({ x: 1 }), 300, () => r.fell > 20); assert.ok(r.fell > 0); goes(w, () => ({}), 60, () => r.fell < 0); goes(w, () => ({}), 12); assert.equal(h.at, r.lift.top); });
test('in the dark they hear him run, but not while the iron rings', () => {
  const go = (loud: boolean) => { const w = new World('delve', { seed: 5, wave: 3, gifts: GIFTS }), r = w.stretch as unknown as Delve, h = w.hero, e = r.echoes; goes(w, () => ({}), 90); goes(w, () => ({}), 400, () => loud ? e.loud(h.x) > .98 : e.loud(h.x) === 0 && e.until(h.x) > 82); w.land!.stands(h, 275 * CELL, 12 * CELL); goes(w, () => ({ x: h.x > 271 * CELL ? -1 : 1 }), 56); return [...e.minds.values()].filter(m => m.s !== 'sleeps' && m.s !== 'roams').length; }; assert.equal(go(true), 0); assert.ok(go(false) > 0, 'nobody hears him'); assert.ok(FORGE.rings < FORGE.beat);
});
test('iron leads them away, and struck twice it brings the roof down', () => {
  const w = new World('delve', { seed: 5, wave: 3, gifts: GIFTS }), r = w.stretch as unknown as Delve, h = w.hero, g = GONGS[1], e = r.echoes; w.step(REST); const q = w.actors.find(a => e.minds.has(a.id) && a.who === 'husk' && Math.abs(a.x - 213.4 * CELL) < 4)!; w.land!.stands(h, g.x + 30, g.y); h.face = -1; h.hp = h.max = 999; goes(w, i => ({ attack: i % 40 === 0 }), 400, () => e.gongs[1].falls > 60); assert.ok(e.gongs[1].hits >= 2); assert.ok(e.gongs[1].falls > 0); assert.ok(q.hp <= 12, `${q.hp}`);
});
test('Sevrin waits until he is in the hall, and then nobody leaves it', () => {
  const { w, h, r } = alone(182, 12, 4); goes(w, () => ({}), 200); assert.ok(w.sevrin); assert.ok(!w.up); assert.equal(w.boss, null); goes(w, () => ({ x: -1 }), 240, () => r.part === 'counts'); assert.equal(r.part, 'counts'); goes(w, () => ({}), 400, () => w.up && !w.scene); assert.ok(w.up); assert.equal(w.boss, w.sevrin); h.hp = h.max = 9999; goes(w, () => ({ x: 1 }), 200); assert.ok(h.x <= HALL.x1 - 29);
});
test('the great crucible goes where it is struck to, and does not ask who stands there', () => {
  const { w, h, r } = alone(182, 12, 4); goes(w, () => ({ x: -1 }), 300, () => r.part === 'counts'); goes(w, () => ({}), 400, () => w.up && !w.scene); const a = w.sevrin!, b = r.bowl; h.hp = h.max = 9999; w.quiet = false; const stays = () => { a.x = HALL.mid - 120; a.wait = 60; }; stays(); w.land!.stands(h, HALL.mid + 66, HALL.at); h.face = -1; const had = a.hp; goes(w, i => { stays(); return { attack: i % 30 === 0 }; }, 40, () => b.by === 'hero'); assert.equal(b.by, 'hero'); goes(w, () => { stays(); return {}; }, 90, () => a.hp < had); assert.ok(a.hp < had, 'it does not reach him');
  { b.sway = 0; b.v = 9; b.by = 'smith'; b.hit = 60; w.land!.stands(h, HALL.mid + 90, HALL.at); const was = h.hp; goes(w, () => { a.x = HALL.x0 + 40; a.wait = 60; return {}; }, 50, () => h.hp < was); assert.ok(h.hp < was, 'it goes through him'); } assert.ok(BOWL.most < 320);
});
test('at half of his life the hands come, and then it is over', () => {
  const { w, h, r } = alone(182, 12, 4); goes(w, () => ({ x: -1 }), 300, () => r.part === 'counts'); goes(w, () => ({}), 400, () => w.up && !w.scene); const a = w.sevrin!; h.hp = h.max = 9999; w.land!.stands(h, 150 * CELL, 15 * CELL); w.hurt(a, { dmg: 460, from: 0, to: 0, depth: 0, push: 0, stop: 0 } as never, { ...h, id: -1, who: 'ram', move: 'idle', struck: [] }, 1); assert.ok(w.smith.grasp); goes(w, () => ({}), DRAG.come + 20); assert.equal(h.at, HALL.at); assert.equal(h.move, 'sink'); goes(w, () => ({}), 1200, () => w.over); assert.ok(w.over); assert.ok(w.beats.some(b => b.k === 'end'));
});
