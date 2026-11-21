import test from 'node:test';
import assert from 'node:assert/strict';
import {setMaxListeners} from 'node:events';
import {chapterCard,campCard,saveStoryCheckpoint,unlockStoryHero,unlockStoryBoss,readStorySave,type StoryDifficulty,type RelicId} from '../src/campaign';
import {readActiveStory} from '../src/story-checkpoint';
import {rescuedAlly,STORY_RESCUES} from '../src/story-allies';
import {HERO_IDS} from '../src/characters';
import {Fighter} from '../src/fighter';
import {fighterDef,rosterKey} from '../src/roster';
import {applyRelic} from '../src/relics';
import {makeProjectile} from '../src/projectiles';
import {WEAPONS} from '../src/weapons';
import {emptyStats} from '../src/brawl';

async function fixture(run:(make:()=>any,storage:{store:Map<string,string>;fail:boolean;profileWrites:number})=>Promise<void>|void){
 const oldWindow=globalThis.window,oldStorage=globalThis.localStorage,oldFetch=globalThis.fetch;
 const storage={store:new Map<string,string>(),fail:false,profileWrites:0};
 const target=new EventTarget();setMaxListeners(100,target);Object.defineProperty(globalThis,'window',{value:target,configurable:true});
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>{if(storage.fail)throw Error('storage unavailable');return storage.store.get(k)??null;},setItem:(k:string,v:string)=>{if(storage.fail)throw Error('storage unavailable');if(k==='little-fighter.story.v1')storage.profileWrites++;storage.store.set(k,v);},removeItem:(k:string)=>{if(storage.fail)throw Error('storage unavailable');storage.store.delete(k);}},configurable:true});
 globalThis.fetch=async()=>({ok:false} as Response);
 try{const {Game}=await import('../src/game');const make=()=>{const g:any=new Game({getContext:()=>({})} as unknown as HTMLCanvasElement);for(const method of ['fx','fxStop','say','burst','punchCam'])g[method]=()=>{};return g;};await run(make,storage);}
 finally{Object.defineProperty(globalThis,'window',{value:oldWindow,configurable:true});Object.defineProperty(globalThis,'localStorage',{value:oldStorage,configurable:true});globalThis.fetch=oldFetch;}
}
function combat(g:any,difficulty:StoryDifficulty='journey',chapter=0,encounter=0){
 g.storyDifficulty=difficulty;g.beginLocal('story');g.phase='fight';g.reset();
 g.story.phase='campaign';g.story.chapter=chapter;g.story.encounter=encounter;g.story.card=null;g.player.x=300;g.player.z=418;
 g.stage.wave=chapter*4+encounter;g.stage.cleared=g.stage.wave;
}
function addBuild(g:any,ids:RelicId[]){g.story.relics=[...ids];for(const id of ids)applyRelic(g.player,id);}
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('Journey retry restores the exact entrance and discards failed-attempt changes with or without storage',async()=>fixture((make,storage)=>{
 for(const unavailable of [false,true]){
  storage.store.clear();storage.fail=false;
  const g=make();combat(g,'journey',1,0);
  addBuild(g,['ironheart','deepwell','edge','secondwind']);g.story.routes[0]='challenge';g.story.score=1275;g.story.challenges=2;g.story.rerolls=3;g.story.revived=false;
  g.story.allies=[rescuedAlly('harbor-scout')];g.story.allies[0].hp=37;g.story.allies[0].mp=19;g.story.allies[0].weapon='bat';g.story.allies[0].weaponHp=7;g.restoreCompanions();
  Object.assign(g.player,{hp:61,hpCap:84,mp:23,ultimateCharge:42,weapon:'knife',weaponHp:5});Object.assign(g.statsOf(g.player),{damage:204,taken:62,kills:8,mp:37,picks:2});g.stage.wraiths=8;g.battleTicks=1234;
  storage.fail=unavailable;g.updateStage();
  const entrance=JSON.parse(JSON.stringify(g.storyEntrance));assert.ok(entrance);assert.equal(entrance.run.card,null);
  if(unavailable)assert.equal(g.storySaved,false);else assert.equal(readActiveStory()?.hp,61);
  g.story.relics.push('battlebrew');g.story.revived=true;g.story.score+=999;g.story.routes[1]='refuge';g.story.rerolls=0;
  g.player.mp=0;g.player.weapon=null;g.player.ultimateCharge=0;g.statsOf(g.player).damage=999;g.stage.wraiths+=3;
  const companion=[...g.companions.keys()][0] as Fighter;companion.hp=0;companion.weapon=null;
  g.player.hp=0;g.updateBrawlEnd();assert.ok(g.koTimer>0);g.finishBattle();
  assert.equal(g.results.retryable,true);const writes=storage.profileWrites;
  g.finishBattle();assert.equal(storage.profileWrites,writes,'retryable defeats do not update permanent records');
  assert.equal(g.retryStoryEncounter(),true);assert.equal(g.results,null);assert.equal(g.koTimer,0);assert.equal(g.story.phase,'campaign');
  assert.equal(g.player.hp,entrance.hp);assert.equal(g.player.hpCap,entrance.hpCap);assert.equal(g.player.mp,entrance.mp);assert.equal(g.player.ultimateCharge,entrance.charge);assert.equal(g.player.weapon,entrance.weapon);assert.equal(g.player.weaponHp,entrance.weaponHp);
  assert.deepEqual(g.story.relics,entrance.run.relics);assert.deepEqual(g.story.routes,entrance.run.routes);assert.deepEqual(g.story.allies,entrance.run.allies);assert.equal(g.story.revived,false);assert.equal(g.story.score,1275);assert.equal(g.story.rerolls,3);assert.equal(g.story.seed,entrance.run.seed);assert.equal(g.battleTicks,entrance.ticks);
  assert.deepEqual(g.statsOf(g.player),entrance.stats);assert.equal(g.stage.wraiths,8);assert.equal(g.projectiles.length,0);assert.equal(g.hazards.length,0);assert.equal(g.clones.length,0);
  g.updateStage();assert.equal(g.stage.wave,entrance.wave);assert.deepEqual(g.story.metrics,{ticks:0,taken:0,guards:0,skills:0});
  assert.equal(g.retryStoryEncounter(),false,'a live fight cannot trigger another retry');
 }
}));

