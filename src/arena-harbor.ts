import { drawArenaArt } from './arena-art';

/** Harbor uses the same authored world and floor alignment as every other arena. */
export function drawHarborArena(ctx: CanvasRenderingContext2D, w: number, h: number, camX: number, _t: number) {
  drawArenaArt(ctx, w, h, camX, 'harbor');
}
