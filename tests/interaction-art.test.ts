import test from 'node:test';
import assert from 'node:assert/strict';
import {Fighter} from '../src/fighter';
import {CHARACTERS} from '../src/characters';
import {EMPTY_INTENT} from '../src/input';
import {interactionState,INTERACTION_ANIMATIONS} from '../src/interaction-animation';
import {DRINK_TICKS} from '../src/weapons';

test('heavy throws retain their two-handed recovery after the item leaves the fighter',()=>{
 for(const def of CHARACTERS){
  const f=new Fighter(def.name,def,500,400,1);f.weapon='box';f.weaponHp=100;
  f.update({...EMPTY_INTENT,attack:true});assert.equal(f.state,'throwatk');
  assert.equal(interactionState(f),'interaction_heavy_throw');
  let ticks=0;while(f.weapon&&ticks++<100)f.update({...EMPTY_INTENT});
  assert.equal(f.weapon,null);assert.equal(f.thrownKind,'box');assert.equal(f.state,'throwatk');
  assert.equal(interactionState(f),'interaction_heavy_throw');
 }
});
test('unarmed grabs use dedicated poses and holding an item overrides combat carry',()=>{
 const f=new Fighter('test',CHARACTERS[0],500,400,1);
 for(const state of ['catching','catchpunch','throwing','caught'] as const){f.state=state;assert.equal(interactionState(f),`interaction_${state}`)}
 f.weapon='stone';f.state='walk';assert.equal(interactionState(f),'interaction_heavy_walk');
 f.weapon='bat';assert.equal(interactionState(f),'interaction_carry_walk');
 f.weapon=null;f.state='idle';assert.equal(interactionState(f),null);
 f.state='swing';assert.equal(interactionState(f),'interaction_swing');
});
test('drinking art preserves the raise, consume, lower timing of the simulation',()=>{
 const a=INTERACTION_ANIMATIONS.drink;assert.equal(a.clip.tpfs!.reduce((a,b)=>a+b,0),DRINK_TICKS);
 assert.deepEqual(a.frames.slice(0,3),[18,19,20]);assert.deepEqual(a.frames.slice(-2),[22,18]);
 assert.equal(a.clip.tpfs!.slice(0,2).reduce((a,b)=>a+b,0),8);
 assert.equal(a.clip.tpfs!.slice(2,-2).reduce((a,b)=>a+b,0),40);
});
