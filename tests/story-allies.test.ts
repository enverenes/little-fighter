import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS} from '../src/characters';
import {Fighter} from '../src/fighter';
import {STORY_ENEMIES,storyEnemyDef} from '../src/story-enemies';
import {Brain} from '../src/ai';
import {createStoryRun,encounterQueue,chapterCard} from '../src/campaign';
import {STORY_RESCUES,rescuedAlly,rescueDef} from '../src/story-allies';
import {readActiveStory,saveActiveStory} from '../src/story-checkpoint';
import {emptyStats} from '../src/brawl';
import {makeProjectile} from '../src/projectiles';
import {WEAPONS} from '../src/weapons';

test('LF2 crowds engage together; real attacks free friends who fight, follow, persist and recover',async()=>{
 const oldWindow=globalThis.window,oldStorage=globalThis.localStorage,oldFetch=globalThis.fetch,store=new Map<string,string>();
 Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true});
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},configurable:true});
 globalThis.fetch=async()=>({ok:false} as Response);
 try{
  const {Game}=await import('../src/game');
  const make=(start=true)=>{const g:any=new Game({getContext:()=>({})} as unknown as HTMLCanvasElement);for(const m of ['fx','fxStop','say','burst','punchCam'])g[m]=()=>{};if(start){g.beginLocal('story');g.phase='fight';g.reset();g.story.phase='campaign';g.story.card=chapterCard(0);g.player.x=300;g.player.z=418;}return g;};
  let g=make();g.advanceStory();g.updateStage();
  assert.equal(g.captives.length,1);const c=g.captives[0];
  // Outside the old attack-slot bypass distance, all three bots approach simultaneously.
  const mobs=[620,690,760].map((x,i)=>new Fighter(`Mob${i}`,storyEnemyDef('raider'),x,418,-1));
  for(const f of mobs){g.fighters.push(f);g.teams.set(f,1);g.brains.set(f,new Brain(41,'normal',STORY_ENEMIES.raider));}
  for(const f of mobs)assert.equal(g.botIntent(f).moveX,-1,`${f.name} must approach even when another enemy is closer`);
  // At punching range all independent brains can attack on the same tick.
  for(const f of mobs){f.x=g.player.x+20;f.z=g.player.z;}
  g.player.invuln=0;let simultaneous=0;
  for(let tick=0;tick<300;tick++)simultaneous=Math.max(simultaneous,mobs.filter(f=>g.botIntent(f).attack).length);
  assert.equal(simultaneous,3);
  g.fighters=[g.player];g.stage.queue=[];
  const entrance=readActiveStory();assert.equal(entrance?.run.allies.length,0);
  g.player.x=c.fighter.x-28;g.player.z=c.fighter.z;g.player.facing=1;
  g.player.state='punch1';g.player.t=g.player.getSpec('punch1').startup;g.freeCaptivesWithMelee();
  assert.equal(c.ties,1);g.freeCaptivesWithMelee();assert.equal(c.ties,1,'one active swing cuts only one tie');
  g.player.hitRegistered=false;g.player.hitVictims.clear();g.player.state='punch2';g.player.t=g.player.getSpec('punch2').startup;g.freeCaptivesWithMelee();
  assert.equal(g.captives.length,0);assert.equal(g.story.allies.length,1);assert.equal(g.fighters.length,2);
  assert.equal(readActiveStory()?.run.allies.length,0,'a live encounter still retries its original entrance');
  let friend=g.fighters[1];assert.equal(g.rivals(g.player,friend),false);assert.ok(friend.invuln>0);
  g.spawnStageFoe({role:'wraith',enemy:'raider'});const foe=g.fighters[2];friend.invuln=0;friend.x=foe.x-35;friend.z=foe.z;
  assert.equal(g.rivals(friend,foe),true);assert.equal(g.rivals(foe,friend),true);
  assert.equal(g.targetFor(foe),friend,'enemies can target a rescued friend');
  const enemyHp=foe.hp;friend.state='punch1';friend.t=friend.getSpec('punch1').startup;const h=g.findHit(friend,foe);assert.ok(h);g.applyMelee(h);assert.ok(foe.hp<enemyHp,'a friend really damages enemies');
  const heroHp=g.player.hp;assert.equal(g.findHit(friend,g.player),null);assert.equal(g.player.hp,heroHp);
  g.setAllyOrder('follow');g.player.x=500;friend.x=160;const follow=g.botIntent(friend);assert.equal(follow.moveX,1);assert.equal(follow.runX,1);
  g.setAllyOrder('stay');const anchored=friend.x;friend.x+=30;assert.equal(g.botIntent(friend).moveX,-1);friend.x=anchored;
  friend.hp=41;friend.hpCap=48;friend.mp=23;friend.ultimateCharge=17;friend.weapon='bat';friend.weaponHp=WEAPONS.bat.durability-2;
  g.statsOf(friend).damage=29;g.fighters=g.fighters.filter((f:Fighter)=>g.teamOf(f)===0);g.updateStage();assert.equal(g.story.card.kind,'reward');
  assert.equal(readActiveStory()?.run.allies[0].hp,41);
  const previous=g;g=make(false);assert.equal(g.resumeStory(),true);assert.equal(g.story.allyOrder,'stay');friend=g.fighters[1];
  assert.equal(friend.hp,41);assert.equal(friend.hpCap,48);assert.equal(friend.mp,23);assert.equal(friend.ultimateCharge,17);assert.equal(friend.weapon,'bat');assert.equal(g.statsOf(friend).damage,29);
  const id=g.story.card.rewards[0];g.chooseStoryReward(id);g.advanceStory();assert.equal(g.story.encounter,1);friend=g.fighters[1];assert.equal(friend.hp,41);assert.equal(friend.weapon,'bat');
  g.chooseStoryRoute('refuge');g.advanceStory();g.updateStage();assert.ok(g.stage.queue.length>encounterQueue(0,1,g.story.seed,'refuge').length);
  assert.equal(g.story.allies.length,1);assert.equal(g.captives.length,0,'a freed captive cannot spawn again');
  // A fallen friend stays down between areas, then returns at the next act's camp.
  friend.hp=0;g.prepareStoryArea();assert.equal(g.fighters.length,1);assert.equal(g.storyParty[0].hp,0);
  g.story.encounter=3;g.story.card={kind:'camp'};g.chooseStoryCamp('mend');friend=g.fighters[1];
  assert.ok(friend.alive);assert.equal(friend.hp,Math.ceil(friend.maxHp*.5));assert.equal(friend.mp,friend.maxMp);assert.equal(friend.weapon,'bat');
  // The next act offers a different prisoner, with projectile rescue using the ordinary shot pipeline.
  g.advanceStory();g.updateStage();assert.equal(g.captives.length,1);const next=g.captives[0];assert.notEqual(next.rescue.id,c.rescue.id);
  g.fighters=[g.player,friend];g.stage.queue=[];
  for(let hit=0;hit<2;hit++){const p=makeProjectile(g.player);p.x=next.fighter.x-22;p.z=next.fighter.z;p.y=36;p.vx=10;g.projectiles=[p];g.updateProjectiles();}
  assert.equal(g.captives.length,0);assert.equal(g.story.allies.length,2);
  assert.ok(!g.story.allies.some((a:any)=>a.id==='bridge-runner'));
  // Journey defeat keeps the entrance checkpoint even when companions are standing.
  g.player.hp=0;g.updateBrawlEnd();assert.ok(g.koTimer>0);assert.ok(readActiveStory(),'Journey keeps its retry checkpoint');assert.equal(g.story.complete,false);
  assert.equal(previous.story.allies.length,1);
 }finally{Object.defineProperty(globalThis,'window',{value:oldWindow,configurable:true});Object.defineProperty(globalThis,'localStorage',{value:oldStorage,configurable:true});globalThis.fetch=oldFetch;}
});

