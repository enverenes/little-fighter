import type { StoryCaptive } from './story-allies';
import { drawFighter, lookFor } from './render';

/** The real friend's sprite with a post, rope bindings, and a readable rescue marker. */
export function drawCaptive(ctx:CanvasRenderingContext2D,c:StoryCaptive,camX:number,tick:number){
  const f=c.fighter,x=f.x-camX,z=f.z;
  ctx.save();
  ctx.fillStyle='#443931';ctx.fillRect(x-4,z-62,8,65);
  ctx.fillStyle='#7d6750';ctx.fillRect(x-3,z-62,2,65);
  drawFighter(ctx,f,camX,false,undefined,lookFor(f,false));
  ctx.strokeStyle='#251b13';ctx.lineWidth=5;ctx.lineCap='round';
  for(const y of [z-33,z-28].slice(0,c.ties)){ctx.beginPath();ctx.moveTo(x-16,y-2);ctx.lineTo(x+16,y+2);ctx.stroke();}
  ctx.strokeStyle=c.ties===2?'#d8bc81':'#f5dfac';ctx.lineWidth=2.5;
  for(const y of [z-33,z-28].slice(0,c.ties)){ctx.beginPath();ctx.moveTo(x-16,y-2);ctx.lineTo(x+16,y+2);ctx.stroke();}
  ctx.strokeStyle='#8ce2bc';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,z+3,22,7,0,0,Math.PI*2);ctx.stroke();
  const top=z-118+Math.sin(tick*.09)*2;
  ctx.fillStyle='#0b1829e8';ctx.fillRect(x-57,top-27,114,30);
  ctx.textAlign='center';ctx.font='bold 10px system-ui';ctx.fillStyle='#8ce2bc';ctx.fillText(`FREE ${f.name.toUpperCase()}`,x,top-14);
  ctx.font='9px system-ui';ctx.fillStyle='#f5dfac';ctx.fillText(`ATTACK ROPES · ${c.ties} ${c.ties===1?'HIT':'HITS'}`,x,top-2);
  ctx.beginPath();ctx.moveTo(x-4,top+9);ctx.lineTo(x,top+13);ctx.lineTo(x+4,top+9);ctx.stroke();
  ctx.restore();
}
