import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, World, type Actor, type Arm, type Pad } from '../src/papa/world';
import { CELL } from '../src/papa/land';
import { BREATH, BLEED, FOUR, GATHER, HOP, KINDLED, MILL, NUMB, RISES, THROUGH, TREMOR } from '../src/papa/given';
import type { Who } from '../src/papa/moves';
import { fits, type Oath } from '../src/papa/sworn';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He in the nave of the church, and somebody beside him. */
function nave(sworn: readonly Oath[] | null, who: Who = 'fisher', away = 60) {
  const w = new World('belfry', { seed: 3, wave: 1, gifts: [] }), l = w.land!, h = w.hero; w.actors.splice(0, w.actors.length, h); w.sworn = sworn && new Set(sworn);
  l.stands(h, 98 * CELL, 5 * CELL); h.y = h.vy = 0; w.set(h, 'idle'); h.face = 1; const f = w.person(who, h.x + away, 0, -1, 400); w.actors.push(f); l.stands(f, h.x + away, 5 * CELL); f.y = f.vy = 0; f.stun = 9999; f.armor = 0; w.beats = [];
  return { w, l, h, f };
}
const BLOW = { dmg: 10, from: 0, to: 60, depth: 20, push: 1, stop: 4 };
/** So many ticks in which nobody thinks. */
const go = (w: World, n: number, pad: Pad = REST) => { for (let i = 0; i < n; i++) w.step(pad); };

test('breath: whoever rolls through a blow has everybody else slow for a while, and not again at once', () => {
  const { w, h, f } = nave(['breath']); w.set(h, 'roll'); let i = 0; while (!w.now(h).safe && i++ < 10) w.step(REST); assert.equal(w.hurt(h, BLOW, f, -1), false); assert.equal(w.given.breath, BREATH.lasts); assert.ok(w.beats.some(b => b.k === 'breath'));
  w.set(h, 'idle'); f.move = ''; w.set(f, 'stand'); const from = f.t + f.step * 1000; let his = 0; for (let k = 0; k < 30; k++) { const was = h.t + h.step * 1000; w.step(REST); if (h.t + h.step * 1000 !== was) his++; } assert.ok(his >= 28, `he goes on: ${his}`); assert.ok(f.t + f.step * 1000 - from <= 12 || f.step === 0 && f.t <= 11, 'the other one hardly moves');
  go(w, BREATH.lasts); assert.equal(w.given.breath, 0); w.set(h, 'roll'); i = 0; while (!w.now(h).safe && i++ < 10) w.step(REST); w.hurt(h, BLOW, f, -1); assert.equal(w.given.breath, 0, 'he has to wait for the next');
});
test('turned: a blow met at the right moment goes back to whoever dealt it', () => {
  for (const yes of [false, true]) { const { w, h, f } = nave(yes ? ['turned'] : [], 'giant', 60), was = f.hp; w.step(press({ guard: true })); w.step(press({ guard: true })); assert.equal(w.hurt(h, BLOW, f, -1), true); assert.equal(h.hp, 100, 'nothing happens to him'); if (yes) assert.ok(was - f.hp >= 10, `${was - f.hp}`); else assert.equal(f.hp, was); }
});
test('steady: nobody stops his heavy blow, but it costs him what it costs', () => {
  for (const yes of [false, true]) { const { w, h, f } = nave(yes ? ['heavy', 'steady'] : ['heavy']); w.set(h, 'slam'); go(w, 3); const was = h.hp; assert.ok(!w.now(h).safe); w.hurt(h, { ...BLOW, lift: 3 }, f, -1); assert.ok(h.hp < was, 'it hurts'); assert.equal(h.move === 'slam', yes); }
});
test('whoever has never been asked has none of it', () => { const { w } = nave(null); for (const o of ['breath', 'ghost', 'turned', 'steady'] as const) assert.equal(w.given.has(w, o), false); });

/** With one of his blades: whatever he has struck so far, and which moves he went through. */
function arms(arm: Arm, sworn: Oath[], who: Who = 'fisher', away = 60) { const n = nave(sworn, who, away); n.w.arm = arm; n.f.hp = n.f.max = 900; if (who === 'mender') (n.w as unknown as { mender: Actor }).mender = n.f; return n; }
const plays = (w: World, n: number, keys: [number, number, Partial<Pad>][]) => { const seen: string[] = []; for (let t = 0; t < n; t++) { let p = REST; for (const [a, b, q] of keys) if (t >= a && t < b) p = { ...p, ...q }; w.step(p); if (seen.at(-1) !== w.hero.move) seen.push(w.hero.move); } return seen; };
const lifts = (n: ReturnType<typeof nave>, y: number) => { n.h.y = y; n.h.vy = 2; n.w.set(n.h, 'rise'); };
const A = { attack: true };

