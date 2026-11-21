import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS} from '../src/characters';
import {playableBoss} from '../src/roster';
import {Fighter,WORLD_W} from '../src/fighter';
import {EMPTY_INTENT} from '../src/input';
import {bossGaitFrame} from '../src/boss-gait-cycle';
import {itemGaitDistance} from '../src/item-gait-cycle';
import {interactionState} from '../src/interaction-animation';
import {carryPalm,heavyPalm} from '../src/item-gait-sprites';
import {Match} from '../server/match';
import {OnlineSmoothing} from '../src/online-smoothing';
const roster=[...CHARACTERS,...(['warden','glasswitch','regent','sevrin'] as const).map(playableBoss)];
const walk={...EMPTY_INTENT,moveX:1 as const,walkOnly:true};

test('all item-carrying fighters visit eight ordered walking/running keys; heavy loads stay walking',()=>{
 for(const def of roster)for(const weapon of ['bat','knife','box','stone'] as const)for(const running of [false,true]){
  const f=new Fighter(def.name,def,300,400,1);f.weapon=weapon;f.update({...EMPTY_INTENT,moveX:1,runX:running?1:0});
  const heavy=weapon==='box'||weapon==='stone';assert.equal(f.state,running&&!heavy?'run':'walk');
  assert.equal(interactionState(f),heavy?'interaction_heavy_walk':`interaction_carry_${f.state}`);
  const keys=[bossGaitFrame(f.gaitPhase)];for(let t=0;t<120;t++){f.update({...walk,walkOnly:!running});const k=bossGaitFrame(f.gaitPhase);if(k!==keys.at(-1))keys.push(k);}
  assert.deepEqual(keys.slice(0,9),[0,1,2,3,4,5,6,7,0],def.name+'/'+weapon);
 }
});
test('carried-item cadence follows movement, holds during hitstop and wall contact, and preserves pace transitions',()=>{
 for(const def of roster){
  const f=new Fighter(def.name,def,420,400,1);f.weapon='bat';const slow=new Fighter(def.name,def,420,400,1);slow.weapon='bat';slow.slowTicks=100;
  for(let t=0;t<5;t++){f.update(walk);slow.update(walk);}assert.ok(Math.abs(slow.gaitPhase/f.gaitPhase-.45)<1e-10);
  const phase=f.gaitPhase;f.freeze=3;for(let t=0;t<3;t++)f.update(walk);assert.equal(f.gaitPhase,phase);
  f.x=WORLD_W-30;f.update(walk);assert.equal(f.gaitPhase,phase);f.x=500;
  f.update({...EMPTY_INTENT,moveX:1,runX:1});assert.equal(f.state,'run');assert.equal(f.gaitPhase,phase);
  const x=f.x;f.update({...EMPTY_INTENT,moveX:1});assert.ok(Math.abs(f.gaitPhase-(phase+(f.x-x)/itemGaitDistance(def.spriteId??def.id,'run','bat')!)%1)<1e-10);
  f.update(walk);assert.equal(f.state,'walk');
 }
});
test('hand landmarks ignore the moving feet and locate a level two-palm support',()=>{
 const w=100,pixels:number[]=[];const fill=(x:number,y:number,width:number,height:number)=>{for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)pixels.push(j*w+i);};
 fill(35,5,12,15);fill(30,20,20,25);fill(50,27,8,6);fill(18,50,55,15);
 const pose={pixels,box:{x:18,y:5,w:55,h:60}};const grip=carryPalm(pose,w);assert.ok(grip.x>50&&grip.x<58);assert.ok(grip.y>=27&&grip.y<=32);
 const hands:number[]=[];for(let y=2;y<8;y++)for(const left of [20,50])for(let x=left;x<left+8;x++)hands.push(y*w+x);
 const support=heavyPalm({pixels:hands,box:{x:20,y:2,w:38,h:70}},w);assert.equal(support.x,38.5);assert.ok(support.y<8);
});
test('authoritative snapshots carry gait phase and smoothing crosses cycle wrap without reversing feet',()=>{
 const match=new Match('1v1',[{id:'a',team:0,fighter:'ronin'},{id:'b',team:1,fighter:'kade'}]);match.intro=0;match.fighters[0].weapon='bat';
 for(let t=0;t<6;t++){match.input(0,walk);match.tick();}
 const a=match.state(0);assert.equal(a.fighters[0].gaitPhase,match.fighters[0].gaitPhase);assert.ok(a.fighters[0].gaitPhase!>0);
 a.fighters[0].gaitPhase=.95;const b=structuredClone(a);b.fighters[0].gaitPhase=.15;b.fighters[0].x+=12;
 const smoothing=new OnlineSmoothing();smoothing.push(a,0);smoothing.push(b,50);const phase=smoothing.sample(75)!.fighters[0].gaitPhase!;assert.ok(Math.abs(phase-.05)<1e-10);
 b.fighters[0].state='idle';const changed=new OnlineSmoothing();changed.push(a,0);changed.push(b,50);assert.equal(changed.sample(75)!.fighters[0].gaitPhase,.95);
});
test('unarmed heroes and bosses advance the full gait by distance and hold their feet at a wall',()=>{
 for(const def of roster){
  const f=new Fighter(def.name,def,400,400,1),slow=new Fighter(def.name,def,400,400,1);slow.slowTicks=100;
  const keys=[bossGaitFrame(f.gaitPhase)];
  for(let t=0;t<100;t++){f.update(walk);const key=bossGaitFrame(f.gaitPhase);if(key!==keys.at(-1))keys.push(key);}
  assert.deepEqual(keys.slice(0,9),[0,1,2,3,4,5,6,7,0],def.name);
  const fast=new Fighter(def.name,def,400,400,1);for(let t=0;t<5;t++){fast.update(walk);slow.update(walk);}
  assert.ok(Math.abs(slow.gaitPhase/fast.gaitPhase-.45)<1e-10);
  f.x=WORLD_W-30;const phase=f.gaitPhase;f.update(walk);assert.equal(f.gaitPhase,phase);
 }
});
