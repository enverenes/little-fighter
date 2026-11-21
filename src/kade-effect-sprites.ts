import {pixelPalette} from './pixel-palette';
import type {Fighter} from './fighter';
const palette=['#50331c','#99601c','#d69429','#ffc74a','#ffe897','#fff5d4'];
const wings:HTMLCanvasElement[]=[],auras:HTMLCanvasElement[]=[];
let loading:Promise<void>|undefined;
const image=(url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=url;});
export function loadKadeEffects(){
 if(typeof Image==='undefined')return Promise.resolve();
 return loading??=Promise.all([image('/effects/kade/wings.png'),image('/effects/kade/power-aura.png')]).then(([wing,aura])=>{
  const cuts=[[0,362,724,1086,1448],[0,345,726,1120,1448],[0,345,725,1105,1448]],rows=[0,362,727,1086],anchorX=[180,541,909,1266];
  for(let i=0;i<12;i++){
   const r=Math.floor(i/4),col=i%4,sx=cuts[r][col],sy=rows[r],sw=cuts[r][col+1]-sx,sh=rows[r+1]-sy;
   const c=document.createElement('canvas');c.width=128;c.height=112;const cx=c.getContext('2d')!;cx.imageSmoothingEnabled=false;
   const anchorY=r===0?263:r===1?(col===0?581:563):(col<2?904:886),scale=.24;
   cx.drawImage(wing,sx,sy,sw,sh,Math.round(64+(sx-anchorX[col])*scale),Math.round(70+(sy-anchorY)*scale),Math.round(sw*scale),Math.round(sh*scale));
   pixelPalette(cx,palette);wings.push(c);
  }
  for(let i=0;i<8;i++){
   const c=document.createElement('canvas');c.width=56;c.height=72;const cx=c.getContext('2d')!;cx.imageSmoothingEnabled=false;
   cx.drawImage(aura,(i%4)*aura.width/4,Math.floor(i/4)*aura.height/2,aura.width/4,aura.height/2,0,0,56,72);pixelPalette(cx,palette);auras.push(c);
  }
 }).catch(error=>{console.error('Could not load Kade wing/aura sprites',error);});
}
export function wingFrame(age:number){
 if(age<0||age>=66)return -1;
 if(age<10)return 0;if(age<20)return 1;if(age<30)return 2;if(age<38)return 3;if(age<42)return 4;
 return Math.min(11,5+Math.floor((age-42)/3));
}
export function drawKadeWings(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,ground:boolean){
 if(!ground)return;const i=wingFrame(f.ultimateAge),sprite=wings[i];if(!sprite)return;
 const age=f.ultimateAge,fade=age<8?(age+1)/8:age>59?(66-age)/7:1;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=fade;
 // Fixed shoulder attachment: wing growth comes from the drawings, not scaling a static image.
 ctx.translate(Math.round(f.x-camX),Math.round(f.z-f.y-43));ctx.scale(f.facing*2,2);
 ctx.drawImage(sprite,-64,-70);ctx.restore();
}
export function powerAuraPose(f:Fighter,tick:number){
 if(f.def.id!=='kade'||!f.powered||!f.alive||f.hidden)return null;
 const low=['lying','fall','roll'].includes(f.state);
 return {frame:Math.floor(tick/4)%8,x:f.x,y:f.z-f.y,width:low?104:90,height:low?44:94};
}
export function drawKadePowerAura(ctx:CanvasRenderingContext2D,f:Fighter,camX:number,tick:number,front=false){
 const pose=powerAuraPose(f,tick);if(!pose||front)return;
 const sprite=auras[pose.frame];if(!sprite)return;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=.95;
 ctx.translate(Math.round(pose.x-camX),Math.round(pose.y));ctx.scale(f.facing,1);
 ctx.drawImage(sprite,-pose.width/2,-pose.height+7,pose.width,pose.height);ctx.restore();
}
