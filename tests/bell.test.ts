import test from 'node:test';
import assert from 'node:assert/strict';
import {Fighter} from '../src/fighter';
import {EMPTY_INTENT} from '../src/input';
import {CHARACTERS} from '../src/characters';
import {playableBoss} from '../src/roster';
import {BOSS_UNLOCKS,createStoryRun,transitionCard,encounterCard} from '../src/campaign';
import {bellScene} from '../src/bell-scenes';
import {BELL_WINDOW} from '../src/bell';

const kade=CHARACTERS.find(c=>c.id==='kade')!;
const hit={damage:10,fromX:130,knockdown:false};
function raised(def=kade){
  const f=new Fighter('A',def,100,400,1);
  f.mp=100;
  f.update({...EMPTY_INTENT,guard:true});
  return f;
}
test('fresh frontal guard cancels into discounted seven-hit Hundred Fangs',()=>{
  const f=raised();
  assert.equal(f.takeHit(hit),'blocked');
  assert.equal(f.hp,f.maxHp);
  assert.equal(f.bellTicks,BELL_WINDOW);
  f.update({...EMPTY_INTENT,command:{trigger:'attack',dir:'up'}});
  assert.equal(f.moveHits,7);
  assert.equal(f.bellTicks,0);
  assert.ok(Math.abs(f.mp-87)<.3);
  assert.equal(f.moveCost(kade.kit['D^A']),26);
  assert.equal(kade.kit['D^A'].hits,5);
});
test('late, rear and repeated blocks do not grant or refresh a counter',()=>{
  for(const delay of [0,4,5]){
    const f=raised();
    for(let i=0;i<delay;i++)f.update(EMPTY_INTENT);
    f.takeHit(hit);
    assert.equal(f.bellTicks,delay<5?BELL_WINDOW:0);
    f.update(EMPTY_INTENT);
    const left=f.bellTicks;
    f.takeHit(hit);
    assert.equal(f.bellTicks,left);
    assert.ok(f.hp<f.maxHp);
  }
  const rear=raised();
  rear.takeHit({...hit,fromX:80});
  assert.equal(rear.bellTicks,0);
});
test('unused counter expires',()=>{
  const f=raised();f.takeHit(hit);
  for(let i=0;i<BELL_WINDOW;i++)f.update(EMPTY_INTENT);
  assert.equal(f.bellTicks,0);
  assert.equal(f.moveCost(kade.kit['D>A']),26);
});
test('all playable kits spend one counter without changing another fighter’s moves',()=>{
  for(const def of [...CHARACTERS,...BOSS_UNLOCKS.map(playableBoss)]){
    const before=JSON.stringify(def.kit);
    for(const cmd of ['D>A','D^A','D>J'] as const){
      const f=raised(def);f.takeHit(hit);
      assert.equal(f.moveCost(def.kit[cmd]),Math.ceil(def.kit[cmd].mp/2),def.name);
      f.startMove(cmd,def.kit[cmd]);
      assert.equal(f.bellTicks,0);
      assert.equal(f.activeMove?.empowered,true,def.name+' '+cmd);
      for(let i=0;i<180;i++)f.update(EMPTY_INTENT);
      assert.ok(Number.isFinite(f.mp+f.x+f.y+f.z));
    }
    assert.equal(JSON.stringify(def.kit),before);
  }
});
test('each duel gets its own line and refuge routes change the ending',()=>{
  const run=createStoryRun();
  const lines=new Set();
  run.encounter=3;
  for(let i=0;i<5;i++){
    run.chapter=i;
    const scene=bellScene(encounterCard(run),run);
    assert.ok(scene);lines.add(scene.line);
  }
  assert.equal(lines.size,5);
  const ending=transitionCard(run);
  const line=bellScene(ending,run)?.line;
  run.routes=['refuge','refuge','refuge'];
  assert.notEqual(bellScene(ending,run)?.line,line);
});
