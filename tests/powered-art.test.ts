import test from 'node:test';
import assert from 'node:assert/strict';
import {powerAuraPose,wingFrame} from '../src/kade-effect-sprites';
import {Fighter} from '../src/fighter';
import {CHARACTERS} from '../src/characters';
test('Kade sprite aura follows moving, attacking, airborne and knocked-down poses',()=>{
 const f=new Fighter('Kade',CHARACTERS.find(c=>c.id==='kade')!,500,400,1);f.powerTicks=120;f.y=35;
 for(const state of ['idle','run','walk','punch1','jump','special','defend','fall','lying'] as const){
  f.state=state;const pose=powerAuraPose(f,24);assert.ok(pose,state);assert.equal(pose.x,500);assert.equal(pose.y,365);assert.equal(pose.frame,6);
  assert.equal(pose.height,['fall','lying'].includes(state)?44:94);
 }
});
test('sprite aura stops with the buff and is not applied to other fighters',()=>{
 for(const id of ['kade','sora']){const f=new Fighter(id,CHARACTERS.find(c=>c.id===id)!,500,400,1);f.powerTicks=id==='sora'?120:0;assert.equal(powerAuraPose(f,1),null);}
});
test('wing downstroke begins exactly at release and disperses before the ultimate ends',()=>{
 assert.equal(wingFrame(-1),-1);assert.equal(wingFrame(0),0);assert.equal(wingFrame(41),4);assert.equal(wingFrame(42),5);assert.equal(wingFrame(65),11);assert.equal(wingFrame(66),-1);
 assert.deepEqual([...new Set(Array.from({length:66},(_,i)=>wingFrame(i)))],Array.from({length:12},(_,i)=>i));
});
