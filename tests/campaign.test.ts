import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, STORY_ENCOUNTERS, encounterQueue, readStorySave, saveStoryCheckpoint, unlockStoryBoss, rewardChoices } from '../src/campaign';
import {playableRoster,playableBoss} from '../src/roster';
import { STORY_ENEMIES, storyEnemyDef } from '../src/story-enemies';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { Brain } from '../src/ai';
import { EMPTY_INTENT } from '../src/input';
import { makeProjectile } from '../src/projectiles';
import { resolveSkills } from '../src/skills';

test('campaign is finite with 20 populated encounters, four named bosses and an ending', () => {
  assert.equal(CAMPAIGN.length, 5); assert.equal(STORY_ENCOUNTERS, 20);
  const bosses: string[] = [];
  CAMPAIGN.forEach((c,i) => {
    assert.ok(c.intro.length > 50 && c.outro.length > 50);
    c.encounters.forEach((e,j) => {
      const queue = encounterQueue(i,j); assert.ok(queue.length);
      assert.ok(queue.every(s => s.enemy && STORY_ENEMIES[s.enemy]));
      if(e.boss) { bosses.push(e.boss); assert.equal(queue[0].role, 'boss'); }
      queue.pop(); assert.notDeepEqual(queue, encounterQueue(i,j), 'queues are fresh on retry');
    });
  });
  assert.deepEqual(bosses, ['warden','sevrin','glasswitch','regent']);
  assert.deepEqual(encounterQueue(5,0), []);
});

test('chapter saves validate input and preserve unlocked chapters across replay', () => {
  const store = new Map<string,string>(); const old = globalThis.localStorage;
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)},configurable:true});
  try {
    saveStoryCheckpoint(3,'kade');saveStoryCheckpoint(0,'ronin');
    assert.equal(readStorySave()?.chapter,0);assert.equal(readStorySave()?.unlocked,3);
    saveStoryCheckpoint(4,'sora',true);assert.equal(readStorySave()?.completed,true);
    store.set('little-fighter.story.v1', '{"version":1,"chapter":4,"unlocked":4,"fighter":"sora","completed":true}');
    assert.deepEqual(readStorySave()?.bosses,['warden','glasswitch','regent'],'completed older saves keep earned boss unlocks');
    store.set('little-fighter.story.v1', '{"version":1,"chapter":99,"unlocked":99,"fighter":"sora"}');
    assert.equal(readStorySave(),null);
  } finally { Object.defineProperty(globalThis,'localStorage',{value:old,configurable:true}); }
});

test('boss victories persist across runs and add balanced playable boss bodies',()=>{
 const store=new Map<string,string>(),old=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)},configurable:true});
 try{
  saveStoryCheckpoint(1,'kade');assert.equal(playableRoster().length,1);
  assert.equal(unlockStoryBoss('warden'),true);assert.equal(unlockStoryBoss('warden'),false);
  assert.deepEqual(readStorySave()?.bosses,['warden']);
  const roster=playableRoster();assert.equal(roster.length,2);
  const boss=roster.at(-1)!;assert.equal(boss.name,'Morrow');assert.equal(boss.spriteId,'enemy-warden');
  assert.ok(boss.maxHp<storyEnemyDef('warden').maxHp);
  assert.equal(boss.kit['D>J'].name,playableBoss('warden').kit['D>J'].name);
  saveStoryCheckpoint(0,'ronin');assert.deepEqual(readStorySave()?.bosses,['warden']);
 }finally{Object.defineProperty(globalThis,'localStorage',{value:old,configurable:true});}
});

test('a run gets three distinct rewards and variant escorts without changing the boss',()=>{
 const choices=rewardChoices(338,2,1);assert.equal(new Set(choices).size,3);
 assert.deepEqual(choices,rewardChoices(338,2,1));
 const healthy=rewardChoices(338,2,1,1,100);assert.ok(!healthy.includes('battlebrew')&&!healthy.includes('stormseal'));
 const original=encounterQueue(3,1),variants=new Set<string>();
 for(let seed=1;seed<=20;seed++){
  const q=encounterQueue(3,1,seed);assert.equal(q.length,original.length);
  variants.add(q.map(e=>e.enemy).join(','));
 }
 assert.ok(variants.size>1);assert.equal(encounterQueue(3,3,713)[0].enemy,'glasswitch');
});

test('melee story enemies stand their ground; ranged retreats are bounded and stop at melee range', () => {
  const hero = new Fighter('Hero',CHARACTERS[0],600,410,-1);
  for (const kind of ['raider','bruiser','pikeguard','warden'] as const) {
    const mob = new Fighter('Mob',storyEnemyDef(kind),550,410,1);const ai=new Brain(12,'normal',STORY_ENEMIES[kind]);
    for(let t=0;t<120;t++){ const it=ai.think(mob,hero);assert.notEqual(it.moveX,-1,kind);assert.equal(it.moveZ,0,kind); }
    hero.invuln=60;assert.notEqual(ai.think(mob,hero).moveX,-1);hero.invuln=0;
  }
  const mob=new Fighter('Ranged',storyEnemyDef('slinger'),500,410,1),ai=new Brain(77,'normal',STORY_ENEMIES.slinger);
  let retreats=0;for(let t=0;t<120;t++)if(ai.think(mob,hero).moveX===-1)retreats++;
  assert.ok(retreats<=12,`only a brief retreat, got ${retreats} ticks`);
  hero.x=540;for(let t=0;t<30;t++)assert.notEqual(ai.think(mob,hero).moveX,-1);
});

test('boss and caster skills have distinct projectiles and readable eruption patterns', () => {
  for(const kind of ['cinder','glasswitch','regent'] as const){
    const boss=new Fighter(kind,storyEnemyDef(kind),500,410,1);boss.startMove('D>A',boss.def.kit['D>A']);
    const shot=makeProjectile(boss);assert.equal(shot.caster,`enemy-${kind}`);assert.ok(shot.damage>0);
    if(kind==='regent')assert.equal(shot.homing,true);
    if(kind==='cinder')assert.equal(shot.effect,'burn');
  }
  const regent=new Fighter('Nacre',storyEnemyDef('regent'),500,410,1),hero=new Fighter('Hero',CHARACTERS[0],700,410,-1);
  regent.startMove('D^A',regent.def.kit['D^A']);regent.wantsGeyser=true;
  const hazards=resolveSkills([regent,hero],(a,b)=>a!==b,[],()=>{}).hazards;
  assert.equal(hazards.length,3);assert.ok(hazards.every(h=>(h.delay??0)>=40));
  regent.hp=regent.maxHp*.4;regent.wantsGeyser=true;
  assert.equal(resolveSkills([regent,hero],(a,b)=>a!==b,[],()=>{}).hazards.length,5);
});

test('every boss skill returns to neutral with finite startup and recovery', () => {
  for(const kind of ['warden','glasswitch','regent'] as const)for(const cmd of STORY_ENEMIES[kind].commands){
    const f=new Fighter(kind,storyEnemyDef(kind),500,410,1);f.startMove(cmd,f.def.kit[cmd]);
    assert.ok((f.attacking?.startup??0)>=20,`${kind} telegraph`);
    for(let t=0;t<220;t++)f.update(EMPTY_INTENT);
    assert.equal(f.state,'idle',`${kind} ${cmd}`);
  }
});
