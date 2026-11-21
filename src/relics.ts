import type {Fighter} from './fighter';
import type {RelicId} from './campaign';

/** Run upgrades live on this fighter instance and disappear when a new run starts. */
export function applyRelic(f:Fighter,id:RelicId) {
  applyRelicModifier(f,id);
  if(id==='ironheart'){f.hpCap+=20;f.heal(20);}
  if(id==='battlebrew')f.heal(45);
  if(id==='deepwell')f.mp=Math.min(f.maxMp,f.mp+30);
  if(id==='stormseal')f.ultimateCharge=Math.min(100,f.ultimateCharge+30);
}
function applyRelicModifier(f:Fighter,id:RelicId) {
  if(id==='ironheart')f.maxHp+=20;
  if(id==='edge')f.def={...f.def,punchDamage:f.def.punchDamage.map(n=>Math.round(n*1.12)) as [number,number],
    kit:Object.fromEntries(Object.entries(f.def.kit).map(([cmd,m])=>[cmd,{...m,damage:Math.max(1,Math.round(m.damage*1.12))}])) as typeof f.def.kit};
  if(id==='deepwell'){f.maxMp+=15;f.def={...f.def,mpRegen:f.def.mpRegen+.07};}
  if(id==='quickstep')f.def={...f.def,walkSpeed:f.def.walkSpeed*1.07,walkSpeedZ:f.def.walkSpeedZ*1.07,runSpeed:f.def.runSpeed*1.07};
  if(id==='spellthread')f.def={...f.def,kit:Object.fromEntries(Object.entries(f.def.kit).map(([cmd,m])=>[cmd,{...m,mp:Math.max(1,Math.round(m.mp*.9)),...((m.extraMp!==undefined||['volley','multi_hit','flurry'].includes(m.archetype))?{extraMp:(m.extraMp??5)*.9}:{}),...(m.drain!==undefined?{drain:m.drain*.9}:{})}])) as typeof f.def.kit};
}
/** Rebuild a fresh base fighter's run build without replaying pickup effects. */
export function applyRelicModifiers(f:Fighter,ids:RelicId[]) {
  const hp=f.hp/f.maxHp,cap=f.hpCap/f.maxHp,mp=f.mp/f.maxMp;
  for(const id of ids)applyRelicModifier(f,id);
  f.hp=Math.max(0,Math.min(f.maxHp,hp*f.maxHp));
  f.hpCap=Math.max(f.hp,Math.min(f.maxHp,cap*f.maxHp));
  f.mp=Math.max(0,Math.min(f.maxMp,mp*f.maxMp));
}

/** Conditional relic effects run only in the local story simulation. */
export function relicStacks(ids:RelicId[],id:RelicId){return ids.filter(r=>r===id).length;}
export function storyHitDamage(damage:number,ids:RelicId[],incoming:boolean,elite=false):number {
  const scale=incoming?1-Math.min(.24,relicStacks(ids,'saltguard')*.08):elite?1+relicStacks(ids,'huntersmark')*.15:1;
  return damage*scale;
}
export function storyGuardReward(f:Fighter,ids:RelicId[]){
  const n=relicStacks(ids,'tidecharm');f.mp=Math.min(f.maxMp,f.mp+n*5);f.ultimateCharge=Math.min(100,f.ultimateCharge+n*2);
}
export function storyKillReward(f:Fighter,ids:RelicId[]){if(f.alive)f.heal(relicStacks(ids,'bloodpearl')*6);}
export function reviveStoryFighter(f:Fighter,ids:RelicId[],used:boolean):boolean {
  if(f.alive||used||!ids.includes('secondwind'))return false;
  f.hp=f.hpCap=Math.max(1,Math.round(f.maxHp*.35));f.mp=Math.max(f.mp,40);f.y=0;f.vx=f.vy=f.vz=0;f.state='idle';f.t=0;f.activeMove=null;f.moveCmd=null;f.armored=false;f.hidden=false;f.fallPts=f.guardPts=0;f.burnTicks=0;f.prisonTicks=0;f.slowTicks=0;f.freeze=0;f.invuln=120;
  if(f.grabbed)f.grabbed.grabbedBy=null;if(f.grabbedBy)f.grabbedBy.grabbed=null;
  if(f.reelTarget)f.reelTarget.reeledBy=null;if(f.reeledBy){f.reeledBy.reelTarget=null;f.reeledBy.lineOut=false;}
  f.grabbed=null;f.grabbedBy=null;f.reelTarget=null;f.reeledBy=null;f.lineOut=false;f.ultimateAge=-1;f.powerTicks=0;
  return true;
}
