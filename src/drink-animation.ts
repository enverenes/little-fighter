import type {ExternalSprite} from './sprites';
import {ITEM_GRIPS,itemGrip,type Grip} from './item-grips';

// Carry -> lift -> steady drinking hold -> lower -> carry. Keep the item socket tied
// to the actual body key, including each character's different hand placement.
export const DRINK_FRAME_TICKS=[4,4,5,5,5,5,5,5,5,5,4,4];
const cache=new Map<string,{idle:ExternalSprite;guard:ExternalSprite;sprite:ExternalSprite}>();
export function drinkingSprite(id:string,idle:ExternalSprite,guard:ExternalSprite):ExternalSprite {
  const old=cache.get(id);if(old?.idle===idle&&old.guard===guard)return old.sprite;
  const keys=[0,1,2,2,2,2,2,2,2,2,1,0];
  const sources=keys.map(k=>k===0?idle:guard);
  const indices=keys.map((k,i)=>Math.min(k===2?1:0,sources[i].frames.length-1));
  const grips:Grip[]=keys.map((k,i)=>{
    const g=itemGrip(id,k===0?'idle':'defend',indices[i]);
    return [g[0],g[1],k===0?1.1:k===1?.4:-.55];
  });
  (ITEM_GRIPS[id]??={}).drink=grips;
  const sprite:ExternalSprite={...idle,frames:sources.map((s,i)=>s.frames[indices[i]]),
    boxes:sources.map((s,i)=>s.boxes[indices[i]]),origins:sources.map((s,i)=>s.origins[indices[i]]),
    clip:{kind:'seq',tpf:4,tpfs:DRINK_FRAME_TICKS},weaponBaked:false,authoredMotion:true};
  cache.set(id,{idle,guard,sprite});return sprite;
}
