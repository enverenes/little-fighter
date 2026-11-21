import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReconnectBudget} from '../server/reconnect';
import {OnlineSmoothing} from '../src/online-smoothing';
import {Match} from '../server/match';
function state(){return new Match('1v1',[{id:'a',team:0,fighter:'ronin'},{id:'b',team:1,fighter:'kade'}]).state(0);}
test('reconnect allowance is cumulative and duplicate disconnects do not reset it',()=>{
 const b=new ReconnectBudget(15000);b.disconnect(100);b.disconnect(1000);
 assert.equal(b.left(5100),10000);assert.equal(b.resume(5100),true);
 b.disconnect(6000);assert.equal(b.left(15999),1);assert.equal(b.resume(16000),false);
});
test('smoothing interpolates position and camera without changing authoritative health or source',()=>{
 const a=state(),b=structuredClone(a);b.fighters[0].x+=30;b.fighters[0].hp-=20;b.snapshot.camX+=30;
 const buffer=new OnlineSmoothing();buffer.push(a,0);buffer.push(b,50);
 const middle=buffer.sample(75)!;assert.equal(middle.fighters[0].x,a.fighters[0].x+15);
 assert.equal(middle.fighters[0].hp,a.fighters[0].hp);assert.equal(middle.snapshot.f[1],middle.fighters[0]);
 assert.equal(middle.snapshot.camX,a.snapshot.camX+15);assert.equal(buffer.sample(100)!.fighters[0].hp,b.fighters[0].hp);
 assert.equal(a.fighters[0].hp,b.fighters[0].hp+20);
});
test('smoothing never extrapolates through an outage or interpolates a blink',()=>{
 const a=state(),b=structuredClone(a);b.fighters[0].x+=300;
 const buffer=new OnlineSmoothing();buffer.push(a,0);buffer.push(b,50);
 assert.equal(buffer.sample(75)!.fighters[0].x,a.fighters[0].x);
 assert.equal(buffer.sample(10000)!.fighters[0].x,b.fighters[0].x);
 buffer.clear();assert.equal(buffer.sample(10100),null);
});
test('a new match discards previous presentation history',()=>{
 const a=state(),b=state();b.members[0].id='new';b.fighters[0].x=250;
 const buffer=new OnlineSmoothing();buffer.push(a,0);buffer.push(b,50);
 assert.equal(buffer.sample(60)!.fighters[0].x,250);
});
