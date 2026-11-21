import type {Fighter} from './fighter';
import {pixelPalette} from './pixel-palette';

// Native-resolution, cached animation. The water takes the shape of a barbed
// harpoon head, pulled up by two taut currents from Isana's planted weapon.
const frames = new Map<number,HTMLCanvasElement>();
const palette = ['#173b53','#246779','#36a6b0','#88e4dd','#e7fff0'];
function frame(t:number):HTMLCanvasElement {
  const key=Math.floor(t);const cached=frames.get(key);if(cached)return cached;
  const canvas=document.createElement('canvas');canvas.width=76;canvas.height=82;
  const c=canvas.getContext('2d')!;
  const line=(points:number[][],color:string,width:number)=>{
    c.strokeStyle=color;c.lineWidth=width;c.lineJoin='miter';c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.stroke();
  };
  // A short stream races out from the planted point during anticipation.
  const reach=Math.min(1,Math.max(0,(t-4)/8));
  if(t>=4&&t<20){
    for(let i=0;i<3;i++)line([[13,74+i],[26,71+i],[35+25*reach,73+i]],palette[i+1],2);
    for(let i=0;i<5;i++){c.fillStyle=palette[3];c.fillRect(15+((t*3+i*9)%45)*reach,70+i%3,3,1);}
  }
  if(t>=10){
    const rise=Math.min(1,(t-10)/2),fall=Math.max(0,(t-20)/14);
    const x=54-12*rise,y=72-57*rise+fall*16;
    const alpha=Math.min(1,(34-t)/10);c.globalAlpha=Math.max(0,alpha);
    // Curved wake has a thin inner edge and a heavy outer edge, ending in
    // two backward-facing barbs. No circular sweep or repeating wave crests.
    c.fillStyle=palette[0];c.beginPath();c.moveTo(14,75);
    c.bezierCurveTo(57,80,66,55,x+7,y+21);c.lineTo(x+15,y+29);
    c.lineTo(x+8,y+6);c.lineTo(x,y);c.lineTo(x-8,y+24);
    c.lineTo(x+1,y+19);c.bezierCurveTo(51,57,40,69,14,75);c.fill();
    c.fillStyle=palette[2];c.beginPath();c.moveTo(22,74);
    c.bezierCurveTo(57,69,61,48,x+5,y+14);c.lineTo(x+10,y+22);
    c.lineTo(x+5,y+7);c.lineTo(x+1,y+3);c.lineTo(x-4,y+18);
    c.lineTo(x+3,y+14);c.bezierCurveTo(53,55,45,68,22,74);c.fill();
    line([[x+1,y+4],[x+5,y+12],[x+9,y+24]],palette[4],2);
    c.strokeStyle=palette[3];c.lineWidth=2;c.beginPath();c.moveTo(20,74);
    c.bezierCurveTo(51,69,60,52,x+5,y+23);c.stroke();
    line([[14,73],[25,62],[x+1,y+22]],palette[1],2);
    line([[15,73],[27,63],[x+1,y+22]],palette[3],1);
    // Broken spray follows the lift, then falls under gravity in recovery.
    for(let i=0;i<12;i++){
      const age=Math.max(0,t-13),dx=(i%2?1:-1)*(3+i%4)*age*.19;
      const dy=-age*(1+i%3)*.65+age*age*.045;
      c.fillStyle=palette[i%3+2];c.fillRect(Math.round(x+dx),Math.round(y+12+i*3+dy),i%3===0?2:1,2);
    }
  }
  c.globalAlpha=1;pixelPalette(c,palette);frames.set(key,canvas);return canvas;
}

export function drawKeelbreaker(ctx:CanvasRenderingContext2D,f:Fighter,camX:number) {
  if(f.def.id!=='isana'||f.def.spriteId?.startsWith('enemy-')||f.state!=='sweep'||f.hidden)return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(f.x-camX),Math.round(f.z-f.y));ctx.scale(f.facing*2,2);
  ctx.drawImage(frame(f.t),-10,-76);ctx.restore();
}
