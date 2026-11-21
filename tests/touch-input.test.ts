import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TouchInput, stickIntent, mergeIntent } from '../src/touch-input';
import { EMPTY_INTENT } from '../src/input';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import type { Command } from '../src/characters';

test('stick has a quiet center, diagonals, and hysteresis at the run boundary', () => {
  assert.deepEqual(stickIntent(3, -2, 50), { x:0,z:0,running:false });
  assert.deepEqual(stickIntent(25, -25, 50), { x:1,z:-1,running:false });
  assert.equal(stickIntent(48, 0, 50).running, true);
  assert.equal(stickIntent(38, 0, 50, true).running, true);
  assert.equal(stickIntent(38, 0, 50, false).running, false);
  assert.equal(stickIntent(20, 0, 50, true).running, false);
});
test('releasing one guard finger does not release another', () => {
  const input = new TouchInput(); input.press('defend',1); input.press('defend',2);
  input.release('defend',1); assert.equal(input.consume().defend,true);
  input.release('defend',2); assert.equal(input.consume().defend,false);
});
test('very quick taps survive until the next tick; hold attack repeats but jump does not', () => {
  const input = new TouchInput(); input.press('attack',1); input.release('attack',1);
  assert.equal(input.consume().attack,true); assert.equal(input.consume().attack,false);
  input.press('attack',2); input.press('jump',3);
  assert.equal(input.consume().jump,true);
  const ticks = Array.from({length:36},()=>input.consume());
  assert.equal(ticks.filter(i=>i.attack).length,3); assert.equal(ticks.some(i=>i.jump),false);
});
test('special uses held stick direction, leaves diagonal movement held, and fires once', () => {
  const input = new TouchInput(); input.move(1,-1,false); input.special('D>J',-1);
  const tick = input.consume(); assert.deepEqual(tick.command,{trigger:'jump',dir:'right'});
  assert.equal(tick.moveX,1); assert.equal(tick.moveZ,-1); assert.equal(input.consume().command,null);
});
test('pause/cancellation clears movement, held actions, queued taps, and specials', () => {
  const input = new TouchInput(); input.move(1,1,true); input.press('attack',1); input.press('defend',2); input.special('D^A',1); input.clear();
  assert.deepEqual(input.consume(),{...EMPTY_INTENT,walkOnly:false});
});
test('keyboard and touch cooperate without dropping keyboard action edges', () => {
  const input = new TouchInput(); input.move(-1,1,false);
  const merged = mergeIntent({...EMPTY_INTENT,jump:true},input.consume());
  assert.equal(merged.jump,true); assert.equal(merged.moveX,-1); assert.equal(merged.moveZ,1);
});
test('running returns to walking when the thumbstick moves inward', () => {
  const input = new TouchInput(), f = new Fighter('Test',CHARACTERS[0],500,400,1);
  input.move(1,0,true); f.update(input.consume()); assert.equal(f.state,'run');
  input.move(1,0,false); f.update(input.consume()); assert.equal(f.state,'walk');
});
test('one-tap special works during a run and spends energy once', () => {
  const input = new TouchInput(), f = new Fighter('Test',CHARACTERS[0],500,400,-1);
  input.move(-1,0,true); f.update(input.consume()); const before = f.mp;
  input.special('D>A',f.facing); f.update(input.consume());
  assert.equal(f.state,'dashatk'); assert.equal(f.facing,-1);
  assert.ok(Math.abs(f.mp-(before+f.def.mpRegen*f.mpRegenScale-f.def.kit['D>A'].mp))<.001);
  assert.equal(input.consume().command,null);
});

test('every hero skill starts from walking and running without inheriting a diagonal stride', () => {
  for (const def of CHARACTERS) for (const running of [false,true]) for (const facing of [-1,1] as const) {
    for (const command of ['D>A','D^A','D>J'] as Command[]) {
      const input=new TouchInput(),f=new Fighter(def.id,{...def,mpRegen:0},800,400,facing);
      input.move(facing,1,running);
      for(let i=0;i<5;i++)f.update(input.consume());
      assert.equal(f.state,running?'run':'walk');
      const before=f.mp;
      input.special(command,f.facing);f.update(input.consume());
      assert.equal(f.activeMove,f.def.kit[command],`${def.id} ${command}`);
      assert.equal(f.mp,before-f.moveCost(f.def.kit[command]));
      assert.equal(f.facing,facing);
      assert.equal(f.vz,0,'the old lane velocity is cleared');
      assert.equal(input.consume().command,null,'a held stick cannot repeat the skill');
    }
  }
});

test('diagonal walking and running do not bend Ronin’s dash or Kade’s flurry',()=>{
  for(const id of ['ronin','kade'])for(const running of [false,true]){
    const def=CHARACTERS.find(d=>d.id===id)!,f=new Fighter(id,def,600,400,1),input=new TouchInput();
    input.move(1,1,running);for(let i=0;i<5;i++)f.update(input.consume());
    const z=f.z;input.special(id==='ronin'?'D>A':'D^A',1);f.update(input.consume());
    for(let i=0;i<12;i++)f.update(input.consume());
    assert.equal(f.z,z,'skill stays on its starting lane despite held diagonal movement');
    for(let i=0;i<150;i++)f.update(input.consume());
    assert.equal(f.state,running?'run':'walk','held movement resumes after recovery');
  }
});

test('walking stops on release and a runner can reverse and strike on the same tick', () => {
  const fighter = new Fighter('Test', CHARACTERS[0], 500, 400, 1);
  const input = new TouchInput();
  input.move(1, 0, false);
  fighter.update(input.consume());
  const stopX = fighter.x;
  input.move(0, 0, false);
  fighter.update(input.consume());
  assert.equal(fighter.x, stopX);
  input.move(1, 0, true);
  for (let i = 0; i < 8; i++) fighter.update(input.consume());
  input.move(-1, 0, true);
  input.press('attack', 2);
  fighter.update(input.consume());
  assert.equal(fighter.facing, -1);
  assert.equal(fighter.state, 'punch1');
});
