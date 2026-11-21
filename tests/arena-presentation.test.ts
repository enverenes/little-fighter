import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARENAS } from '../src/preferences';
import { ARENA_ART, arenaSource, chapterArena } from '../src/arena-registry';
import { sceneBackdrop } from '../src/story-scenes';

test('every selectable arena ships a panoramic image and campaign scenes use the same location', () => {
  assert.deepEqual(Object.keys(ARENA_ART).sort(), [...ARENAS].sort());
  for (const id of ARENAS) {
    const png = readFileSync(`public${arenaSource(id)}`);
    assert.equal(png.subarray(1,4).toString(), 'PNG');
    const ratio = png.readUInt32BE(16) / png.readUInt32BE(20);
    assert.ok(ratio > 2.9 && ratio < 3.1, `${id} must retain the arena's panoramic composition`);
  }
  const locations = ['harbor','saltworks','foundry','tidegate','tidegate'] as const;
  locations.forEach((id, chapter) => {
    assert.equal(chapterArena(chapter), id);
    assert.equal(sceneBackdrop(chapter), arenaSource(id));
  });
});
