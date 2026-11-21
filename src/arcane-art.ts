import type { Fighter } from './fighter';
import {drawHighEffect} from './high-priority-effects';
import { ultimateRelease } from './ultimates';

const COLORS: Record<string,string> = {ronin:'#ff6878',kaito:'#70dcff',bastion:'#f4c06d',kade:'#ffd46e',sora:'#86f4d2',isana:'#b9a4ff'};
const TAU=Math.PI*2;
function shape(ctx:CanvasRenderingContext2D, points:number[][], color:string) {
  ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
}

/** A readable raptor silhouette, with four stepped wing positions and separate feather tips. */
export function spiritFalcon(ctx:CanvasRenderingContext2D, frame:number, spread=1) {
  const lift=[-20,-14,-5,8,15,8,-5,-14][Math.floor(frame/3)%8]*spread;
  shape(ctx,[[-20,1],[-31,-6],[-27,2],[-34,7],[-20,6],[-6,4],[7,0],[2,-6],[-11,-4]],'#af6829');
  for(const side of [-1,1]) {
    ctx.save();ctx.scale(1,side);
    shape(ctx,[[-8,1],[-18,lift*.5-8],[-13,lift-9],[0,lift-17],[8,lift-12],[1,lift-8],[5,lift-5],[-2,lift-2],[1,lift+1],[-5,lift+7],[6,2]],'#d69135');
    shape(ctx,[[-7,0],[-12,lift*.55-7],[-9,lift-7],[0,lift-15],[2,lift-11],[-4,lift-4],[1,lift-4],[-5,lift+4],[5,1]],'#ffe09a');
    ctx.restore();
  }
  shape(ctx,[[-23,2],[-11,-3],[3,-4],[9,-9],[15,-7],[17,-4],[24,-2],[16,1],[9,0],[4,5],[-12,5]],'#fff1be');
  shape(ctx,[[9,-1],[1,3],[-13,4],[-19,2],[-7,6],[5,5]],'#e8ad4e');
  ctx.fillStyle='#513328';ctx.fillRect(13,-6,2,2);
}

/** Behind the fighter: a soft halo, rising motes, and a grounded ritual ring. */
export function drawCastingAura(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,tick:number) {
  if(f.cloneOf || f.def.spriteId?.startsWith('enemy-') || (f.ultimateAge<0&&!f.powered))return;
  if(f.def.id==='kade')return; // Authored wing/aura sprites supply the complete Kade effect.
  const color=COLORS[f.def.id]??'#fff0bd',x=f.x-camX,y=f.z-f.y;
  const charge=f.ultimateAge>=0,release=ultimateRelease(f.def.id);
  const strength=charge? .5+.5*Math.min(1,f.ultimateAge/release):.35;
  ctx.save();ctx.translate(x,y);
  if(f.def.id==='kade'||f.def.id==='ronin') {
    ctx.fillStyle=color;
    for(let i=0;i<8;i++){const a=i*2.399,age=(tick+i*7)%40;ctx.fillRect(Math.round(Math.cos(a)*(12+age*.3)),-age*2,1,2);}
    ctx.restore();return;
  }
  const g=ctx.createRadialGradient(0,-32,7,0,-32,72);
  g.addColorStop(0,color+'80');g.addColorStop(.45,color+'38');g.addColorStop(1,color+'00');
  ctx.globalAlpha=strength;ctx.fillStyle=g;ctx.fillRect(-74,-110,148,148);
  ctx.strokeStyle=color;ctx.lineWidth=1.5;
  for(let i=0;i<2;i++) {ctx.globalAlpha=strength*(.45-i*.13);ctx.beginPath();ctx.ellipse(0,0,31+i*10,8+i*3,0,0,TAU);ctx.stroke();}
  ctx.globalAlpha=strength*.75;
  for(let i=0;i<9;i++) {
    const age=(tick*1.15+i*13)%92,a=i*2.399+tick*.012;
    const px=Math.cos(a)*(16+age*.15),py=-age;
    ctx.fillStyle=i%3?'#fff4d8':color;ctx.fillRect(Math.round(px),Math.round(py),i%3?1:2,3);
  }
  ctx.restore();
}

