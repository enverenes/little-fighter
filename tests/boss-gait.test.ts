import test from 'node:test';
import assert from 'node:assert/strict';
import {Fighter,WORLD_W} from '../src/fighter';
import {playableBoss} from '../src/roster';
import {EMPTY_INTENT} from '../src/input';
import {bossGaitFrame,BOSS_GAIT_DISTANCE,type BossGaitKind} from '../src/boss-gait-cycle';
import {gaitHeadX} from '../src/boss-gait-sprites';
const kinds:BossGaitKind[]=['warden','glasswitch','regent','sevrin'];
const walking={...EMPTY_INTENT,moveX:1 as const,walkOnly:true};

test('every boss samples the full walk and run cycle in order while moving',()=>{
 for(const kind of kinds)for(const state of ['walk','run'] as const){
  const f=new Fighter(kind,playableBoss(kind),420,400,1);f.setState(state);
  const sampled=[bossGaitFrame(f.gaitPhase)];
  for(let t=0;t<100;t++){f.update({...EMPTY_INTENT,moveX:1,walkOnly:state==='walk'});const key=bossGaitFrame(f.gaitPhase);if(key!==sampled.at(-1))sampled.push(key);}
  assert.deepEqual(sampled.slice(0,9),[0,1,2,3,4,5,6,7,0],kind+'/'+state);
 }
});
test('boss footfalls follow actual travel, slowing with debuffs and stopping at walls or hitstop',()=>{
 for(const kind of kinds){
  const normal=new Fighter(kind,playableBoss(kind),420,400,1),slow=new Fighter(kind,normal.def,420,400,1);slow.slowTicks=100;
  for(let t=0;t<8;t++){normal.update(walking);slow.update(walking);}
  assert.ok(Math.abs(slow.gaitPhase/normal.gaitPhase-.45)<1e-10,kind+' slow cadence');
  const phase=normal.gaitPhase;normal.freeze=5;for(let t=0;t<5;t++)normal.update(walking);assert.equal(normal.gaitPhase,phase);
  normal.x=WORLD_W-30;normal.update(walking);assert.equal(normal.gaitPhase,phase,kind+' wall does not treadmill');
  const depth=new Fighter(kind,normal.def,420,400,1);depth.update({...EMPTY_INTENT,moveZ:1});assert.ok(Math.abs(depth.gaitPhase-(depth.z-400)/BOSS_GAIT_DISTANCE[kind].walk)<1e-10);
 }
});
test('changing pace retains the current step; returning from rest starts a fresh cycle',()=>{
 for(const kind of kinds){
  const f=new Fighter(kind,playableBoss(kind),420,400,1);for(let t=0;t<6;t++)f.update(walking);
  const phase=f.gaitPhase;f.update({...EMPTY_INTENT,moveX:1,runX:1});assert.equal(f.state,'run');assert.equal(f.gaitPhase,phase);
  f.update({...EMPTY_INTENT,moveX:1});const runningPhase=f.gaitPhase,x=f.x;f.update(walking);
  assert.equal(f.state,'walk');assert.ok(Math.abs(f.gaitPhase-(runningPhase+(f.x-x)/BOSS_GAIT_DISTANCE[kind].walk)%1)<1e-10);
  f.update(EMPTY_INTENT);assert.equal(f.state,'idle');f.update(walking);assert.ok(f.gaitPhase<.1,kind+' restarts on a contact pose');
 }
});
test('head registration ignores the width of a swinging cloak and trailing foot',()=>{
 const width=100,pixels:number[]=[];
 for(let y=2;y<10;y++)for(let x=35;x<45;x++)pixels.push(y*width+x);
 for(let y=10;y<42;y++)for(let x=30;x<50;x++)pixels.push(y*width+x);
 const pose={pixels,box:{x:30,y:2,w:20,h:40}};
 assert.equal(gaitHeadX(pose,width),44);
 const extended={pixels:[...pixels,31*width+1,40*width+90],box:{x:1,y:2,w:90,h:40}};
 assert.equal(gaitHeadX(extended,width),44);
});
