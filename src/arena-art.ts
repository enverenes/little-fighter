import { ARENA_ART, arenaCanvas } from './arena-registry';
import type { ArenaId } from './preferences';

/** Authored scenery is sampled once to the same 800×270 grid as the fighters. */
export function drawArenaArt(ctx: CanvasRenderingContext2D, w: number, h: number, camX: number, arena: ArenaId) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = ARENA_ART[arena].floor; ctx.fillRect(0, 0, w, h);
  const panorama = arenaCanvas(arena);
  if (panorama) ctx.drawImage(panorama, -camX, 0, 1600, 540);
  ctx.restore();
}

export function drawPixelArena(ctx: CanvasRenderingContext2D, w: number, h: number, camX: number, _t: number) {
  drawArenaArt(ctx, w, h, camX, 'tidegate');
  return true;
}
