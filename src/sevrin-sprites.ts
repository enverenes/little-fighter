import { extractEnemyRow, extractSeparatedRow } from './enemy-atlas';
import type { ExternalSprite, FrameBox, ResolvedClip } from './sprites';
import { loadBossSprites } from './boss-sprites';
import { isolateConnectedPose, removeDetachedSpecks } from './sprite-pixels';
import { loadBossGaits } from './boss-gait-sprites';

interface Animation { indices: number[]; clip: ResolvedClip }
const loop = (indices:number[],tpf:number):Animation=>({indices,clip:{kind:'loop',tpf}});
const seq = (indices:number[],tpf=4):Animation=>({indices,clip:{kind:'seq',tpf}});
const range=(first:number)=>Array.from({length:8},(_,i)=>first+i);
const strike=(first:number):Animation=>({indices:range(first),clip:{kind:'seq',tpf:3,skill:{pre:[0,1,2],active:[3,4],post:[5,6,7],activeTpf:2}}});
/** 96 new authored frames, plus the four original crouch/fall poses. */
export const SEVRIN_ANIMATIONS:Record<string,Animation>={
 idle:loop([24,25,26,27],9),walk:loop(range(32),3.5),run:loop(range(40),2),
 defend:seq([28,29],3),hurt:seq([30,31],6),caught:seq([30]),guardbreak:seq([31]),dizzy:loop([30,31],12),
 punch1:strike(88),punch2:strike(96),finisher:strike(104),runatk:strike(88),jumpatk:strike(96),
 'enemy-skill-a':strike(56),'enemy-skill-b':strike(64),'enemy-skill-c':strike(72),
 'enemy-ultimate':strike(80),
 jumpsquat:seq([12,112],3),land:seq([52,55],3),
 jump:{indices:[48,49,50,51],clip:{kind:'jump',tpf:1,jump:{crouch:0,rising:0,apex:2,falling:3,land:3}}},
 roll:{indices:[112,113,114],clip:{kind:'seq',tpf:4,tpfs:[4,10,6]}},flip:seq([113,114,55],6),
 fall:seq([13,13,14],8),fall_ko:seq([13,13,14],8),lying:seq([14]),lying_pre:seq([14]),lying_dead:seq([14]),getup:seq([14,53,54,55],4),
 pickup:seq([55,112,112,54,55],2),catching:seq([115,116],4),catchpunch:{indices:[116,117,116],clip:{kind:'phased',tpf:3,phased:{pre:[0],hit:1,post:[2]}}},
 throwing:{indices:[115,117,118,55],clip:{kind:'phased',tpf:3,phased:{pre:[0,1],hit:2,post:[3]}}},
 victory:seq([119,55],30),drink:loop([24,25],18),skid:seq([52,55],4),
};
for(const state of ['swing','throwatk','special','uppercut','dashatk','counterstrike','multihit','slam','sweep','charge','whirl','rush','cast','pressure','blink','flurry_right','flurry_finish'])SEVRIN_ANIMATIONS[state]??=SEVRIN_ANIMATIONS.punch1;
for(const state of ['leap','dive'])SEVRIN_ANIMATIONS[state]=SEVRIN_ANIMATIONS.jump;
/** Cadence never multiplies by changing velocity; every intermediate gait pose is visited. */
export function sevrinGaitFrame(state:'walk'|'run',tick:number){const a=SEVRIN_ANIMATIONS[state];return Math.floor(Math.max(0,tick)/a.clip.tpf)%8;}
export function sevrinJumpFrame(vy:number){return vy>6?0:vy>2?1:vy>-4?2:3;}
export function sevrinSkillState(command:string){return command==='D>A'?'enemy-skill-a':command==='D^A'?'enemy-skill-b':'enemy-skill-c';}
/** Measured crop contamination, after preserving each extended hand with wider seams. */
export function cleanSevrinFrame(index:number,data:Uint8ClampedArray,width:number,height:number):void{
 if(index===76)isolateConnectedPose(data,width,height);
 if(index>=82&&index<=84)removeDetachedSpecks(data,width,height,5);
}
const load=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error(`Sevrin sprite missing: ${src}`));img.src=src;});
function bounds(ctx:CanvasRenderingContext2D):FrameBox{
 const {width:w,height:h}=ctx.canvas,p=ctx.getImageData(0,0,w,h);let x=w,y=h,r=-1,b=-1;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const n=(j*w+i)*4+3;if(p.data[n]<160){p.data[n]=0;continue;}p.data[n]=255;x=Math.min(x,i);y=Math.min(y,j);r=Math.max(r,i);b=Math.max(b,j);}
 ctx.putImageData(p,0,0);if(r<x)throw new Error('Empty Sevrin animation frame');return{x,y,w:r-x+1,h:b-y+1};
}
export async function loadSevrinSprites():Promise<{registry:Map<string,ExternalSprite>;portrait:string}>{
 const cells:HTMLCanvasElement[]=[],boxes:FrameBox[]=[],origins:number[]=[],grounds:number[]=[],scales:number[]=[];
 const sheets=[
  {url:'combat.png',rows:[0,264,522,784,1021,1237,1536],columns:4,grounds:[260,520,780,1018,1234,1530]},
  {url:'locomotion-v2.png',rows:[0,276,532,758,1024],columns:8,grounds:[260,520,760,1000]},
  {url:'skills-v2.png',rows:[0,388,768,1142,1536],columns:8,grounds:[343,697,1097,1456]},
  {url:'combat-v2.png',rows:[0,276,512,772,1024],columns:8,grounds:[250,502,761,1004]},
 ];
 for(const sheet of sheets){
  const img=await load('/sprites/sevrin/'+sheet.url);let scale=1;
  for(let r=0;r<sheet.rows.length-1;r++){
   const c=document.createElement('canvas');c.width=img.width;c.height=sheet.rows[r+1]-sheet.rows[r];const ctx=c.getContext('2d')!;
   ctx.drawImage(img,0,sheet.rows[r],c.width,c.height,0,0,c.width,c.height);
   const pixels=ctx.getImageData(0,0,c.width,c.height).data;
   // The extended bare hand in combat row two crosses a nominal cell edge.
   // Whole connected bodies preserve it; tightly touching skill coats need wider seams.
   const split=sheet.url==='combat-v2.png'?extractEnemyRow(pixels,c.width,c.height,8):sheet.columns===8?extractSeparatedRow(pixels,c.width,c.height,8,sheet.url==='skills-v2.png'?.45:.22):extractEnemyRow(pixels,c.width,c.height);
   for(let col=0;col<sheet.columns;col++){
    const cell=document.createElement('canvas');cell.width=c.width;cell.height=c.height;const cc=cell.getContext('2d')!;
    const data=cc.createImageData(c.width,c.height);data.data.set(split[col]);cc.putImageData(data,0,0);
    const b=bounds(cc);if(r===0&&col===0)scale=68/b.h;
    cells.push(cell);boxes.push(b);origins.push((col+.5)*img.width/sheet.columns);
    // Fixed row baseline preserves stride bounce and air poses. Never pin each bounding-box bottom.
    grounds.push(sheet.columns===4?b.y+b.h:sheet.grounds[r]-sheet.rows[r]);scales.push(scale);
   }
  }
 }
 const frames:HTMLImageElement[]=[],frameBoxes:FrameBox[]=[];
 for(let i=0;i<cells.length;i++){
  const c=document.createElement('canvas');c.width=112;c.height=96;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  const s=scales[i];
  ctx.drawImage(cells[i],Math.round(48-origins[i]*s),Math.round(80-grounds[i]*s),Math.round(cells[i].width*s),Math.round(cells[i].height*s));
  // These three Zero Hour body keys had isolated 1–5 px resampling flecks.
  if(i===76||(i>=82&&i<=84)){const px=ctx.getImageData(0,0,c.width,c.height);cleanSevrinFrame(i,px.data,c.width,c.height);ctx.putImageData(px,0,0);}
  frameBoxes.push(bounds(ctx));frames.push(await load(c.toDataURL()));
 }
 const registry=new Map<string,ExternalSprite>();
 for(const [state,a] of Object.entries(SEVRIN_ANIMATIONS)){
  const b=a.indices.map(i=>frameBoxes[i]),x=Math.min(...b.map(v=>v.x)),y=Math.min(...b.map(v=>v.y));
  registry.set(`enemy-sevrin/${state}`,{frames:a.indices.map(i=>frames[i]),boxes:b,origins:b.map(()=>({x:48,y:80})),bbox:{x,y,w:Math.max(...b.map(v=>v.x+v.w))-x,h:Math.max(...b.map(v=>v.y+v.h))-y},clip:a.clip,weaponBaked:false,ready:true,pixelScale:1,authoredMotion:true,bakedSmear:true});
 }
 const portrait=document.createElement('canvas');portrait.width=portrait.height=80;const pc=portrait.getContext('2d')!;pc.imageSmoothingEnabled=false;
 pc.fillStyle='#243843';pc.fillRect(0,0,80,80);pc.drawImage(cells[0],origins[0]-54,boxes[0].y,108,108,0,0,80,80);
 for(const [key,sprite]of await loadBossSprites('sevrin'))registry.set(key,sprite);
 for(const [key,sprite]of await loadBossGaits('sevrin'))registry.set(key,sprite);
 return{registry,portrait:portrait.toDataURL()};
}
