import { type StoryRun } from './campaign';

/** Keep the original background artwork intact; only navigation belongs over it. */
export function drawCampaignScenery(ctx: CanvasRenderingContext2D, story: StoryRun, camX: number, width: number, tick: number) {
  ctx.save();
  if (story.gateX !== null) {
    const x = story.gateX - camX;
    ctx.strokeStyle = '#ffe59d'; ctx.fillStyle = '#ffe59d'; ctx.lineWidth = 3;
    ctx.globalAlpha = .65 + .25 * Math.sin(tick / 9);
    ctx.beginPath(); ctx.moveTo(x - 35, 376); ctx.lineTo(x + 5, 376); ctx.lineTo(x - 6, 367); ctx.moveTo(x + 5, 376); ctx.lineTo(x - 6, 385); ctx.stroke();
    ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('GO', x - 16, 357);
    ctx.globalAlpha = .17; ctx.fillRect(x - 10, 350, 20, 155);
  }
  ctx.restore();
}