test('Veteran and Tempest defeat finalize once, retain unlocks and restart from Act 1',async()=>fixture((make,storage)=>{
 for(const difficulty of ['veteran','tempest'] as const){
  storage.store.clear();saveStoryCheckpoint(4,'kade',true);unlockStoryBoss('warden');
  const g=make();combat(g,difficulty,2,0);addBuild(g,['edge']);g.story.score=2110;g.updateStage();assert.equal(g.story.difficulty,difficulty);
  g.player.hp=0;const before=storage.profileWrites;g.updateBrawlEnd();assert.equal(readActiveStory(),null,'a terminal defeat cannot be escaped by leaving during the KO');
  g.finishBattle();assert.equal(g.results.retryable,false);assert.equal(readActiveStory(),null);assert.equal(storage.profileWrites,before+1);assert.equal(g.retryStoryEncounter(),false);
  g.finishBattle();assert.equal(storage.profileWrites,before+1,'a repeated result finalization is harmless');
  assert.deepEqual(readStorySave()?.bosses,['warden']);assert.equal(readStorySave()?.bestScore,2110);
  g.restartBattle();assert.equal(g.story.chapter,0);assert.equal(g.story.encounter,0);assert.equal(g.story.phase,'opening');assert.deepEqual(g.story.relics,[]);
 }
}));

test('camp commits a leader and recovery once, carries personal resources, and never replays relic pickups',async()=>fixture((make)=>{
 const g=make();combat(g);addBuild(g,['ironheart','deepwell','battlebrew','stormseal','secondwind']);g.story.revived=true;
 g.story.chapter=0;g.story.encounter=3;g.story.card=campCard(g.story);
 Object.assign(g.player,{hp:51,hpCap:76,mp:18,ultimateCharge:11,weapon:'knife',weaponHp:4});g.statsOf(g.player).damage=123;
 const incoming=rescuedAlly('harbor-scout');Object.assign(incoming,{hp:42,hpCap:80,mp:20,charge:13,weapon:'bat',weaponHp:7,stats:{...emptyStats(),damage:49}});g.story.allies=[incoming];g.restoreCompanions();
 const max=g.player.maxHp,key=rosterKey(g.player.def),resources={hp:g.player.hp,hpCap:g.player.hpCap,mp:g.player.mp};
 g.chooseStoryCamp('mend','isana');assert.equal(g.story.card.kind,'camp');assert.equal(rosterKey(g.player.def),key);assert.equal(g.player.hp,resources.hp,'a non-recruited leader cannot change the camp');
 g.chooseStoryCamp('attune','ronin');assert.equal(rosterKey(g.player.def),'ronin');assert.equal(g.story.chapter,1);
 const base=fighterDef('ronin')!.maxHp;close(g.player.hp,(42/base)*(base+20)+(base+20)*.2);assert.equal(g.player.ultimateCharge,53,'only camp attunement adds charge; Storm Seal is not replayed');assert.equal(g.player.mp,g.player.maxMp);assert.equal(g.player.weapon,'bat');assert.equal(g.player.weaponHp,7);assert.equal(g.statsOf(g.player).damage,49);assert.equal(g.story.revived,true);
 const old=g.story.allies.find((a:any)=>a.fighter==='kade');assert.ok(old);close(old.hp,Math.min(fighterDef('kade')!.maxHp,resources.hp/max*fighterDef('kade')!.maxHp+Math.ceil(fighterDef('kade')!.maxHp*.35)));assert.equal(old.charge,11);assert.equal(old.weapon,'knife');assert.equal(old.weaponHp,4);assert.equal(old.stats.damage,123);
 const committed={hp:g.player.hp,charge:g.player.ultimateCharge,relics:[...g.story.relics],chapter:g.story.chapter};
 g.chooseStoryCamp('attune','kade');assert.equal(g.player.hp,committed.hp);assert.equal(g.player.ultimateCharge,committed.charge);assert.deepEqual(g.story.relics,committed.relics);assert.equal(g.story.chapter,committed.chapter);
 assert.equal(new Set([rosterKey(g.player.def),...g.story.allies.map((a:any)=>a.fighter)]).size,2);
}));

