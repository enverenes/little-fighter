import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGN,RELICS,STORY_DIFFICULTIES,createStoryRun,storyEncounter,encounterQueue,encounterReport,endingText,rewardChoices,saveStoryCheckpoint,readStorySave,recordStoryResult} from '../src/campaign';
import {readActiveStory,saveActiveStory,clearActiveStory} from '../src/story-checkpoint';
import {Fighter} from '../src/fighter';
import {CHARACTERS} from '../src/characters';
import {EMPTY_INTENT} from '../src/input';
import {emptyStats} from '../src/brawl';
import {applyRelic,storyHitDamage,storyGuardReward,storyKillReward,reviveStoryFighter} from '../src/relics';
function storage(){
 const store=new Map<string,string>(),previous=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},configurable:true});
 return {store,restore:()=>Object.defineProperty(globalThis,'localStorage',{value:previous,configurable:true})};
}
const hero=()=>new Fighter('You',CHARACTERS[0],300,418,1);

test('every act offers two distinct roads, a harder elite route and a scripted two-patrol or elite battle',()=>{
 for(let chapter=0;chapter<CAMPAIGN.length;chapter++){
  const c=CAMPAIGN[chapter];assert.equal(c.encounters.length,4);assert.equal(c.routes.length,2);
  const a=storyEncounter(chapter,1,'refuge'),b=storyEncounter(chapter,1,'challenge');assert.notEqual(a.name,b.name);
  const safe=encounterQueue(chapter,1,42,'refuge'),risk=encounterQueue(chapter,1,42,'challenge');
  assert.ok(!safe.some(s=>s.role==='champion'));assert.ok(risk.some(s=>s.role==='champion'));assert.ok(risk.length>safe.length||risk.some(s=>s.enemy!==safe[0].enemy));
  assert.ok(c.encounters.some(e=>e.rule==='gauntlet'||e.rule==='elite'));
  for(const e of c.encounters)assert.ok(e.tip.length>30&&e.challenge.target>0);
 }
 assert.equal(STORY_DIFFICULTIES.journey.ai,'normal');assert.equal(STORY_DIFFICULTIES.tempest.ai,'crazy');
 assert.ok(STORY_DIFFICULTIES.tempest.health>STORY_DIFFICULTIES.veteran.health);
});

test('challenge scoring uses simulation time and real damage, including the exact target boundary',()=>{
 const e=CAMPAIGN[0].encounters[1],m={ticks:e.challenge.target*60,taken:0,guards:0,skills:0};
 const exact=encounterReport(e,m);assert.equal(exact.challenge,true);assert.equal(exact.grade,'S');
 const late=encounterReport(e,{...m,ticks:m.ticks+1});assert.equal(late.challenge,false);assert.equal(exact.score-late.score,250);
 const hurt=encounterReport(CAMPAIGN[0].encounters[2],{...m,taken:35});assert.equal(hurt.challenge,true);
 assert.equal(encounterReport(CAMPAIGN[0].encounters[2],{...m,taken:35.01}).challenge,false);
});

test('relic caps remove exhausted upgrades and elite roads have four distinct options',()=>{
 const collected=Object.entries(RELICS).flatMap(([id,r])=>r.cap<99?Array(r.cap).fill(id):[]) as (keyof typeof RELICS)[];
 const choices=rewardChoices(88,0,0,.4,0,collected,4);
 assert.deepEqual([...choices].sort(),['battlebrew','stormseal']);
 const elite=rewardChoices(88,0,1,.6,20,[],4);assert.equal(elite.length,4);assert.equal(new Set(elite).size,4);
});

