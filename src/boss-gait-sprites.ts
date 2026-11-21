import {extractBossPoses,type BossPose} from './boss-atlas';
import {loadSpriteImage,spriteBounds} from './core-sprites';
import {isolateConnectedPose} from './sprite-pixels';
import {BOSS_GAIT_DISTANCE,type BossGaitKind} from './boss-gait-cycle';
import type {ExternalSprite,FrameBox} from './sprites';
const HEIGHTS:Record<BossGaitKind,number>={warden:70,glasswitch:62,regent:72,sevrin:68};
/** Right-facing head edge, excluding trailing cloth, feet and swinging arms. */
export function gaitHeadX(pose:BossPose,width:number):number{
 const edge=new Map<number,number>(),limit=pose.box.y+pose.box.h*.2;
 for(const p of pose.pixels){const y=Math.floor(p/width),x=p%width;if(y>=limit)continue;edge.set(y,Math.max(edge.get(y)??-1,x));}
 const values=[...edge.values()].sort((a,b)=>a-b);
 return values[Math.floor(values.length/2)];
}
/** Walks stay planted; running keeps authored flight height above a row baseline. */
export async function loadBossGaits(kind:BossGaitKind):Promise<Map<string,ExternalSprite>>{
 const out=new Map<string,ExternalSprite>();
 for(const state of ['walk','run'] as const){
  const sheet=await loadSpriteImage(`/sprites/bosses/${kind}-${state==='walk'?'walk-v3':'gait-v2'}.png`),master=document.createElement('canvas');master.width=sheet.width;master.height=sheet.height;
  const mc=master.getContext('2d')!;mc.drawImage(sheet,0,0);const data=mc.getImageData(0,0,sheet.width,sheet.height).data;
  const rows=state==='walk'?2:4,cuts=Array.from({length:rows+1},(_,i)=>i*sheet.height/rows),poses=extractBossPoses(data,sheet.width,sheet.height,4,cuts);
  if(poses.filter(Boolean).length!==rows*4||poses.some(p=>p!.pixels.length<200))throw new Error(`Incomplete ${kind} ${state} sheet`);
  const heights=poses.slice(0,8).map(p=>p!.box.h).sort((a,b)=>a-b),scale=HEIGHTS[kind]/((heights[3]+heights[4])/2);
  const grounds=Array.from({length:rows},(_,row)=>Math.max(...poses.slice(row*4,row*4+4).map(p=>p!.box.y+p!.box.h)));
  const frames:HTMLImageElement[]=[],boxes:FrameBox[]=[];
  const start=state==='walk'?0:8;
  for(let i=start;i<start+8;i++){
   const pose=poses[i]!,b=pose.box,cell=document.createElement('canvas');cell.width=b.w;cell.height=b.h;
   const cc=cell.getContext('2d')!,pixels=cc.createImageData(b.w,b.h);
   for(const p of pose.pixels){const n=((Math.floor(p/sheet.width)-b.y)*b.w+p%sheet.width-b.x)*4;pixels.data.set(data.subarray(p*4,p*4+3),n);pixels.data[n+3]=255;}
   cc.putImageData(pixels,0,0);
   const c=document.createElement('canvas');c.width=176;c.height=128;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
   // Register the head edge, not the silhouette center: cloth and feet must not drag the torso.
   // Running leans forward; preserve the head's eight-pixel lead over the walk origin.
   const origin=gaitHeadX(pose,sheet.width)-(state==='run'?8/scale:0);
   const ground=state==='walk'?b.y+b.h:grounds[Math.floor(i/4)];
   const x=Math.round(80+(b.x-origin)*scale),y=Math.round(108+(b.y-ground)*scale),w=Math.round(b.w*scale),h=Math.round(b.h*scale);
   if(x<1||y<1||x+w>=c.width||y+h>=c.height)throw new Error(`Clipped ${kind} gait ${i}`);
   ctx.drawImage(cell,x,y,w,h);const px=ctx.getImageData(0,0,c.width,c.height);isolateConnectedPose(px.data,c.width,c.height);ctx.putImageData(px,0,0);
   frames.push(await loadSpriteImage(c.toDataURL()));boxes.push(spriteBounds(px.data,c.width,c.height));
  }
  const x=Math.min(...boxes.map(v=>v.x)),y=Math.min(...boxes.map(v=>v.y));
  out.set(`enemy-${kind}/${state}`,{frames,boxes,origins:boxes.map(()=>({x:80,y:108})),bbox:{x,y,w:Math.max(...boxes.map(v=>v.x+v.w))-x,h:Math.max(...boxes.map(v=>v.y+v.h))-y},clip:{kind:'loop',tpf:BOSS_GAIT_DISTANCE[kind][state]/(state==='walk'?18:40)},weaponBaked:false,ready:true,pixelScale:1,authoredMotion:true,bakedSmear:true,distanceGait:true});
 }
 return out;
}
