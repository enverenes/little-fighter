import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../src/papa/world';
import { route, takes } from '../src/papa/route';

const ART = 'public/papa/art/', keys = JSON.parse(readFileSync(ART + 'frames.json', 'utf8')).child, ways = JSON.parse(readFileSync(ART + 'flow.json', 'utf8')).child, drawn = { ...keys, ...ways }, POSES = Object.keys(keys).filter(n => /^g[ab]\d+$/.test(n));

test('from pose to pose she only goes through drawings there are, each of them once, and the way back is the same one', () => {
  let n = 0;
  for (const a of POSES) for (const b of POSES) {
    const on = route(drawn, a, b); assert.ok(on.every(p => p in drawn), `${a} to ${b}`); assert.equal(new Set(on).size, on.length, `${a} to ${b} goes in a circle`); assert.ok(!on.includes(a) && !on.includes(b)); if (on.length) n++;
    assert.equal(on.length > 0, route(drawn, b, a).length > 0, `${a} to ${b}, but not back`);
  }
  assert.ok(n > 60, `only ${n} ways`); assert.deepEqual(route(drawn, 'ga0', 'ga0'), []);
});
test('a filmed way with a pose between is better than a straight one with three drawings', () => {
  const o = {}, set: Record<string, unknown> = {}; const film = (a: string, b: string) => { for (const n of [12, 37, 50, 62, 87]) set[`${a}>${b}.${n}`] = o; }; for (const n of [25, 50, 75]) set[`ga0>ga5.${n}`] = o; film('ga0', 'ga4'); film('ga5', 'ga4');
  assert.deepEqual(route(set as never, 'ga0', 'ga5'), ['ga0>ga4.12', 'ga0>ga4.37', 'ga0>ga4.50', 'ga0>ga4.62', 'ga0>ga4.87', 'ga4', 'ga5>ga4.87', 'ga5>ga4.62', 'ga5>ga4.50', 'ga5>ga4.37', 'ga5>ga4.12']);
});
test('no drawing stands longer than four ticks, and she only hurries if something sudden happens', () => { assert.equal(takes(46, 3, false), 12); assert.equal(takes(46, 15, false), 46); assert.equal(takes(14, 15, false), 30); assert.equal(takes(5, 7, true), 7); assert.equal(takes(80, 0, false), 80); });
