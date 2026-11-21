import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Hash the authoring files, not gameplay/UI changes. Refuse stale baked art at build time.
const artModules = /(?:sprites|animation|sprite-appearance|sprite-pixels|item-grips|item-gait|pixel-palette|pixel-atlas|boss-registration|kade-registration|isana-painted|isana-frames|enemy-atlas|boss-atlas|drinking|drink-animation)/;
async function files(root) {
  const out = [];
  for (const item of await readdir(root, { withFileTypes: true })) {
    const path = join(root, item.name);
    if (item.isDirectory()) out.push(...await files(path)); else out.push(path);
  }
  return out.sort();
}
export async function artFingerprint() {
  const hash = createHash('sha256');
  const sources = (await files('public/sprites')).filter(p => !p.startsWith('public/sprites/runtime'));
  sources.push(...await files('public/portraits'));
  sources.push('tools/bake-sprites.mjs','tools/art-inputs.mjs');
  sources.push(...(await files('src')).filter(p => p.endsWith('.ts') && artModules.test(p) && !p.endsWith('runtime-sprites.ts')));
  for (const path of sources.sort()) { hash.update(path); hash.update(await readFile(path)); }
  return hash.digest('hex');
}
