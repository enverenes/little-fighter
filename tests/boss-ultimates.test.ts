import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Brain } from '../src/ai';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { STORY_ENEMIES, storyEnemyDef } from '../src/story-enemies';
import { playableBoss } from '../src/roster';
import { BOSS_SIGNATURES, ultimateId } from '../src/boss-ultimates';
import { resolveUltimates } from '../src/ultimates';

const kinds=['warden','glasswitch','regent','sevrin'] as const;
const hero=(x=590,z=410)=>new Fighter('Hero',CHARACTERS[0],x,z,-1);
const cast=(kind:typeof kinds[number])=>{
 const f=new Fighter(kind,storyEnemyDef(kind),500,410,1);
 f.ultimateCharge=100;f.mp=100;f.update({...EMPTY_INTENT,ultimate:true});return f;
};
function resolve(a:Fighter,targets:Fighter[],age:number){
 a.ultimateAge=age;
 resolveUltimates([a,...targets],(x,y)=>x===a&&y!==a,(_,b,p)=>b.takeHit(p));
}

test('boss and unlocked player definitions preserve four distinct ultimates and resource costs',()=>{
 for(const kind of kinds){
  assert.equal(ultimateId(storyEnemyDef(kind)),kind);
  const f=new Fighter(kind,playableBoss(kind),500,410,1);
  f.ultimateCharge=100;f.mp=100;f.update({...EMPTY_INTENT,ultimate:true});
  assert.equal(f.state,'ultimate');assert.equal(f.mp,20);assert.equal(f.ultimateCharge,0);
  assert.equal(f.powerTicks,0);assert.equal(ultimateId(f.def),kind);
  for(let t=0;t<BOSS_SIGNATURES[kind].duration+2;t++)f.update(EMPTY_INTENT);
  assert.equal(f.state,'idle');assert.equal(f.ultimateAge,-1);
 }
});

test('Morrow marks outer lanes first and centre last; jumping and safe lanes evade',()=>{
 const a=cast('warden'),outer=hero(650,470),center=hero(650),safe=hero(650,442),jump=hero(650,350);jump.y=30;
 const targets=[outer,center,safe,jump];
 resolve(a,targets,71);assert.ok(targets.every(f=>f.hp===f.maxHp));
 resolve(a,targets,72);assert.equal(outer.hp,outer.maxHp-38);assert.equal(center.hp,center.maxHp);
 assert.equal(safe.hp,safe.maxHp);assert.equal(jump.hp,jump.maxHp);
 outer.state='idle';outer.y=0;outer.invuln=0;resolve(a,targets,73);assert.equal(outer.hp,outer.maxHp-38);
 resolve(a,targets,110);assert.equal(center.hp,center.maxHp-38);
});

test('Veyra crown travels forward; getting behind or between spread lanes evades',()=>{
 for(const facing of [1,-1] as const){
  const a=cast('glasswitch');a.ultimateFacing=facing;
  const front=hero(500+228*facing),behind=hero(500-100*facing),gap=hero(500+228*facing,431);
  resolve(a,[front,behind,gap],83);assert.equal(front.hp,front.maxHp);
  resolve(a,[front,behind,gap],84);assert.equal(front.hp,front.maxHp);
  resolve(a,[front,behind,gap],104);assert.equal(front.hp,front.maxHp-42);
  assert.equal(behind.hp,behind.maxHp);assert.equal(gap.hp,gap.maxHp);
 }
});

test('Nacre tiles wait before sequential spears; leaving a marked tile evades',()=>{
 const a=cast('regent'),first=hero(),second=hero(670,348),sidestep=hero(590,443);
 resolve(a,[first,second,sidestep],89);assert.ok([first,second,sidestep].every(f=>f.hp===f.maxHp));
 resolve(a,[first,second,sidestep],90);assert.equal(first.hp,first.maxHp-44);assert.equal(second.hp,second.maxHp);
 resolve(a,[first,second,sidestep],99);assert.equal(second.hp,second.maxHp-44);assert.equal(sidestep.hp,sidestep.maxHp);
});

test('boss ultimates exclude allies and death cancels all remaining hazards',()=>{
 for(const kind of kinds){
  const a=cast(kind),ally=hero(),enemy=hero();a.ultimateAge=BOSS_SIGNATURES[kind].release;
  resolveUltimates([a,ally,enemy],(_,b)=>b===enemy,(_,b,p)=>b.takeHit(p));
  assert.equal(ally.hp,ally.maxHp);
  a.hp=0;a.update(EMPTY_INTENT);assert.equal(a.ultimateAge,-1);
  const untouched=hero();resolve(a,[untouched],110);assert.equal(untouched.hp,untouched.maxHp);
 }
});

test('boss AI uses signature ultimates on every difficulty and respects recast cooldown',()=>{
 for(const kind of kinds)for(const difficulty of ['easy','normal','hard','crazy'] as const){
  const a=new Fighter(kind,storyEnemyDef(kind),500,410,1),target=hero(650);
  const brain=new Brain(19,difficulty,STORY_ENEMIES[kind]);a.ultimateCharge=65;a.mp=100;
  let casts=0,first=-1;
  for(let t=0;t<650;t++){
   a.x=500;a.z=410;target.x=650;target.z=410;
   const intent=brain.think(a,target);
   if(intent.ultimate){casts++;first=t;}
   a.update(intent);
   if(first>=0)a.ultimateCharge=100; // Full charge alone must not bypass the boss cooldown.
  }
  assert.equal(casts,1,`${kind} ${difficulty}`);assert.ok(first>=239&&first<500,`${kind} first cast ${first}`);
 }
});

test('boss arrival, enrage, cast and selection voices and all signature sound layers ship',()=>{
 const index=JSON.parse(readFileSync('public/audio/performed/index.json','utf8'));
 for(const kind of kinds){
  for(const cue of ['intro','phase','ultimate','quote'])assert.ok(existsSync('public'+index[`${kind}_${cue}`]),`${kind}_${cue}`);
  for(const cue of ['ult_charge','ult_release','boss_arrive','boss_phase','boss_pulse'])assert.ok(existsSync(`public/audio/sfx/${cue}_${kind}.mp3`),`${cue}_${kind}`);
 }
});
