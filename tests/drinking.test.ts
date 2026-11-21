import test from 'node:test';
import assert from 'node:assert/strict';
import {Fighter} from '../src/fighter';
import {CHARACTERS} from '../src/characters';
import {EMPTY_INTENT} from '../src/input';
import {DRINK_TICKS} from '../src/weapons';

test('every character raises the drink before consuming and lowers it before removing it',()=>{
 for(const def of CHARACTERS){
  const f=new Fighter(def.name,def,500,400,1);f.hp=f.hpCap=40;f.weapon='milk';f.weaponUses=1;
  f.update({...EMPTY_INTENT,attack:true});assert.equal(f.state,'drink');
  while(f.t<7)f.update({...EMPTY_INTENT});assert.equal(f.hp,40,def.name);
  while(f.t<48)f.update({...EMPTY_INTENT});assert.equal(f.weapon,'milk',def.name);assert.equal(f.state,'drink');assert.equal(f.hp,70);
  while(f.state==='drink')f.update({...EMPTY_INTENT});assert.equal(f.weapon,null);assert.equal(f.hp,70);
 }
 assert.equal(DRINK_TICKS,56);
});
