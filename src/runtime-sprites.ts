import { unpackFrames } from './frame-pack';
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
  const manifest=await response.text();
  const pack: RuntimeSpritePack = JSON.parse(manifest);
  if (pack.version !== 1) throw new Error('Unsupported fighter artwork.');
  const images: HTMLImageElement[] = [];
  let next = 0, loaded = 0;
  onProgress?.(0, pack.images.length);
  const effects=Promise.all([loadKadeEffects(), loadSevrinEffects(), loadHighPriorityEffects()]);
  const bundled=await fetch('/sprites/runtime/frames.bin',{signal:AbortSignal.timeout(12000)})
    .then(async r=>r.ok?unpackFrames(await r.arrayBuffer(),pack.images.length,manifest):null)
    .catch(()=>null);
  async function frame(i:number){
    const path='/sprites/runtime/'+pack.images[i];
    if(!bundled)return loadSpriteImage(path);
    const url=URL.createObjectURL(new Blob([bundled[i].slice().buffer],{type:'image/png'}));
    try {return await loadSpriteImage(url);}
    catch {return loadSpriteImage(path);}
    finally {URL.revokeObjectURL(url);}
  }
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < pack.images.length) {
      const i = next++;
      images[i] = await frame(i);
      onProgress?.(++loaded, pack.images.length);
    }
  }));
  await effects;
  installIsanaProps(pack.isana.props.map(p => ({ ...p, img: images[p.img] })), pack.isana.grips);
  for (const [id, path] of Object.entries(pack.portraits)) enemyPortraits.set(id, `/sprites/runtime/${path}`);
  // Publish complete animation sets together; fights wait for this promise.
  for (const [key, sprite] of Object.entries(pack.sprites)) {
    registry.set(key, { ...sprite, frames: sprite.frames.map(i => images[i]) });
  }
}
