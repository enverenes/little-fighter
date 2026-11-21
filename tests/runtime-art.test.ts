import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import type { RuntimeSpritePack } from '../src/runtime-sprites';

const root = 'public/sprites/runtime/';
const pack: RuntimeSpritePack = JSON.parse(readFileSync(root + 'manifest.json', 'utf8'));
test('every shipped clip resolves to real frames with valid crop registration and timing', () => {
  const sizes = pack.images.map(path => {
    const png = readFileSync(root + path);
    return { w: png.readUInt32BE(16), h: png.readUInt32BE(20) };
  });
  for (const [key, sprite] of Object.entries(pack.sprites)) {
    assert.ok(sprite.frames.length, key);
    assert.equal(sprite.boxes.length, sprite.frames.length, key);
    assert.equal(sprite.origins.length, sprite.frames.length, key);
    sprite.frames.forEach((frame, i) => {
      const size = sizes[frame], box = sprite.boxes[i], origin = sprite.origins[i];
      assert.ok(size, `${key}: missing image ${frame}`);
      assert.ok(box.x >= 0 && box.y >= 0 && box.w > 0 && box.h > 0, `${key}: invalid crop`);
      assert.ok(box.x + box.w <= size.w && box.y + box.h <= size.h, `${key}: crop exceeds image`);
      assert.ok(Number.isFinite(origin.x) && Number.isFinite(origin.y), `${key}: missing feet`);
    });
    const indices = sprite.clip.phased ? [...sprite.clip.phased.pre, sprite.clip.phased.hit, ...sprite.clip.phased.post]
      : sprite.clip.jump ? Object.values(sprite.clip.jump) : [];
    for (const i of indices) assert.ok(i >= 0 && i < sprite.frames.length, `${key}: invalid animation key`);
    if (sprite.grips) assert.equal(sprite.grips.length, sprite.frames.length, `${key}: missing hand socket`);
  }
  for (const id of Object.keys(pack.portraits)) assert.ok(existsSync(root + pack.portraits[id]), `${id}: missing portrait`);
});

test('heroes and story enemies ship complete movement, combat and recovery art within the phone memory budget', () => {
  const ids = ['ronin','kaito','bastion','kade','sora','isana', ...['raider','slinger','bruiser','pikeguard','cinder','warden','glasswitch','regent','sevrin'].map(id => 'enemy-' + id)];
  for (const id of ids) for (const state of ['idle','walk','run','punch1','hurt','fall','lying','getup']) assert.ok(pack.sprites[`${id}/${state}`], `${id}/${state}`);
  const build = JSON.parse(readFileSync(root + 'build.json', 'utf8'));
  assert.ok(build.decodedBytes < 24 * 1048576, 'finished fighter images must stay below 24 MB decoded');
});
