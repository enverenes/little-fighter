// What is shown between two drawings (src/papa/flow.ts): real drawings, on sheets of their own, and never at the price of a blow.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cels } from '../src/papa/cels';
import { breathes, BRIDGES, Flow, HALTS, LOW, PARTS, stands, way } from '../src/papa/flow';
import { MOVES, type Who } from '../src/papa/moves';
import { PHASES, places, sway } from '../src/papa/sway';
import type { Frame } from '../src/papa/view';
import { World, type Actor } from '../src/papa/world';
import { player } from './papa-player';

const ART = 'public/papa/art/', keys = JSON.parse(readFileSync(ART + 'frames.json', 'utf8')) as Record<string, Record<string, number[]>>, ways = JSON.parse(readFileSync(ART + 'flow.json', 'utf8')) as Record<string, Record<string, number[]>>;
/** Every way there could be between any two drawings of anybody. */
const all = new Proxy({} as Record<string, Frame>, { has: (_, n) => typeof n === 'string' && n.includes('>') }), flow = () => new Flow(() => all);
const actor = (who: Who, move: string, step: number, t: number) => ({ who, move, step, t }) as Actor, whos = Object.keys(MOVES) as Who[];
/** When he does nothing the eye has a clock of its own (see below). */
const rests = (who: Who, move: string) => who === 'hero' && ['idle', 'smoulder', 'lower'].includes(move);

