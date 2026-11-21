import {loadPixelAtlas,type PixelAtlas} from './pixel-atlas';

const atlases=new Map<string,PixelAtlas>();
export async function loadHighPriorityEffects(){
 await Promise.all(['water','enemy'].map(async id=>{try{atlases.set(id,await loadPixelAtlas(`/fx/high-priority/${id}`));}catch(error){console.error(`Could not load ${id} effects`,error);}}));
}
/** Fixed integer native pixels; anchors follow the authored frame, never opaque bounds. */
export function drawHighEffect(ctx:CanvasRenderingContext2D,id:string,row:number,frame:number,x:number,y:number,scale=1,dir=1,centered=false,verticalScale=scale):boolean{
 const atlas=atlases.get(id);if(!atlas)return false;
 const i=row*6+Math.max(0,Math.min(5,Math.floor(frame))),image=atlas.frames[i];
 if(!image)return false;
 const origin=atlas.origins[i];ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir*scale,verticalScale);
 const box=atlas.boxes[i];
 ctx.drawImage(image,-origin.x,centered?-(box.y+box.h/2):-origin.y);ctx.restore();return true;
}
