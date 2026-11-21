import type {BossPose} from './boss-atlas';
import type {ExternalSprite} from './sprites';
import {loadMotionMaster,registeredMotion} from './idle-motion-sprites';
import type {IdleAppearance} from './sprite-appearance';
import {ITEM_GAIT_LAYOUTS} from './item-gait-layouts';
export type CarryCycle='carry_walk'|'carry_run'|'heavy_walk';
const median=(values:number[])=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];

/** Locate the compact forward fist in the chest band, excluding feet and trailing cloth. */
export function carryPalm(pose:BossPose,width:number,lowerBand=.42):{x:number;y:number}{
 const b=pose.box,edges=new Map<number,number>();
 for(const p of pose.pixels){const x=p%width,y=Math.floor(p/width);if(y<b.y+b.h*lowerBand||y>b.y+b.h*.65)continue;edges.set(y,Math.max(edges.get(y)??0,x));}
 const right=Math.max(...edges.values()),ys=[...edges].filter(([,x])=>x>=right-b.h*.02).map(([y])=>y);
 const handHeight=Math.min(b.h*.13,Math.max(b.h*.04,Math.max(...ys)-Math.min(...ys)+1));
 return{x:right-handHeight*.45,y:median(ys)};
}
/** Two raised palms share a level support; the item rests between them. */
export function heavyPalm(pose:BossPose,width:number):{x:number;y:number}{
 const b=pose.box,upper=pose.pixels.filter(p=>Math.floor(p/width)<b.y+b.h*.1);
 const xs=upper.map(p=>p%width),ys=upper.map(p=>Math.floor(p/width));
 return{x:(Math.min(...xs)+Math.max(...xs))/2,y:median(ys)};
}

/** All carrying clips share the original idle's palette and standing-body registration. */
export async function loadItemGaits(id:string,appearance:IdleAppearance):Promise<Map<string,ExternalSprite>>{
 const layout=ITEM_GAIT_LAYOUTS[id],sheet=await loadMotionMaster(`/sprites/item-gaits/${id}-idle-v5.png`,Math.max(...layout.counts),layout.counts.length,layout.counts,layout.cuts),out=new Map<string,ExternalSprite>();
 const heavyRepair=['ronin','kaito','bastion','kade','isana','enemy-warden','enemy-glasswitch','enemy-regent','enemy-sevrin'].includes(id)?await loadMotionMaster(`/sprites/item-gaits/${id}-heavy-${id==='ronin'?'v7':'v6'}.png`,4,3,undefined,REPAIR_CUTS[id+'-heavy']):null;
 const runRepair=['bastion','sora','enemy-glasswitch'].includes(id)?await loadMotionMaster(`/sprites/item-gaits/${id}-run-${id==='sora'?'v7':'v6'}.png`,4,3,undefined,REPAIR_CUTS[id+'-run']):null;
 const walkRepair=id==='sora'?await loadMotionMaster('/sprites/item-gaits/sora-walk-v6.png',4,3,undefined,REPAIR_CUTS['sora-walk']):null;
 const clips=[
  {state:'carry',indices:[0,1],kind:'carry' as const},
  {state:'heavy_carry',indices:[2,3],kind:'heavy' as const},
  {state:'carry_walk',indices:layout.walk,kind:'carry' as const},
  {state:'carry_run',indices:layout.run,kind:'run' as const},
  {state:'heavy_walk',indices:layout.heavy,kind:'heavy' as const},
 ];
 for(const {state,indices,kind}of clips){
  const source=kind==='heavy'&&heavyRepair?heavyRepair:state==='carry_run'&&runRepair?runRepair:state==='carry_walk'&&walkRepair?walkRepair:sheet;
  const keys=source===sheet?indices:state==='heavy_carry'?[4]:Array.from({length:8},(_,i)=>4+i);
  const bodyHeight=state==='carry_walk'?median(keys.map(i=>source.poses[i]!.box.h)):state==='carry_run'&&source===sheet?median(layout.walk.map(i=>sheet.poses[i]!.box.h)):undefined;
  out.set(`${id}/interaction_${state}`,await registeredMotion(source,{indices:keys,registration:0,bodyHeight,appearance,kind,held:true,clip:{kind:'loop',tpf:kind==='run'?3:5}}));
 }
 return out;
}
const REPAIR_CUTS:Record<string,number[]>={
 'ronin-heavy':[0,388,707,1086],'kaito-heavy':[0,342,685,1086],'bastion-heavy':[0,366,686,1070],'kade-heavy':[0,375,734,1111],'isana-heavy':[0,373,695,1086],
 'bastion-run':[0,389,713,1086],'sora-run':[0,398,737,1086],'enemy-glasswitch-run':[0,368,693,1070],
 'enemy-warden-heavy':[0,324,642,1070],'enemy-glasswitch-heavy':[0,334,681,1086],
 'enemy-regent-heavy':[0,332,657,1070],'enemy-sevrin-heavy':[0,381,735,1160],
 'sora-walk':[0,377,725,1086],
};