test('sword: what follows in the row is his word and nothing else', () => {
  const still = (o: Oath[]) => { const { w, f } = arms('sword', o); f.daze = 9999; return w; }; // whoever is dazed doesn't strike back
  const four: [number, number, Partial<Pad>][] = Array.from({ length: 30 }, (_, i) => [i * 9, i * 9 + 3, A]);
  assert.ok(plays(still([]), 130, four).includes('cut4')); const r = plays(still(['round']), 130, four); assert.ok(r.includes('cut8') && !r.includes('cut4')); assert.ok(!r.includes('cut9')); assert.ok(plays(still(['round', 'fifth']), 260, four).includes('cut9')); assert.ok(plays(still(['heavy', 'fifth']), 260, four).includes('cut9'));
});
test('sword: out of the run and back out of a blow', () => {
  for (const yes of [false, true]) { const run: [number, number, Partial<Pad>][] = [[0, 60, { x: 1 }], [22, 24, { x: 1, ...A }]]; assert.equal(plays(arms('sword', yes ? ['twice', 'lunge'] : [], 'fisher', 200).w, 40, run).includes('cut0'), yes);
    const n = arms('sword', yes ? ['twice', 'parting'] : [], 'mender', 60), x = n.h.x += 100; n.f.x += 100; assert.equal(plays(n.w, 60, [[1, 3, A], [16, 36, { x: -1 }], [18, 36, { x: -1, ...A }]]).includes('cut7'), yes); if (yes) { assert.ok(n.h.x < x - 40, `${n.h.x - x}`); assert.equal(n.h.face, 1, 'he never turns his back'); } }
});
test('sword: he turns twice in the air, but only once the first turn is done', () => {
  for (const yes of [false, true]) { const n = arms('sword', yes ? ['twice'] : [], 'fisher', 300); lifts(n, 80); const seen = plays(n.w, 60, [[2, 4, A], [22, 24, A]]); assert.equal(seen.includes('dive2'), yes); } const q = arms('sword', ['twice'], 'fisher', 300); lifts(q, 80); assert.ok(!plays(q.w, 12, [[2, 4, A], [7, 9, A]]).includes('dive2'));
});
test('sword: he comes off whoever he has come down on, and burns after a blow he has thrown back', () => {
  for (const yes of [false, true]) { const n = arms('sword', yes ? ['spring'] : [], 'mender', 6); lifts(n, 110); let met = false, up = 0; plays(n.w, 4, [[1, 3, A]]); for (let i = 0; i < 90; i++) { n.w.step(REST); if (n.f.hp < 900 && n.h.move === 'airspring') met = true; up = Math.max(up, n.h.vy); } assert.equal(met, yes); }
  for (const yes of [false, true]) { const { w, h, f } = arms('sword', yes ? ['kindled'] : [], 'mender'); w.step(press({ guard: true })); w.step(press({ guard: true })); w.hurt(h, BLOW, f, -1); assert.equal(w.hot > 0, yes); if (yes) assert.ok(w.hot <= KINDLED); }
});
test('ghost: his shadow strikes from the other side, for less, and has to rest', () => {
  const { w, h, f } = arms('sword', ['ghost'], 'mender'), bare = arms('sword', [], 'mender'); plays(bare.w, 60, [[1, 3, A]]); plays(w, 60, [[1, 3, A]]); const alone = 900 - bare.f.hp, both = 900 - f.hp; assert.ok(both > alone && both < alone * 1.6, `${alone} ${both}`); assert.equal(w.given.shade, null); plays(w, 60, [[1, 3, A]]); assert.equal(w.given.shade, null, 'not again at once'); assert.ok(h.hp === 100);
});
test('wing: what goes home in the air holds him up, and not for ever', () => {
  const long = (o: Oath[]) => { const n = arms('shard', o, 'mender', 40); lifts(n, 26); let t = 0; while (n.h.y > 0 && t < 900) { n.w.step(t % 12 < 2 ? press(A) : REST); t++; } return t; }; const a = long([]), b = long(['wing']); assert.ok(b > a + 8, `${a} ${b}`); assert.ok(b < 200);
});
test('rises: he gets up once, and once more only after a fire', () => {
  for (const yes of [false, true]) { const { w, h, f } = arms('sword', yes ? ['rises'] : [], 'mender'); h.hp = 2; w.hurt(h, BLOW, f, -1); assert.equal(h.hp > 0, yes); if (!yes) continue; assert.equal(h.hp, h.max * RISES); h.hp = 2; go(w, 90); w.hurt(h, BLOW, f, -1); assert.ok(h.hp <= 0); }
  const { w } = arms('sword', ['rises']); w.given.risen = true; w.given.sits(); assert.equal(w.given.risen, false);
});
test('chain: whoever is big comes to him, whoever is small goes round him and into the next one', () => {
  const throws: [number, number, Partial<Pad>][] = [[1, 16, { guard: true }], [5, 7, { guard: true, jump: true }]];
  for (const yes of [false, true]) { const n = arms('sword', yes ? ['hook'] : [], 'yoke', 170); n.w.gifts.add('chain'); n.w.rage = 100; const from = n.f.x, stood = n.h.x; plays(n.w, 60, throws); assert.equal(from - n.f.x > 50, yes, `${from - n.f.x}`); if (yes) assert.ok(Math.abs(n.h.x - stood) < 12); assert.equal(n.w.chain.link, null); }
  const n = arms('sword', ['whirl'], 'fisher', 150); n.w.gifts.add('chain'); n.w.rage = 100; const o = n.w.person('fisher', n.h.x - 70, 0, 1, 400); n.w.actors.push(o); n.l.stands(o, n.h.x - 70, 5 * CELL); o.stun = 9999; o.hp = o.max = 900; let up = 0; for (let t = 0; t < 110; t++) { plays(n.w, 1, throws.map(([a, b, p]) => [a - t, b - t, p])); up = Math.max(up, n.f.y); } assert.ok(up > 40, `${up}`); assert.ok(o.hp < 900, 'the other one is struck by him'); assert.equal(n.w.chain.link, null); assert.ok(n.f.y < 1, 'and he comes down again');
});
test('anchor: held, it comes down or goes round, and never for ever', () => {
  const hold: [number, number, Partial<Pad>][] = [[1, 400, A]]; assert.ok(!plays(arms('anchor', []).w, 60, hold).some(m => /haul[45]/.test(m))); const t = arms('anchor', ['tremor']), o = t.w.person('fisher', t.h.x - TREMOR.far + 20, 0, 1, 400); t.w.actors.push(o); t.l.stands(o, t.h.x - TREMOR.far + 20, 5 * CELL); o.stun = 9999; o.hp = o.max = 900; assert.ok(plays(t.w, 110, hold).includes('haul4')); assert.ok(o.hp < 900, 'whoever stands behind him feels it too');
  const m = arms('anchor', ['mill'], 'mender'); let turns = 0, was = 99; for (let i = 0; i < 400; i++) { m.w.step(press(A)); if (m.h.move === 'haul5' && m.h.step < was) turns++; was = m.h.move === 'haul5' ? m.h.step : 99; } assert.ok(turns >= MILL && turns <= MILL + 1, `${turns}`);
});
test('anchor: out of the run it goes round him twice, or he leaps and comes down with it, and nobody is pulled any more', () => {
  const run: [number, number, Partial<Pad>][] = [[0, 24, { x: 1 }], [20, 22, { x: 1, ...A }]]; const s = arms('anchor', ['sweep'], 'fisher', 190), from = s.h.x, stood = s.f.x; assert.ok(plays(s.w, 90, run).includes('haul7')); assert.ok(s.h.x - from > 150, `${s.h.x - from}`); assert.ok(s.f.hp < 900); assert.ok(s.f.x > stood + 20, 'it carries him off');
  const n = arms('anchor', ['pounce'], 'mender', 220), m = plays(n.w, 90, run); assert.ok(m.includes('heave') && m.includes('quake')); assert.ok(n.f.hp < 900 - 20, `${n.f.hp}`); assert.ok(n.h.y <= 0);
});
test('what he had sworn with the anchor before is another word now', () => { assert.deepEqual(fits(['fetch', 'bulwark']), ['sweep', 'bulwark']); assert.deepEqual(fits(['hitch', 'answer']), ['pounce', 'answer']); });
test('anchor: whoever lies there, blow upon blow, behind the anchor, and an answer', () => {
  for (const yes of [false, true]) { const { w, h, f } = arms('anchor', yes ? ['tremor', 'crush'] : []); f.move = 'idle'; w.set(f, 'floor'); w.hurt(f, { ...BLOW, breaks: true }, h, 1); assert.equal(f.hp < 900, yes); }
  const g = arms('anchor', ['tremor', 'gather'], 'mender'), d: number[] = []; for (let i = 0; i < GATHER.most + 2; i++) { const was = g.f.hp; g.w.hurt(g.f, BLOW, g.h, 1); d.push(was - g.f.hp); g.f.freeze = g.h.freeze = 0; } assert.ok(d[3] > d[0]); assert.ok(Math.abs(d[GATHER.most] / d[0] - 1 - GATHER.each * GATHER.most) < .12, `${d}`); assert.equal(d[GATHER.most + 1], d[GATHER.most]); go(g.w, GATHER.lasts + 5); assert.equal(g.w.given.heavy, 0);
  for (const yes of [false, true]) { const { w, h, f } = arms('anchor', yes ? ['sweep', 'bulwark'] : [], 'mender'); go(w, 30, press({ guard: true })); w.hurt(h, { ...BLOW, breaks: true }, f, -1); assert.equal(h.hp === 100, yes); }
  for (const yes of [false, true]) { const { w, h, f } = arms('anchor', yes ? ['sweep', 'answer'] : [], 'mender'); w.set(h, 'haul1'); w.hurt(h, { ...BLOW, lift: 3 }, f, -1); assert.equal(h.move === 'haul1', yes); assert.equal(w.given.anger > 0, yes); }
});
test('short blade: cut upon cut, then the last one, and from behind', () => {
  for (const yes of [false, true]) { const { w, h, f } = arms('shard', yes ? ['bleed'] : [], 'mender'); w.set(h, 'quick1'); for (let i = 0; i < BLEED.cuts; i++) w.hurt(f, BLOW, h, 1); const was = f.hp; h.freeze = f.freeze = 0; w.set(h, 'idle'); go(w, BLEED.times * BLEED.every + 40); assert.equal(was - f.hp, yes ? BLEED.times * BLEED.great : 0); }
  const deals = (o: Oath[]) => { const { w, h, f } = arms('shard', o, 'mender'); w.set(h, 'quick1'); for (let i = 0; i < 4; i++) w.hurt(f, BLOW, h, 1); w.set(h, 'quick4'); const was = f.hp; w.hurt(f, BLOW, h, 1); return was - f.hp; }; assert.ok(deals(['bleed', 'burst']) > deals(['bleed']) + 8);
  for (const back of [false, true]) { const { w, h, f } = arms('shard', ['numb']); f.face = back ? 1 : -1; w.set(h, 'quick1'); w.hurt(f, BLOW, h, 1); go(w, 12); assert.equal(f.daze > 0, back); assert.ok(f.daze <= NUMB.daze); }
});
test('short blade: more cuts in one leap, and from one to the next', () => {
  const cuts = (o: Oath[]) => { const n = arms('shard', o, 'fisher', 400); lifts(n, 60); let c = 0, was = ''; for (let t = 0; t < 160 && n.h.y > 0; t++) { n.w.step(t % 6 < 2 ? press(A) : REST); const cut = /^air[45]$/.test(n.h.move) ? n.h.move : ''; if (cut && cut !== was) c++; was = cut; } return c; }; assert.equal(cuts([]), 2); assert.equal(cuts(['four']), FOUR);
  for (const yes of [false, true]) { const n = arms('shard', yes ? ['hop'] : [], 'mender', 36), o = n.w.person('fisher', n.h.x + 36 + 120, 0, -1, 400); n.w.actors.push(o); n.l.stands(o, n.h.x + 156, 5 * CELL); o.stun = 9999; assert.ok(120 < HOP.far); lifts(n, 26); let fast = 0; for (let t = 0; t < 30; t++) { n.w.step(t < 3 ? press(A) : REST); fast = Math.max(fast, n.h.vx); } assert.equal(fast >= HOP.fast * .8, yes, `${fast}`); }
});
test('short blade: one roll after the other, and right through him', () => {
  const rolls = (o: Oath[]) => { const { w, h } = arms('shard', o, 'fisher', 600); let c = 0, was = 99; for (let t = 0; t < 46; t++) { w.step(t % 5 < 2 ? press({ guard: true, x: 1 }) : press({ x: 1 })); if (h.move === 'roll' && h.step < was) c++; was = h.move === 'roll' ? h.step : 99; } return c; }; assert.ok(rolls(['four', 'flicker']) > rolls([]), `${rolls(['flicker'])} ${rolls([])}`);
  for (const yes of [false, true]) { const { w, f } = arms('shard', yes ? ['four', 'through'] : []); plays(w, 50, [[1, 3, { guard: true, x: 1 }]]); assert.equal(900 - f.hp > 0, yes); assert.ok(900 - f.hp <= THROUGH.dmg * 1.2); }
});
test('swift: the long sword follows the short blade at once', () => { for (const yes of [false, true]) { const { w } = arms('shard', yes ? ['bleed', 'swift'] : []); assert.equal(w.given.swift(w, 'shard'), yes); assert.equal(w.given.swift(w, 'sword'), false); } });