test('companion saves validate identity, resources and chapter availability, and migrate earlier runs',()=>{
 const old=globalThis.localStorage,store=new Map<string,string>(),key='little-fighter.story-run.v1';
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},configurable:true});
 try{
  const s=createStoryRun('journey',718);s.allies=[rescuedAlly(STORY_RESCUES[0].id)];s.allyOrder='follow';
  const f=new Fighter('You',CHARACTERS[3],300,418,1);saveActiveStory(s,f,emptyStats(),{wave:1,cleared:1,wraiths:3},60,'kade');
  const raw=JSON.parse(store.get(key)!);assert.deepEqual(readActiveStory()?.run.allies,s.allies);assert.equal(readActiveStory()?.run.allyOrder,'follow');
  for(const change of [()=>raw.run.allies.push({...raw.run.allies[0]}),()=>raw.run.allies[0].id='unknown',()=>raw.run.allies[0].hp=999,()=>raw.run.allies[0].stats.damage=-1,()=>raw.run.allies[0]=rescuedAlly(STORY_RESCUES[4].id),()=>raw.run.allyOrder='toString']){
   Object.assign(raw,JSON.parse(JSON.stringify({...JSON.parse(store.get(key)!),run:s})));change();store.set(key,JSON.stringify(raw));assert.equal(readActiveStory(),null);
   saveActiveStory(s,f,emptyStats(),{wave:1,cleared:1,wraiths:3},60,'kade');
  }
  const legacy=JSON.parse(store.get(key)!);legacy.revision=2;delete legacy.run.allies;delete legacy.run.allyOrder;store.set(key,JSON.stringify(legacy));
  assert.deepEqual(readActiveStory()?.run.allies,[]);assert.equal(readActiveStory()?.run.allyOrder,'fight');
  for(const r of STORY_RESCUES)assert.ok(rescueDef(r.id));assert.equal(new Set(STORY_RESCUES.map(r=>r.id)).size,5);
 }finally{Object.defineProperty(globalThis,'localStorage',{value:old,configurable:true});}
});
