import test from 'node:test';
import { EMPTY_INTENT } from '../src/input';
import assert from 'node:assert/strict';
import {CAMPAIGN,RELICS,readStorySave,storyEncounter} from '../src/campaign';
import {readActiveStory} from '../src/story-checkpoint';
import {CHARACTERS} from '../src/characters';
import {Fighter} from '../src/fighter';
import {objectiveTargets,storyObjectiveComplete} from '../src/story-objectives';
import {STORY_RESCUES} from '../src/story-allies';
import {rosterKey} from '../src/roster';

/** Drive combat wins separately from the story state machine; objectives still advance normally. */
function clearEnemies(g:any){g.stage.queue=[];g.stage.reserve=[];g.stage.spawnCd=0;g.fighters=g.fighters.filter((f:Fighter)=>g.teamOf(f)===0);}
function completeEvent(g:any){
 const event=g.objective;assert.ok(event);
 clearEnemies(g);
 // No objective can silently resolve just because its guards have fallen.
 g.updateStage();assert.equal(g.story.card,null);
 if(event.kind==='pumps'||event.kind==='crossing'){
  g.player.x=event.zone.x;g.player.z=event.zone.z;g.player.y=0;
  for(let i=0;i<1440&&!storyObjectiveComplete(event);i++)g.updateStoryEvent();
 }else{
  for(let attempt=0;attempt<4&&!storyObjectiveComplete(event);attempt++){
   for(const prop of objectiveTargets(event)){g.hitStoryProp(prop.id,{});g.hitStoryProp(prop.id,{});}
   g.updateStoryEvent();
   if(event.kind==='anchors'){assert.ok(g.stage.queue.length,'each intact anchor releases its guard group');clearEnemies(g);g.updateStoryEvent();}
   if(event.kind==='cooling'){g.player.x=1400;g.player.z=418;g.updateStoryEvent();}
  }
 }
 assert.equal(storyObjectiveComplete(event),true,`${event.kind} completes through its objective update`);
 g.updateStage();
}

