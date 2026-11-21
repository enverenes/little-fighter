import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pressureEffectFrame,zeroHourEffectFrame,SEVRIN_EFFECTS} from '../src/sevrin-effects';

test('All four pressure skills ship eight nonempty sprite cells with fixed row anchors',()=>{
 const png=readFileSync('public/fx/sevrin/pressure.png'),meta=JSON.parse(readFileSync('public/fx/sevrin/pressure.json','utf8'));
 assert.equal(png.readUInt32BE(16),1536);assert.equal(png.readUInt32BE(20),1024);assert.equal(png[25],6,'RGBA atlas');
 assert.deepEqual(SEVRIN_EFFECTS,['fault_needle','vice_meridian','backpressure','zero_hour']);
 assert.equal(meta.frames.length,32);assert.equal(meta.cols,8);assert.deepEqual(meta.cell,[192,256]);
 for(let row=0;row<4;row++){const cells=meta.frames.slice(row*8,row*8+8);for(const f of cells){assert.ok(f.box[2]>20&&f.box[3]>20);assert.ok(f.box[0]>=0&&f.box[0]+f.box[2]<=192);assert.ok(f.box[1]>=0&&f.box[1]+f.box[3]<=256);assert.deepEqual(f.origin,cells[0].origin,'Effects cannot jitter from changing frame bounds');}}
});
test('Cut and jaw effects form before release, animate their active windows, then dissolve',()=>{
 for(const kind of ['fault_needle','vice_meridian'] as const){const delay=kind==='fault_needle'?24:28,active=kind==='fault_needle'?12:24;
  assert.equal(pressureEffectFrame(kind,0,delay),0);assert.equal(pressureEffectFrame(kind,delay-1,delay),1);assert.equal(pressureEffectFrame(kind,delay,delay),2);
  assert.deepEqual([...new Set(Array.from({length:active},(_,i)=>pressureEffectFrame(kind,delay+i,delay)))],[2,3,4,5]);
  assert.equal(pressureEffectFrame(kind,delay+active,delay),6);assert.equal(pressureEffectFrame(kind,delay+active+9,delay),7);
 }
});
test('Tripwire holds its armed filament indefinitely and bursts only after a trigger',()=>{
 for(const age of [30,80,120,159])assert.ok([2,3].includes(pressureEffectFrame('backpressure',age,30)));
 assert.deepEqual(Array.from({length:8},(_,i)=>pressureEffectFrame('backpressure',91+i,30,91)),[4,4,5,5,6,6,7,7]);
});
test('Zero Hour energizes at tick 72, sustains its cage to contraction completion and disperses',()=>{
 assert.equal(zeroHourEffectFrame(0),0);assert.equal(zeroHourEffectFrame(71),1);assert.equal(zeroHourEffectFrame(72),2);
 assert.deepEqual([...new Set(Array.from({length:49},(_,i)=>zeroHourEffectFrame(72+i)))],[2,3,4,5]);
 assert.equal(zeroHourEffectFrame(121),6);assert.equal(zeroHourEffectFrame(134),7);
});
