// What is shown between two drawings (src/papa/flow.ts): real drawings, on sheets of their own, and never at the price of a blow.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cels } from '../src/papa/cels';
import { breathes, BRIDGES, FINER, Flow, HALTS, LANDS, LOW, nearest, PARTS, stands, VIAS, way } from '../src/papa/flow';
import { Jolts } from '../src/papa/jolt';
import { MOVES, type Who } from '../src/papa/moves';
import { RISES, type Ride } from '../src/papa/mount';
import { PHASES, places, sway } from '../src/papa/sway';
import { TIMES } from '../src/papa/ulti';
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
    const b = readFileSync(`${ART}flow-${who}.webp`), bits = b.readUInt32LE(21), wide = ((bits & 0x3fff) + 1) * 2, high = ((bits >>> 14 & 0x3fff) + 1) * 2; assert.equal(b.toString('latin1', 12, 16), 'VP8L', who + ' is kept pixel by pixel');
    for (const [n, [x, y, w, h, ax]] of Object.entries(set)) {
      const m = /^(\w+)>(\w+)\.(\d\d)$/.exec(n), film = /^(\w+)(=|!\d\.|\/)(\d+)$/.exec(n); assert.ok(m ? ((/^g[ab]\d/.test(m[1]) ? FINER : PARTS) as readonly number[]).includes(+m[3]) : film && +film[3] > 0 && (+film[3] === 1 || film[1] + film[2] + (+film[3] - 1) in set), `${who} ${n}`); for (const k of m ? [m[1], m[2]] : [film![1]]) assert.ok(keys[who][k], `${who} has no ${k}`); assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= wide && y + h <= high, `${who} ${n} hangs over the edge`); assert.ok([x, y, w, h].every(v => v % 2 === 0), `${who} ${n} is made of whole dots`); assert.ok(ax > -w && ax < w * 2, `${who} ${n} stands far off`);
    }
  }
});
test('the way back is the way there, the other way round', () => {
  const some = { 'a>b.25': 1, 'a>b.50': 1, 'a>b.87': 1, 'c>d.50': 1 }; assert.deepEqual(way(some, 'a', 'b'), [[.25, 'a>b.25'], [.5, 'a>b.50'], [.87, 'a>b.87']]); assert.deepEqual(way(some, 'b', 'a').map(([n, pic]) => [Math.round(n * 100), pic]), [[13, 'a>b.87'], [50, 'a>b.50'], [75, 'a>b.25']]); assert.deepEqual(way(some, 'd', 'c'), [[.5, 'c>d.50']]); assert.deepEqual(way(some, 'a', 'c'), []);
});
test('a blow is seen the moment it lands, whoever strikes', () => {
  for (const who of whos) for (const [move, d] of Object.entries(MOVES[who])) {
    const f = flow(), a = actor(who, move, 0, 0);
    d.steps.forEach((s, i) => { for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); const p = f.pic(a, d); if (s.hit && t < ((d.steps[i + 1] ?? (d.loop ? d.steps[0] : null))?.hit ? s.ticks / 2 : LANDS)) assert.equal(p, s.pic, `${who} ${move} ${i} at ${t}`); else if (!s.hit && d.steps[i + 1]?.hit && d.steps[i + 1].pic !== s.pic) assert.notEqual(p, d.steps[i + 1].pic, `${who} ${move} ${i} at ${t}: too early`); } });
  }
});
/** The drawings one comes by between two of them, with both of them. */
const by = (who: Who, a: string, b: string) => [a, ...(VIAS[who]?.[a + '>' + b] ?? VIAS[who]?.[b + '>' + a] ?? '').split(' ').filter(Boolean), b];
test('what is shown is the drawing of the moment or lies on the way to it or on from it, and there is time to see the drawing itself', () => {
  for (const who of whos) for (const [move, d] of Object.entries(MOVES[who])) { if (rests(who, move)) continue;
    const f = flow(), a = actor(who, move, 0, 0), from = !d.loop && /^(hurt|stuck|gasp|crash)$/.test(move) ? d.steps.reduce((k, q, i) => q.ticks > d.steps[k].ticks ? i : k, 0) : 99, later = d.steps.slice(from).flatMap((s, i, l) => by(who, s.pic, l[i + 1]?.pic ?? stands(who))), all = new Set<string>(); // whoever lies there sets out for his feet before the rules do
    const hits = (s: Step) => !!s.hit || (s.shake ?? 0) >= 4, falls = (i: number) => !!d.steps[i + 1] && (hits(d.steps[i + 1]) ? d.steps[i].ticks <= 5 : d.steps[i + 1].ticks <= 5 && falls(i + 1)), down = (i: number): string[] => d.steps[i + 1] && !hits(d.steps[i + 1]) && falls(i) ? [...by(who, d.steps[i + 1].pic, d.steps[i + 2].pic), ...down(i + 1)] : []; // a fall that leads by several drawings is one movement: the picture is ahead of the rules in it
    d.steps.forEach((s, i) => {
      const next = d.steps[i + 1] ?? (d.loop ? d.steps[0] : { pic: stands(who) }), near = new Set([...by(who, d.steps[i - 1]?.pic ?? s.pic, s.pic), ...by(who, s.pic, next.pic), ...i >= from ? later : [], ...down(i)]); let own = 0; for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); const p = f.pic(a, d); all.add(p); if (p === s.pic) own++; else assert.ok(p.split('.')[0].split('>').every(k => near.has(k)), `${who} ${move} ${i} at ${t}: ${p}`); } assert.ok(own > 0 || (i > from || falls(i) && !hits(s)) && all.has(s.pic), `${who} ${move} ${i} is never seen`);
    });
  }
});
test('nobody large stops at a drawing and then jumps to the next: they are on their way all the time; only drawn back before a blow, and when it lands, does one stand for a moment', () => {
  let long = 0, waits = 0, all = 0; for (const who of ['giant', 'mender', 'morrow', 'sevrin', 'veyra', 'yoke', 'stoker', 'collector', 'angler', 'crowned'] as const) for (const [move, d] of Object.entries(MOVES[who])) {
    if (!d.steps.some(s => s.hit)) continue; const f = flow(), a = { ...actor(who, move, 0, 0), freeze: 0 } as Actor; let was = '', same = 0;
    d.steps.forEach((s, i) => { const next = d.steps[i + 1] ?? (d.loop ? d.steps[0] : null); for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); f.tick(); const p = f.pic(a, d); same = p === was ? same + 1 : 1; was = p; if (s.hit || s.ticks > 40) continue; all++; if (same > 9) { if (next?.hit) waits++; else long++; } } });
  }
  assert.ok(all > 1500 && long / all < .06, `${long} of ${all} ticks`); assert.ok(waits / all < .1, `drawn back and waiting: ${waits} of ${all}`);
});
test('the ways that lead by a third drawing lead by drawings there are, and every part of them has been drawn', () => {
  for (const [who, set] of Object.entries(VIAS) as [Who, Record<string, string>][]) for (const [k] of Object.entries(set)) { const [a, b] = k.split('>'), l = by(who, a, b); assert.ok(l.length > 2, k); for (const p of l) assert.ok(keys[who][p], `${who} has no ${p}`); for (let i = 1; i < l.length; i++) assert.ok(way(ways[who], l[i - 1], l[i]).length > 0, `${who}: nobody has drawn ${l[i - 1]} to ${l[i]}`); }
});
test('whoever large is struck in passing bends over it a little and straightens up; nobody snaps into the picture of somebody beaten', () => {
  const f = flow(), j = new Jolts(), a = { ...actor('giant', 'idle', 0, 0), id: 7, hp: 90, x: 300, z: 0, y: 0, face: -1, freeze: 0, flash: 0 } as Actor, w = { actors: [a], hero: { x: 200, face: 1 } } as unknown as World, d = MOVES.giant.idle, bent = MOVES.giant.hurt.steps[0].pic, seen: string[] = []; f.pic(a, d); j.tick(w); assert.equal(j.pic(a, f.bends), null);
  a.flash = 6; a.freeze = 6; for (let i = 0; i < 24; i++) { j.tick(w); if (a.freeze > 0) a.freeze--; if (a.flash > 0) a.flash--; seen.push(j.pic(a, f.bends) ?? '-'); }
  assert.ok(!seen.includes(bent), 'never all the way'); assert.ok(seen[0].startsWith(stands('giant') + '>' + bent), seen[0]); const far = seen.map(p => p === '-' ? 0 : +p.split('.')[1]); assert.ok(far[0] >= 37 && far.at(-1) === 0); for (let i = 1; i < far.length; i++) assert.ok(far[i] <= far[i - 1], 'and only back'); assert.ok(new Set(far).size > 3, 'in steps'); assert.equal(j.x(a), 0);
  const none = new Flow(() => ({})); none.pic(a, d); a.flash = 6; j.tick(w); assert.equal(j.pic(a, none.bends), null, 'where nobody has drawn it he keeps his picture');
});
test('whoever is down and is struck again gives way and comes back', () => {
  const f = flow(), d = MOVES.giant.hurt, a = { ...actor('giant', 'hurt', 0, 0), freeze: 0, flash: 0 } as Actor, at = (step: number, t: number, flash: number, freeze = 0) => { f.tick(); Object.assign(a, { step, t, flash, freeze }); return f.pic(a, d); }; for (let t = 0; t < d.steps[0].ticks; t++) at(0, t, 0); const k = d.steps[1].pic, was = d.steps[0].pic; let c = 0; for (let p; (p = at(1, c, 0)) !== k; c++) assert.ok(c < 24 && p.startsWith(was + '>' + k), `${c}: ${p}`);
  const hit = at(1, ++c, 6, 3); assert.ok(hit.startsWith(was + '>' + k), hit); assert.equal(at(1, c, 5, 2), hit, 'the world stands still, and so do they'); let last = 0; for (let t = 1; t < 15; t++) { const p = at(1, c + t, 0); last = p.startsWith(was + '>') ? t : last; } assert.ok(last > 2 && last < 14, `${last}`);
});
test('whoever breaks down under a blow goes on breaking down: only the next blow makes them give way', () => {
  for (const who of whos) { const d = MOVES[who].hurt; if (who === 'hero' || !d || d.loop || d.steps.length < 2) continue; const seen = (flash: number) => looks(flow(), { ...actor(who, 'hurt', 0, 0), freeze: 0, flash, face: -1 } as Actor, d, d.steps.reduce((n, s) => n + s.ticks, 0)).map(p => p.split(/[~=]/)[0]); assert.deepEqual(seen(6), seen(0), who); }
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
  const f = eye(), a = { ...actor('sevrin', 'idle', 0, 0), freeze: 0 } as Actor, hold = (pic: string) => ({ loop: true, steps: [{ pic, ticks: 999 }] }), run = (n: number, d = hold('sd0')) => Array.from({ length: n }, () => { f.tick(); return f.pic(a, d); }); assert.ok(new Set(run(200, hold('sd5'))).size >= PHASES, 'a whole breath is seen'); assert.equal(new Set(run(200)).size, 1 + Object.keys(ways.sevrin).filter(p => p.startsWith('sd0=')).length, 'and the filmed one as well'); a.freeze = 9; assert.equal(new Set(run(9)).size, 1, 'in the moment of a blow everything stops');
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
  let n = 0; for (const who of ['giant', 'mender', 'morrow', 'sevrin', 'veyra', 'child'] as const) { if (!ways[who]) continue; n++; const got = new Set(Object.keys(ways[who]).map(k => k.split('.')[0])); assert.ok(got.size >= 12, who); } assert.ok(n > 0);
});
test('in a walk one step follows the other, and nobody goes the long way round between two of them', () => {
  for (const who of whos) {
    const d = MOVES[who].walk; if (who === 'hero' || !d) continue; const drawn = Object.fromEntries([...Object.entries(keys[who] ?? {}), ...Object.entries(ways[who] ?? {})].map(([n, q]) => [n, q as unknown as Frame])), f = new Flow(() => drawn), own = new Set(d.steps.map(s => s.pic)), a = actor(who, 'walk', 0, 0);
    for (let round = 0; round < 3; round++) d.steps.forEach((s, i) => { for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); const pic = f.pic(a, d).split('~')[0], [from, to] = pic.split(/[>.]/); if (round) assert.ok(own.has(from) && (to === undefined || own.has(to)), `${who} at step ${i}: ${pic}`); } });
  }
});
test('on a way in there is never more than one drawing left out in one tick, if there is time for all of them', () => {
  const drawn = Object.fromEntries([...Object.entries(keys.giant), ...Object.entries(ways.giant)].map(([n, q]) => [n, q as unknown as Frame])), f = new Flow(() => drawn), d = MOVES.giant.slam, a = actor('giant', 'slam', 0, 0), l: string[] = []; for (const [i, s] of d.steps.slice(0, 3).entries()) for (let t = 0; t < s.ticks; t++) { Object.assign(a, { step: i, t }); l.push(f.pic(a, d).split('~')[0]); }
  const at = (n: string) => { const [p, q, k] = n.split(/[>.]/), row = ['bu1', 'bu2', 'bu3'], i = row.indexOf(p); return k === undefined ? i : row[i + 1] === q ? i + +k / 100 : NaN; }; l.forEach((n, i) => { if (i && at(n) >= 0 && at(l[i - 1]) >= 0) assert.ok(at(n) - at(l[i - 1]) <= .27, `${l[i - 1]} -> ${n}`); }); assert.ok(l.some(n => n.startsWith('bu1>bu2')) && l.some(n => n.startsWith('bu2>bu3')), 'the bell swings past his side and up over his head');
});
/** Somebody with films of what they do: so many drawings of each kind on top of the ways, and none of those that are really there. */
const filmed = (who: Who, films: Record<string, number>) => { const drawn: Record<string, Frame> = Object.fromEntries([...Object.entries(keys[who]), ...Object.entries(ways[who] ?? {}).filter(([n]) => !/[=!/]/.test(n))].map(([n, q]) => [n, q as unknown as Frame])); for (const [of, n] of Object.entries(films)) for (let i = 1; i <= n; i++) drawn[of + i] = drawn[stands(who)]; return new Flow(() => drawn); };
/** One tick of somebody, and what is seen of them. */
const looks = (f: Flow, a: Actor, d: { steps: readonly { ticks: number }[] }, n: number, each?: (i: number) => void) => Array.from({ length: n }, (_, i) => { each?.(i); f.tick(); const p = f.pic(a, d as never); if (a.flash > 0) a.flash--; if (a.freeze > 0) a.freeze--; else if (++a.t >= d.steps[a.step].ticks) { a.t = 0; a.step = (a.step + 1) % d.steps.length; } return p; });
test('whoever was filmed on their way goes as in the film, even where all others lead by a third drawing', () => {
  const show = (film: boolean) => { const drawn: Record<string, Frame> = {}; for (const [n, q] of [...Object.entries(keys.veyra), ...Object.entries(ways.veyra)]) if (!/[=!/]/.test(n) && !n.startsWith('yc9>yc0.')) drawn[n] = q as unknown as Frame; for (const p of film ? PARTS : [25, 75]) drawn[`yc9>yc0.${p}`] = drawn.yc9; const d = MOVES.veyra.hurt; return looks(new Flow(() => drawn), { ...actor('veyra', 'hurt', 0, 0), freeze: 0, flash: 0 } as Actor, d, d.steps.reduce((n, s) => n + s.ticks, 0)).slice(-d.steps.at(-1)!.ticks); };
  const old = show(false), l = show(true); assert.equal(VIAS.veyra!['yc9>yc0'], 'yc7'); assert.ok(old.some(p => p.includes('yc7')), old.join(' ')); assert.ok(l.some(p => p.startsWith('yc9>yc0.')), l.join(' ')); assert.ok(!l.some(p => p.includes('yc7')), l.join(' '));
});
test('whoever was filmed standing breathes that film from its first drawing to its last, over and over, whatever step the rules are at', () => {
  const f = filmed('morrow', { 'oc0=': 14 }), d = MOVES.morrow.idle, a = { ...actor('morrow', 'idle', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor, l = looks(f, a, d, 400).slice(20).map(p => p.split('~')[0]); assert.ok(l.every(p => p === 'oc0' || p.startsWith('oc0=')), `${l.find(p => !p.startsWith('oc0'))}`); assert.equal(new Set(l).size, 15);
  const at = (p: string) => +(p.split('=')[1] ?? 0); for (let i = 1; i < l.length; i++) assert.ok([0, 1].includes((at(l[i]) - at(l[i - 1]) + 15) % 15), `${l[i - 1]} -> ${l[i]}`); let same = 0; l.forEach((p, i) => { same = p === l[i - 1] ? same + 1 : 1; assert.ok(same <= 9, p); });
  const down = { ...actor('morrow', 'hurt', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor, g = filmed('morrow', { 'oc9=': 10 }), lies = { steps: [{ pic: 'oc8', ticks: 13 }, { pic: 'oc9', ticks: 120 }, { pic: 'oc10', ticks: 14 }] }, seen = looks(g, down, lies, 146); assert.ok(seen.filter(p => p.startsWith('oc9=')).length > 40, 'beaten, too'); assert.ok(seen.slice(-40).some(p => p.startsWith('oc9>oc10')), 'and then he sets out');
});
test('whoever was down gets up evenly and in one go, through every drawing of it, and stands when the rules say so', () => {
  let n = 0; for (const who of whos) for (const move of ['hurt', 'stuck', 'gasp', 'crash']) { const d = MOVES[who][move]; if (who === 'hero' || who === 'twin' || !d || d.loop) continue; const from = d.steps.reduce((k, q, i) => q.ticks > d.steps[k].ticks ? i : k, 0), after = d.steps.slice(from + 1), lies = d.steps[from]; if (lies.ticks < 24 || !after.length || after.some(q => q.pic === lies.pic)) continue;
    const long = d.steps.reduce((k, q) => k + q.ticks, 0), rest = after.reduce((k, q) => k + q.ticks, 0), path = [lies.pic, ...after.map(q => q.pic)]; if (path[path.length - 1] !== stands(who) && (move === 'hurt' || d.steps.some(q => q.hit))) path.push(stands(who)); const ways = path.slice(1).flatMap((p, i) => { const l = way(all, path[i], p).map(q => q[1]); return [...l, ...i < after.length ? [p] : []]; }); if (ways.length <= after.length || path.slice(1).some((p, i) => p !== path[i] && !way(all, path[i], p).length)) continue; n++;
    const l = looks(flow(), { ...actor(who, move, 0, 0), freeze: 0, flash: 0, face: -1 } as Actor, d, long).map(p => p.split('~')[0]), up = l.slice(long - rest - lies.ticks), first = up.indexOf(ways[0]); assert.ok(first >= 0, `${who} ${move} never sets out`); const seen = up.slice(first); assert.deepEqual([...new Set(seen)], [...new Set(ways)], `${who} ${move}`);
    const each = ways.map(q => seen.filter(p => p === q).length); assert.ok(Math.min(...each) >= 1 && Math.max(...each) - Math.min(...each) <= 1 + Math.max(...each) / 2, `${who} ${move}: ${each}`); assert.ok(ways.length < 12 || rest + lies.ticks < 55 || Math.min(...each) >= 2, `${who} ${move}: ${each}`); }
  assert.ok(n > 8, `${n}`);
});
test('whoever comes down on somebody who is getting up pushes him down again the way he came, and afterwards he gets up from there', () => {
  const f = flow(), d = MOVES.stoker.hurt, a = { ...actor('stoker', 'hurt', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; const before = looks(f, a, d, 14 + 52); assert.ok(before[before.length - 1].startsWith('fb11>fc3') || before[before.length - 1].startsWith('fc3'), before[before.length - 1]);
  const ride = { b: a, part: 'up', t: 0 } as unknown as NonNullable<Flow['ride']>; f.ride = ride; const down: string[] = []; for (let i = 0; i < 37; i++) { ride.t = i; f.tick(); down.push(f.pic(a, d)); } const names = [...new Set(down.map(p => p.split(/[~=]/)[0]))]; assert.equal(names[names.length - 1], 'fb11'); assert.ok(names.length > 5, names.join(' ')); const at = (p: string) => p === 'fb11' ? 0 : p === 'fc3' ? 100 : +p.split('.')[1] + (p.startsWith('fc3>') ? 100 : 0); for (let i = 1; i < names.length; i++) assert.ok(at(names[i]) < at(names[i - 1]), names.join(' '));
  f.ride = null; Object.assign(a, { step: 1, t: d.steps[1].ticks - RISES }); const up = looks(f, a, d, RISES + d.steps[2].ticks).map(p => p.split(/[~=]/)[0]), l = [...new Set(up)]; assert.equal(l[0], 'fb11'); assert.ok(l.length >= 15, l.join(' ')); assert.ok(l[l.length - 1].startsWith('fc3>fb0.'), l.join(' '));
});
test('whoever is down and struck takes every blow in its own film, never the same twice in a row, and has another one for what comes from above', () => {
  const f = filmed('morrow', { 'oc9!1.': 8, 'oc9!2.': 8, 'oc9!3.': 6, 'oc9!0.': 7 }), d = { steps: [{ pic: 'oc8', ticks: 13 }, { pic: 'oc9', ticks: 400 }] }, a = { ...actor('morrow', 'hurt', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; looks(f, a, d, 40); const kinds: string[] = [];
  for (let k = 0; k < 5; k++) { f.above = k === 3; a.flash = 6; a.freeze = 5; const l = looks(f, a, d, 40), one = l.filter(p => p.includes('!')); assert.equal(l[0], one[0]); assert.ok(l.slice(0, 5).every(p => p === l[0]), 'the world stands still, and so do they'); assert.ok(one[0].endsWith('.1')); kinds.push(one[0].slice(0, 5)); const n = { 0: 7, 1: 8, 2: 8, 3: 6 }[+one[0][4]]!; assert.equal(new Set(one).size, n, 'all of it is seen'); one.forEach((p, i) => { if (i) assert.ok([0, 1].includes(+p.slice(6) - +one[i - 1].slice(6))); }); assert.ok(!l.at(-1)!.includes('!'), 'and then it is over'); }
  assert.deepEqual(kinds, ['oc9!1', 'oc9!2', 'oc9!3', 'oc9!0', 'oc9!1']); assert.equal(nearest('oc9!2.5'), 'oc9'); assert.equal(nearest('oc9=5'), 'oc9'); assert.equal(nearest('oc0/3'), 'oc0');
  const on = filmed('morrow', { 'oc0!1.': 6 }), b = { ...actor('morrow', 'idle', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; looks(on, b, MOVES.morrow.idle, 30); b.flash = 5; b.freeze = 3; assert.equal(looks(on, b, MOVES.morrow.idle, 1)[0], 'oc0!1.1', 'and on his feet he flinches, too'); assert.equal(on.bends(b, 'oc8', .5), null);
  const alone = filmed('yoke', { 'qd0!1.': 6 }), c = { ...actor('yoke', 'pant', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor, pant = MOVES.yoke.pant; for (const step of pant.steps.keys()) { Object.assign(c, { step, t: 0, freeze: 0, flash: 0 }); looks(alone, c, pant, 3); c.flash = 5; c.freeze = 3; assert.equal(looks(alone, c, pant, 1)[0], 'qd0!1.1', `whoever pants, whatever drawing of it he is at: ${pant.steps[step].pic}`); }
});
test('while he leaps onto them they go on breaking down, under his blade they throw themselves about, and afterwards nobody falls a second time', () => {
  const f = filmed('morrow', { 'oc9!9.': 7, 'oc9!1.': 5, 'oc9=': 4 }), d = MOVES.morrow.hurt, a = { ...actor('morrow', 'hurt', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; looks(f, a, d, 6); Object.assign(a, { step: 1, t: 0 });
  const ride = { b: a, part: 'up', t: 0 } as unknown as Ride, l: string[] = []; f.ride = ride; for (let i = 0; i < 37; i++) { a.freeze = 2; ride.t = i + 1; f.tick(); l.push(f.pic(a, d)); }
  const down = l.indexOf('oc9'), row = l.slice(0, down + 1).filter((p, i) => p !== l[i - 1]), far = (p: string) => p === 'oc8' ? 0 : p === 'oc9' ? 100 : +p.split('.')[1]; assert.ok(down > 6 && down < 30 && row.length >= 4, row.join(' ')); assert.ok(row.every(p => /^oc[89](>oc9\.\d+)?$/.test(p)), row.join(' ')); row.forEach((p, i) => { if (i) assert.ok(far(p) > far(row[i - 1]), row.join(' ')); });
  assert.ok(l.slice(down).every(p => p === 'oc9' || p.startsWith('oc9=')) && l.includes('oc9=1'), 'and there they breathe until he comes down');
  ride.part = 'in'; const under = Array.from({ length: 60 }, (_, t) => f.writhes('morrow', 'oc9', t)); assert.equal(under[0], 'oc9!9.1'); assert.equal(new Set(under.filter(p => p!.includes('!'))).size, 7); assert.equal(new Set(under.slice(21)).size, 5, 'then it breathes'); assert.equal(f.writhes('morrow', 'oc10', 3), null, 'nobody was filmed like that');
  for (let i = 0; i < 40; i++) { a.freeze = 2; f.tick(); assert.equal(nearest(f.pic(a, d)), 'oc9'); } f.ride = null; a.freeze = 0; a.t = 12; const after = looks(f, a, d, 20); assert.ok(after.every(p => !p.startsWith('oc8')), after.join(' '));
});
test('nobody is made of stone while a great blow holds the street: they breathe until it comes, break down in its grip, throw themselves about with every squeeze, and nobody falls a second time', () => {
  const T = TIMES.hand; for (const who of ['giant', 'mender', 'morrow', 'yoke', 'stoker', 'sevrin', 'collector', 'veyra'] as const) {
    const d = MOVES[who].hurt, lies = d.steps.reduce((k, q, i) => q.ticks > d.steps[k].ticks ? i : k, 0), pic = d.steps[lies].pic, f = filmed(who, { [pic + '!9.']: 14 }), a = { ...actor(who, 'idle', 0, 3), freeze: 0, flash: 0, face: -1 } as Actor;
    const goes = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => { f.great = { kind: 'hand', t: from + i, x: 0 }; if (from + i === T.shut || (T.squeeze as readonly number[]).includes(from + i)) Object.assign(a, { flash: 6, freeze: 2 }); f.tick(); const p = f.pic(a, d === MOVES[who].hurt && a.move === 'hurt' ? d : MOVES[who].idle); if (a.flash > 0) a.flash--; return p; });
    looks(f, a, MOVES[who].idle, 4); assert.ok(new Set(goes(0, T.up)).size > 2, who + ' stands there like a stone'); Object.assign(a, { move: 'hurt', step: 0, t: 0 }); const l = goes(T.up, T.free); assert.equal(l[0], d.steps[0].pic); assert.ok(new Set(l).size > 12, `${who}: ${[...new Set(l)].join(' ')}`);
    assert.equal(l.filter((p, i) => p === pic + '!9.1' && l[i - 1] !== p).length, 4, who + ' feels every squeeze'); const down = l.findIndex(p => p === pic + '!9.1'); assert.ok(down < T.shut - T.up, who); assert.ok(l.slice(down).every(p => nearest(p) === pic), who);
    f.great = null; a.freeze = 0; a.flash = 0; for (let i = 0; i <= lies; i++) for (let t = 0; t < Math.min(16, d.steps[i].ticks); t++) { Object.assign(a, { step: i, t }); f.tick(); assert.equal(nearest(f.pic(a, d)), pic, `${who} falls once more at ${i} ${t}`); }
  }
});
test('whoever is caught in the middle of something when he calls his great blow goes on with it, ever more slowly: never a statue, never as far as the blow, and never back again', () => {
  for (const who of ['giant', 'mender', 'morrow', 'yoke', 'stoker', 'sevrin', 'collector', 'veyra', 'crowned'] as const) for (const [move, d] of Object.entries(MOVES[who])) {
    const hit = d.steps.findIndex(q => q.hit), first = d.steps.slice(0, Math.max(0, hit)).reduce((n, q) => n + q.ticks, 0); if (hit < 1 || d.loop || first < 20 || d.steps.slice(0, hit).some(q => (q.shake ?? 0) >= 4 || q.gone || q.pic === d.steps[hit].pic)) continue;
    const f = flow(), a = { ...actor(who, move, 0, 0), freeze: 0, flash: 0, face: -1 } as Actor, order = new Map<string, number[]>(); { const g = flow(), b = { ...a } as Actor; let n = 0; d.steps.forEach((q, i) => { for (let t = 0; t < q.ticks; t++) { Object.assign(b, { step: i, t }); g.tick(); const p = g.pic(b, d).replace(/~.*/, ''); order.set(p, [...order.get(p) ?? [], n++]); } }); }
    const stands = 9, seen: string[] = [], look = (step: number, t: number) => { Object.assign(a, { step, t }); f.tick(); const p = f.pic(a, d); seen.push(p); return p; }; let i = 0, k = 0; const next = () => { if (++k >= d.steps[i].ticks) { k = 0; i++; } }; for (let n = 0; n < stands; n++) { look(i, k); next(); }
    const from = seen.length; for (let t = 0; t < TIMES.shade.blows[2]; t++) { f.great = { kind: 'shade', t, x: 0 }; a.freeze = t > 40 ? 2 : 0; assert.notEqual(look(i, k), d.steps[hit].pic, `${who} ${move} strikes while the street stands still`); } const crawl = seen.slice(from); assert.ok(new Set(crawl).size > 4, `${who} ${move}: ${[...new Set(crawl)].join(' ')}`);
    f.great = null; a.freeze = 0; while (i < hit) { look(i, k); next(); } assert.equal(look(hit, 0), d.steps[hit].pic, `${who} ${move} lands late`);
    let at = 0; seen.forEach((p, n) => { const l = order.get(p.replace(/~.*/, '')); if (!l) return; const on = l.find(q => q >= at - 1); assert.ok(on !== undefined, `${who} ${move} goes back at ${n}: ${seen[n - 1]} ${p}`); at = on; });
  }
});
test('whoever turns round is seen to do it, and what they turned round for begins only then; but a blow never waits for it', () => {
  const f = filmed('morrow', { 'oc0/': 6 }), a = { ...actor('morrow', 'idle', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; looks(f, a, MOVES.morrow.idle, 30); a.face = 1; const l = looks(f, a, MOVES.morrow.idle, 20), one = l.filter(p => p.includes('/')); assert.deepEqual([...new Set(one)], [1, 2, 3, 4, 5, 6].map(i => 'oc0/' + i)); assert.equal(l[0], 'oc0/1'); assert.ok(one.length < 16);
  for (const who of ['morrow', 'sevrin', 'stoker', 'mender', 'veyra', 'yoke', 'giant'] as const) for (const [move, d] of Object.entries(MOVES[who])) { if (!d.steps.some(s => s.hit)) continue; const g = filmed(who, { [stands(who) + '/']: 6 }), b = { ...actor(who, 'idle', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; looks(g, b, MOVES[who].idle, 12); Object.assign(b, { move, step: 0, t: 0, face: 1 }); d.steps.forEach((s, i) => { for (let t = 0; t < s.ticks; t++) { g.tick(); Object.assign(b, { step: i, t }); const p = g.pic(b, d); if (s.hit && t < LANDS / 2) assert.equal(p, s.pic, `${who} ${move} ${i} at ${t}`); } }); }
});
test('whoever turns round while a blow holds everything still, and was never filmed at it, is still there', () => {
  for (const who of ['mender', 'giant', 'yoke', 'stoker', 'sevrin', 'veyra', 'collector', 'crowned'] as const) { const f = flow(), a = { ...actor(who, 'idle', 0, 0), freeze: 0, flash: 0, face: -1 } as Actor; for (let i = 0; i < 40; i++) { if (i === 20) Object.assign(a, { face: 1, freeze: 6 }); f.tick(); const p = f.pic(a, MOVES[who].idle); assert.ok(p in keys[who] || p in (ways[who] ?? {}) || /~\d+$/.test(p), `${who} ${i}: ${p}`); if (a.freeze > 0) a.freeze--; } }
});
test('a loop of one single step begins again, but nobody comes into it twice', () => {
  const d = MOVES.angler.idle, f = filmed('angler', {}), a = { ...actor('angler', 'crash', 0, 0), freeze: 0, flash: 0, face: 1 } as Actor; assert.equal(d.steps.length, 1); looks(f, a, MOVES.angler.crash, 30); Object.assign(a, { move: 'idle', step: 0, t: 0 }); const l = looks(f, a, d, d.steps[0].ticks * 3); assert.ok(l[0].includes('>') || l[1].includes('>'), 'he comes in once'); assert.ok(l.slice(d.steps[0].ticks).every(p => !p.includes('>')), 'and stays');
});
test('whoever is seen before the list of the second sheets has come still gets theirs, and nobody who is there loses it again', async () => {
  const g = globalThis as any, was = { fetch: g.fetch, bit: g.createImageBitmap }, asked: string[] = [], soon = () => new Promise(r => setTimeout(r, 5)); let come: (v?: unknown) => void = () => {}, closed = 0; const late = new Promise(r => { come = r; });
  g.fetch = (u: string) => { asked.push(u); return u.endsWith('flow.json') ? late.then(() => ({ json: async () => ({ giant: {}, morrow: {}, veyra: {} }) })) : Promise.resolve({ blob: async () => u, json: async () => ({}) }); }; g.createImageBitmap = async () => ({ width: 5000, height: 5000, close() { closed++; } });
  try {
    const f = new Flow(() => ({}) as any), there = [actor('giant', 'idle', 0, 0), actor('morrow', 'idle', 0, 0)], look = (l: Actor[], n = 1) => { for (let i = 0; i < n; i++) { f.tick(); for (const a of l) f.pic(a, MOVES[a.who].idle); } }; const open = f.open('');
    look(there, 5); assert.ok(!asked.some(u => u.includes('giant'))); come(); await open; look(there); await soon(); assert.deepEqual(asked.filter(u => u.startsWith('flow-')), ['flow-giant.webp', 'flow-morrow.webp']); assert.ok(f.sheet('giant') && f.sheet('morrow')); look(there, 700); assert.equal(closed, 0, 'both are too big together, but both are there');
    look([actor('morrow', 'idle', 0, 0)], 700); look([actor('veyra', 'idle', 0, 0)]); await soon(); assert.ok(!f.sheet('giant') && f.sheet('veyra'), 'he who has long been gone gives his back'); assert.equal(asked.filter(u => u.startsWith('flow-')).length, 3);
  } finally { g.fetch = was.fetch; g.createImageBitmap = was.bit; }
});
