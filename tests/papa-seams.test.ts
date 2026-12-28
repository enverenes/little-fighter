// Where one place of the story ends and the next one begins (main.ts), and how the way so far is laid out on the page of places (menu.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS } from '../src/papa/menu';
import { POINTS } from '../src/papa/save';

const main = readFileSync('src/papa/main.ts', 'utf8');

test('the page of places has rows that fit on it: every place is in one of them, in the order of the story', () => {
  assert.equal(CHAPTERS[0], 0); assert.ok(CHAPTERS.every((c, i) => !i || c > CHAPTERS[i - 1]), `${CHAPTERS}`); const rows = CHAPTERS.map((c, i) => (CHAPTERS[i + 1] ?? POINTS.length) - c);
  assert.ok(CHAPTERS.length <= 6, 'more rows than that run out of the page'); assert.ok(rows.every(n => n >= 2 && n <= 8), `${rows}`); assert.equal(rows.reduce((a, b) => a + b, 0), POINTS.length);
});
test('he sees where they have taken her before he sets out over the stones, and behind the stones is the prison', () => {
  assert.match(main, /w\.empty\) \{.{0,60}go\('gaol'\)/); assert.match(main, /gaol: \(\) => enter\(placeAt\('causeway'\)/); assert.match(main, /w\.place === 'causeway' \|\| w\.place === 'mole'\) begin\('cells'\)/); assert.ok(POINTS.indexOf('causeway') + 1 === POINTS.indexOf('cells'));
});
test('whoever falls on the way to a fight comes back at the part he had reached, wherever he is', () => {
  const again = main.slice(main.indexOf('function again')).split('\n}')[0]; assert.match(again, /Math\.max\(w\.wave, save\.at === pointOf\(w\.place\) \? save\.wave : 0\)/);
});
