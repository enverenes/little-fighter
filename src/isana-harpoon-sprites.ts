import { isolateConnectedPose, removeDetachedSpecks } from './sprite-pixels';
import {loadPixelAtlas,atlasSprite} from './pixel-atlas';
import type {ExternalSprite,ResolvedClip} from './sprites';
// Measured neighboring harpoon tips in the tightly packed v3 import.
// Keep cleanup local: other poses have legitimate detached braid/weapon details.
const NEIGHBOR_TIP_FRAMES=new Set([3,5,9,11]);
export function cleanIsanaHarpoonFrame(data:Uint8ClampedArray,w:number,h:number,index:number):void {
 if(NEIGHBOR_TIP_FRAMES.has(index))isolateConnectedPose(data,w,h);
 else if(index===7)removeDetachedSpecks(data,w,h,1);
}
export async function loadIsanaHarpoonSprites():Promise<Map<string,ExternalSprite>>{
 const atlas=await loadPixelAtlas('/sprites/isana/harpoon',cleanIsanaHarpoonFrame),out=new Map<string,ExternalSprite>();
 const add=(state:string,frames:number[],clip:ResolvedClip)=>{const sprite=atlasSprite(atlas,frames,clip);sprite.intrinsicWeaponBaked=true;out.set(`isana/${state}`,sprite);};
 const strike:ResolvedClip={kind:'phased',tpf:4,phased:{pre:[0],hit:1,post:[2]}};
 add('idle',[0,1],{kind:'loop',tpf:12});add('punch1',[2,3,4],strike);add('punch2',[5,6,7],strike);
 add('finisher',[8,9,4],strike);add('runatk',[10,11,4],strike);add('jumpatk',[12,13,4],strike);add('defend',[22],{kind:'seq',tpf:1});
 add('skill_harpoon',[16,17,18],{kind:'seq',tpf:4,skill:{pre:[0],active:[1],post:[2]}});
 add('skill_reel',[19,20],{kind:'loop',tpf:4});add('skill_catch',[21,4],{kind:'seq',tpf:4});
 add('skill_leap',[14,12,8,13,9],{kind:'jump',tpf:4,jump:{crouch:0,rising:1,apex:2,falling:3,land:4}});
 add('skill_slam',[13,9,4],strike);
 add('skill_sweep',[14,9,15,6,7,4],{kind:'seq',tpf:3,skill:{pre:[0,1],active:[2,3],post:[4,5],activeTpf:3}});
 add('skill_ultimate',[16,17,18,19,20,21,4],{kind:'seq',tpf:4,tpfs:[10,8,12,12,12,6,4]});
 return out;
}
