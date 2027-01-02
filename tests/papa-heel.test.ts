// The stranded ship leans (heel.ts, casks.ts): it is heard and seen long before, whoever stands firm stays where he is, and whatever is loose rolls through friend and foe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CALM, CASK, ROLL, type Heel } from '../src/papa/heel';
import { Lessons } from '../src/papa/lesson';
import { REST, World, type Actor, type Beat, type Pad } from '../src/papa/world';
import { fight, player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number> };
const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({}), stop: () => boolean = () => false) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over && !stop(); i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length, own = (l: Beat[], what: string) => l.filter(b => b.k === 'own' && b.what === what).length;
/** The ship, and nobody in it but him. The first lesson is behind him, and it only leans when it is told to. */
const alone = (opts: ConstructorParameters<typeof World>[1] = {}): { w: World; s: Heel; h: Actor } => { const w = new World('wreck', { seed: 5, gifts: [], intro: false, ...opts }), s = w.heel!, h = w.hero; (s as unknown as { taught: boolean }).taught = true; run(w, 60); w.actors = [h]; h.x = 330; h.z = 40; return { w, s, h }; };
/** He is in the second fight, and his enemies are there. */
const fought = (): { w: World; s: Heel; h: Actor } => { const w = new World('wreck', { seed: 5, gifts: [], wave: 1, intro: false }), s = w.heel!, p = player(5, { skill: .7 }); (s as unknown as { wait: number }).wait = 99999; for (let i = 0; i < 2400 && !(w.wave === 1 && w.locked && w.foes().length > 1); i++) { w.step(p(w)); w.beats = []; (s as unknown as { wait: number }).wait = 99999; } return { w, s, h: w.hero }; };

