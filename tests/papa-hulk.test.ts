import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REST, World, type Pad } from '../src/papa/world';
import { ANCHOR, BEGINS, BORE, HALL, HEARTHS, HERS, HOIST, LASH, SEA, SHAWL, SPARS, STARS, TRAPS, UNDER, WEBS, type Hulk } from '../src/papa/hulk';
import { CELL } from '../src/papa/land';
import { COSTS } from '../src/papa/level';
import { NEEDLE } from '../src/papa/needle';
import { placeAt, pointOf } from '../src/papa/stretches';
import { NOOSE, WEB } from '../src/papa/webs';
import { player } from './papa-player';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He alone in the ship, standing in that field. */
function hulk(x: number, y: number, wave = 1) {
  const w = new World('hulk', { seed: 3, wave, gifts: [] }), l = w.land!, h = w.hero, r = w.stretch as unknown as Hulk; for (let i = 0; i < 60; i++) w.step(REST); w.actors.splice(0, w.actors.length, h, ...w.actors.filter(a => a.who === 'mender'));
  l.stands(h, x * CELL, y * CELL); h.y = h.vy = 0; l.safe = { x: h.x, at: h.at! }; w.set(h, 'idle'); h.face = 1; w.beats = []; return { w, l, h, r };
}
const puts = (w: World, who: 'fisher' | 'hound' | 'bearer', x: number, y: number, face: 1 | -1, hp = 900) => { const f = w.person(who, x * CELL, 0, face, hp); w.actors.push(f); w.land!.stands(f, x * CELL, y * CELL); return f; };
/** Every tick of a way: what he presses, until it says stop. */
function goes(w: World, pad: (i: number) => Partial<Pad>, ticks: number, stop: () => boolean = () => false) { let i = 0; for (; i < ticks && !stop(); i++) { w.beats = []; w.step(press(pad(i))); } return i; }