test('objective contacts accept distinct player swings, shots, throws and clones while ignoring companions',async()=>fixture((make)=>{
 const setup=()=>{const g=make();combat(g,'journey',0,2);g.updateStage();g.stage.queue=[];g.stage.reserve=[];return g;};
 const swing=(g:any,f:Fighter,state:'punch1'|'punch2')=>{const prop=g.objective.props[0];f.x=prop.x-28;f.z=prop.z;f.facing=1;f.state=state;f.t=f.getSpec(state).startup;f.hitRegistered=false;f.hitVictims.clear();g.hitObjectiveMelee();};
 const melee=setup();swing(melee,melee.player,'punch1');assert.equal(melee.objective.props[0].hits,1);melee.player.hitVictims.clear();melee.hitObjectiveMelee();assert.equal(melee.objective.props[0].hits,1,'the same sustained swing is still only one strike');swing(melee,melee.player,'punch2');assert.equal(melee.objective.props[0].hits,0);
 const companion=setup(),friend=new Fighter('Friend',fighterDef('ronin')!,0,418,1);companion.fighters.push(friend);companion.teams.set(friend,0);swing(companion,friend,'punch1');assert.equal(companion.objective.props[0].hits,2);
 const clone=setup(),reflection=new Fighter('Reflection',fighterDef('kade')!,0,418,1);reflection.cloneOf=clone.player;clone.clones=[reflection];swing(clone,reflection,'punch1');assert.equal(clone.objective.props[0].hits,1);
 const shots=setup(),prop=shots.objective.props[0];for(let i=0;i<2;i++){const projectile=makeProjectile(shots.player);Object.assign(projectile,{x:prop.x-22,z:prop.z,y:36,vx:10});shots.projectiles=[projectile];shots.updateProjectiles();assert.equal(prop.hits,1-i);shots.updateProjectiles();assert.equal(prop.hits,1-i);}
 const thrown=setup(),lock=thrown.objective.props[0];for(let i=0;i<2;i++){thrown.weapons=[{kind:'stone',x:lock.x-20,z:lock.z,y:36,vx:10,vy:0,state:'flying',thrower:thrown.player,spin:0,hp:WEAPONS.stone.durability,uses:1}];thrown.updateWeapons();assert.equal(lock.hits,1-i);}
}));


test('hero-led replays never create a captive copy of the leader or an existing companion',async()=>fixture((make,storage)=>{
 for(const hero of HERO_IDS){
  storage.store.clear();for(const key of HERO_IDS)unlockStoryHero(key);
  const g=make();g.beginLocal('story');g.p1Sel=g.roster.findIndex((d:any)=>rosterKey(d)===hero);g.phase='fight';g.reset();g.story.phase='campaign';g.story.card=null;
  if(hero!=='kade')assert.equal(g.story.allies[0].fighter,'kade');
  for(let chapter=0;chapter<5;chapter++){
   g.story.chapter=chapter;g.story.encounter=0;g.spawnStoryCaptive();
   const expected=STORY_RESCUES[chapter].fighter;
   if(expected===hero||g.story.allies.some((a:any)=>a.fighter===expected))assert.equal(g.captives.length,0);
   else{assert.equal(g.captives.length,1);const captive=g.captives[0];g.cutCaptive(captive);g.cutCaptive(captive);}
   const party=[rosterKey(g.player.def),...g.story.allies.map((a:any)=>a.fighter)];assert.equal(new Set(party).size,party.length);
  }
  assert.equal(g.story.allies.length,5);assert.equal(new Set([rosterKey(g.player.def),...g.story.allies.map((a:any)=>a.fighter)]).size,6);
 }
}));

test('pause and choices freeze objective clocks while a story line leaves controls live',async()=>fixture((make)=>{
 const g=make();combat(g,'journey',2,2);g.updateStage();const event=g.objective;assert.ok(event);
 g.paused=true;for(let i=0;i<100;i++)g.update();assert.equal(event.ticks,0);
 g.paused=false;g.storyReading=true;for(let i=0;i<100;i++)g.update();assert.equal(event.ticks,0);
 g.storyReading=false;g.story.card=campCard(g.story);
 for(let i=0;i<100;i++)g.updateFight();assert.equal(event.ticks,0);
 g.story.card=chapterCard(2);g.updateFight();assert.equal(g.story.card,null);
 assert.equal(event.ticks,1,'the first tick plays through narration');
}));
