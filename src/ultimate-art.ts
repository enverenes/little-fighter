import {drawKadeWings} from './kade-effect-sprites';
import {drawBossUltimate} from './boss-ultimate-art';
import { drawPixelUltimate } from './pixel-ultimate-art';
import { jadePrison, drawTidalRitual } from './arcane-art';
import { drawUndertow } from './isana-art';
import { VIEW_SCALE } from './render';
import type { Fighter } from './fighter';
import { ultimateCenter, ultimateDuration, ultimateRadius, rockPillars } from './ultimates';
const ids=['ronin','kaito','bastion','sora','kade'];
const frames: HTMLCanvasElement[][]=[];
// Import authored animation at the same coarse resolution as the fighter sprites.
// Palette quantization keeps the generated source from introducing painted gradients.
const palettes=[['#49192e','#922133','#e54646','#ff8872','#fff3d6'],['#103847','#176c89','#25aeca','#7ce5ec','#ecffff'],['#35272a','#6f482b','#ae7834','#e7b953','#fff0a3'],['#103e43','#167c79','#33b8a1','#8de8ce','#edfff0'],['#653121','#bd651e','#eca929','#ffdb68','#fff8d8']].map(p=>p.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]));
function loadAtlas(path:string,rows:number,mapping:number[]){
 const img=new Image();img.onload=()=>{
  for(let sourceRow=0;sourceRow<rows;sourceRow++){
   const row=mapping[sourceRow];if(row<0)continue;
   frames[row]=[];
   for(let col=0;col<4;col++){
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,col*img.width/4,sourceRow*img.height/rows,img.width/4,img.height/rows,0,0,64,64);
    const px=ctx.getImageData(0,0,64,64),d=px.data;
    for(let i=0;i<d.length;i+=4){
     if(d[i+3]<128 || d[i]>180&&d[i+2]>150&&d[i+1]<100){d[i+3]=0;continue;}
     const color=palettes[row].reduce((a,b)=>Math.hypot(d[i]-a[0],d[i+1]-a[1],d[i+2]-a[2])<Math.hypot(d[i]-b[0],d[i+1]-b[1],d[i+2]-b[2])?a:b);
     d[i]=color[0];d[i+1]=color[1];d[i+2]=color[2];d[i+3]=255;
    }
    ctx.putImageData(px,0,0);frames[row].push(c);
   }
  }
 };img.src=path;
}
if(typeof Image!=='undefined'){loadAtlas('/fx/ultimates/atlas-v1.png',5,[0,-1,-1,-1,4]);loadAtlas('/fx/ultimates/atlas-v2.png',3,[1,2,3]);}
export function drawPrison(ctx:CanvasRenderingContext2D,f:Fighter,camX:number){
 if(f.prisonTicks>0)jadePrison(ctx,f,camX);
}
export function drawUltimate(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,ground:boolean){
 if(f.ultimateAge<0)return;
 if(f.def.ultimateId){drawBossUltimate(ctx,f,camX,ground);return;}
 if(f.def.id==='kade'){drawKadeWings(ctx,f,camX,ground);return;}
 if(f.def.id==='ronin'){drawPixelUltimate(ctx,f,camX,ground);return;}
 if(f.def.id==='sora'){drawTidalRitual(ctx,f,camX,ground);return;}
 if(f.def.id==='isana'){drawUndertow(ctx,f,camX,ground,1/VIEW_SCALE);return;}
 const row=ids.indexOf(f.def.id),t=f.ultimateAge,release=f.def.id==='kade'?96:30;
 const c=ultimateCenter(f),x=Math.round(c.x-camX),z=Math.round(c.z),radius=ultimateRadius(f),end=ultimateDuration(f.def.id);
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(['kaito','bastion','sora'].includes(f.def.id)){
  if(ground&&t<30){
   ctx.fillStyle=['#e54646','#25aeca','#e7b953','#33b8a1','#ffdb68'][row];ctx.globalAlpha=.25;
   if(f.def.id==='sora'){ctx.fillRect(x-140,z-2,280,4);}
   else{ctx.fillRect(Math.min(f.ultimateX-camX,f.ultimateX-camX+340*f.ultimateFacing),z-2,340,4);}
  }else if(!ground&&frames[row]?.length&&t>=30){
   if(f.def.id==='kaito'){
    ctx.translate(x,z);ctx.scale(f.ultimateFacing,1);ctx.globalAlpha=Math.min(1,(end-t)/10);
    ctx.drawImage(frames[row][1+Math.floor((t-30)/5)%2],-80,-142,128,160);
   }else if(f.def.id==='bastion'){
    for(const p of rockPillars(f))if(p.age>=0&&p.age<30){
     const frame=p.age<5?0:p.age<10?1:p.age<19?2:3;
     ctx.globalAlpha=Math.min(1,(30-p.age)/8);ctx.drawImage(frames[row][frame],Math.round(p.x-camX)-56,p.z-105,112,120);
    }
   }else if(t>=96&&t<112){
    ctx.globalAlpha=(112-t)/16;ctx.drawImage(frames[row][3],x-100,z-110,200,128);
   }
  }
  ctx.restore();return;
 }
 if(ground){
  // A stepped ground footprint tells players where the ability reaches before release.
  ctx.fillStyle=['#e54646','#25aeca','#e7b953','#33b8a1','#ffdb68'][row];
  ctx.globalAlpha=t<release?.3:.18;
  const r=f.def.id==='bastion'&&t<release?230:radius;
  for(let dx=-r;dx<=r;dx+=6){const dz=Math.sqrt(Math.max(0,r*r-dx*dx))/2;ctx.fillRect(x+Math.round(dx),z-Math.round(dz),6,3);ctx.fillRect(x+Math.round(dx),z+Math.round(dz),6,3);}
 }else if(frames[row]?.length){
  const active=t-release;
  const frame=active<0?0:t>end-18?3:active<12?1:Math.floor(active/9)%2+1;
  ctx.globalAlpha=active<0?.35:Math.min(.85,(end-t)/14);
  if(f.def.id==='bastion'){
   for(const sign of [-1,1])ctx.drawImage(frames[row][frame],x+sign*radius-48,z-80,96,96);
  }else{
   const width=f.def.id==='ronin'?240:f.def.id==='kade'?320:360;
   const height=f.def.id==='kaito'?192:128;
   ctx.drawImage(frames[row][frame],x-width/2,z-height+16,width,height);
  }
 }
 ctx.restore();
}