test('every way leads from a drawing there is to one there is, and lies on its sheet', () => {
  for (const [who, set] of Object.entries(ways)) {
    const b = readFileSync(`${ART}flow-${who}.webp`), bits = b.readUInt32LE(21), wide = (bits & 0x3fff) + 1, high = (bits >>> 14 & 0x3fff) + 1; assert.equal(b.toString('latin1', 12, 16), 'VP8L', who + ' is kept pixel by pixel');
    for (const [n, [x, y, w, h, ax]] of Object.entries(set)) {
      const m = /^(\w+)>(\w+)\.(25|50|75)$/.exec(n); assert.ok(m, `${who} ${n}`); for (const k of [m[1], m[2]]) assert.ok(keys[who][k], `${who} has no ${k}`); assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= wide && y + h <= high, `${who} ${n} hangs over the edge`); assert.ok(ax > -w && ax < w * 2, `${who} ${n} stands far off`);
    }
  }
});
test('the way back is the way there, the other way round', () => {
  const some = { 'a>b.25': 1, 'a>b.50': 1, 'a>b.75': 1, 'c>d.50': 1 }; assert.deepEqual(way(some, 'a', 'b'), ['a>b.25', 'a>b.50', 'a>b.75']); assert.deepEqual(way(some, 'b', 'a'), ['a>b.75', 'a>b.50', 'a>b.25']); assert.deepEqual(way(some, 'd', 'c'), ['c>d.50']); assert.deepEqual(way(some, 'a', 'c'), []);
});
test('a blow is seen the moment it lands, whoever strikes', () => {
  for (const who of whos) for (const [move, d] of Object.entries(MOVES[who])) {
    const f = flow(), a = actor(who, move, 0, 0);
    d.steps.forEach((s, i) => { for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); const p = f.pic(a, d); if (s.hit && !d.steps[i - 1]?.hit) assert.equal(p, s.pic, `${who} ${move} ${i} at ${t}`); } });
  }
});
test('what is shown is the drawing of the moment or lies on the way to it or on from it, and there is time to see the drawing itself', () => {
  for (const who of whos) for (const [move, d] of Object.entries(MOVES[who])) { if (rests(who, move)) continue;
    const f = flow(), a = actor(who, move, 0, 0);
    d.steps.forEach((s, i) => {
      let own = 0; for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); const p = f.pic(a, d); if (p === s.pic) own++; else assert.ok(p.startsWith(s.pic + '>') || p.includes('>' + s.pic + '.'), `${who} ${move} ${i} at ${t}: ${p}`); } assert.ok(own > 0, `${who} ${move} ${i} is never seen`);
    });
  }
});
test('he stands upright and breathes; after a blow he is low and ready for a moment, longer if somebody is near, and then he straightens up again', () => {
  const up = new Set(MOVES.hero.idle.steps.map(s => s.pic)), low = new Set(LOW.steps.map(s => s.pic)), run = (f: Flow, a: Actor, n: number) => Array.from({ length: n }, () => { f.tick(); a.t++; return f.pic(a, MOVES.hero.idle); });
  for (const tense of [false, true]) { const f = flow(); f.tense = tense; const a = actor('hero', 'cut1', 0, 0), cut = MOVES.hero.cut1; f.pic(a, cut); Object.assign(a, { move: 'idle', step: 0, t: 0 }); const l = run(f, a, 200), lows = l.filter(p => low.has(p)).length, last = l.slice(-60); assert.ok(tense ? lows >= 40 : lows > 0 && lows < 12, `${tense}: ${lows} ticks low`); assert.ok(last.every(p => up.has(p)), `${last.find(p => !up.has(p))}`); assert.ok(new Set(last).size > 5, 'he breathes'); }
  const f = flow(), a = actor('hero', 'idle', 0, 0); f.pic(a, MOVES.hero.idle); assert.ok(run(f, a, 120).every(p => up.has(p)), 'and whoever has done nothing at all never goes down');
});
test('every drawing on the way from one thing he does to the next is there', () => {
  const l = [...Object.values(BRIDGES), ...HALTS].flatMap(b => b.l); assert.ok(l.length > 500); for (const p of l) assert.ok(keys.hero[p], p); assert.ok(cels('Su55-63').every(p => keys.hero[p])); assert.equal(HALTS.length, MOVES.hero.walk.steps.length, 'he can stop on every drawing of a step');
});
const held = JSON.parse(readFileSync(ART + 'sway.json', 'utf8')) as Record<string, Record<string, [number, number]>>;
test('nobody stands stock-still: whoever waits breathes, but a blow that lands is seen as it is drawn, and the dead are dead', () => {
  const some: Record<string, Record<string, Frame>> = {}, eye = () => { const f = new Flow(who => some[who] ??= { ...keys[who], ...ways[who] } as unknown as Record<string, Frame>); f.sway.where = held; return f; }, real = eye(); let n = 0;
  for (const who of ['giant', 'mender', 'morrow', 'sevrin', 'veyra', 'child', 'yoke', 'stoker', 'collector', 'angler'] as const) for (const [move, d] of Object.entries(MOVES[who])) {
    const a = { ...actor(who, move, 0, 0), freeze: 0 } as Actor, all = some[who] ??= { ...keys[who], ...ways[who] } as unknown as Record<string, Frame>; d.steps.forEach((s, i) => {
      const seen: string[] = []; let same = 0, most = 0; for (let t = 0; t < Math.min(s.ticks, 200); t++) { real.tick(); Object.assign(a, { step: i, t }); const p = real.pic(a, d); assert.ok(all[p], `${who} has no ${p}`); same = p === seen.at(-1) ? same + 1 : 1; most = Math.max(most, same); seen.push(p); }
      if (s.hit && d.steps.reduce((n, o) => n + (o.pic === s.pic ? o.ticks : 0), 0) < 24) assert.ok(!seen.some(p => p.includes('~')), `${who} ${move} ${i}`); else if (!s.hit && s.ticks > 13 && !s.gone && held[who][s.pic]) { n++; assert.ok(most <= 9, `${who} ${move} ${i}: ${s.pic} stands for ${most} ticks`); }
    });
  }
  for (const who of ['fisher', 'hound', 'mower', 'whaler', 'bearer', 'jailer', 'wretch', 'ladler', 'husk', 'shrike', 'warden', 'lurer', 'listener'] as const) { const last = MOVES[who].dying.steps.at(-1)!.pic; assert.ok(held[who] && !held[who][last], `${who} breathes no more`); }
  assert.ok(n > 200, `${n}`); assert.ok(breathes(200, false) > breathes(100, false) && breathes(200, true) < breathes(200, false), 'the bigger the slower, and whoever is struck pants');
  const f = eye(), a = { ...actor('sevrin', 'idle', 0, 0), freeze: 0 } as Actor, hold = { loop: true, steps: [{ pic: 'sd0', ticks: 999 }] }, run = (n: number) => Array.from({ length: n }, () => { f.tick(); return f.pic(a, hold); }); assert.ok(new Set(run(200)).size >= PHASES, 'a whole breath is seen'); a.freeze = 9; assert.equal(new Set(run(9)).size, 1, 'in the moment of a blow everything stops');
});
test('a breath moves his dots and paints none of them anew: his feet stay, and everything keeps its colour', () => {
  const wide = 20, high = 40, many = wide + 8, dots = new Uint32Array(wide * high); for (let y = 0; y < high; y++) for (let x = 5; x < 15; x++) dots[y * wide + x] = 0xff000000 + y * 5 + 1; const dx = new Float32Array(many * (high + 8)), dy = new Float32Array(many * (high + 8)); for (let y = 0; y < high + 8; y++) for (let x = 0; x < many; x++) dx[y * many + x] = -3 * Math.max(0, Math.min(1, (34 - y) / 20));
  const at = (p: Uint32Array, y: number) => Array.from(p.subarray((y + 4) * many, (y + 5) * many)).findIndex(c => c) - 4, most = sway({ dots, wide, high, foot: high, dx, dy }, PHASES / 2 + 3); assert.equal(at(most, 39), 5, 'his feet'); assert.equal(at(most, 2), 2, 'his head goes three dots to the left'); const was = new Set(dots); for (let p = 0; p < PHASES; p++) for (const c of sway({ dots, wide, high, foot: high, dx, dy }, p)) assert.ok(was.has(c)); assert.ok(places(20) * 4 >= 28);
});
test('whoever is struck is struck at once', () => {
  for (const who of whos) for (const move of ['hurt', 'thrown']) { const d = MOVES[who][move], from = MOVES[who].walk ?? MOVES[who].idle; if (!d || !from) continue; const f = flow(); f.pic(actor(who, 'walk' in MOVES[who] ? 'walk' : 'idle', 0, 0), from); const a = actor(who, 'walk' in MOVES[who] ? 'walk' : 'idle', 0, 0); f.pic(a, from); Object.assign(a, { move, step: 0, t: 0 }); assert.equal(f.pic(a, d), d.steps[0].pic, `${who} ${move}`); }
});
test('the rules know nothing of it: watched or not, the same fight ends the same way', () => {
  const fight = (watched: boolean) => { const w = new World('village', { seed: 11 }), p = player(5, { skill: .7 }), f = flow(); for (let i = 0; i < 2600 && !w.over; i++) { w.step(p(w)); if (watched) for (const a of w.actors) f.pic(a, w.def(a)); } return w.actors.map(a => [a.who, a.move, a.step, a.t, a.x, a.z, a.hp].join()).join('|'); }; assert.equal(fight(true), fight(false));
});
test('the bosses have more to show in a blow than the few drawings it is made of', () => {
  let n = 0; for (const who of ['giant', 'mender', 'morrow', 'sevrin', 'veyra', 'child'] as const) { if (!ways[who]) continue; n++; const got = new Set(Object.keys(ways[who]).map(k => k.split('.')[0])); assert.ok(got.size >= 12, who); } assert.ok(n > 0); assert.equal(PARTS.length, 3);
});