test('the ship takes the place of the wreck in the story', () => { assert.equal(placeAt('wreck'), 'hulk'); assert.equal(pointOf('hulk'), 'wreck'); });
test('whoever begins further on can go on from there, and what lies behind him is done', () => {
  for (const [part, [x, y]] of BEGINS.entries()) { const w = new World('hulk', { seed: 2, wave: part, gifts: [] }), r = w.stretch as unknown as Hulk; assert.equal(w.hero.at, y * CELL, `part ${part}`); assert.ok(Math.abs(w.hero.x - x * CELL) < 1); assert.equal(r.hoist, part > 1 ? 'up' : 'waits'); assert.equal(r.gun.broken >= 0, part > 2, `part ${part}: the bulkhead`); assert.equal(!!w.mender, part > 4); }
});
test('a player of middling skill gets from the breach to her net', () => {
  const w = new World('hulk', { seed: 2, wave: 0, intro: true, gifts: [] }), p = player(2, { skill: .7 }), r = w.stretch as unknown as Hulk; let how = '', i = 0; for (; i < 60 * 280 && !how; i++) { w.step(p(w)); for (const b of w.beats) if (b.k === 'lost') how = b.k; if (r.part === 'net') how = 'net'; w.beats = []; }
  assert.equal(how, 'net', `${how} after ${(i / 60).toFixed(0)} s at ${(w.hero.x / CELL).toFixed(1)},${(w.hero.at! / CELL).toFixed(1)}`); assert.ok(i > 60 * 60, 'it is longer than a walk');
});
test('a net throws him up higher than he can leap, and higher still if he leaps off it', () => {
  const q = WEBS[0], { w, h, l } = hulk((q.x + q.w / 2) / CELL, 13, 0); h.at = q.top; h.y = 90; h.vy = 0; h.off = 99; w.set(h, 'rise'); let top = 0; goes(w, () => { top = Math.max(top, h.at! + h.y); return {}; }, 160, () => h.at! + h.y > q.top + 95); assert.ok(h.at! + h.y > q.top + 95 || top > q.top + 95, `${(top - q.top).toFixed(0)} above it`); void l;
});
test('one that is only lashed hangs down after a blow at its knot, and is tied up again behind his back', () => {
  const at = WEBS.findIndex(q => q.knot), q = WEBS[at], x = q.knot! > 0 ? q.x + q.w - 6 : q.x + 6, { w, h, r } = hulk((x + q.knot! * 46) / CELL, q.top / CELL, 0); h.face = -q.knot! as 1 | -1; goes(w, i => ({ attack: i % 16 === 1 }), 80, () => r.slings[at].cut >= 0); assert.ok(r.slings[at].cut >= 0); assert.ok(!r.slings[at].slab.on); w.land!.stands(h, 2 * CELL, 5 * CELL); goes(w, () => ({}), WEB.limp + 20); assert.ok(r.slings[at].slab.on);
});
test('whoever steps into the net on the planks hangs under the beam: one of them for good, he until he tears himself free', () => {
  const q = TRAPS[0], one = hulk(q.x / CELL - 3, 5), f = puts(one.w, 'fisher', q.x / CELL, 5, -1); goes(one.w, () => ({}), 40, () => one.r.nooses[0].part === 'holds'); assert.equal(one.r.nooses[0].who, 'fisher'); assert.ok(f.gone); goes(one.w, () => ({}), 60); assert.ok(one.r.nooses[0].lift > 40);
  const { w, h, r } = hulk(q.x / CELL - 3, 5); goes(w, () => ({ x: 1 }), 80, () => h.move === 'caught'); assert.equal(h.move, 'caught'); goes(w, () => ({}), 30); assert.ok(h.at! + h.y > q.y + NOOSE.his - 12, 'he hangs'); const n = goes(w, i => ({ attack: i % 8 === 0, jump: i % 8 === 4 }), 200, () => h.move !== 'caught'); assert.ok(n < 150, `${n} ticks`); assert.equal(r.nooses[0].part, 'open'); goes(w, () => ({}), 60); assert.equal(h.y, 0);
});
test('a leap over it, or a roll through it, and nothing happens', () => { const q = TRAPS[0], { w, h, r } = hulk(q.x / CELL - 2.6, 5); goes(w, i => ({ x: 1, jump: i > 4 && i < 24 }), 90, () => h.x > q.x + 60); assert.ok(h.x > q.x + 60); assert.equal(r.nooses[0].part, 'lies'); });
test('the casks in the bilge go down under him, and come up again without him', () => {
  const { w, h, r, l } = hulk(62.3 + 1.1, 4.4), s = l.slab('cask0')!; l.stands(h, s.x + s.w / 2, s.top); l.safe = { x: 58 * CELL, at: 5 * CELL }; const top = s.top; goes(w, () => ({}), 50); assert.ok(s.top < top - 14, 'it sinks'); goes(w, () => ({}), 200, () => r.fell >= 0); assert.ok(r.fell >= 0, 'and then it is under water'); const hp = h.hp; goes(w, () => ({}), 120, () => r.fell < 0 && h.y <= 0); assert.equal(h.hp, hp - COSTS); goes(w, () => ({}), 120); assert.ok(Math.abs(s.top - top) < 5);
});
test('the anchor\'s lashing only gives way to him who stands on the grating, and its fall lifts him to the guns', () => {
  const away = hulk(97.6, 5); goes(away.w, i => ({ attack: i === 1 }), 90); assert.notEqual(away.l.on(away.h)?.id, 'grate'); assert.equal(away.r.hoist, 'waits');
  const { w, h, r, l } = hulk((LASH.x - 34) / CELL, 5); assert.equal(l.on(h)?.id, 'grate'); goes(w, i => ({ attack: i % 14 === 0 }), 90, () => r.hoist !== 'waits'); assert.equal(r.hoist, 'goes'); let fell = 0; goes(w, () => { fell = Math.max(fell, r.fallen); return {}; }, 260, () => r.hoist === 'up'); assert.equal(r.hoist, 'up'); assert.ok(fell > 100 && ANCHOR.y > SEA, `${fell}`); goes(w, () => ({}), 80); assert.equal(h.at! + h.y, HOIST.high);
});
test('the needle says where it comes, and whoever has gone on is not there', () => {
  const { w, h, r } = hulk(90, 21, 2); let hurt = 0, came = 0, dust = 0; const n = r.needle; goes(w, () => { h.hp = 100; if (n.part === 'warns') dust++; return {}; }, 200, () => { if (n.part === 'falls') came++; if (h.hp < 100) hurt++; return hurt > 0; }); assert.ok(dust >= NEEDLE.warns - 1); assert.ok(came > 0 && hurt > 0, 'whoever stands still is met');
  const o = hulk(92.6, 21, 2); o.h.face = -1; let struck = 0; goes(o.w, () => { if (o.h.hp < 100) struck++; return { x: -1 }; }, 200, () => o.h.x < 82 * CELL); assert.equal(struck, 0, 'whoever runs without stopping gets under two of them'); 
});
test('three blows at the needle while it sticks, and she draws it up for good', () => {
  const { w, h, r } = hulk(88, 21, 2), n = r.needle; goes(w, i => { h.hp = 100; if (n.part === 'warns' && Math.abs(h.x - n.x) < 30) return { x: h.x < n.x ? -1 : 1 }; if (n.part === 'sticks') { const d = n.x - h.x; return Math.sign(d) !== h.face ? { x: Math.sign(d) } : Math.abs(d) > 40 ? { x: Math.sign(d) } : { attack: i % 10 === 0 }; } return {}; }, 3000, () => n.part === 'over'); assert.equal(n.part, 'over');
});
test('the fires stand where the needle doesn\'t reach', () => { for (const f of HEARTHS) if (f.y * CELL === UNDER.at) assert.ok(f.x * CELL > UNDER.to + 50 || f.x * CELL < UNDER.from - 50, `${f.x}`); });
test('the gun runs over everybody before it and through the bulkhead once its rope is cut', () => {
  const { w, h, r, l } = hulk((BORE.x + 66) / CELL, 21, 2); h.face = -1; const f = puts(w, 'bearer', 66, 21, 1, 60); assert.ok(l.slab('bulk')!.on); goes(w, i => ({ attack: i % 14 === 0 }), 90, () => r.gun.part === 'rolls'); assert.equal(r.gun.part, 'rolls'); goes(w, () => ({}), 400, () => r.gun.part === 'rests'); assert.equal(r.gun.part, 'rests'); assert.ok(f.hp <= 0 || f.gone, 'he stood in its way'); assert.ok(!l.slab('bulk')!.on, 'and it is through'); assert.equal(h.hp, 100, 'he stood behind it');
});
test('in the dark sits a shawl, and it is a net that somebody watches', () => {
  const { w, h, r } = hulk(SHAWL.x / CELL + 3, 21, 3); h.face = -1; assert.ok(r.shawl); goes(w, () => ({ x: -1 }), 60, () => !r.shawl); assert.equal(r.shawl, null); assert.equal(h.move, 'caught'); assert.ok(w.actors.filter(a => a.who === 'fisher' || a.who === 'hound').length >= 2);
});
test('she sits there too, and goes up through the deck as soon as he comes near', () => { const { w, h, r } = hulk(HERS.x / CELL + 7, 21, 3); w.actors.splice(0, w.actors.length, h, r.she!); assert.equal(r.she!.move, 'huddle'); h.face = -1; goes(w, () => ({ x: -1 }), 40, () => r.left >= 0); assert.ok(r.left >= 0); goes(w, () => ({}), 200, () => !r.she); assert.equal(r.she, null); assert.ok(!w.over && !w.scene); });
test('a blow from afar only drives her up: nobody has beaten her before he has met her', () => {
  const { w, h, r } = hulk(HERS.x / CELL + 7, 21, 3), a = r.she!; assert.ok(w.hurt(a, { dmg: 60, from: 0, to: 200, depth: 40, push: 3, stop: 5 }, h, -1)); assert.ok(a.hp > 0); assert.ok(!w.scene, 'nothing is over'); goes(w, () => ({}), 3); assert.ok(r.left >= 0); assert.ok(!w.hurt(a, { dmg: 60, from: 0, to: 200, depth: 40, push: 3, stop: 5 }, h, -1)); goes(w, () => ({}), 200, () => !r.she); assert.equal(r.she, null); assert.equal(w.mender, null);
});
test('the great hand doesn\'t take hold of a shawl, and nothing is over after it', () => {
  for (const ulti of ['hand', 'line', 'shade'] as const) { const { w, h, r } = hulk(SHAWL.x / CELL + 4, 21, 3); w.gifts.add('great'); w.ulti = ulti; w.rage = 100; h.face = -1; goes(w, i => ({ rage: i === 1 }), 400, () => i0(w)); assert.ok(w.great, ulti); goes(w, () => { h.hp = 100; return {}; }, 400, () => !w.great); assert.equal(r.shawl, null, `${ulti}: it is torn open`); assert.ok(!w.scene && !w.over, ulti); }
});
const i0 = (w: World) => !!w.great;
test('before her net he can\'t go back, and she hears him', () => {
  const { w, h, r } = hulk(78, 31, 6); assert.ok(w.mender); assert.equal(w.mender!.x, HALL.sits); goes(w, () => ({ x: 1 }), 200, () => r.part === 'net'); assert.equal(r.part, 'net'); goes(w, () => ({}), 700, () => !w.scene); assert.ok(!w.scene); goes(w, () => { h.hp = 100; return { x: -1 }; }, 200); assert.ok(h.x > HALL.from, `${h.x / CELL}`);
});
test('somebody beats her, and then the way is free', () => {
  let won = 0; for (const seed of [2, 3, 5]) { const w = new World('hulk', { seed, wave: 6, gifts: [] }), p = player(seed, { skill: .95 }); let how = ''; for (let i = 0; i < 60 * 200 && !how; i++) { w.step(p(w)); for (const b of w.beats) if (b.k === 'cleared' || b.k === 'lost') how = b.k; w.beats = []; } if (how === 'cleared') { won++; break; } } assert.ok(won > 0);
});
test('every net, trap, star and fire of the ship is where one can stand or fly', () => {
  const { w } = hulk(10, 5, 0), l = w.land!; for (const q of TRAPS) assert.equal(l.under(q.x, q.y + 2, 8), q.y); for (const f of HEARTHS) assert.equal(l.under(f.x * CELL, f.y * CELL + 2, 8), f.y * CELL); for (const s of STARS) assert.ok(!l.stone(s.x, s.y), `${s.x / CELL}`); for (const q of SPARS) assert.ok(q.x + q.w < HALL.to + 60 && q.x > HALL.from);
});
test('nothing on the ship asks for a sound that isn\'t there', () => {
  const takes = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')).takes as Record<string, number>; for (const f of ['hulk', 'keel', 'webs', 'needle', 'gun', 'loft']) for (const m of readFileSync(`src/papa/${f}.ts`, 'utf8').matchAll(/cue\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)) for (const n of m.slice(1)) if (n) assert.ok(n in takes, `${f}: ${n}`);
});