export function jadePulse(ctx:CanvasRenderingContext2D,x:number,y:number,vx:number,tick:number,radius:number) {
  if(drawHighEffect(ctx,'water',3,Math.floor(tick/3)%6,x,y,(radius+2)/12,vx<0?-1:1,true))return;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(vx<0?-1:1,1);
  const r=radius+2,pulse=Math.sin(tick*.4)*1.4;
  ctx.globalAlpha=.25;ctx.fillStyle='#54cdb3';
  shape(ctx,[[-r, -5],[-r-36,-2],[-r-22,2],[-r-42,5],[-r,7],[r,0]],'#54cdb3');
  ctx.globalAlpha=1;
  shape(ctx,[[-r,0],[-r*.5,-r*.8],[r*.4,-r*.6],[r+3,0],[r*.4,r*.6],[-r*.5,r*.8]],'#267a78');
  shape(ctx,[[-r+3,0],[-r*.3,-r*.6],[r*.5,-r*.4],[r,0],[r*.2,r*.6],[-r*.5,r*.4]],'#77dcc0');
  ctx.fillStyle='#eefff0';ctx.fillRect(-3,-3,r*.8,5);
  ctx.strokeStyle='#c2ffe4';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(0,0,r*.58,r+pulse,.25, -.9,Math.PI*1.25);ctx.stroke();
  ctx.globalAlpha=.6;ctx.fillStyle='#9cf2d6';for(let i=0;i<3;i++)ctx.fillRect(-18-i*10,Math.sin(tick*.25+i)*5,3,2);
  ctx.restore();
}

/** Transparent water cage, with orbiting streams. The trapped sprite stays readable. */
export function jadePrison(ctx:CanvasRenderingContext2D,f:Fighter,camX:number) {
  const x=f.x-camX,y=f.z-f.y,t=66-f.prisonTicks,grow=Math.min(1,(t+1)/7);
  const frame=t<7?Math.min(2,Math.floor(t/3)):f.prisonTicks<9?5:2+Math.floor(t/4)%3;
  if(drawHighEffect(ctx,'water',0,frame,x,y))return;
  ctx.save();ctx.translate(x,y);ctx.scale(grow,grow);
  ctx.fillStyle='#56c8b922';ctx.beginPath();ctx.ellipse(0,-36,29,43,0,0,TAU);ctx.fill();
  for(let i=0;i<3;i++) {
    ctx.strokeStyle=i===0?'#d4fff0':'#55cbb7';ctx.lineWidth=i===0?2:1.5;ctx.globalAlpha=.7;
    ctx.beginPath();ctx.ellipse(0,-36,13+i*8,42,Math.sin(t*.06+i)*.15,0,TAU);ctx.stroke();
  }
  for(let i=0;i<4;i++) {
    const a=t*.09+i*TAU/4;ctx.fillStyle='#defff5';ctx.fillRect(Math.cos(a)*27-1,-36+Math.sin(a)*37,3,4);
  }
  ctx.restore();
}

export function drawTidalRitual(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,ground:boolean) {
  const t=f.ultimateAge,x=f.ultimateX+65*f.ultimateFacing-camX,y=f.ultimateZ;
  if(ground){
    ctx.save();ctx.globalAlpha*=t<96?Math.min(1,(t+1)/20):Math.max(0,(120-t)/24);
    const ready=drawHighEffect(ctx,'water',1,Math.floor(t/4)%6,x,y+10,5,1,false,2);ctx.restore();if(ready)return;
  }else if(t>=96){if(drawHighEffect(ctx,'water',2,Math.min(5,Math.floor((t-96)/4)),x,y,3))return;}
  else return;
  ctx.save();ctx.translate(x,y);
  if(ground) {
    const grow=Math.min(1,(t+1)/30),fade=t<96?1:Math.max(0,(120-t)/24);
    ctx.globalAlpha=.6*fade;ctx.strokeStyle='#8cf3d2';ctx.lineWidth=2;
    for(let i=0;i<3;i++) {ctx.beginPath();ctx.ellipse(0,0,(145+i*13)*grow,(30+i*6)*grow,0,t*.016+i,t*.016+i+Math.PI*1.65);ctx.stroke();}
    for(let i=0;i<12;i++){const a=i*TAU/12+t*.009;ctx.fillStyle='#ceffec';ctx.fillRect(Math.cos(a)*172*grow,Math.sin(a)*43*grow,4,2);}
  } else if(t>=96) {
    const age=t-96,fade=Math.max(0,1-age/24);ctx.globalAlpha=fade;
    for(let i=0;i<22;i++) {
      const a=i*2.399,r=22+age*5;
      const px=Math.cos(a)*r,py=-35+Math.sin(a)*r*.5-age*1.6;
      shape(ctx,[[px,py-7],[px+3,py],[px,py+4],[px-3,py]],i%3?'#a3f4df':'#effff4');
    }
    ctx.strokeStyle='#e4fff4';ctx.lineWidth=3;ctx.globalAlpha=fade*.6;
    ctx.beginPath();ctx.ellipse(0,-28,25+age*8,12+age*2,0,0,TAU);ctx.stroke();
  }
  ctx.restore();
}
