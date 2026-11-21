import {loadPixelAtlas} from './pixel-atlas';

export const SEVRIN_EFFECTS=['fault_needle','vice_meridian','backpressure','zero_hour'] as const;
export type SevrinEffect=typeof SEVRIN_EFFECTS[number];
// Source pixels are resolved once to a hard-edged native grid; no filtered scaling at draw time.
const PALETTE=['171c24','293840','4a3524','714b28','9b642e','bf8036','e5a546','ffc462','ffdf99','fff1cb','fffbe9','506b6c'].map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)));
interface EffectFrame {image:HTMLCanvasElement;origin:{x:number;y:number}}
const frames:EffectFrame[]=[];
let loading:Promise<void>|undefined;
export const sevrinEffectsReady=()=>frames.length===32;
export function loadSevrinEffects():Promise<void>{
 return loading??=loadPixelAtlas('/fx/sevrin/pressure').then(atlas=>{
  const resolved:EffectFrame[]=[];
  for(let i=0;i<atlas.frames.length;i++){
   const source=atlas.frames[i],canvas=document.createElement('canvas');canvas.width=96;canvas.height=128;
   const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false;c.drawImage(source,0,0,96,128);
   const p=c.getImageData(0,0,96,128);
   for(let n=0;n<p.data.length;n+=4){
    if(p.data[n+3]<160){p.data[n+3]=0;continue;}
    let best=PALETTE[0],distance=Infinity;
    for(const color of PALETTE){const d=(p.data[n]-color[0])**2+(p.data[n+1]-color[1])**2+(p.data[n+2]-color[2])**2;if(d<distance){distance=d;best=color;}}
    p.data.set([...best,255],n);
   }
   c.putImageData(p,0,0);resolved.push({image:canvas,origin:{x:atlas.origins[i].x/2,y:atlas.origins[i].y/2}});
  }
  frames.push(...resolved);window.dispatchEvent(new Event('sevrin-effects-ready'));
 }).catch(error=>{loading=undefined;throw error;});
}
/** Sequences have a formation, a sustained pressure phase and an eight-frame dissipating finish. */
export function pressureEffectFrame(kind:Exclude<SevrinEffect,'zero_hour'>,age:number,delay:number,triggerAge?:number):number{
 if(kind==='backpressure')return triggerAge===undefined?age<delay?Math.min(1,Math.floor(age/Math.max(1,delay/2))):2+Math.floor(age/8)%2:4+Math.min(3,Math.floor((age-triggerAge)/2));
 if(age<delay)return Math.min(1,Math.floor(age/Math.max(1,delay/2)));
 const active=kind==='vice_meridian'?24:12,a=age-delay;
 return a<active?2+Math.min(3,Math.floor(a/Math.max(1,active/4))):6+Math.min(1,Math.floor((a-active)/5));
}
export function zeroHourEffectFrame(age:number):number{
 return age<72?Math.min(1,Math.floor(age/36)):age<=120?2+Math.floor((age-72)/4)%4:6+Math.min(1,Math.floor((age-121)/7));
}
/** Fixed source anchor, integer screen placement, independently scaled diamond ground axes. */
export function drawSevrinEffect(c:CanvasRenderingContext2D,kind:SevrinEffect,frame:number,x:number,y:number,sx=1,sy=sx):boolean{
 const i=SEVRIN_EFFECTS.indexOf(kind)*8+Math.max(0,Math.min(7,Math.floor(frame))),f=frames[i];if(!f)return false;
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(sx,sy);
 c.drawImage(f.image,-f.origin.x,-f.origin.y);c.restore();return true;
}