test('Kade’s complete journey recruits five heroes, changes leaders, resolves five events and returns home before results',async()=>{
 const oldWindow=globalThis.window,oldStorage=globalThis.localStorage,oldFetch=globalThis.fetch;
 const store=new Map<string,string>();
 Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true});
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},configurable:true});
 globalThis.fetch=async()=>({ok:false} as Response);
 try{
  const {Game}=await import('../src/game');
  const make=()=>{const g:any=new Game({getContext:()=>({})} as unknown as HTMLCanvasElement);for(const method of ['fx','fxStop','say','burst','punchCam'])g[method]=()=>{};return g;};
  let g=make();g.beginLocal('story');g.phase='fight';g.reset();
  assert.equal(rosterKey(g.player.def),'kade');assert.deepEqual(readStorySave()?.heroes,['kade']);
  const assertSaved=()=>{const p=readActiveStory();assert.ok(p);assert.equal(p.run.chapter,g.story.chapter);assert.equal(p.run.encounter,g.story.encounter);assert.equal(p.run.card?.kind,g.story.card?.kind);};
  assertSaved();assert.equal(g.story.phase,'opening');assert.equal(g.story.card.scene,'greeting');
  g.advanceStory();assert.equal(g.story.card,null);g.skipStoryWalk();assert.equal(g.story.card.scene,'theft');g.advanceStory();assert.equal(g.story.phase,'campaign');
  const ticks=g.tick;g.storyReading=true;g.update();assert.equal(g.tick,ticks,'the field guide freezes simulation');g.storyReading=false;
  for(let chapter=0;chapter<CAMPAIGN.length;chapter++){
   assert.equal(g.story.card.kind,'intro');g.advanceStory();
   for(let encounter=0;encounter<4;encounter++){
    if(encounter>0){
     if(encounter===1){assert.equal(g.story.card.kind,'route');g.advanceStory();assert.equal(g.story.card.kind,'route');g.chooseStoryRoute(chapter%2?'challenge':'refuge');assertSaved();}
     if(chapter===4&&encounter===3){
      assert.equal(g.story.card.kind,'camp-talk');g.advanceStory();assert.equal(g.story.card.kind,'camp');
      g.chooseStoryCamp('mend','isana');assert.equal(rosterKey(g.player.def),'isana');assert.equal(g.story.finalCampDone,true);assertSaved();
     }
     assert.equal(g.story.card.kind,'boss');g.advanceStory();
    }
    assert.equal(g.story.chapter,chapter);assert.equal(g.story.encounter,encounter);
    g.updateStage();const e=storyEncounter(chapter,encounter,g.story.routes[chapter]);
    assert.ok(g.stage.queue.length||g.objective?.kind==='anchors');assertSaved();
    if(encounter===0){
     const captive=g.captives[0];assert.ok(captive);const identity=STORY_RESCUES[chapter].fighter;
     assert.ok(!readStorySave()?.heroes.includes(identity as any),'a captive is not unlocked before the area is cleared');
     g.player.x=captive.fighter.x-28;g.player.z=captive.fighter.z;g.player.facing=1;
     for(const state of ['punch1','punch2']){g.player.state=state;g.player.t=g.player.getSpec(state).startup;g.player.hitRegistered=false;g.player.hitVictims.clear();g.freeCaptivesWithMelee();}
     assert.equal(g.story.allies.length,chapter+1);assert.equal(g.captives.length,0);
     assert.equal(new Set([rosterKey(g.player.def),...g.story.allies.map((a:any)=>a.fighter)]).size,chapter+2);
     g.updateStoryEvent();assert.equal(g.story.card.kind,'recruitment');assert.equal(g.story.card.scene,identity);g.advanceStory();assert.equal(g.story.card,null);
     assert.ok(!readStorySave()?.heroes.includes(identity as any),'rescue dialogue does not commit an unfinished fight');
    }
    if(encounter===2)completeEvent(g);
    else{
     if(e.rule==='gauntlet'){
      assert.ok(g.stage.reserve.length);g.stage.queue=[];g.updateStage();assert.ok(g.stage.queue.length);assert.equal(g.stage.reserve.length,0);assert.equal(g.story.card,null);
     }
     clearEnemies(g);g.updateStage();
    }
    if(chapter===4&&encounter===3){assert.equal(g.story.card.kind,'finale-report');assert.equal(g.story.card.rewards,undefined);assertSaved();continue;}
    assert.equal(g.story.card.kind,'reward');assertSaved();
    if(encounter===0)assert.ok(readStorySave()?.heroes.includes(STORY_RESCUES[chapter].fighter as any));
    if(encounter===1&&chapter%2)assert.equal(g.story.card.rewards.length,4);
    if(chapter===0&&encounter===0){const previous=g.story.card.rewards.join(',');g.rerollStoryReward();assert.notEqual(g.story.card.rewards.join(','),previous);assertSaved();}
    const id=g.story.card.rewards.includes('ironheart')?'ironheart':g.story.card.rewards[0],before=g.story.relics.length;
    g.chooseStoryReward(id);g.chooseStoryReward(id);assert.equal(g.story.relics.length,before+1);assert.equal(g.story.card,null);assert.ok(g.story.gateX!==null);assertSaved();
    if(chapter===0&&encounter===2){
     const hp=g.player.hp,maxHp=g.player.maxHp,mp=g.player.mp,damage=g.player.def.kit['D>A'].damage,previous=g;
     g=make();assert.equal(g.resumeStory(),true);assert.equal(g.player.hp,hp);assert.equal(g.player.maxHp,maxHp);assert.equal(g.player.mp,mp);assert.equal(g.player.def.kit['D>A'].damage,damage);assert.equal(g.story.score,previous.story.score);assert.deepEqual(g.story.relics,previous.story.relics);
    }
    g.advanceStory();assertSaved();
   }
   if(chapter<4){
    assert.equal(g.story.card.kind,'transition');g.advanceStory();assert.equal(g.story.card.kind,'camp-talk');g.advanceStory();assert.equal(g.story.card.kind,'camp');assertSaved();
    const edges=g.story.relics.filter((id:string)=>id==='edge').length,leader=STORY_RESCUES[chapter].fighter;
    const preparation=edges<RELICS.edge.cap?'train':'mend';
    g.chooseStoryCamp(preparation,leader);g.chooseStoryCamp(preparation,leader);
    assert.equal(rosterKey(g.player.def),leader);assert.ok(g.story.allies.some((a:any)=>a.fighter==='kade'));
    assert.equal(g.story.relics.filter((id:string)=>id==='edge').length,preparation==='train'?edges+1:edges);assertSaved();
   }
  }
  assert.equal(g.story.complete,false);assert.equal(g.results,null,'beating Nacre does not skip the Harbor ending');
  g.advanceStory();assert.equal(g.story.phase,'epilogue');assert.equal(g.arena,'harbor');assert.equal(g.story.card.scene,'return');assertSaved();
  g.advanceStory();assert.equal(g.story.card,null);g.updateBrawlEnd();assert.equal(g.results,null);assert.equal(g.koTimer,0);
  const interact = () => g.updatePeacefulStory({...EMPTY_INTENT,attack:true});
  g.player.x=1180;g.player.z=410;interact();assert.equal(g.story.card,null,'bell cannot end an unfinished rescue');
  g.player.x=475;interact();assert.equal(g.story.sceneStep,'guide');assertSaved();
  g=make();assert.equal(g.resumeStory(),true);assert.equal(g.story.sceneStep,'guide');
  g.player.x=980;interact();assert.equal(g.story.card,null,'boat cannot dock without following the light');
  for(let i=0;i<400;i++){g.player.x=Math.min(980,g.boatX+75);g.updatePeacefulStory(EMPTY_INTENT);}
  interact();assert.equal(g.story.card.scene,'moored');assertSaved();g.advanceStory();
  g.player.x=1180;interact();assert.equal(g.story.card.kind,'ending');assert.equal(g.story.complete,false);g.advanceStory();
  assert.equal(g.results.outcome,'clear');assert.equal(g.results.wave,20);assert.equal(g.results.storySummary.allies,5);assert.ok(g.results.storySummary.score>0);assert.equal(readActiveStory(),null);
  assert.equal(readStorySave()?.completed,true);assert.equal(readStorySave()?.heroes.length,6);assert.equal(readStorySave()?.bosses.length,4);assert.equal(readStorySave()?.clears,1);
  g.finishBattle();assert.equal(readStorySave()?.clears,1,'a repeated result render cannot record a second clear');
  g.restartBattle();assert.equal(g.story.chapter,0);assert.equal(g.story.relics.length,0);
  const fresh=new Fighter('Fresh',CHARACTERS[0],0,400,1);assert.equal(fresh.maxHp,CHARACTERS[0].maxHp);
 }finally{Object.defineProperty(globalThis,'window',{value:oldWindow,configurable:true});Object.defineProperty(globalThis,'localStorage',{value:oldStorage,configurable:true});globalThis.fetch=oldFetch;}
});
