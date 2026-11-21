import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, HERO_IDS } from '../src/characters';
import { Fighter } from '../src/fighter';
import { emptyStats } from '../src/brawl';
import { BOSS_UNLOCKS, createStoryRun, readStorySave, saveStoryCheckpoint, unlockStoryHero, unlockStoryBoss, rewardCard, campCard, specialStoryCard, transitionCard, type RelicId } from '../src/campaign';
import { playableRoster, fighterDef, rosterKey } from '../src/roster';
import { rescuedAlly, companionFromFighter, allyFighter, uniqueAllies, STORY_RESCUES } from '../src/story-allies';
import { applyRelicModifiers } from '../src/relics';
import { captureStoryCheckpoint, persistStoryCheckpoint, validateStoryCheckpoint, CAMPAIGN_REVISION } from '../src/story-checkpoint';

function storage(fail=false){
 const old=globalThis.localStorage,store=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>{if(fail)throw Error('unavailable');return store.get(k)??null;},setItem:(k:string,v:string)=>{if(fail)throw Error('unavailable');store.set(k,v);},removeItem:(k:string)=>store.delete(k)}});
 return {store,restore:()=>Object.defineProperty(globalThis,'localStorage',{configurable:true,value:old})};
}
const make=(id='kade')=>new Fighter('You',fighterDef(id)!,300,418,1);
const snapshot=(run=createStoryRun('journey',718),fighter=make())=>captureStoryCheckpoint(run,fighter,emptyStats(),{wave:run.chapter*4+run.encounter+1,cleared:run.chapter*4+run.encounter,wraiths:8},120,rosterKey(fighter.def))!;
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const close=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} ≠ ${expected}`);

test('fresh progression starts with Kade; recruitment persists once without restricting Training or versus',()=>{
 const mem=storage();try{
  assert.deepEqual(playableRoster().map(rosterKey),['kade']);assert.equal(mem.store.size,0);
  assert.equal(playableRoster(true,true).length,10);
  assert.deepEqual(playableRoster(false).map(rosterKey),CHARACTERS.map(c=>c.id));
  assert.deepEqual(playableRoster(true,false,false).map(rosterKey),CHARACTERS.map(c=>c.id));
  for(const hero of ['ronin','bastion','sora','kaito','isana']){assert.equal(unlockStoryHero(hero),true);assert.equal(unlockStoryHero(hero),false);}
  assert.equal(unlockStoryHero('unknown'),false);
  assert.deepEqual(readStorySave()?.heroes,HERO_IDS);
  assert.equal(unlockStoryBoss('warden'),true);assert.equal(playableRoster().length,7);
  assert.equal(playableRoster(true,false,false).length,7,'local versus retains earned bosses');
  assert.equal(playableRoster(false).length,6,'online keeps stable base roster');
  saveStoryCheckpoint(0,'kade');assert.equal(readStorySave()?.heroes.length,6);assert.deepEqual(readStorySave()?.bosses,['warden']);
 }finally{mem.restore();}
});

test('legacy profiles retain all heroes, records and boss unlocks; malformed profiles do not unlock fighters',()=>{
 const mem=storage();try{
  const key='little-fighter.story.v1';
  for(const version of [1,2]){
   mem.store.set(key,JSON.stringify({version,chapter:4,unlocked:4,fighter:'isana',completed:true,bosses:['warden','sevrin'],bestScore:7300,clears:2,discoveries:['edge','tidecharm']}));
   assert.deepEqual(readStorySave()?.heroes,HERO_IDS);assert.equal(readStorySave()?.bestScore,7300);assert.equal(readStorySave()?.clears,2);assert.deepEqual(readStorySave()?.discoveries,['edge','tidecharm']);
   saveStoryCheckpoint(0,'kade');assert.equal(JSON.parse(mem.store.get(key)!).version,3);assert.deepEqual(readStorySave()?.heroes,HERO_IDS);
  }
  mem.store.set(key,JSON.stringify({version:2,chapter:99,unlocked:99,fighter:'kade'}));assert.equal(readStorySave(),null);assert.deepEqual(playableRoster().map(rosterKey),['kade']);
 }finally{mem.restore();}
});

test('every hero and boss can move between leader and companion without replaying relic pickups',()=>{
 const relics:RelicId[]=[...Array<RelicId>(5).fill('ironheart'),...Array<RelicId>(4).fill('deepwell'),...Array<RelicId>(4).fill('edge'),...Array<RelicId>(3).fill('spellthread'),'battlebrew','stormseal','secondwind'];
 for(const key of [...HERO_IDS,...BOSS_UNLOCKS.map(b=>`enemy-${b}`)]){
  const f=make(key);f.hp=f.maxHp*.35;f.hpCap=f.maxHp*.62;f.mp=f.maxMp*.2;f.ultimateCharge=13;f.weapon='bat';f.weaponHp=8;
  const baseDamage=f.def.punchDamage[0],stats={...emptyStats(),damage:57,taken:23};
  applyRelicModifiers(f,relics);close(f.hp/f.maxHp,.35);close(f.hpCap/f.maxHp,.62);close(f.mp/f.maxMp,.2);assert.equal(f.ultimateCharge,13);
  const state=companionFromFighter(f,stats),ally=allyFighter(state,0,418),rebuilt=make(key);
  Object.assign(rebuilt,{hp:ally.hp,hpCap:ally.hpCap,mp:ally.mp,ultimateCharge:ally.ultimateCharge,weapon:ally.weapon,weaponHp:ally.weaponHp});
  applyRelicModifiers(rebuilt,relics);
  close(rebuilt.hp,f.hp);close(rebuilt.hpCap,f.hpCap);close(rebuilt.mp,f.mp);assert.equal(rebuilt.ultimateCharge,13);assert.equal(rebuilt.weapon,'bat');assert.equal(rebuilt.weaponHp,8);
  assert.equal(rebuilt.def.punchDamage[0],f.def.punchDamage[0]);assert.equal(state.stats.damage,57);assert.equal(fighterDef(key)!.punchDamage[0],baseDamage);
 }
 const fallen=make('sora');fallen.hp=0;fallen.hpCap=20;applyRelicModifiers(fallen,['ironheart','battlebrew','secondwind']);assert.equal(fallen.hp,0,'modifiers cannot revive an incoming leader');
});

test('party identities stay unique across recruitment and leader switches',()=>{
 const ronin=rescuedAlly(STORY_RESCUES[0].id),kade=companionFromFighter(make(),emptyStats());
 assert.equal(ronin.fighter,'ronin');assert.equal(kade.fighter,'kade');
 assert.deepEqual(uniqueAllies([ronin,{...ronin,id:'leader-ronin'},kade],'kade').map(a=>a.fighter),['ronin']);
 assert.deepEqual(uniqueAllies([ronin,kade],'ronin').map(a=>a.fighter),['kade']);
});

test('detached encounter snapshots preserve resources when storage is unavailable',()=>{
 const mem=storage(true);try{
  const run=createStoryRun('journey',909);run.routes[0]='challenge';run.relics=['secondwind'];run.allies=[rescuedAlly('harbor-scout')];run.card=null;
  const f=make();f.hp=42;f.hpCap=61;f.mp=17;f.ultimateCharge=22;f.weapon='bat';f.weaponHp=7;
  const p=snapshot(run,f);assert.equal(persistStoryCheckpoint(p),false);
  run.relics.push('battlebrew');run.allies[0].hp=0;run.revived=true;f.hp=0;
  const restored=validateStoryCheckpoint(p)!;assert.ok(restored);assert.equal(restored.hp,42);assert.equal(restored.hpCap,61);assert.equal(restored.mp,17);assert.equal(restored.charge,22);assert.equal(restored.weaponHp,7);assert.equal(restored.run.allies[0].hp,fighterDef('ronin')!.maxHp);assert.equal(restored.run.revived,false);assert.deepEqual(restored.run.relics,['secondwind']);assert.equal(restored.run.seed,909);
 }finally{mem.restore();}
});

test('revision 3 companions retain historical identities and remove duplicate controlled heroes',()=>{
 const run=createStoryRun('veteran',718);run.card=null;run.relics=['edge'];
 const oldKade=companionFromFighter(make(),emptyStats(),'harbor-scout');run.allies=[oldKade];
 const p:any=snapshot(run);p.revision=3;delete p.run.phase;delete p.run.finalCampDone;delete p.run.sceneStep;delete p.run.seenRecruits;delete p.run.allies[0].fighter;
 const same=validateStoryCheckpoint(p)!;assert.ok(same);assert.equal(same.revision,CAMPAIGN_REVISION);assert.deepEqual(same.run.allies,[]);assert.equal(same.run.phase,'campaign');assert.deepEqual(same.run.relics,['edge']);
 p.fighter='ronin';const other=validateStoryCheckpoint(p)!;assert.equal(other.run.allies[0].fighter,'kade','old Kade is never silently changed into Ronin');
 p.run.allies.push(clone(p.run.allies[0]));assert.equal(validateStoryCheckpoint(p)?.run.allies.length,1,'legacy duplicate entries are reconciled');
});

test('new narrative and camp checkpoints rebuild trusted cards and preserve progression state',()=>{
 const run=createStoryRun('journey',718);run.phase='opening';run.sceneStep='greeting';run.card=specialStoryCard('opening','greeting',run);
 for(const step of ['greeting','theft'] as const){run.sceneStep=step;run.card=specialStoryCard('opening',step,run);const p=snapshot(run);p.run.card!.title='<script>bad</script>';assert.notEqual(validateStoryCheckpoint(p)?.run.card?.title,p.run.card!.title);}
 run.phase='campaign';run.sceneStep='theft';run.allies=[rescuedAlly('harbor-scout')];run.seenRecruits=['ronin'];run.card=specialStoryCard('recruitment','ronin',run);assert.equal(validateStoryCheckpoint(snapshot(run))?.run.card?.scene,'ronin');
 run.chapter=4;run.encounter=2;run.card=campCard(run);assert.equal(validateStoryCheckpoint(snapshot(run))?.run.card?.kind,'camp');
 run.encounter=3;run.finalCampDone=true;run.card=specialStoryCard('finale-report','',run);assert.equal(validateStoryCheckpoint(snapshot(run))?.run.finalCampDone,true);
 run.phase='epilogue';run.sceneStep='return';run.card=specialStoryCard('epilogue-talk','return',run);assert.equal(validateStoryCheckpoint(snapshot(run))?.run.phase,'epilogue');
 run.sceneStep='home';run.card=specialStoryCard('epilogue-talk','ronin',run);assert.equal(validateStoryCheckpoint(snapshot(run))?.run.card?.scene,'ronin');
 run.complete=true;run.card=transitionCard(run);assert.equal(validateStoryCheckpoint(snapshot(run))?.run.complete,true);
});

test('cleared legacy rewards remain cleared and malformed phases or scene identities are rejected',()=>{
 const run=createStoryRun('journey',718,4);run.encounter=3;run.card=rewardCard(run,.5,20);run.card.unlockHeroes=['isana'];
 const p:any=snapshot(run);p.cleared=20;p.revision=3;delete p.run.phase;delete p.run.sceneStep;delete p.run.seenRecruits;delete p.run.finalCampDone;
 const restored=validateStoryCheckpoint(p)!;assert.ok(restored);assert.equal(restored.cleared,20);assert.equal(restored.run.card?.kind,'reward');assert.deepEqual(restored.run.card?.rewards,run.card.rewards);assert.equal(restored.run.finalCampDone,true);
 const fresh=snapshot();for(const change of [(v:any)=>v.run.phase='unknown',(v:any)=>v.run.sceneStep='unknown',(v:any)=>v.run.seenRecruits=['ronin','ronin'],(v:any)=>{v.run.phase='epilogue';},(v:any)=>{v.run.phase='opening';v.run.card=specialStoryCard('opening','<script>');}]){const bad=clone(fresh);change(bad);assert.equal(validateStoryCheckpoint(bad),null);}
});
