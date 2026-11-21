import { drawArenaArt } from './arena-art';

export function drawLevelArena(ctx: CanvasRenderingContext2D, w: number, h: number, camX: number, arena: 'saltworks' | 'foundry') {
  drawArenaArt(ctx, w, h, camX, arena);
}