test('only the stranded ship leans, and only on his way, not in the pit without an end', () => {
  assert.ok(new World('wreck').heel); for (const p of ['village', 'church', 'raft', 'pier'] as const) assert.equal(new World(p).heel, null, p);
});
test('every sound it makes is there, and every picture', () => {
  const src = readFileSync('src/papa/heel.ts', 'utf8'); for (const m of src.matchAll(/w\.cue\('([a-z0-9]+)'/g)) assert.ok(m[1] in list.takes, m[1]);
  const f = JSON.parse(readFileSync('public/papa/art/heel.json', 'utf8')) as Record<string, number[]>; for (let i = 0; i < 16; i++) assert.ok(f['b' + i], 'b' + i); for (let i = 0; i < 9; i++) assert.ok(f['lamp' + i]); for (let i = 0; i < 8; i++) assert.ok(f['s' + i]); for (const n of ['heel', 'heel-hull', 'heel-out']) assert.ok(existsSync(`public/papa/art/${n}.webp`), n);
  assert.ok(!/Math\.random/.test(src));
});
test('it groans for more than a second before anything moves', () => {
  const { w, s, h } = alone(); s.begins(w, 1, false); const x = h.x, all = run(w, ROLL.warn - 4); assert.ok(ROLL.warn >= 50); assert.equal(h.x, x); assert.ok(cues(all, 'creak') + cues(all, 'chains') + cues(all, 'wrope') >= 3); assert.ok(s.casks.length && s.casks.every(c => c.tied > 0)); assert.ok(Math.abs(s.lean) < .2);
});
test('the first one comes before the first fight, with one barrel that does him no harm and tells him the keys', () => {
  const w = new World('wreck', { seed: 5, gifts: [], intro: false }), s = w.heel!, all: Beat[] = [], l = new Lessons([]); let most = 0; const seen = new Set<string>();
  for (let i = 0; i < 1500 && !w.over && !w.locked && s.times < 1; i++) { w.step({ ...REST, x: w.hero.x < 200 ? 1 : 0 }); l.watch(w); all.push(...w.beats); w.beats = []; most = Math.max(most, s.casks.length); for (const k of l.shown?.keys ?? []) seen.add(k); }
  assert.equal(s.times, 1); assert.equal(most, 1); assert.equal(w.hero.hp, w.hero.max); assert.equal(own(all, 'bursts'), 1); assert.ok(seen.has('leap') && seen.has('shield'), [...seen].join());
});
test('whoever does nothing slides to the lower side, and whoever stands firm stays where he is', () => {
  for (const dir of [1, -1] as const) { const { w, s, h } = alone(); s.begins(w, dir, false); s.casks = []; run(w, ROLL.warn + ROLL.tips + ROLL.holds); assert.ok((h.x - 330) * dir > 70, String(h.x - 330)); }
  const { w, s, h } = alone(); s.begins(w, 1, false); s.casks = []; run(w, ROLL.warn + ROLL.tips + ROLL.holds + ROLL.back + 4, () => ({ guard: true })); assert.ok(Math.abs(h.x - 330) < 6, String(h.x)); assert.equal(s.firm, 1); assert.equal(s.lean, 0);
});
test('he can always walk against it', () => { const { w, s, h } = alone(); s.begins(w, 1, false); s.casks = []; run(w, ROLL.warn + ROLL.tips + 60, i => ({ x: i > ROLL.warn ? -1 : 0 })); assert.ok(h.x < 326, String(h.x)); });
test('a barrel knocks him over, bursts on his guard, and passes under him when he jumps', () => {
  const until = (pad: (s: Heel, h: Actor) => Partial<Pad>) => { const { w, s, h } = alone(); s.begins(w, 1, false); s.casks.length = 1; s.casks[0].z = h.z; const all = run(w, 260, () => pad(s, h)); return { lost: h.max - h.hp, all }; };
  const hit = until(() => ({})); assert.ok(hit.lost > 0 && hit.lost < 16, String(hit.lost)); assert.equal(own(hit.all, 'bursts'), 1);
  const firm = until(() => ({ guard: true })); assert.equal(firm.lost, 0); assert.equal(own(firm.all, 'bursts'), 1);
  const over = until((s, h) => { const c = s.casks[0]; return { jump: !!c && c.tied <= 0 && h.y <= 0 && h.x - c.x < 62 && h.x > c.x }; }); assert.equal(over.lost, 0); assert.equal(own(over.all, 'bursts'), 0);
});
test('he strikes one, and it rolls back where it came from', () => {
  const { w, s, h } = alone(); h.face = -1; s.begins(w, 1, false); s.casks.length = 1; s.casks[0].z = h.z; let i = 0; const all = run(w, 260, () => { const c = s.casks[0]; return { x: h.x > 200 && h.face > 0 ? -1 : 0, attack: !!c && c.tied <= 0 && !c.sent && Math.abs(h.x - c.x) < 74 && i++ % 14 < 3 }; }, () => s.sent > 0);
  assert.equal(s.sent, 1); assert.equal(own(all, 'sent'), 1); assert.equal(s.casks[0].dir, -1); assert.ok(s.casks[0].v > CASK.v); assert.equal(h.hp, h.max);
});
test('it goes through those who are after him, and the light ones lose their feet', () => {
  const { w, s } = fought(), foes = w.foes(), one = foes.find(a => /^(fisher|hound)$/.test(a.who)) ?? foes[0]; w.actors = [w.hero, one]; one.y = 0; one.vx = one.vy = 0; w.hero.z = 70; one.z = 24; one.x = w.cam + 330; const had = one.hp; s.begins(w, 1, false); s.casks.length = 1; s.casks[0].z = 24;
  let fell = false; run(w, ROLL.warn + ROLL.tips + 90, () => ({ guard: true }), () => { fell ||= one.move === 'thrown' || one.move === 'floor' || one.move === 'open'; one.z = 24; return false; }); assert.ok(fell); assert.ok(one.hp < had, one.who + ' ' + one.hp + ' of ' + had);
});
test('there is always room beside them', () => { for (let k = 0; k < 40; k++) { const { w, s, h } = alone({ seed: 3 + k }); (w as unknown as { wave: number }).wave = 1; h.z = k * 1.8; s.begins(w, k % 2 ? 1 : -1, false); assert.ok(s.casks.length <= 2); let free = false; for (let z = 8; z < 68; z += 2) free ||= s.casks.every(c => Math.abs(c.z - z) > CASK.deep + 1); assert.ok(free, String(h.z)); } });
test('one of them stuns the mender for a moment', () => {
  const w = new World('wreck', { seed: 5, gifts: [], wave: 2, intro: false }), s = w.heel!, m = w.mender!; run(w, 70); w.met = true; m.x = 1500; m.y = 0; m.hp = m.max; w.hero.x = 1300; w.set(m, 'idle'); const had = m.hp; s.casks.push({ id: 99, x: 1440, z: m.z, dir: 1, v: CASK.v, tied: 0, way: 0, sent: true, soft: false, met: [], gone: false }); const all = run(w, 40, () => ({}), () => m.move === 'hurt'); assert.equal(m.move, 'hurt'); assert.ok(m.hp < had); assert.equal(own(all, 'bursts'), 1);
});
test('it lies still while somebody speaks, while it is dark, and while a great blow is struck', () => {
  const w = new World('wreck', { seed: 5, gifts: [], wave: 1, intro: false }), s = w.heel!; run(w, 60); w.quiet = true; (s as unknown as { wait: number }).wait = 1; run(w, 200); assert.equal(s.t, 0); assert.ok(CALM.least >= 540);
});
test('somebody who plays badly comes through it', () => { let won = 0; for (let k = 0; k < 6; k++) if (fight('wreck', 11 + k * 7, { gifts: [], skill: .55 } as Parameters<typeof fight>[2]).how !== 'lost') won++; assert.ok(won >= 5, String(won)); });
test('it leans again and again as long as he fights', () => { const w = new World('wreck', { seed: 11, gifts: [], intro: false }), p = player(3, { skill: .7 }); let sent = 0; for (let i = 0; i < 60 * 120 && !w.over; i++) { w.step(p(w)); w.beats = []; sent = Math.max(sent, w.heel!.times); } assert.ok(sent >= 4, String(sent)); });
