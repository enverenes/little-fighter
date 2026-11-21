import type { Fighter } from './fighter';
import { WEAPONS } from './weapons';
import type { ResolvedClip } from './sprites';

export interface InteractionAnimation { frames:number[]; clip:ResolvedClip }
const seq=(frames:number[],tpf=4):InteractionAnimation=>({frames,clip:{kind:'seq',tpf}});
const loop=(frames:number[],tpf=6):InteractionAnimation=>({frames,clip:{kind:'loop',tpf}});
const strike=(frames:number[]):InteractionAnimation=>({frames,clip:{kind:'phased',tpf:4,phased:{pre:[0],hit:1,post:frames.slice(2).map((_,i)=>i+2)}}});
export const INTERACTION_ANIMATIONS:Record<string,InteractionAnimation>={
  catching:seq([0]),catchpunch:strike([1,2,0]),throwing:strike([3,4,23]),caught:loop([5,31],12),
  carry:seq([6]),carry_walk:loop([24,25,26,27]),carry_run:loop([28,29],4),
  swing:strike([7,8,9,6]),throwatk:strike([10,11,9,23]),
  pickup:seq([12,6],6),heavy_pickup:seq([12,13],6),heavy_carry:seq([13]),
  heavy_walk:loop([14,13,15,13],7),heavy_throw:strike([16,17,34]),
  drink:{frames:[18,19,20,21,20,21,20,21,20,21,22,18],clip:{kind:'seq',tpf:4,tpfs:[4,4,5,5,5,5,5,5,5,5,4,4]}},
  jump:seq([32]),airthrow:strike([10,33,32]),hurt:seq([30,31],7),defend:seq([0]),
};

/** Preserve the authored release/recovery even after the thrown item leaves the hand. */
export function interactionState(f:Pick<Fighter,'state'|'weapon'|'thrownKind'|'y'>):string|null {
  if(['catching','catchpunch','throwing','caught','drink'].includes(f.state))return `interaction_${f.state}`;
  const kind=f.weapon??(f.state==='throwatk'?f.thrownKind:null);
  const heavy=kind?WEAPONS[kind].cls==='heavy':false;
  if(f.state==='swing')return 'interaction_swing';
  if(f.state==='pickup')return `interaction_${heavy?'heavy_pickup':'pickup'}`;
  if(f.state==='throwatk')return `interaction_${heavy?'heavy_throw':f.y>0?'airthrow':'throwatk'}`;
  if(!kind)return null;
  if(['hurt','dizzy','frozen','guardbreak'].includes(f.state))return 'interaction_hurt';
  if(['defend','counter'].includes(f.state))return 'interaction_defend';
  if(['jump','jumpsquat','land','jumpatk'].includes(f.state))return 'interaction_jump';
  if(['idle','walk','run'].includes(f.state))return `interaction_${heavy?f.state==='idle'?'heavy_carry':'heavy_walk':f.state==='idle'?'carry':`carry_${f.state}`}`;
  return null;
}
