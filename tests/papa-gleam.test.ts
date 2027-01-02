import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/papa/world';
import { crest, GLEAMS, gleams, NEAR, nearest, PEAK } from '../src/papa/gleam';
import { MOVES } from '../src/papa/moves';
import type { Skin } from '../src/papa/skins';
import { tip, TIPS } from '../src/papa/tips';
import { AHEAD } from '../src/papa/warn';
import { readFileSync } from 'node:fs';

test('it begins as a point, grows, is largest while there is still time, and has gone out when the blow lands', () => {
  assert.equal(gleams(AHEAD), 0); assert.equal(gleams(PEAK), 3); assert.equal(gleams(0), 6); assert.ok(PEAK >= 8 && PEAK <= 16);
  for (let t = AHEAD; t > 0; t--) assert.ok(gleams(t - 1) > gleams(t), `${t}`); assert.equal(gleams(AHEAD + 9), 0); assert.equal(new Set(Object.values(GLEAMS)).size, 3, 'what helps is told by its colour');
});
test('whoever has no weapon named wears it on the highest thing they are holding up, not on a hair of theirs', () => {
  const rows = ['..#.......', '..#.......', '......###.', '......###.', '.#########', '.#########'], s: Skin = { w: 10, h: 6, ax: 5, ay: 6, px: new Uint32Array(rows.join('').split('').map(q => q === '#' ? 0xff202020 : 0)) };
  assert.deepEqual(crest(s), [7, 4]); assert.equal(crest({ ...s, px: new Uint32Array(60) }), null);
});
test('it sits on what they will strike with, also while that is on its way', () => {
  const all = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')); for (const who in TIPS) for (const pic in TIPS[who]) assert.ok(all[who]?.[pic], `${who} has no ${pic}`);
  const [x, y] = [TIPS.sevrin.sa6, TIPS.sevrin.sa7]; assert.deepEqual(tip('sevrin', 'sa6'), x); assert.deepEqual(tip('sevrin', 'sa6>sa7.50'), [Math.round((x[0] + y[0]) / 2), Math.round((x[1] + y[1]) / 2)]);
  assert.deepEqual(tip('sevrin', 'sb0=3'), TIPS.sevrin.sb0); assert.deepEqual(tip('sevrin', 'sb0!1.4'), TIPS.sevrin.sb0); assert.deepEqual(tip('sevrin', 'sb0~5'), TIPS.sevrin.sb0); assert.deepEqual(tip('sevrin', 'sa7>sa8.50'), y, 'it was there when the hammer came down'); assert.equal(tip('collector', 'xe0'), null); assert.equal(tip('collector', 'xe0>xe6.25'), null, 'he has not lifted his arms yet'); assert.deepEqual(tip('collector', 'xe0>xe6.75'), TIPS.collector.xe6); assert.equal(tip('nobody', 'a'), undefined); assert.equal(tip('angler', 'xd9'), undefined, 'nobody has said'); assert.deepEqual(tip('yoke', 'qa9~4'), TIPS.yoke.qa9);
  const up = tip('giant', 'bu3>bu4.50', true)!, low = tip('giant', 'b20>bu1.50', true)!; assert.ok(up[1] > TIPS.giant.bu3![1] - 8 && up[0] < 0 && up[0] > -80, `over his head: ${up}`); assert.ok(low[1] < 24 && Math.abs(low[0]) < 40, `through between his legs: ${low}`); assert.deepEqual(tip('giant', 'bu3>bu4.50'), TIPS.giant.bu3, 'nobody has drawn it on its way');
  const s: Skin = { w: 40, h: 3, ax: 0, ay: 3, px: new Uint32Array(120).fill(0) }; s.px[40 + 20] = 0xff202020; assert.deepEqual(nearest(s, 24, 1), [20, 1]); assert.equal(nearest(s, 20 + NEAR + 1, 1), null);
});
test('no boss draws back for a blow without anybody knowing where the thing is they draw back', () => {
  for (const who of ['mender', 'giant', 'morrow', 'yoke', 'stoker', 'sevrin', 'veyra', 'collector', 'angler', 'crowned'] as const) for (const [move, d] of Object.entries(MOVES[who])) { const s = d.steps; for (let i = 1; i < s.length; i++) if (s[i].hit && !s[i - 1].hit) assert.ok(tip(who, s[i - 1].pic), `${who} ${move}: ${s[i - 1].pic}`); }
});
