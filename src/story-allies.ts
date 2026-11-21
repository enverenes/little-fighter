import { CHARACTERS, type CharacterDef } from './characters';
import { Fighter, Z_MIN, Z_MAX } from './fighter';
import { EMPTY_INTENT, type Intent } from './input';
import { emptyStats, type FighterStats } from './brawl';
import { fighterDef, rosterKey } from './roster';

export type AllyOrder = 'fight' | 'follow' | 'stay';
export interface StoryRescue { id:string; chapter:number; encounter:number; fighter:string; line:string }
/** One captive on the opening road of each act, available whichever branch you later take. */
export const STORY_RESCUES:StoryRescue[] = [
  {id:'harbor-scout',chapter:0,encounter:0,fighter:'ronin',line:'I stayed to hold the road. Cut me loose, Kade. This time we leave no one behind.'},
  {id:'saltworks-guard',chapter:1,encounter:0,fighter:'bastion',line:'They chained me for opening the cells. Let us finish the job.'},
  {id:'foundry-healer',chapter:2,encounter:0,fighter:'sora',line:'The workers got out. Now help me stop their furnace.'},
  {id:'bridge-runner',chapter:3,encounter:0,fighter:'kaito',line:'Free my hands. We will cross this bridge together.'},
  {id:'sanctum-guide',chapter:4,encounter:0,fighter:'isana',line:'I will not let the tide take another friend. Cut me loose.'},
];
export const rescueFor = (chapter:number,encounter:number) => STORY_RESCUES.find(r=>r.chapter===chapter&&r.encounter===encounter);
export const rescueDef = (id:string):CharacterDef => CHARACTERS.find(c=>c.id===STORY_RESCUES.find(r=>r.id===id)!.fighter)!;
export interface StoryAlly {
  id:string; fighter:string; hp:number; hpCap:number; mp:number; charge:number;
  weapon:Fighter['weapon']; weaponHp:number; weaponUses:number; stats:FighterStats;
}
export interface StoryCaptive { rescue:StoryRescue; fighter:Fighter; ties:number }
export function rescuedAlly(id:string):StoryAlly {
  const d=rescueDef(id);
  return {id,fighter:rosterKey(d),hp:d.maxHp,hpCap:d.maxHp,mp:100,charge:0,weapon:null,weaponHp:0,weaponUses:1,stats:emptyStats()};
}
export const allyDef=(a:StoryAlly):CharacterDef=>fighterDef(a.fighter)??rescueDef(a.id);
/** Store companions at their base stats; run modifiers belong to the leader. */
export function companionFromFighter(f:Fighter,stats:FighterStats,id=`leader-${rosterKey(f.def)}`):StoryAlly {
  const key=rosterKey(f.def),d=fighterDef(key)!;
  return {id,fighter:key,hp:d.maxHp*Math.max(0,Math.min(1,f.hp/f.maxHp)),hpCap:d.maxHp*Math.max(0,Math.min(1,f.hpCap/f.maxHp)),mp:100*Math.max(0,Math.min(1,f.mp/f.maxMp)),charge:f.ultimateCharge,
    weapon:f.weapon,weaponHp:f.weaponHp,weaponUses:f.weaponUses,stats:{...stats}};
}
/** The same person can never be both controlled and standing in the party. */
export function uniqueAllies(allies:StoryAlly[],leaderKey:string):StoryAlly[] {
  const seen=new Set([leaderKey]);
  return allies.filter(a=>{if(seen.has(a.fighter))return false;seen.add(a.fighter);return true;});
}
export function allyFighter(a:StoryAlly,x:number,z:number):Fighter {
  const d=allyDef(a),f=new Fighter(d.name,d,x,z,1);
  f.hp=a.hp;f.hpCap=a.hpCap;f.mp=Math.min(f.maxMp,a.mp);f.ultimateCharge=a.charge;
  f.weapon=a.weapon;f.weaponHp=a.weaponHp;f.weaponUses=a.weaponUses;
  return f;
}
export function rememberAlly(a:StoryAlly,f:Fighter,stats:FighterStats) {
  Object.assign(a,{hp:f.hp,hpCap:f.hpCap,mp:f.mp,charge:f.ultimateCharge,weapon:f.weapon,weaponHp:f.weaponHp,weaponUses:f.weaponUses,stats:{...stats}});
}
export function restAllies(allies:StoryAlly[]) {
  for(const a of allies){
    const max=allyDef(a).maxHp;
    a.hp=a.hp<=0?Math.ceil(max*.5):Math.min(max,a.hp+Math.ceil(max*.35));
    a.hpCap=Math.max(a.hp,a.hpCap);a.mp=100;
  }
}
/** Follow a small formation without teleporting or continuously sidestepping. */
export function followAlly(f:Fighter,leader:Fighter,index:number):Intent {
  const x=Math.max(45,leader.x-leader.facing*(65+Math.floor(index/3)*42));
  const z=Math.max(Z_MIN+12,Math.min(Z_MAX-12,leader.z+[-38,0,38][index%3]));
  const dx=x-f.x,dz=z-f.z,it={...EMPTY_INTENT};
  if(Math.abs(dx)>18)it.moveX=dx>0?1:-1;
  if(Math.abs(dz)>12)it.moveZ=dz>0?1:-1;
  if(Math.abs(dx)>180)it.runX=it.moveX;
  else it.walkOnly=true;
  return it;
}
