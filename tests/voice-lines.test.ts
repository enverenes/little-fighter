import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { CHARACTERS } from '../src/characters';

test('fighters retain recorded pick barks and approved incantations, without rejected synthetic calls or combat yells', () => {
  const index: Record<string, string> = JSON.parse(readFileSync('public/audio/performed/index.json', 'utf8'));
  for (const c of CHARACTERS) {
    const effectsOnly = ['ronin', 'kaito', 'kade'].includes(c.id);
    if (effectsOnly) assert.equal(index[`${c.id}_ultimate`], undefined, `${c.id} rejected synthetic incantation`);
    for (const cue of effectsOnly ? ['quote'] : ['ultimate', 'quote']) {
      const line = index[`${c.id}_${cue}`];
      assert.ok(line && existsSync('public' + line), `${c.id}_${cue}`);
    }
    const yells = Object.keys(index).filter((n) => new RegExp(`^${c.id}_(hurt|pain|ko|kiai|da|dua|dj|win|lose)\\d*$`).test(n));
    assert.deepEqual(yells, [], `${c.id} combat voice files`);
  }
});
