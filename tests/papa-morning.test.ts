import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTS } from '../src/papa/score';
import { STRIPS } from '../src/papa/strips';
import { MORN, TALES } from '../src/papa/tale';

const t = TALES.morning, stops = t.stops!, main = readFileSync('src/papa/main.ts', 'utf8');
const shown = (at: number) => t.shots.findLast(s => s.at <= at)!;
test('nobody has to press anything on the last morning: he breathes by himself, only later', () => {
  assert.equal(stops.length, MORN.breaths.length + 1); for (const s of stops) assert.ok(s.patience! >= 3 && s.patience! <= 6, `${s.at}`);
  const his = stops.filter(s => !s.nothing); assert.deepEqual(his.map(s => s.at), [...MORN.breaths]); assert.ok(his.every(s => s.cue === 'voice_papa_breathe'));
  for (let i = 1; i < his.length; i++) { assert.ok(his[i].level! < his[i - 1].level!, 'every breath is fainter than the one before'); assert.ok(his[i].pitch! < his[i - 1].pitch!, 'and longer'); assert.ok(his[i].at - his[i - 1].at > 3, 'and there is time for it'); }
});
test('the last press is no breath any more: the key goes down, and nothing answers', () => {
  const last = stops.at(-1)!; assert.equal(last.at, MORN.none); assert.ok(last.nothing! >= 1 && last.nothing! < 2); assert.equal(last.cue, undefined); assert.equal(last.voice, undefined);
  const s = shown(last.at), p = s.play!.find(q => q.of === STRIPS['morn-sun'].last)!; assert.ok(p.rest === STRIPS['morn-sun'].quiet && p.at + p.of.length / p.rate! < last.at, 'he sits quite still by then');
  assert.ok(!t.notes.some(n => n.at > last.at && n.at < MORN.sun && (n.cue || n.voice)), 'nobody hears anything until the sun comes up');
});
test('every breath brings the morning nearer, and each one has drawings of its own', () => {
  const s = STRIPS['morn-step'], seen = [s.idle0, s.breath1, s.idle1, s.breath2, s.idle2, s.breath3, s.idle3].flat(); assert.equal(new Set(seen).size, seen.length);
});
test('his hand keeps time with the harpsichord: one mark to a note, and after the last one the drum does not come', () => {
  const p = shown(MORN.marks).play![0], note = (MORN.dumb - MORN.marks) / 24; assert.equal(STRIPS['morn-post'].climbs.length, 24 * 4); assert.ok(Math.abs(p.rate! * note - 4) < 1e-6);
  const [from, to] = PARTS.once.way[0]; assert.ok(Math.abs(note * 24 - (to - from)) < .02, 'the notes are those of the song'); assert.ok(t.notes.some(n => n.at === MORN.marks && n.tune === 'once'));
  assert.ok(!t.notes.some(n => n.at > MORN.marks && n.at < MORN.says && (n.cue || n.voice || n.tune)), 'and nothing else is to be heard'); assert.ok(MORN.says - MORN.dumb > .7);
});
test('the drum comes with the sun, and everything she does falls on a beat of the song', () => {
  const [from, over] = PARTS.morn.way[0], end = PARTS.title.way.at(-1)![1], beat = (end - from) / 16, on = (at: number) => { const b = (at - MORN.sun) / beat; return Math.abs(b - Math.round(b)) * beat; };
  assert.ok(t.notes.some(n => n.at === MORN.sun && n.tune === 'morn')); for (const at of [MORN.throws, MORN.falls, MORN.post, MORN.child, MORN.ends]) assert.ok(on(at) < .05, `${at}: ${on(at)}`);
  assert.ok(Math.abs(MORN.ends - MORN.sun - (end - from)) < .05, 'the first screen stands there on the last beat'); assert.ok(over > end + .5, 'and the last note rings on into it');
});
test('the last film ends in the picture of the first screen: nothing gets dark, and the film goes on where it was', () => {
  assert.ok(t.opens); assert.equal(t.len, MORN.ends); const s = t.shots.at(-1)!; assert.equal(s.pic, 'title-dawn'); assert.equal(s.at, MORN.child); assert.equal(s.play![0].of, STRIPS['title-dawn'].shines); assert.equal(s.play![0].rate, 24, 'as fast as behind the menu');
  assert.match(main, /morning: \(\) => title\(0, MORN\.ends - MORN\.child\)/); assert.match(main, /mode === 'done'[^]{0,400}go\('morning'\)/, 'it comes after the true end, and only there'); assert.equal(main.match(/go\('morning'\)/g)!.length, 1);
});
test('nobody says what it means, and the voice in the dark is silent', () => { const said = t.notes.filter(n => n.voice).map(n => n.voice); assert.deepEqual(said, ['papa_much2']); });
