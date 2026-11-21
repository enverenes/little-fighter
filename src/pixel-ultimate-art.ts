import type { Fighter } from './fighter';
import { RONIN_CUTS, ultimateDuration, ultimateRelease } from './ultimates';

const cache = new Map<string, HTMLCanvasElement>();
const RED=['#281c30','#80273c','#d83f51','#ff8772','#fff1cd'];
// Every effect is drawn on a fixed two-world-pixel grid, with binary alpha and five
// colours. These are animated geometry frames, not filtered/downscaled paintings.
function ribbon(c:CanvasRenderingContext2D,cx:number,cy:number,rx:number,ry:number,start:number,sweep:number,width:number,color:string,tilt=0) {
  const pts:number[][]=[];
  const point=(a:number,r:number)=>{const x=Math.cos(a)*(rx+r),y=Math.sin(a)*(ry+r);return [Math.round(cx+x*Math.cos(tilt)-y*Math.sin(tilt)),Math.round(cy+x*Math.sin(tilt)+y*Math.cos(tilt))];};
  for(let i=0;i<=28;i++)pts.push(point(start+sweep*i/28,Math.sin(Math.PI*i/28)*width));
  for(let i=28;i>=0;i--)pts.push(point(start+sweep*i/28,0));
  c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
}
function frame(id:string,t:number,front:boolean) {
  const key=`${id}/${t}/${front}`;let canvas=cache.get(key);if(canvas)return canvas;
  canvas=document.createElement('canvas');canvas.width=160;canvas.height=128;
  const c=canvas.getContext('2d')!,p=RED,release=ultimateRelease(id),age=t-release;
  const x=80,y=116;
  {
    if(age<0){if(!front)ribbon(c,x,y,20+t*1.5,6+t*.3,t*.18,Math.PI*1.5,1,p[2]);}
    else for(const [i,cut] of RONIN_CUTS.entries()) {
      const a=t-cut;if(a<0||a>10||front!==(i%2===0))continue;
      const tilt=(i%2?-.5:.5)+(i===4?1.1:0),r=i===4?57:48;
      const start=-Math.PI+a*.24;
      ribbon(c,x,y-30,r,14,start,Math.PI*1.25,Math.max(1,7-a*.55),p[1],tilt);
      ribbon(c,x,y-30,r+1,14,start+.06,Math.PI,Math.max(1,4-a*.3),p[2],tilt);
      ribbon(c,x,y-30,r+2,14,start+.12,Math.PI*.75,2,p[4],tilt);
      for(let j=0;j<5;j++){c.fillStyle=p[3];c.fillRect(x+Math.round(Math.cos(j*2.4+i)*(10+a*3)),y-30+Math.round(Math.sin(j*2.4+i)*(10+a*2)),2,1);}
    }
  }
  // Canvas path edges are antialiased internally. Snap them back to the exact palette.
  const pixels=c.getImageData(0,0,160,128),d=pixels.data;
  const colors=p.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  for(let i=0;i<d.length;i+=4){if(d[i+3]<128){d[i+3]=0;continue;}let best=colors[0],distance=Infinity;for(const v of colors){const n=(v[0]-d[i])**2+(v[1]-d[i+1])**2+(v[2]-d[i+2])**2;if(n<distance){best=v;distance=n;}}d[i]=best[0];d[i+1]=best[1];d[i+2]=best[2];d[i+3]=255;}
  c.putImageData(pixels,0,0);cache.set(key,canvas);return canvas;
}
export function drawPixelUltimate(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,ground:boolean) {
  if(f.ultimateAge<0||f.ultimateAge>=ultimateDuration(f.def.id))return;
  const t=Math.floor(f.ultimateAge/2)*2;
  const x=f.ultimateX+(f.def.id==='ronin'?95*f.ultimateFacing:0)-camX;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(f.ultimateZ));ctx.scale(f.ultimateFacing,1);
  ctx.drawImage(frame(f.def.id,t,!ground),-160,-232,320,256);ctx.restore();
}