test('new relics alter combat rewards and revival without changing other fighters',()=>{
 const f=hero();f.hp=f.hpCap=50;f.mp=0;f.ultimateCharge=0;
 storyKillReward(f,['bloodpearl','bloodpearl']);assert.equal(f.hp,62);
 storyGuardReward(f,['tidecharm']);assert.equal(f.mp,5);assert.equal(f.ultimateCharge,2);
 assert.equal(storyHitDamage(100,['saltguard','saltguard'],true),84);
 assert.ok(Math.abs(storyHitDamage(100,['huntersmark'],false,true)-115)<1e-9);
 assert.equal(storyHitDamage(100,['huntersmark'],false,false),100);
 const cost=CHARACTERS[0].kit['D>A'].mp;applyRelic(f,'spellthread');assert.equal(f.def.kit['D>A'].mp,Math.round(cost*.9));assert.equal(CHARACTERS[0].kit['D>A'].mp,cost);
 f.hp=0;storyKillReward(f,['bloodpearl']);assert.equal(f.hp,0,'kill rewards cannot revive a fallen fighter');const captor=hero();captor.grabbed=f;f.grabbedBy=captor;
 assert.equal(reviveStoryFighter(f,['secondwind'],false),true);assert.ok(f.alive&&f.invuln>0);assert.equal(captor.grabbed,null);
 f.hp=0;assert.equal(reviveStoryFighter(f,['secondwind'],true),false);
});

test('checkpoint round trips choices, build, resources and rewards while rejecting corrupt saves and stored HTML',()=>{
 const mem=storage();try{
  const s=createStoryRun('veteran',484);s.relics=['ironheart','edge','secondwind'];s.routes[0]='challenge';s.revived=true;
  const f=hero();s.relics.forEach(id=>applyRelic(f,id));f.hp=f.hpCap=73;f.mp=18;f.ultimateCharge=44;
  assert.equal(saveActiveStory(s,f,emptyStats(),{wave:0,cleared:0,wraiths:0},17,'ronin'),true);
  const p=readActiveStory()!;assert.equal(p.hp,73);assert.equal(p.mp,18);assert.equal(p.charge,44);assert.deepEqual(p.run.relics,s.relics);assert.equal(p.run.revived,true);
  const key='little-fighter.story-run.v1',raw=JSON.parse(mem.store.get(key)!);
  raw.run.card.title='<img src=x onerror=alert(1)>';mem.store.set(key,JSON.stringify(raw));assert.equal(readActiveStory()?.run.card?.title,CAMPAIGN[0].name);
  raw.run.relics=['unknown'];mem.store.set(key,JSON.stringify(raw));assert.equal(readActiveStory(),null);
  raw.run.relics=s.relics;raw.run.chapter=98;mem.store.set(key,JSON.stringify(raw));assert.equal(readActiveStory(),null);
  mem.store.set(key,'{broken');assert.equal(readActiveStory(),null);clearActiveStory();assert.equal(mem.store.has(key),false);
 }finally{mem.restore();}
});

test('records and route-specific endings survive starting another run',()=>{
 const mem=storage();try{
  saveStoryCheckpoint(4,'ronin',true);recordStoryResult(1234,true,['edge','edge','bloodpearl']);saveStoryCheckpoint(0,'kade');
  assert.equal(readStorySave()?.bestScore,1234);assert.equal(readStorySave()?.clears,1);assert.equal(readStorySave()?.completed,true);assert.deepEqual(readStorySave()?.discoveries,['edge','bloodpearl']);
  const s=createStoryRun();s.chapter=4;const solo=endingText(s);s.routes=['refuge','refuge','challenge','refuge','challenge'];assert.notEqual(endingText(s),solo);assert.match(endingText(s),/people you sheltered/);
 }finally{mem.restore();}
});


test('Spell Thread discounts the actual energy charged when extending a flurry',()=>{
 const f=new Fighter('You',{...CHARACTERS[3],mpRegen:0},300,418,1);applyRelic(f,'spellthread');
 const m=f.def.kit['D^A'];assert.equal(m.archetype,'flurry');assert.equal(m.extraMp,4.5);
 f.startMove('D^A',m);f.mp=20;f.segIndex=(m.hits??3)-2;f.t=2;
 f.update({...EMPTY_INTENT,attack:true});assert.equal(f.extraHits,1);assert.equal(f.mp,15.5);
});
