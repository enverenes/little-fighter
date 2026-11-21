import type { ExternalSprite } from './sprites';
import { loadSpriteImage } from './core-sprites';
import { installIsanaProps, type Art } from './isana-sprites';
import type { Grip } from './item-grips';
import { enemyPortraits } from './enemy-sprites';
import { loadKadeEffects } from './kade-effect-sprites';
import { loadSevrinEffects } from './sevrin-effects';
import { loadHighPriorityEffects } from './high-priority-effects';

export interface RuntimeSpritePack {
  version: 1;
  images: string[];
  sprites: Record<string, Omit<ExternalSprite, 'frames'> & { frames: number[] }>;
  portraits: Record<string, string>;
  isana: { props: Array<Omit<Art, 'img'> & { img: number }>; grips: Record<string, Grip[]> };
}

/** Bounded decoding; no canvas readbacks, recolouring or PNG encoding on the phone. */
export async function loadRuntimeSprites(registry: Map<string, ExternalSprite>, onProgress?: (loaded: number, total: number) => void): Promise<void> {
  const response = await fetch('/sprites/runtime/manifest.json', { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('Fighter artwork could not be loaded.');
  const pack: RuntimeSpritePack = await response.json();
  if (pack.version !== 1) throw new Error('Unsupported fighter artwork.');
  const images: HTMLImageElement[] = [];
  let next = 0, loaded = 0;
  onProgress?.(0, pack.images.length);
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < pack.images.length) {
      const i = next++;
      images[i] = await loadSpriteImage(`/sprites/runtime/${pack.images[i]}`);
      onProgress?.(++loaded, pack.images.length);
    }
  }));
  await Promise.all([loadKadeEffects(), loadSevrinEffects(), loadHighPriorityEffects()]);
  installIsanaProps(pack.isana.props.map(p => ({ ...p, img: images[p.img] })), pack.isana.grips);
  for (const [id, path] of Object.entries(pack.portraits)) enemyPortraits.set(id, `/sprites/runtime/${path}`);
  // Publish complete animation sets together; fights wait for this promise.
  for (const [key, sprite] of Object.entries(pack.sprites)) {
    registry.set(key, { ...sprite, frames: sprite.frames.map(i => images[i]) });
  }
}
