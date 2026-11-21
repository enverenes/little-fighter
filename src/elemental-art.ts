// Small, pixel-snapped silhouettes: no canvas filters or full-screen blur passes.
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function poly(c:CanvasRenderingContext2D,points:number[][],color:string){
 c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();
}
export function fireEnvelope(age:number,life:number){return clamp((age+2)/6)*clamp((life-age)/24);}
export function iceEnvelope(age:number,delay:number){
 const t=age-delay;
 return {active:t>=0&&t<24,rise:t<0?0:0.35+0.65*clamp(t/3),breakup:clamp((t-13)/11)};
}
/** Asymmetric rising tongues with a dark rim, hot core and detached embers. */
export function drawFlames(c:CanvasRenderingContext2D,x:number,y:number,width:number,height:number,tick:number,seed=0,opacity=1){
 c.save();const alpha=c.globalAlpha;c.translate(Math.round(x),Math.round(y));c.globalAlpha*=clamp(opacity);
 const phase=Math.floor(tick/3);
 for(let i=0;i<5;i++){
  const p=phase+i*7+seed,w=width/6,bx=(i-2)*width/5;
  const h=height*(.58+.24*Math.sin(p*1.7)+.18*Math.cos(p*.73));
  const lean=Math.sin(p*.91)*w*.9;
  poly(c,[[bx-w,0],[bx-w*1.3,-h*.3],[bx-w*.6,-h*.65],[bx+lean,-h],[bx+lean+w*.4,-h*.61],[bx+w,-h*.38],[bx+w*.9,0]],'#a82d26');
  poly(c,[[bx-w*.7,0],[bx-w,-h*.3],[bx-w*.3,-h*.57],[bx+lean,-h*.89],[bx+w*.3,-h*.48],[bx+w*.7,-h*.24],[bx+w*.6,0]],'#f46b25');
  poly(c,[[bx-w*.5,0],[bx-w*.55,-h*.24],[bx+lean*.5,-h*.61],[bx+w*.3,-h*.28],[bx+w*.4,0]],'#ffbf4f');
  poly(c,[[bx-w*.2,0],[bx,-h*.3],[bx+w*.25,-h*.1],[bx+w*.2,0]],'#fff1b0');
 }
 for(let i=0;i<3;i++){
  const a=((tick+i*11+seed)%31)/31;
  c.globalAlpha=alpha*clamp(opacity)*(1-a)*.8;
  c.fillStyle=i%2?'#ffb64b':'#ffe5a0';
  c.fillRect(Math.round((i-1)*width*.28+Math.sin(a*5+i)*3),Math.round(-height*.6-a*height*.8),2,a<.5?3:1);
 }
 c.restore();
}
function crystal(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean=0){
 const tip=x+lean;
 poly(c,[[x-w/2,y],[x-w*.6,y-h*.6],[tip,y-h],[x+w*.5,y-h*.74],[x+w/2,y]],'#438ba9');
 poly(c,[[x-w*.35,y],[x-w*.45,y-h*.6],[tip,y-h],[x+w*.1,y-h*.65],[x+w*.15,y]],'#85d7e6');
 poly(c,[[tip,y-h],[x+w*.5,y-h*.74],[x+w*.3,y-h*.12],[x+w*.1,y-h*.65]],'#d5f7fa');
 poly(c,[[tip,y-h],[tip+1,y-h+5],[x-w*.32,y-h*.59],[x-w*.4,y-h*.62]],'#f1ffff');
}
export function drawIceEruption(c:CanvasRenderingContext2D,x:number,y:number,age:number,delay:number){
 const t=age-delay,e=iceEnvelope(age,delay);if(!e.active)return;
 c.save();const alpha=c.globalAlpha;c.translate(Math.round(x),Math.round(y));
 c.globalAlpha*=1-e.breakup;
 const configs=[[-21,12,38,-7],[18,14,48,9],[-11,17,64,-6],[8,16,70,5],[0,20,83,-2]];
 for(const [dx,w,h,lean]of configs)crystal(c,dx,0,w,h*e.rise,lean);
 // Contact flash spreads flat along the ground, then rapidly clears.
 if(t<7){c.globalAlpha=alpha*(1-t/7)*.8;poly(c,[[-36-t*2,0],[-16,-5],[0,-10],[14,-5],[36+t*2,0],[15,3],[-14,3]],'#dbffff');}
 for(let i=0;i<8;i++){
  const a=Math.max(0,t-2),dir=i%2?-1:1;
  const sx=dir*(9+(i%4)*5+a*(.55+(i%3)*.25));
  const sy=-12-(i%4)*12-a*(2+(i%3)*.3)+a*a*.07;
  c.globalAlpha=alpha*(1-t/24)*.8;crystal(c,sx,sy,3+(i%3),7+i%4,dir*2);
 }
 if(e.breakup>0){
  c.globalAlpha=alpha*(1-e.breakup)*.85;
  for(let i=0;i<9;i++){const p=e.breakup;crystal(c,(i%3-1)*(9+p*20),-14-Math.floor(i/3)*21+p*p*25,5,10,(i%2?1:-1)*4);}
 }
 c.restore();
}
/** A transparent faceted casing keeps the fighter readable inside the ice. */
export function drawIceShell(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,tick:number){
 c.save();const alpha=c.globalAlpha;
 c.globalAlpha*=.42;poly(c,[[x+2,y+h],[x-3,y+h*.35],[x+w*.18,y+4],[x+w*.48,y-5],[x+w*.88,y+3],[x+w+3,y+h*.36],[x+w-1,y+h]],'#7bc9e2');
 poly(c,[[x+w*.48,y-5],[x+w*.6,y+h*.4],[x+w*.25,y+h],[x+2,y+h],[x+w*.18,y+4]],'#c6f4f5');
 c.globalAlpha=alpha*.8;c.strokeStyle='#dffbff';c.lineWidth=1;
 c.beginPath();c.moveTo(Math.round(x+2),Math.round(y+h));c.lineTo(Math.round(x-3),Math.round(y+h*.35));c.lineTo(Math.round(x+w*.18),Math.round(y+4));c.lineTo(Math.round(x+w*.48),Math.round(y-5));c.lineTo(Math.round(x+w*.88),Math.round(y+3));c.lineTo(Math.round(x+w+3),Math.round(y+h*.36));c.lineTo(Math.round(x+w-1),Math.round(y+h));c.stroke();
 c.globalAlpha=alpha*.55;c.beginPath();c.moveTo(Math.round(x+w*.48),Math.round(y-5));c.lineTo(Math.round(x+w*.6),Math.round(y+h*.4));c.lineTo(Math.round(x+w*.25),Math.round(y+h));c.moveTo(Math.round(x+w*.6),Math.round(y+h*.4));c.lineTo(Math.round(x+w+3),Math.round(y+h*.36));c.stroke();
 const glint=Math.floor(tick/5)%12;
 if(glint<3){c.globalAlpha=alpha*.9;c.fillStyle='#ffffff';c.fillRect(Math.round(x+w*.2)-2,Math.round(y+h*.25),5,1);c.fillRect(Math.round(x+w*.2),Math.round(y+h*.25)-2,1,5);}
 c.restore();
}
