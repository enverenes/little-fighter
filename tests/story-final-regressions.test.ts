import { resolveSkills } from '../src/skills';
import test from 'node:test';
import assert from 'node:assert/strict';
import { campCard } from '../src/campaign';
import { rescuedAlly } from '../src/story-allies';
import { readActiveStory } from '../src/story-checkpoint';

async function gameFixture(run:(game:any)=>void) {
  const oldWindow=globalThis.window,oldStorage=globalThis.localStorage,oldFetch=globalThis.fetch;
  const store=new Map<string,string>();
  Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true});
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},configurable:true});
  globalThis.fetch=async()=>({ok:false} as Response);
  try {
    const {Game}=await import('../src/game');
    const g:any=new Game({getContext:()=>({})} as unknown as HTMLCanvasElement);
    for(const method of ['fx','fxStop','say','burst','punchCam'])g[method]=()=>{};
    g.beginLocal('story');g.phase='fight';g.reset();g.story.phase='campaign';g.story.card=null;
    run(g);
  } finally {
    Object.defineProperty(globalThis,'window',{value:oldWindow,configurable:true});
    Object.defineProperty(globalThis,'localStorage',{value:oldStorage,configurable:true});
    globalThis.fetch=oldFetch;
  }
}

test('Second Wind handles lethal Foundry steam before the KO phase begins',async()=>gameFixture(g=>{
  g.story.chapter=2;g.story.encounter=2;g.story.relics=['secondwind'];
  g.stage.wave=10;g.stage.cleared=10;g.updateStage();
  g.stage.queue=[];g.stage.reserve=[];g.objective.ticks=89;
  Object.assign(g.player,{hp:1,hpCap:1,z:370,y:0,state:'idle',t:0,invuln:0});
  g.updateFight();
  assert.equal(g.story.revived,true,'the same frame that applies lethal steam consumes Second Wind');
  assert.ok(g.player.alive);
  assert.equal(g.koTimer,0,'a rescued player never enters the defeat countdown');
  assert.equal(g.results,null);
  for(let i=0;i<180;i++)g.updateFight();
  assert.ok(g.player.alive);
  assert.equal(g.results,null,'a stale KO countdown cannot finish a living player’s run');
}));

test('a fallen camp recruit can lead, recover once and produce a valid checkpoint',async()=>gameFixture(g=>{
  g.story.encounter=3;g.story.card=campCard(g.story);
  const recruit=rescuedAlly('harbor-scout');recruit.hp=0;recruit.hpCap=0;
  g.story.allies=[recruit];g.restoreCompanions();
  g.chooseStoryCamp('attune','ronin');
  assert.equal(g.player.def.id,'ronin');
  assert.ok(g.player.hp>0&&g.player.hpCap>=g.player.hp);
  assert.equal(g.player.ultimateCharge,40);
  assert.equal(g.story.allies.length,1);
  assert.equal(g.story.allies[0].fighter,'kade');
  const save=readActiveStory();assert.ok(save);
  assert.equal(save.fighter,'ronin');
  assert.equal(save.hp,g.player.hp);
}));

test('a lingering fire patch cannot break an objective again when its owner changes state',async()=>gameFixture(g=>{
  g.story.chapter=0;g.story.encounter=2;g.updateStage();g.stage.queue=[];g.stage.reserve=[];
  const lock=g.objective.props[0];
  g.player.x=100;g.player.z=lock.z;g.player.state='idle';g.player.t=0;
  g.hazards=[{kind:'fire',x:lock.x,z:lock.z,age:20,life:150,damage:4,owner:g.player}];
  g.updateFight();
  assert.equal(lock.hits,1);
  g.player.state='punch1';g.player.t=0;g.player.hitVictims.clear();
  g.updateFight();
  assert.equal(lock.hits,1,'an unrelated attack away from the prop does not turn old fire into a fresh contact');
}));


test('overlapping fire patches share one objective contact per cast, and a new cast can finish it',async()=>gameFixture(g=>{
  g.story.chapter=0;g.story.encounter=2;g.updateStage();g.stage.queue=[];g.stage.reserve=[];
  const lock=g.objective.props[0],targets=g.storyTargets(),f=g.player;
  f.x=lock.x+14;f.z=lock.z;f.facing=1;f.state='rush';f.t=20;
  const tick=()=>{g.hazards=resolveSkills([f,...targets.keys()],(a,b)=>a===f&&targets.has(b),g.hazards,(a,b,p,c,token)=>g.hitStoryProp(targets.get(b),token)).hazards;};
  f.wantsTrail=true;tick();assert.equal(lock.hits,1);
  f.t=25;f.wantsTrail=true;tick();assert.equal(g.hazards.length,2);assert.equal(lock.hits,1,'two overlapping patches from one cast remain one contact');
  f.state='idle';f.t=0;tick();assert.equal(lock.hits,1);
  f.state='rush';f.t=20;f.wantsTrail=true;tick();assert.equal(lock.hits,0,'a second cast is a distinct contact');
}));
