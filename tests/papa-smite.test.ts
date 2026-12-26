import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FLIT } from '../src/papa/flash';
import { MOVES } from '../src/papa/moves';
import { LIES, ROWS, STANDS, lasts } from '../src/papa/smite';
import { whose } from '../src/papa/whose';
import { REST, World, type Actor, type Pad } from '../src/papa/world';

const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
/** He on an open street with one who only stands there. */
function street(gifts: string[] = ['leap', 'storm']) {
  const w = new World('village', { seed: 5, gifts }), h = w.hero; w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); h.x = 900; h.z = 36; w.cam = 580;
  const f = w.drown(900, 36, undefined, 'fisher'); while (f.move === 'rise') w.step(REST); f.hp = f.max = 900; f.x = 960; f.y = 0; w.set(f, 'stand'); w.beats = []; return { w, h, f };
}

test('whoever makes a sound is found, also when he goes on while he makes it', () => {
  // four blows, the held one, a roll and the cut out of it, down from above: every sound of his own moves belongs to him, and what one sees of it is drawn where he is
  const ways: Record<string, (i: number) => Pad> = { four: i => press({ attack: i % 6 === 0 }), held: i => press({ attack: i < 45 }), roll: i => press({ x: i < 6 ? 1 : 0, guard: i === 2 }), run: i => press({ x: i < 6 ? 1 : 0, guard: i === 2, attack: i === 18 }), above: i => press({ jump: i < 2, attack: i === 12 || i === 13 }) };
  const seen = new Set<string>(); for (const [name, pad] of Object.entries(ways)) {
    const { w, h } = street(); for (let i = 0; i < 130; i++) { const was = h.move; w.step(pad(i)); for (const b of w.beats) if (b.k === 'cue' && /^(ground|roll|bites|round)$/.test(b.name)) { const a = whose(b.name, b.x, w.actors); assert.equal(a, h, `${name}: ${b.name} at ${i}, ${was} and then ${h.move} ${h.step}`); seen.add(`${b.name} ${h.move}`); } w.beats = []; }
  }
  for (const s of ['ground cut4', 'ground slam', 'ground dash', 'ground crash', 'roll roll']) assert.ok(seen.has(s), s + ' of ' + [...seen]);
});
test('of two who could have made it, it was the nearer one, and nobody far away', () => {
  const at = (x: number, step = 0) => ({ who: 'hero', move: 'roll', step, x }) as unknown as Actor, [a, b, c] = [at(100), at(104), at(300)]; assert.ok(MOVES.hero.roll.steps[0].cue?.includes('roll'));
  assert.equal(whose('roll', 103, [a, b, c]), b); assert.equal(whose('roll', 100.4, [a, b, c]), a); assert.equal(whose('roll', 200, [a, b, c]), undefined); assert.equal(whose('roll', 100, [at(100, 1)])?.x, 100); assert.equal(whose('roll', 100, [at(100, 5)]), undefined);
});
test('every picture of the drawn lightning lies inside its sheet, and what is shown of it exists', () => {
  const sheet = readFileSync('public/papa/art/smite.webp'); assert.equal(sheet.toString('latin1', 12, 16), 'VP8L', 'without loss'); const n = sheet.readUInt32LE(21), wide = (n & 0x3fff) + 1, high = (n >> 14 & 0x3fff) + 1;
  for (const [i, [x, y, w, h, fx, fy]] of [...STANDS, ...LIES].entries()) { assert.ok(x >= 0 && y >= 0 && x + w <= wide && y + h <= high, `${i}: outside`); assert.ok(fx > 0 && fy > 0 && fx <= w + 48 && fy <= h + 48, `${i}: its foot`); }
  for (const [name, row] of Object.entries(ROWS)) for (const [pic, ticks] of row) { assert.ok(pic < (name === 'way' ? LIES : STANDS).length, `${name}: ${pic}`); assert.ok(ticks > 0 && ticks < 12, `${name}: ${pic} stands too long`); }
});
test('the way he went is as long as the street one sees, and it is over before anybody could take it for a second one', () => {
  for (const [, , , , fx] of LIES) assert.ok(fx >= 590, 'he can go from one side of the picture to the other'); for (const [, , , h, , fy] of STANDS.slice(1, 5)) assert.ok(fy > 262 + 74 - 3 && h > 300, 'it comes out of the sky, wherever on the street he stands');
  assert.ok(lasts(ROWS.way) <= FLIT.thunder + 4, 'gone when it thunders'); assert.ok(lasts(ROWS.once) < 30 && lasts(ROWS.more) < 34);
});
test('the rules know nothing of how it looks', () => { for (const f of ['world', 'moves', 'flash', 'won', 'strokes', 'whose']) assert.ok(!/from '\.\/(smite|view|bolt)'/.test(readFileSync(`src/papa/${f}.ts`, 'utf8').replace(/import type[^\n]*/g, '')), f); });
