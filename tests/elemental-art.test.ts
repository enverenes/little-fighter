import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fireEnvelope,iceEnvelope} from '../src/elemental-art';
test('ground fire grows promptly and vanishes at hazard expiry',()=>{
 assert.ok(fireEnvelope(0,150)>0);assert.equal(fireEnvelope(6,150),1);
 assert.equal(fireEnvelope(138,150),.5);assert.equal(fireEnvelope(150,150),0);
 assert.equal(fireEnvelope(180,150),0);
});
test('ice is visible on the damage tick and shatters before hazard expiry',()=>{
 assert.equal(iceEnvelope(15,16).active,false);
 const hit=iceEnvelope(16,16);assert.equal(hit.active,true);assert.ok(hit.rise>0);
 assert.equal(iceEnvelope(19,16).rise,1);
 assert.ok(iceEnvelope(32,16).breakup>0);
 assert.equal(iceEnvelope(40,16).active,false);
});
