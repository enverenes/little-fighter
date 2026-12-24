// The frozen sea (frost.ts, floe.ts): whoever stands gets cold, whoever is heavy goes through it, and only the boy's feet know where it holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BOATS, COLD, FIELD, Frost, FROST, GIVES, GUST, HIDDEN, LAST, OPEN, RIME, TRAIL } from '../src/papa/frost';
import { POINTS } from '../src/papa/save';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** He stands at `x`, so deep in the picture. */
const at = (x: number, z = 37, opts: ConstructorParameters<typeof World>[1] = {}) => { const w = new World('frost', { seed: 5, ...opts }), h = w.hero; h.x = x; h.z = z; return { w, r: w.stretch as Frost, h }; };
/** Before the last of them, with the boy's bread in his hand and the ice on his own feet. */
const end = () => { const q = at(FROST.starts[3], 11, { wave: 3 }), play = player(5, {}); run(q.w, 60 * 90, () => play(q.w), () => !!q.r.rime); assert.ok(q.r.rime, 'he gets there'); return q; };

test('the sea has frozen between the market and the bridge, and the boy is with him', () => {
  const i = POINTS.indexOf('frost'); assert.equal(POINTS[i - 1], 'shells'); assert.equal(POINTS[i + 1], 'bridge'); assert.ok(at(200).w.lad);
});
test('whoever stands still loses his strength first, then his blood, but never his life', () => {
  const { w, r, h } = at(240); run(w, 150); assert.equal(h.hp, 100, 'there is time'); assert.ok(r.cold > COLD.least + 20 && r.cold < 80, String(r.cold)); const l = run(w, 2600); assert.ok(l.some(b => b.k === 'own' && b.what === 'bites')); assert.equal(w.rage, 0); assert.equal(h.hp, COLD.leaves); assert.equal(w.over, false);
});
test('walking keeps him warm, and a fire takes all of it away', () => {
  const a = at(200); run(a.w, 900, i => ({ x: Math.floor(i / 60) % 2 ? -1 : 1 })); assert.ok(a.r.cold < 30, String(a.r.cold)); assert.equal(a.h.hp, 100);
  const b = at(BOATS[0][0] + 10, 20); b.r.fires[0].t = 100; b.r.cold = 100; run(b.w, 200); assert.ok(b.r.cold < 3, String(b.r.cold)); assert.equal(b.h.hp, 100);
});
test('one blow beside a boat lights what is left in its basket', () => {
  const { w, r } = at(BOATS[0][0] - 24, 14); run(w, 60, () => ({})); assert.equal(r.fires[0].t, -1); const l = run(w, 40, i => ({ attack: i === 0 })); assert.ok(r.fires[0].t > 0); assert.equal(cues(l, 'pfire'), 1); assert.equal(r.fires[1].t, -1);
});
test('thin ice stands two loads, and the third one can be heard long before it breaks', () => {
  const { w, r } = at(700), i = r.index(985, 37), f = r.fields[i]; for (const n of [1, 2, 3]) { r.strain(w, i); assert.equal(f.s, n); } assert.equal(w.lad!.a.move, 'whistle', 'the boy has heard it'); let t = 0; run(w, 100, () => { t++; return {}; }, () => f.s === 4); assert.equal(f.s, 4); assert.ok(t >= 40 && t <= GIVES + 2, String(t)); const good = r.index(500, 37); r.strain(w, good, 3); assert.equal(r.fields[good].s, 0, 'and where snow lies on good ice nothing happens');
});
test('it holds the small ones, and the heavy ones go through it for good', () => {
  const a = at(400); a.w.drown(1000, 37, 60, 'fisher'); run(a.w, 260); assert.ok(a.r.fields.every(f => !f.s)); assert.equal(a.r.drowned, 0);
  const b = at(840); b.w.drown(1000, 37, 400, 'bearer'); const l = run(b.w, 2400, () => ({}), () => { b.h.hp = 100; if (!b.r.dip && b.h.x < 790) b.h.x = 840; return b.r.drowned > 0; }); assert.equal(b.r.drowned, 1); assert.ok(l.some(q => q.k === 'own' && q.what === 'crack') && l.some(q => q.k === 'own' && q.what === 'breaks')); assert.equal(b.w.foes().length, 0);
});
test('he comes out again, wet and cold, on ice that holds, even if everything around is open', () => {
  const { w, r, h } = at(1752); for (const [i, f] of r.fields.entries()) if (r.isThin(i) && f.hid < 0) f.s = 4; const l = run(w, 4); assert.ok(r.dip); run(w, 200, () => ({ x: 1, attack: true }), () => !r.dip); assert.equal(r.dip, null); assert.equal(r.open(h.x, h.z), false); assert.ok(h.hp > 80 && h.hp < 96, String(h.hp)); assert.ok(r.cold > 40 && r.wet > 300); assert.equal(cues(l, 'seaplunge'), 1); run(w, 60); assert.equal(r.dip, null); assert.equal(w.over, false);
});
test('nobody walks into the water by himself, and after a while it has closed again', () => {
  const { w, r, h } = at(900); for (const row of [0, 1, 2]) r.fields[row * FIELD.cols + 20].s = 4; run(w, 160, () => ({ x: 1 })); assert.equal(r.dip, null); assert.ok(h.x < 20 * FIELD.w, String(h.x)); run(w, OPEN); assert.ok([0, 1, 2].every(row => r.fields[row * FIELD.cols + 20].s < 4)); run(w, 120, () => ({ x: 1 })); assert.ok(h.x > 21 * FIELD.w, String(h.x));
});
test('further out all of a place goes at once, and the boy\'s way touches none of them', () => {
  const [a, , row] = HIDDEN[0], { w, r } = at((a + .5) * FIELD.w, (row + .5) * FIELD.d, { wave: 3 }), mine = r.fields.filter(f => f.hid === 0); run(w, 1); assert.ok(mine.every(f => f.s === 3)); assert.ok(r.fields.every(f => f.hid === 0 || !f.s)); run(w, GIVES + 1); assert.ok(mine.every(f => f.s === 4)); assert.ok(r.dip); run(w, OPEN + 100); assert.ok(mine.every(f => f.s !== 4));
  for (const [i, [x, z]] of TRAIL.entries()) if (i) for (let k = 0; k <= 40; k++) { const [p, q] = TRAIL[i - 1], n = r.index(p + (x - p) * k / 40, q + (z - q) * k / 40); assert.equal(r.fields[n].hid, -1, `${x} ${z}`); } for (const [c0, c1, r0, r1] of HIDDEN) assert.ok(r1 - r0 < 2 && c1 - c0 < 3, 'there is always a way past');
});
test('the wind can be heard first, and behind somebody who stands there it does nothing', () => {
  const blown = (x: number, z: number) => { const { w, r, h } = at(x, z); run(w, GUST.first + 5, () => ({}), () => r.gust >= 0); assert.ok(r.gust >= 0); let felt = 0; const from = h.x; run(w, GUST.heard + GUST.lasts - 10, () => { if (h.x === from) felt++; return {}; }); return { by: from - h.x, felt, cold: r.cold }; };
  const s = at(500).r.still.find(q => q.x > 590 && !q.low)!, open = blown(560, 60), safe = blown(s.x - 16, s.z + 4); assert.ok(open.by > 120, String(open.by)); assert.ok(open.felt >= 40, String(open.felt)); assert.equal(safe.by, 0); assert.ok(safe.cold < open.cold - 20 || open.cold === 100 && safe.cold < 100, `${safe.cold} ${open.cold}`);
});
test('most of them never move again, and those who do had been standing there all the time', () => {
  const { w, r, h } = at(890, 40), n = r.still.length, stood = r.still.filter(s => s.wakes === 0); assert.ok(r.still.filter(s => s.wakes === undefined).length > n / 2); run(w, 200, () => ({ x: 1 }), () => w.foes().length > 0); const a = w.foes()[0]; assert.ok(stood.some(s => s.gone && s.who === a.who && Math.hypot(s.x - a.x, s.z - a.z) < 30)); assert.ok(stood.some(s => s.t > 40), 'it cracks on them first'); const from = a.x; h.x = a.x + 300; run(w, 200, () => ({}), () => { h.hp = 100; return Math.abs(a.x - from) > 60; }); assert.ok(Math.abs(a.x - from) > 60, 'and then he comes');
});
test('the last of the heavy ones comes after them, and the sea takes him', () => {
  const { w, r } = end(); assert.ok(r.late); assert.ok(r.drowned >= 1); assert.equal(w.foes().length, 0); assert.ok(r.prints.length > 40, 'the boy has left his feet in the snow');
});
test('the boy puts his bread into the open hand, and the ice takes the father until the boy pulls too', () => {
  const { w, r, h } = end(); assert.ok(r.bids >= 2); assert.ok(Math.abs(h.x - LAST.stops) < 16); run(w, 160, i => ({ attack: i % 14 === 0 })); assert.ok(r.rime, 'alone he can\'t'); const had = h.hp; run(w, 1500); assert.ok(r.rime); assert.equal(r.bids, 4); assert.equal(h.hp, had, 'it waits for him'); assert.equal(w.over, false);
  let n = 0; run(w, 600, i => { if (i % 14) return {}; n++; return { attack: true }; }, () => !r.rime); assert.equal(r.rime, null); assert.ok(n <= RIME.pulls + 2, String(n)); assert.ok(run(w, 900, () => ({ x: 1 })).some(b => b.k === 'cleared'));
});
test('every place he remembers begins where it should, and a fair player gets through from each of them', () => {
  FROST.starts.forEach((x, wave) => { const w = new World('frost', { seed: 5, wave }), r = w.stretch as Frost; assert.ok(Math.abs(w.hero.x - x) < 1); assert.equal(r.open(x, w.hero.z), false); assert.equal(r.fires.some(f => f.t > 0 && Math.abs(f.x - x) < 130), wave > 0); for (const s of [1, 2, 3, 4]) { const q = fight('frost', s, { wave }); assert.equal(q.how, 'cleared', `${wave} ${s} ${JSON.stringify(q)}`); } });
});
test('everything one hears and sees out there exists', () => {
  const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> }, frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>, code = ['frost', 'floe'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join('');
  for (const m of code.matchAll(/\bcue\('(\w+)'/g)) assert.ok(list.takes[m[1]] !== undefined, m[1]); for (const [n] of FROST.far!) assert.ok(list.takes[n] !== undefined, n); for (const s of at(200).r.still) if (s.pic) assert.ok(frames[s.who][s.pic], `${s.who} ${s.pic}`); else assert.ok(frames[s.who], s.who); for (const f of ['frost-far', 'frost-way', 'frost-floor']) assert.ok(existsSync(`public/papa/art/${f}.webp`), f);
});
test('the cold bites only so often, also somebody who runs', () => {
  const { w, r, h } = at(300, 40), had = h.hp; run(w, COLD.every * 4 + 2, i => { r.cold = 103; return { x: i % 60 < 30 ? 1 : -1 }; }); assert.ok(h.hp < had, 'it bites'); assert.ok(had - h.hp <= COLD.dmg * 1.6 * 5, String(had - h.hp));
});
test('the last heavy one runs after him and not away from him, and there is always a way on over the ice', () => {
  for (const hard of [0, 1, 2] as const) { const q = at(FROST.starts[3], 11, { wave: 3, hard }), play = player(5, {}); let ran = 0; run(q.w, 60 * 60, () => play(q.w), () => { const a = q.w.actors.find(o => o.who === 'bearer'); if (a && a.move === 'charge' && a.step === 1 && a.t === 0) { ran++; assert.equal(a.face, q.h.x > a.x ? 1 : -1, 'towards him'); } for (let c = 0; c < FIELD.cols; c++) assert.ok([0, 1, 2].some(n => q.r.fields[n * FIELD.cols + c].s < 4), hard + ' at ' + c); return !!q.r.rime; }); assert.ok(ran >= 1, 'he has run on ' + hard); assert.ok(q.r.rime, 'he gets there'); }
});
