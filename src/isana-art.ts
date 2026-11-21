import {drawTidalSurge} from './tidal-ultimate-art';
import type { Fighter } from './fighter';
import type { Projectile } from './game';
import { harpoonArt, lineHand } from './isana-sprites';
import { LEVIATHAN_BAND, LEVIATHAN_CRASH } from './ultimates';

// Isana's world art: a cast harpoon, its taut line, and the breaking Undertow. Drawn in
// world units under the view transform; `px` is the size of one native sprite pixel in world units,
// so the pixel art keeps the fighters' grain.

const ROPE = '#b08c54', ROPE_DARK = '#3a2a14';

/** A line of whole native pixels from a to b, sagging by `sag` in the middle. */
function pixelRope(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, sag: number, px: number) {
  const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / px));
  let lastX = NaN, lastY = NaN;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u + sag * 4 * u * (1 - u);
    const gx = Math.round(x / px), gy = Math.round(y / px);
    if (gx === lastX && gy === lastY) continue;
    lastX = gx; lastY = gy;
    ctx.fillStyle = ROPE_DARK; ctx.fillRect(gx * px, (gy + 1) * px, px, px);
    ctx.fillStyle = ROPE; ctx.fillRect(gx * px, gy * px, px, px);
  }
}

/** Harpoon Line: the harpoon (point first, away from Isana) and the rope back to her hands. */
export function drawHarpoonShot(ctx: CanvasRenderingContext2D, p: Projectile, camX: number, px: number) {
  const art = harpoonArt(), o = p.owner;
  const dir = Math.sign(p.x - o.x) || o.facing;
  const tipX = p.x - camX, tipY = p.z - p.y;
  const shaft = (art ? art.origin[0] : 62) * px;
  const buttX = tipX - dir * shaft, buttY = tipY;
  const [hx, hy] = lineHand(o);
  const handX = o.x - camX + o.facing * hx * px, handY = o.z - o.y + hy * px;
  const taut = p.phase === 'reel';
  // Hauled in closer than the harpoon is long: she holds the shaft itself, so it stops at her hands
  const reach = (tipX - handX) * dir;
  const inHand = reach < shaft;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Rope first so the shaft sits over its knot
  if (!inHand) pixelRope(ctx, handX, handY, buttX, buttY, taut ? 0 : Math.min(14, Math.abs(buttX - handX) * 0.06) + 2, px);
  if (art) {
    ctx.translate(Math.round(tipX / px) * px, Math.round(tipY / px) * px);
    ctx.scale(dir * px, px);
    const cut = inHand ? Math.max(0, Math.min(art.w - 12, Math.round(art.origin[0] - reach / px))) : 0;
    ctx.drawImage(art.img, cut, 0, art.w - cut, art.h, cut - art.origin[0], -art.origin[1], art.w - cut, art.h);
  }
  ctx.restore();
}

/** Undertow: a cast line marks the lane, a returning surge follows her pull,
 * and the whole marked lane ruptures on the shared damage tick. No summoned animal. */
export function drawUndertow(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,ground:boolean,px:number) {
 const t=f.ultimateAge;if(t<0)return;
 const width=LEVIATHAN_BAND[1],end=LEVIATHAN_CRASH,dir=f.ultimateFacing;
 ctx.save();ctx.translate(Math.round(f.ultimateX-camX),Math.round(f.ultimateZ));ctx.scale(dir,1);ctx.imageSmoothingEnabled=false;
 const dot=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x/px)*px,Math.round(y/px)*px,Math.max(px,Math.round(w/px)*px),Math.max(px,Math.round(h/px)*px));};
 if(ground){
  const fade=t<end?1:Math.max(0,1-(t-end)/30);
  ctx.globalAlpha=.35*fade;
  for(let i=0;i<width;i+=12){dot(i,-26,8,2,'#8772c2');dot(i,26,8,2,'#8772c2');}
  ctx.globalAlpha=fade;
  for(let lane=-2;lane<=2;lane++)for(let i=0;i<11;i++){
   const x=(i*43+t*(t<30?2:-6)+width*4)%width;
   dot(x,lane*10+Math.sin(i+t*.18)*3,12+(i%3)*4,2,i%3?'#456d91':'#b8e2ef');
  }
 }else{
  const cast=Math.max(0,Math.min(1,(t-10)/20)),tip=t<30?26+cast*(width-26):Math.max(40,width-(t-30)/(end-30)*(width-40));
  if(t>=10&&t<end){
   const [hx,hy]=lineHand({segIndex:t>=30?1:0});
   pixelRope(ctx,hx*px,hy*px,tip-45,-18,t<30?8:0,px);
   const art=harpoonArt();if(art){ctx.save();ctx.translate(tip,-18);ctx.scale(px,px);ctx.drawImage(art.img,-art.origin[0],-art.origin[1]);ctx.restore();}
  }
  drawTidalSurge(ctx,t);

 }
 ctx.restore();
}
