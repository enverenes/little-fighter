// The two songs: where they may be cut, who plays in which place, and that the drums fall together with the blows.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { Music } from '../src/papa/music';
import { PARTS, Score, next, type Part, type PartName, type Song, type Want } from '../src/papa/score';
import { TALES } from '../src/papa/tale';
import { ULTIS } from '../src/papa/ulti';
import { REST, World, type Place } from '../src/papa/world';
import { player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { loops: Record<string, number>; songs: Record<Song, number> };
const parts = Object.entries(PARTS) as [PartName, Part][], OWN = ['evening', 'cove', 'homeward', 'hush'], known = (n: string) => n === '' || n in PARTS || OWN.includes(n);
/** Just enough of a sound card: it writes down which second of which song plays when, and how loud. */
class Param { value: number; to: number[] = []; constructor(v = 0) { this.value = v; } setTargetAtTime(v: number) { this.to.push(v); } setValueAtTime(v: number) { this.to.push(v); } linearRampToValueAtTime(v: number) { this.to.push(v); } exponentialRampToValueAtTime(v: number) { this.to.push(v); } cancelScheduledValues() { /* nothing is heard here */ } }
interface Play { of: Song; at: number; from: number; stop: number; rate: Param; loud: Param }
class Card {
  currentTime = 0; plays: Play[] = [];
  createGain() { const n = { gain: new Param(1), to: null as unknown, connect: (to: unknown) => n.to = to }; return n; }
  createBiquadFilter() { return { type: '', frequency: new Param(), Q: new Param(), connect: (to: unknown) => to }; }
  createBufferSource() { const p = { of: 'fog', at: -1, from: 0, stop: Infinity, rate: new Param(1), loud: new Param() } as Play, s = { set buffer(b: { of: Song }) { p.of = b.of; }, playbackRate: p.rate, connect: (g: { to: { gain: Param }; connect(to: unknown): unknown }) => { const join = g.connect; g.connect = (to: unknown) => { p.loud = (to as { gain: Param }).gain; return join(to); }; return g; }, start: (at: number, from: number) => { p.at = at; p.from = from; this.plays.push(p); }, stop: (t: number) => { p.stop = Math.min(p.stop, t); } }; return s; }
  /** What sounds at this second. */
  at(t: number) { return this.plays.filter(p => p.at <= t && p.stop > t && p.stop > p.at); }
}
function hall() { const c = new Card(), s = new Score(), n = c.createGain(); s.opens(c as unknown as BaseAudioContext, n as unknown as AudioNode, n as unknown as AudioNode); for (const of of ['fog', 'waltz'] as const) s.songs[of] = { of, duration: list.songs[of] } as unknown as AudioBuffer; return { c, s, goes: (sec: number, w?: Partial<Want>) => { if (w) s.want({ name: '', level: 1, fade: 1, out: 2.4, ...w }); for (let i = 0; i < sec * 60; i++) { c.currentTime += 1 / 60; s.tick(); } } }; }
/** Which second of the song one hears at this moment, going by the last thing that has begun. */
const hears = (c: Card, t: number) => { const p = c.at(t).at(-1)!; return { of: p.of, sec: p.from + (t - p.at) * p.rate.value }; };
/** How far away from a beat, in seconds of the song. */
const off = (of: Song, sec: number, every = 1) => Math.min(Math.abs(next(of, sec - .012, every) - sec), Math.abs(next(of, sec, every) - sec));

test('nobody is taken from the middle of a bar', () => {
  /** The first note, the great blow, the drum that swells, and the very ends. */
  const marked = [.05, 2.36, 174.487, 8.26, 229.6];
  for (const [n, p] of parts) {
    for (const [a, b] of p.way) { assert.ok(a >= 0 && a < b && b <= list.songs[p.of], `${n} ${a} ${b}`); for (const [t, every] of [[a, 1], [b, 2]] as const) assert.ok(marked.includes(t) || off(p.of, t, every) < .012, `${n} ${t}`); }
    assert.ok(p.back === undefined || p.way[p.back], n); assert.ok((p.starts ?? []).every(i => p.way[i]) && (p.again === undefined || p.way[p.again]), n); assert.ok(p.loud > .4 && p.loud < 1.5 && (p.rate ?? 1) > .8 && (p.rate ?? 1) < 1.15, n);
  }
  for (const s of Object.keys(list.songs)) assert.ok(existsSync(`public/papa/sound/song_${s}.mp3`), s); for (const n of OWN) assert.ok(list.loops[n] > 0, n);
});
test('no story picture asks for a piece that nobody can play', () => { for (const [name, t] of Object.entries(TALES)) for (const n of t.notes) assert.ok(known(n.tune ?? ''), `${name} ${n.tune}`); });

const PLACES: Place[] = ['home', 'village', 'wreck', 'church', 'cells', 'sunk', 'den', 'wheel', 'foundry', 'mill', 'crucible', 'night', 'rise', 'flooded', 'bridge', 'pier', 'sea', 'deep', 'raft', 'shells', 'lift', 'reeds', 'hide', 'cove', 'hers', 'rails', 'gate', 'ebb', 'causeway', 'frost', 'vein', 'sluice'];
test('in every place whatever is wanted can be played, at a loudness there is', () => {
  const heard = new Set<string>();
  for (const place of PLACES) { const w = new World(place, { seed: 3 }), m = new Music(), play = player(3); m.enters(); for (let i = 0; i < 1500; i++) { w.step(play(w)); w.beats = []; m.breath(w); const q = m.plays(w); assert.ok(known(q.name), `${place} ${q.name}`); assert.ok(q.level >= 0 && q.level <= 1 && q.fade >= 0 && q.out > 0, `${place} ${JSON.stringify(q)}`); heard.add(q.name); } }
  for (const n of ['theme', 'fight', 'alone', 'boss', 'lift', 'hope', 'mirror', 'lament', 'giant', 'drift', 'chase', 'cage', 'ember', 'march', 'mourn']) assert.ok(heard.has(n) || n === 'mourn' || n === 'chase', `one never hears ${n}`);
});
test('the harpsichord waits until he is really alone', () => {
  const w = new World('reeds', { seed: 7 }), m = new Music(), play = player(7); m.enters(); let alone = 0, runs = 0;
  for (let i = 0; i < 4200; i++) { w.step(play(w)); w.beats = []; const q = m.plays(w); if (q.name === 'alone') { alone++; assert.ok(!w.locked, `tick ${i}`); } if (w.reeds!.runs) { runs++; assert.equal(q.name, '', 'he has to hear what runs towards him'); } } assert.ok(runs > 20);
});
test('when the bar is full it is quiet, and the song strikes on the tick on which it falls upon them', () => {
  for (const ulti of ULTIS) {
    const w = new World('village', { seed: 5 }), m = new Music(), play = player(5); m.enters(); for (let i = 0; i < 2400 && !(w.locked && w.actors.filter(a => a.hp > 0).length > 1 && w.hero.y === 0 && w.hero.move === 'idle'); i++) { w.step(play(w)); w.beats = []; m.plays(w); }
    const foes = w.actors.filter(a => a !== w.hero && a.hp > 0), left = () => foes.reduce((s, a) => s + Math.max(0, a.hp), 0); for (const a of foes) { a.hp = a.max = 900; a.x = w.hero.x + 60; a.z = w.hero.z; } w.ulti = ulti; w.rage = 100; w.hero.hp = w.hero.max; const falls: number[] = []; let strikes = -1, most = 0, on = -1, quiet = 0;
    for (let i = 0; i < 260; i++) { const had = left(); w.step(i === 0 ? { ...REST, rage: true } : REST); w.beats = []; const lost = had - left(), b = m.breath(w); if (b === 'holds') quiet++; if (b === 'strikes') { falls.push(i); strikes = i; } if (lost > most) { most = lost; on = i; } }
    assert.equal(falls.length, 1, ulti); assert.ok(quiet > 60, `${ulti} ${quiet}`); assert.equal(strikes, on, `${ulti}: the song on ${strikes}, the blow on ${on}`);
  }
});

test('the drums begin at once, and one fight does not begin like the one before', () => {
  const { c, s, goes } = hall(), begins: number[] = [];
  for (let i = 0; i < 3; i++) { goes(.1, { name: 'fight', fade: 0 }); const p = c.at(c.currentTime)[0]; assert.ok(p && p.at < c.currentTime - .05, 'one hears them within a tenth of a second'); begins.push(p.from); goes(3); goes(4, { name: '' }); assert.equal(s.playing, ''); } assert.equal(new Set(begins).size, 3);
});
test('one drum takes over from another on a beat, and it is the same beat in both', () => {
  for (let k = 0; k < 7; k++) {
    const { c, goes } = hall(); goes(9 + k * .37, { name: 'cage', fade: 0 }); const was = c.at(c.currentTime)[0], t0 = c.currentTime; goes(2, { name: 'cage2', fade: 0 }); const p = c.plays.find(q => q.at > t0 - .1 && q !== was && q.from > 170)!; assert.ok(p, 'it has begun');
    const at = p.at + .004, sec = was.from + (at - was.at) * was.rate.value; assert.ok(off('fog', sec) < .03, `${sec} is ${off('fog', sec)} away from a beat`); assert.ok(at - t0 < 1.2, 'one does not wait for it longer than a beat'); assert.ok(was.stop - at < .3, 'and the one before is gone');
  }
});
test('a stretch goes over into the next one without a gap, and what follows in the song as well is not cut at all', () => {
  const { c, goes } = hall(); goes(80, { name: 'fight', fade: 0 }); const l = [...c.plays].sort((a, b) => a.at - b.at); assert.ok(l.length > 1 && l.length < 9, `${l.length}`);
  for (let i = 1; i < l.length; i++) { const over = l[i - 1].stop - l[i].at; assert.ok(over > .03 && over < .06, `${over}`); } for (let t = .2; t < 79; t += .1) assert.ok(c.at(t).length > 0, `nothing at ${t}`);
  const one = hall(); one.goes(60, { name: 'theme' }); assert.ok(one.c.plays.length <= 2, 'the whole walk is one piece');
});
test('a great blow stays alone for a while, but steps back as soon as somebody has to be heard', () => {
  const { c, s, goes } = hall(); goes(5, { name: 'boss', fade: 0 }); const t = c.currentTime; s.strike('climax', 1, 4.2, 4.2); const p = c.at(t + .01).at(-1)!; assert.ok(p.at - t < .006 && p.from > 180, 'on this very moment'); goes(4); assert.equal(s.playing, 'climax'); goes(3); assert.equal(s.playing, 'boss');
  s.strike('climax', 1, 4.2, 4.2); s.yields(); goes(3, { name: '' }); assert.equal(s.playing, '');
});
test('whoever walks on hears how it goes on, and whoever begins anew hears the beginning', () => {
  const { c, s, goes } = hall(); goes(12, { name: 'theme' }); const left = hears(c, c.currentTime).sec; goes(4, { name: '' }); goes(1, { name: 'theme' }); const on = hears(c, c.currentTime).sec; assert.ok(on > left - 1 && on < left + 5, `${left} ${on}`); assert.ok(off('fog', on - 1) < 1.1);
  goes(4, { name: '' }); s.anew(); goes(1, { name: 'theme' }); assert.ok(hears(c, c.currentTime).sec < 3);
});
test('when he falls the song runs down with him, and nobody plays until he stands again', () => {
  const { c, s, goes } = hall(); goes(6, { name: 'fight', fade: 0 }); const p = c.at(c.currentTime)[0]; s.falls(); assert.ok(p.rate.to.at(-1)! < .5); goes(5); assert.equal(c.at(c.currentTime).length, 0); assert.equal(s.playing, ''); goes(1, { name: 'fight', fade: 0 }); assert.equal(s.playing, 'fight');
});
test('a piece without a way back ends by itself, and nothing is played before the songs are there', () => {
  const { c, s, goes } = hall(); goes(12, { name: 'once' }); assert.equal(s.playing, ''); assert.equal(c.at(c.currentTime).length, 0);
  const e = hall(); delete e.s.songs.fog; e.goes(2, { name: 'fight', fade: 0 }); e.s.strike('climax', 1, 4, 4); assert.equal(e.c.plays.length, 0); e.s.songs.fog = { of: 'fog', duration: 230 } as unknown as AudioBuffer; e.goes(.2); assert.equal(e.s.playing, 'fight');
});
