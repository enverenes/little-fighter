import {extractBossPoses,type BossPose} from './boss-atlas';
import {loadSpriteImage,spriteBounds} from './core-sprites';
import {gaitHeadX} from './boss-gait-sprites';
import {heavyPalm,carryPalm} from './item-gait-sprites';
import {removeDetachedSpecks} from './sprite-pixels';
import {lockIdlePalette,type IdleAppearance} from './sprite-appearance';
import type {ExternalSprite,FrameBox,ResolvedClip} from './sprites';
import type {Grip} from './item-grips';

export interface MotionMaster {
  image:HTMLImageElement;data:Uint8ClampedArray;poses:Array<BossPose|undefined>;columns:number;rowByPose:number[];
}
export async function loadMotionMaster(url:string,columns:number,rows:number,counts?:number[],rowCuts?:number[]):Promise<MotionMaster>{
  const image=await loadSpriteImage(url),c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const ctx=c.getContext('2d')!;ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,c.width,c.height).data;
  const width=c.width,height=c.height;
  const cuts=rowCuts??Array.from({length:rows+1},(_,i)=>Math.round(i*height/rows)),poses:Array<BossPose|undefined>=[],rowByPose:number[]=[];
  c.width=c.height=0;
  for(let row=0;row<rows;row++){
    const top=cuts[row],height=cuts[row+1]-top;
    // Explicit gutters also separate the few masters whose toes touch the next
    // row's raised palms. Connected extraction then preserves complete hands.
    const rowData=data.slice(top*width*4,(top+height)*width*4),count=counts?.[row]??columns;
    for(const pose of extractBossPoses(rowData,width,height,count,[0,height])){
      poses.push(pose&&{box:{...pose.box,y:pose.box.y+top},pixels:pose.pixels.map(p=>p+top*width)});rowByPose.push(row);
    }
  }
  return {image,data,poses,columns,rowByPose};
}
interface MotionClipOptions {
  indices:number[];registration:number;appearance:IdleAppearance;kind:'walk'|'run'|'carry'|'heavy';
  clip:ResolvedClip;bodyHeight?:number;palms?:Array<[number,number]>;held?:boolean;
}
/** Scale from a standing body once; raised arms, cloth and extended feet never decide body size. */
export async function registeredMotion(source:MotionMaster,o:MotionClipOptions):Promise<ExternalSprite>{
  const registration=source.poses[o.registration];if(!registration)throw new Error('Missing idle registration');
  const scale=o.appearance.height/(o.bodyHeight??registration.box.h),frames:HTMLImageElement[]=[],boxes:FrameBox[]=[],grips:Grip[]=[],cache=new Map<number,number[]>();
  const selected=o.indices.map(i=>source.poses[i]);
  if(selected.some(p=>!p||p.pixels.length<200))throw new Error('Incomplete idle-locked movement clip');
  for(let n=0;n<o.indices.length;n++){
    const index=o.indices[n],pose=selected[n]!,b=pose.box,palm=o.palms?.[n]?{x:o.palms[n][0],y:o.palms[n][1]}:o.kind==='heavy'?heavyPalm(pose,source.image.width):carryPalm(pose,source.image.width);
    // Heavy hands register the prop only. Register the head below the raised arms
    // to the same idle-relative position as every other motion state.
    const head=o.kind==='heavy'?heavyHeadX(pose,source.image.width):gaitHeadX(pose,source.image.width);
    const origin=head-(o.appearance.headRight+(o.kind==='run'?5:0))/scale;
    const row=source.rowByPose[index],ground=o.kind==='run'?Math.max(...o.indices.filter(i=>source.rowByPose[i]===row).map(i=>source.poses[i]!.box.y+source.poses[i]!.box.h)):b.y+b.h;
    const crop=document.createElement('canvas');crop.width=b.w;crop.height=b.h;const cc=crop.getContext('2d')!,pixels=cc.createImageData(b.w,b.h);
    for(const p of pose.pixels){const k=((Math.floor(p/source.image.width)-b.y)*b.w+p%source.image.width-b.x)*4;pixels.data.set(source.data.subarray(p*4,p*4+3),k);pixels.data[k+3]=255;}cc.putImageData(pixels,0,0);
    const c=document.createElement('canvas');c.width=192;c.height=160;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
    const x=Math.round(88+(b.x-origin)*scale),w=Math.round(b.w*scale),h=Math.round(b.h*scale),y=Math.round(140+(b.y-ground)*scale);
    if(x<1||y<1||x+w>=c.width||y+h>=c.height)throw new Error('Clipped idle-locked movement');
    ctx.drawImage(crop,x,y,w,h);const px=ctx.getImageData(0,0,c.width,c.height);
    removeDetachedSpecks(px.data,c.width,c.height,2);lockIdlePalette(px.data,o.appearance.palette,cache);ctx.putImageData(px,0,0);
    grips.push([Math.round(x+(palm.x-b.x)*w/b.w-88),Math.round(y+(palm.y-b.y)*h/b.h-140),o.kind==='heavy'?0:-1.1]);
    const encoded=c.toDataURL();boxes.push(spriteBounds(px.data,c.width,c.height));
    c.width=c.height=crop.width=crop.height=0;
    frames.push(await loadSpriteImage(encoded));
  }
  const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));
  return{frames,boxes,grips:o.held?grips:undefined,origins:frames.map(()=>({x:88,y:140})),bbox:{x,y,w:Math.max(...boxes.map(b=>b.x+b.w))-x,h:Math.max(...boxes.map(b=>b.y+b.h))-y},clip:o.clip,ready:true,pixelScale:1,weaponBaked:false,authoredMotion:true,bakedSmear:true,distanceGait:o.indices.length>2,appearance:{height:o.appearance.height,palette:'idle',registration:o.registration}};
}
function heavyHeadX(pose:BossPose,width:number):number{
  const edges=new Map<number,number>(),b=pose.box;
  for(const p of pose.pixels){const y=Math.floor(p/width),x=p%width;if(y<b.y+b.h*.2||y>b.y+b.h*.34)continue;
    // The outside forearms are beyond the head; keep the middle of the support.
    if(x<b.x+b.w*.25||x>b.x+b.w*.75)continue;edges.set(y,Math.max(edges.get(y)??-1,x));}
  const values=[...edges.values()].sort((a,b)=>a-b);return values[Math.floor(values.length/2)]??b.x+b.w*.5;
}
