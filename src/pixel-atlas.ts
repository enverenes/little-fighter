import {loadSpriteImage,spriteBounds} from './core-sprites';
import type {ExternalSprite,FrameBox,ResolvedClip} from './sprites';
import type {Grip} from './item-grips';
import {lockIdlePalette,type IdleAppearance} from './sprite-appearance';

export interface PixelAtlas {frames:HTMLImageElement[];boxes:FrameBox[];origins:{x:number;y:number}[]}
export type PixelFrameCleanup=(data:Uint8ClampedArray,width:number,height:number,index:number)=>void;
export async function loadPixelAtlas(url:string,cleanup?:PixelFrameCleanup):Promise<PixelAtlas>{
 const [image,meta]=await Promise.all([loadSpriteImage(url+'.png'),fetch(url+'.json').then(async r=>{if(!r.ok)throw new Error(`Missing ${url}`);return r.json() as Promise<{cols:number;cell:[number,number];frames:{box:[number,number,number,number];origin:[number,number]}[]}>;})]);
 const frames:HTMLImageElement[]=[],boxes:FrameBox[]=[],origins:{x:number;y:number}[]=[];
 for(let i=0;i<meta.frames.length;i++){
  const [w,h]=meta.cell,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,(i%meta.cols)*w,Math.floor(i/meta.cols)*h,w,h,0,0,w,h);
  if(cleanup){const pixels=ctx.getImageData(0,0,w,h);cleanup(pixels.data,w,h,i);ctx.putImageData(pixels,0,0);boxes.push(spriteBounds(pixels.data,w,h));}
  else {const [x,y,bw,bh]=meta.frames[i].box;boxes.push({x,y,w:bw,h:bh});}
  const encoded=c.toDataURL();c.width=c.height=0;
  frames.push(await loadSpriteImage(encoded));const [ox,oy]=meta.frames[i].origin;origins.push({x:ox,y:oy});
 }
 return {frames,boxes,origins};
}
export function atlasSprite(atlas:PixelAtlas,indices:number[],clip:ResolvedClip,grips?:Grip[]):ExternalSprite{
 const boxes=indices.map(i=>atlas.boxes[i]),x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));
 return {frames:indices.map(i=>atlas.frames[i]),boxes,origins:indices.map(i=>atlas.origins[i]),bbox:{x,y,w:Math.max(...boxes.map(b=>b.x+b.w))-x,h:Math.max(...boxes.map(b=>b.y+b.h))-y},clip,grips:grips&&indices.map(i=>grips[i]),ready:true,weaponBaked:false,pixelScale:1,authoredMotion:true,bakedSmear:true};
}

/** One registration transform for the entire interaction atlas, including its hand sockets. */
export async function registerInteractionAtlas(atlas:PixelAtlas,appearance:IdleAppearance,grips:Grip[],registration=6):Promise<void>{
 const scale=appearance.height/atlas.boxes[registration].h,cache=new Map<number,number[]>();
 for(let i=0;i<atlas.frames.length;i++){
  const image=atlas.frames[i],origin=atlas.origins[i],c=document.createElement('canvas');c.width=192;c.height=160;
  const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,Math.round(88-origin.x*scale),Math.round(140-origin.y*scale),Math.round(image.width*scale),Math.round(image.height*scale));
  const pixels=ctx.getImageData(0,0,c.width,c.height);lockIdlePalette(pixels.data,appearance.palette,cache);ctx.putImageData(pixels,0,0);
  const encoded=c.toDataURL();atlas.boxes[i]=spriteBounds(pixels.data,c.width,c.height);c.width=c.height=0;
  atlas.frames[i]=await loadSpriteImage(encoded);atlas.origins[i]={x:88,y:140};
  grips[i]=[Math.round(grips[i][0]*scale),Math.round(grips[i][1]*scale),grips[i][2]];
 }
}
