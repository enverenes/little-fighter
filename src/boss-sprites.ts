import {BOSS_ANIMATIONS,SEVRIN_UTILITY_ANIMATIONS,type BossArtKind,type BossAnimation} from './boss-animation';
import {extractBossPoses} from './boss-atlas';
import {loadSpriteImage,spriteBounds} from './core-sprites';
import {isolateConnectedPose} from './sprite-pixels';
import {bossSourceOrigin} from './boss-registration';
import {loadBossGaits} from './boss-gait-sprites';
import type {ExternalSprite,FrameBox} from './sprites';
export const BOSS_ATLASES={
 warden:{columns:8,rows:[0,170,330,498,660,853,1028,1254],groundRefs:[0,8,20,27,35,43,50],height:70,reference:0},
 glasswitch:{columns:8,rows:[0,272,500,746,966,1222,1659],groundRefs:[0,8,20,27,39,42],height:62,reference:0},
 regent:{columns:8,rows:[0,187,354,518,681,845,1005,1174],groundRefs:[0,8,20,27,32,43,50],height:72,reference:0},
 sevrin:{columns:4,rows:[0,361,620,926,1254],groundRefs:[1,7,11,15],height:68,reference:11},
};
export async function loadBossSprites(kind:BossArtKind|'sevrin'):Promise<Map<string,ExternalSprite>>{
 const spec=BOSS_ATLASES[kind],sheet=await loadSpriteImage(`/sprites/bosses/${kind==='sevrin'?'sevrin-utility':kind}-v1.png`);
 const master=document.createElement('canvas');master.width=sheet.width;master.height=sheet.height;
 const mc=master.getContext('2d')!;mc.drawImage(sheet,0,0);
 const data=mc.getImageData(0,0,sheet.width,sheet.height).data;
 const poses=extractBossPoses(data,sheet.width,sheet.height,spec.columns,spec.rows,kind==='regent'?[35]:[]);
 const reference=poses[spec.reference];if(!reference)throw new Error(`Missing ${kind} registration pose`);
 const scale=spec.height/reference.box.h,frames:Array<HTMLImageElement|undefined>=[],boxes:Array<FrameBox|undefined>=[];
 for(let i=0;i<poses.length;i++){
  const pose=poses[i];if(!pose)continue;
  // Ignore stray isolated pixels; never silently substitute a tiny artifact for a body.
  if(pose.pixels.length<200)continue;
  const b=pose.box,cell=document.createElement('canvas');cell.width=b.w;cell.height=b.h;
  const cc=cell.getContext('2d')!,pixels=cc.createImageData(b.w,b.h);
  for(const p of pose.pixels){const n=((Math.floor(p/sheet.width)-b.y)*b.w+p%sheet.width-b.x)*4;pixels.data.set(data.subarray(p*4,p*4+3),n);pixels.data[n+3]=255;}
  cc.putImageData(pixels,0,0);
  const row=Math.floor(i/spec.columns),groundPose=poses[spec.groundRefs[row]];
  if(!groundPose)throw new Error(`Missing ${kind} baseline for row ${row}`);
  const ground=groundPose.box.y+groundPose.box.h;
  const origin=bossSourceOrigin(kind,i,sheet.width);
  const c=document.createElement('canvas');c.width=176;c.height=128;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  const x=Math.round(80+(b.x-origin)*scale),y=Math.round(108+(b.y-ground)*scale),w=Math.round(b.w*scale),h=Math.round(b.h*scale);
  if(x<0||y<0||x+w>c.width||y+h>c.height)throw new Error(`Clipped ${kind} pose ${i}: ${x},${y},${w},${h}`);
  ctx.drawImage(cell,x,y,w,h);
  const px=ctx.getImageData(0,0,c.width,c.height);isolateConnectedPose(px.data,c.width,c.height);ctx.putImageData(px,0,0);
  boxes[i]=spriteBounds(px.data,c.width,c.height);frames[i]=await loadSpriteImage(c.toDataURL());
 }
 const animations:Record<string,BossAnimation>=kind==='sevrin'?SEVRIN_UTILITY_ANIMATIONS:BOSS_ANIMATIONS[kind],registry=new Map<string,ExternalSprite>();
 for(const [state,a]of Object.entries(animations)){
  for(const index of a.indices)if(!frames[index]||!boxes[index])throw new Error(`Missing ${kind}/${state} pose ${index}`);
  const b=a.indices.map(i=>boxes[i]!),x=Math.min(...b.map(v=>v.x)),y=Math.min(...b.map(v=>v.y));
  registry.set(`enemy-${kind}/${state}`,{frames:a.indices.map(i=>frames[i]!),boxes:b,origins:b.map(()=>({x:80,y:108})),bbox:{x,y,w:Math.max(...b.map(v=>v.x+v.w))-x,h:Math.max(...b.map(v=>v.y+v.h))-y},clip:a.clip,weaponBaked:false,ready:true,pixelScale:1,authoredMotion:true,bakedSmear:true});
 }
 if(kind!=='sevrin')for(const [key,sprite]of await loadBossGaits(kind))registry.set(key,sprite);
 return registry;
}
