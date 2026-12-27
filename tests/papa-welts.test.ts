// What a blow leaves on somebody: it lands with the drawing in which the blade is in them, and the place stays the same place in all their other drawings.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../src/papa/world';
import { MOVES } from '../src/papa/moves';
import { edge, type Skin, type Skins, solid, Spot } from '../src/papa/skins';

const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;

test('a blow lands with a drawing in which its light or the weapon itself is out in front of him', () => {
  const late: string[] = []; let seen = 0;
  for (const [name, move] of Object.entries(MOVES.hero)) {
    if (/^(plunge|crash|howl|knell|hail|throw\d|recall|graze|kindle)$/.test(name)) continue; // straight down, all around, or out of his hands
    const at = move.steps.find(s => s.hit); if (!at) continue; seen++; const g = frames.glow[at.pic], h = frames.hero[at.pic], light = g ? g[2] - g[4] : 0, iron = h ? (h[2] - h[4]) / 2 : 0; if (Math.max(light, iron) < 36) late.push(`${name} ${at.pic} ${Math.max(light, iron)}`);
  }
  assert.ok(seen > 12, `only ${seen}`); assert.deepEqual(late, []);
});

/** A body with something to know it by, moved so far from its feet. */
const body = (dx: number, dy: number, plain = false): Skin => {
  const w = 120, h = 110, px = new Uint32Array(w * h); for (let r = 0; r < 70; r++) for (let c = 0; c < 60; c++) { const l = plain ? 20 : 40 + (c * 7 + r * 13 + (c * r >> 3)) % 160; px[(r + 25 + dy) * w + c + 30 + dx] = (255 << 24 | l << 16 | l << 8 | l) >>> 0; } return { w, h, ax: 60, ay: 100, px };
};
const store = (all: Record<string, Skin>) => ({ get: (_: string, pic: string) => all[pic] ?? null }) as unknown as Skins;

test('a place on somebody is found again where they have moved, and not in a drawing that looks nothing like it', () => {
  const s = store({ stands: body(0, 0), bends: body(7, -4), flat: body(3, 2, true) }), p = new Spot(s, 'giant', 'stands', [55, 40]);
  assert.deepEqual(p.in('stands'), [55, 40]); assert.deepEqual(p.in('bends'), [62, 36]); assert.equal(p.in('flat'), null); assert.deepEqual(p.near('flat'), [62, 36], 'it stays where it was seen last');
  assert.equal(p.in('nobody'), null); assert.deepEqual(p.in('stands'), [55, 40]);
});

test('the edge of a skin is the first dot of it from above', () => {
  const s = body(0, 0); assert.ok(solid(s, 40, 25) && !solid(s, 40, 24)); assert.equal(edge(s, 40, 28), 25); assert.equal(edge(s, 40, 60), null, 'too far away'); assert.equal(edge(s, 5, 25), null, 'nobody there');
});
