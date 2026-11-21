import {pixelPalette} from './pixel-palette';
import {LEVIATHAN_CRASH} from './ultimates';
const frames=new Map<number,HTMLCanvasElement>();
const palette=['#243849','#315978','#4389a2','#87cbd6','#e5ffff'];
function crest(c:CanvasRenderingContext2D,x:number,y:number,height:number,tail:number,age:number) {
 c.save();c.translate(x,y);
 // One breaking barrel, with an overhanging lip and hollow pocket beneath it.
 c.fillStyle=palette[1];c.beginPath();c.moveTo(-18,0);
 c.bezierCurveTo(-12,-height*.18,-15,-height*.73,4,-height*.92);
 c.bezierCurveTo(28,-height*1.17,49,-height*.75,27,-height*.55);
 c.bezierCurveTo(41,-height*.82,21,-height*.95,12,-height*.73);
 c.bezierCurveTo(3,-height*.46,tail*.5,-8,tail,0);c.closePath();c.fill();
 c.fillStyle=palette[2];c.beginPath();c.moveTo(-13,0);
 c.bezierCurveTo(-3,-height*.26,-8,-height*.63,8,-height*.80);
 c.bezierCurveTo(20,-height*.99,42,-height*.8,28,-height*.58);
 c.bezierCurveTo(26,-height*.85,11,-height*.83,9,-height*.61);
 c.bezierCurveTo(13,-height*.33,tail*.65,-3,tail,0);c.closePath();c.fill();
 c.strokeStyle=palette[4];c.lineWidth=3;c.beginPath();c.moveTo(-18,0);
 c.bezierCurveTo(-11,-height*.26,-16,-height*.71,4,-height*.92);
 c.bezierCurveTo(28,-height*1.17,49,-height*.75,27,-height*.55);c.stroke();
 c.strokeStyle=palette[3];c.lineWidth=2;
 for(let i=0;i<3;i++){c.beginPath();c.moveTo(2+i*4,-12-i*9);c.quadraticCurveTo(20+i*5,-15-i*10,tail*(.45+i*.13),-3-i*2);c.stroke();}
 // Foam separates from the moving lip instead of repeating a regular wave graph.
 for(let i=0;i<12;i++){
  const a=(age+i*3)%20,px=8+i*2-a*.8,py=-height*.85-a*1.3+a*a*.05;
  c.fillStyle=i%3?palette[3]:palette[4];c.fillRect(Math.round(px),Math.round(py),2,2);
 }
 c.restore();
}
export function drawTidalSurge(ctx:CanvasRenderingContext2D,t:number) {
 if(t<30||t>87)return;
 const key=Math.floor(t/2)*2;let canvas=frames.get(key);
 if(!canvas){
  canvas=document.createElement('canvas');canvas.width=240;canvas.height=112;const c=canvas.getContext('2d')!;
  if(key<LEVIATHAN_CRASH){
   const progress=(key-30)/(LEVIATHAN_CRASH-30),head=210-progress*155;
   crest(c,head,104,30+progress*27,110,key);
  }else{
   const age=key-LEVIATHAN_CRASH,collapse=Math.max(0,1-age/25),spread=1-Math.exp(-(age+1)/2);
   for(const [i,x] of [32,112,181].entries())crest(c,x-age*.3,104,(i===1?71:48+i*5)*collapse*spread,86,age+i*7);
   for(let i=0;i<35;i++){
    const x=10+i*6+Math.sin(i*2.4)*age,y=102-age*(1.5+i%4*.5)+age*age*.07;
    if(y<105){c.fillStyle=palette[3+i%2];c.fillRect(Math.round(x),Math.round(y),2,2);}
   }
  }
  pixelPalette(c,palette);frames.set(key,canvas);
 }
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,-8,-208,480,224);ctx.restore();
}
