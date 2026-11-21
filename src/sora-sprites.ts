import { removeDetachedSpecks } from './sprite-pixels';
import type { ExternalSprite, FrameBox, ResolvedClip } from './sprites';

// Imported onto the same native grid as Kaito, before the renderer scales the scene.
export const SORA_PALETTE = ['161622','2b2d40','4a5060','173e47','2e6470','539391','54232e','9e3740','c25949','785033','b8874e','e0af67','ca8b5c','edbf8b','a3cec1','f0e2b1'];
const palette = SORA_PALETTE.map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
export const SORA_ANIMATIONS: Record<string,{frames:number[];clip:ResolvedClip}> = {};
const seq=(state:string,frames:number[],tpf=6,loop=false)=>SORA_ANIMATIONS[state]={frames,clip:{kind:loop?'loop':'seq',tpf}};
const attack=(state:string,frames:number[],hit=2)=>SORA_ANIMATIONS[state]={frames,clip:{kind:'phased',tpf:4,phased:{pre:Array.from({length:hit},(_,i)=>i),hit,post:Array.from({length:frames.length-hit-1},(_,i)=>hit+1+i)}}};
seq('idle',[0,1,0,1],12,true);seq('walk',[2,3,4,5],7,true);seq('run',[2,3,4,5],4,true);
attack('punch1',[6,7,8,9,11]);attack('punch2',[6,7,10,11,12]);attack('special',[12,13,14,15,16,17],3);
attack('uppercut',[6,7,10,11,12]);attack('multihit',[6,7,8,9,11]);
for(const state of ['finisher','runatk','jumpatk','swing','throwatk','counterstrike','dashatk','blink','charge','slam','sweep']) SORA_ANIMATIONS[state]=SORA_ANIMATIONS.punch2;
seq('whirl',[8,10,9,11],4,true);seq('defend',[12]);seq('counter',[12]);seq('hurt',[20],14);seq('guardbreak',[20]);seq('dizzy',[20,12],10,true);
seq('jumpsquat',[18]);seq('land',[18]);seq('skid',[18]);seq('dive',[19]);
SORA_ANIMATIONS.jump={frames:[18,19],clip:{kind:'jump',tpf:4,jump:{crouch:0,rising:1,apex:1,falling:1,land:0}}};
SORA_ANIMATIONS.leap=SORA_ANIMATIONS.jump;
seq('catching',[12]);attack('catchpunch',[7,9,11],1);attack('throwing',[13,10,11],1);seq('caught',[20]);
seq('fall',[20]);seq('fall_ko',[20,22,21],8);seq('lying',[21]);seq('lying_pre',[21]);seq('lying_dead',[21]);seq('getup',[21,22,18,0],4);seq('pickup',[0,18,18,18,18,0],2);seq('victory',[23],999);
const image=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
export async function loadSoraSprites():Promise<Map<string,ExternalSprite>> {
 const sheet = await image('/sprites/sora/atlas-pixel-v2.png');
 const cellW=sheet.width/6,cellH=sheet.height/4;
 const raw=document.createElement('canvas');raw.width=cellW;raw.height=cellH;
 const rc=raw.getContext('2d')!;
 const keyed=(r:number,g:number,b:number)=>r>120 && b>80 && g<r*.6 && g<b*.7;
 const bounds=(data:Uint8ClampedArray,w:number,h:number):FrameBox=>{
  let x=w,y=h,r=-1,b=-1;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(data[(j*w+i)*4+3]>=128 && !keyed(data[(j*w+i)*4],data[(j*w+i)*4+1],data[(j*w+i)*4+2])){x=Math.min(x,i);y=Math.min(y,j);r=Math.max(r,i);b=Math.max(b,j);}
  if(r<0)throw new Error('Empty Sora animation cell');
  return {x,y,w:r-x+1,h:b-y+1};
 };
 const source:FrameBox[]=[];
 for(let i=0;i<24;i++){rc.clearRect(0,0,cellW,cellH);rc.drawImage(sheet,(i%6)*cellW,Math.floor(i/6)*cellH,cellW,cellH,0,0,cellW,cellH);source.push(bounds(rc.getImageData(0,0,cellW,cellH).data,cellW,cellH));}
 // One scale for the entire sheet preserves crouches, attack reach and airborne poses.
 const scale=56/source[0].h;
 const anchorX=source[0].x+source[0].w/2;
 const frames:HTMLImageElement[]=[],boxes:FrameBox[]=[];
 for(let i=0;i<24;i++){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  const foot=source[i].y+source[i].h;
  // The redraw contains its connected motion shapes within each cell.
  // Use one native scale for every pose; effects never change body registration.
  ctx.drawImage(sheet,(i%6)*cellW,Math.floor(i/6)*cellH,cellW,cellH,Math.round(40-anchorX*scale),Math.round(80-foot*scale),Math.round(cellW*scale),Math.round(cellH*scale));
  const px=ctx.getImageData(0,0,96,96);
  for(let j=0;j<px.data.length;j+=4){
   if(px.data[j+3]<128 || keyed(px.data[j],px.data[j+1],px.data[j+2])){px.data[j+3]=0;continue;}
   let best=palette[0],distance=Infinity;
   for(const c of palette){const d=(c[0]-px.data[j])**2+(c[1]-px.data[j+1])**2+(c[2]-px.data[j+2])**2;if(d<distance){distance=d;best=c;}}
   px.data.set([...best,255],j);
  }
  // Cell 10's punch impact has a lone detached pixel below the body.
  // Other cells intentionally contain detached energy shapes.
  if(i===10)removeDetachedSpecks(px.data,96,96,1);
  ctx.putImageData(px,0,0);boxes.push(bounds(px.data,96,96));frames.push(await image(canvas.toDataURL()));
 }
 const out=new Map<string,ExternalSprite>();
 for(const [state,a] of Object.entries(SORA_ANIMATIONS)){
  const b=a.frames.map(i=>boxes[i]),x=Math.min(...b.map(v=>v.x)),y=Math.min(...b.map(v=>v.y));
  out.set(`sora/${state}`,{frames:a.frames.map(i=>frames[i]),boxes:b,origins:b.map(()=>({x:40,y:80})),bbox:{x,y,w:Math.max(...b.map(v=>v.x+v.w))-x,h:Math.max(...b.map(v=>v.y+v.h))-y},clip:a.clip,weaponBaked:false,ready:true});
 }
 return out;
}
