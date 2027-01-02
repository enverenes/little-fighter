import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRIPS } from '../src/papa/strips';
import { FILM, FILMS, NEXT, TALES } from '../src/papa/tale';

const ART = 'public/papa/art/', ROW = 8, WIDE = 320, HIGH = 180;
/** Width and height of a picture that is kept dot by dot. */
const size = (pic: string) => { const b = readFileSync(`${ART}${pic}.webp`), bits = b.readUInt32LE(21); assert.equal(b.toString('latin1', 12, 16), 'VP8L', `${pic} is kept dot by dot`); return [(bits & 0x3fff) + 1, (bits >>> 14 & 0x3fff) + 1]; };
const shots = Object.entries(TALES).flatMap(([name, t]) => t.shots.map((s, i) => ({ name, s, end: t.shots[i + 1]?.at ?? t.len })));
test('every story picture is drawn in the same large dots', () => {
  for (const pic of new Set(shots.map(q => q.s.pic))) { const [w, h] = size(pic); assert.equal(w % WIDE, 0, pic); assert.equal(h % HIGH, 0, pic); assert.ok(w <= WIDE * ROW, pic); }
});
test('whatever moves in a picture has its drawings on the sheet, and all of them are seen', () => {
  for (const [pic, strips] of Object.entries(STRIPS)) {
    const [w, h] = size(pic), room = w / WIDE * (h / HIGH), used = new Set(Object.values(strips).flat()); assert.ok(Math.max(...used) < room, pic); assert.ok(room - used.size < ROW, `${pic}: drawings that nobody sees`);
    for (const [name, of] of Object.entries(strips)) assert.ok(pic === 'raid-shore' || pic.startsWith('title') || shots.some(q => q.s.pic === pic && q.s.play?.some(p => p.of === of || p.rest === of)), `${pic} ${name}`); // the hands that slip from each other follow his presses (paint.ts), and the first screen plays by itself (title.ts)
  }
  for (const { name, s, end } of shots) for (const [i, p] of (s.play ?? []).entries()) { assert.ok(p.at >= s.at && p.at < end, `${name} ${s.pic} ${p.at}`); assert.ok(!i || p.at > s.play![i - 1].at, `${name} ${s.pic} ${p.at}`); assert.ok(Object.values((STRIPS as Record<string, Record<string, readonly number[]>>)[s.pic]).includes(p.of), `${name} ${s.pic}: these drawings belong to another picture`); if (p.rest) assert.ok(Object.values((STRIPS as Record<string, Record<string, readonly number[]>>)[s.pic]).includes(p.rest), `${name} ${s.pic}: it comes to rest in another picture`); }
});
test('whenever a picture waits for his hands, what they do is drawn', () => {
  for (const [name, t] of Object.entries(TALES)) for (const stop of t.stops ?? []) {
    const i = t.shots.findLastIndex(s => s.at <= stop.at), s = t.shots[i], next = t.shots[i + 1]; if (s.living?.includes('tally') || stop.nothing || next && next.at - stop.at < .3) continue; // a stroke on the wall, or the next picture is the answer, or there is none any more
    const p = s.play?.find(q => Math.abs(q.at - stop.at) < .001); assert.ok(p, `${name} ${stop.at}: a press, and nothing moves`); assert.ok(new Set(p.of).size > 1, `${name} ${stop.at}: a press, and nothing moves`);
  }
});
test('a blow or a press never lights up the whole screen: nothing in a story picture could even ask for it', () => {
  for (const t of Object.values(TALES)) for (const n of [...t.notes, ...(t.stops ?? [])]) for (const k of Object.keys(n)) assert.match(k, /^(at|cue|voice|loop|tune|level|pan|pitch|fade|ghost|hush|space|deaf|quake|while|patience|nothing)$/);
});
test('a body moves in as many drawings as a film has: nothing hops from one pose into the next', () => {
  for (const { name, s, end } of shots) for (const [i, p] of (s.play ?? []).entries()) { const long = (s.play![i + 1]?.at ?? end) - p.at, rate = p.rate ?? FILM; assert.ok(new Set(p.of).size / Math.min(long, p.of.length / rate) >= 5, `${name} ${s.pic} ${p.at}`); if (p.rest) assert.ok(new Set(p.rest).size > 5, `${name} ${s.pic}: it freezes`); }
});
test('a film is small enough to be unpacked while the one before it runs, and it is asked for in time', () => {
  for (const pic of FILMS) { const [w, h] = size(pic); assert.ok(w * h * 4 < 30e6, `${pic}: ${Math.round(w * h * 4 / 1e6)} MB`); }
  for (const [name, next] of Object.entries(NEXT)) assert.ok(name in TALES && next! in TALES, name);
  const main = readFileSync('src/papa/main.ts', 'utf8'); for (const [name, next] of Object.entries(NEXT)) assert.match(main, new RegExp(`go\\('${next}'\\)`), `after ${name} comes ${next}`); assert.match(main, /if \(p && !view\.ready\(p, t\)\) return;/, 'and the story waits for a film that is late');
});
