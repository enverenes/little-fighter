import test from 'node:test';
import assert from 'node:assert/strict';
import {Fighter} from '../src/fighter';
import {CHARACTERS} from '../src/characters';
import {applyRelic} from '../src/relics';

test('a health relic increases this run’s max HP and heals without changing the roster',()=>{
 const f=new Fighter('You',CHARACTERS[0],500,400,1),base=f.maxHp;
 f.hp-=30;f.hpCap-=30;applyRelic(f,'ironheart');
 assert.equal(f.maxHp,base+20);assert.equal(f.hp,base-10);
 assert.equal(CHARACTERS[0].maxHp,base);
});
test('damage and energy relics alter the active fighter without mutating the base roster',()=>{
 const a=new Fighter('You',CHARACTERS[0],500,400,1),old=CHARACTERS[0].kit['D>A'].damage;
 applyRelic(a,'edge');assert.ok(a.def.kit['D>A'].damage>old);assert.equal(CHARACTERS[0].kit['D>A'].damage,old);
 const b=new Fighter('You',CHARACTERS[0],500,400,1),mp=b.maxMp;
 applyRelic(b,'deepwell');assert.equal(b.maxMp,mp+15);assert.ok(b.def.mpRegen>CHARACTERS[0].mpRegen);
});
