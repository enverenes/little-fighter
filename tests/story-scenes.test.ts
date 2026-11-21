import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {CHARACTERS} from '../src/characters';
import {CAMPAIGN,createStoryRun,chapterCard,encounterCard,transitionCard,specialStoryCard,type StoryRun} from '../src/campaign';
import {rescuedAlly,STORY_RESCUES} from '../src/story-allies';
import {playableBoss} from '../src/roster';
import {storyBeats,sceneBackdrop,routeAcknowledgement,companionEpilogueBeats,type DialogueBeat} from '../src/story-scenes';

const kade=CHARACTERS.find(h=>h.id==='kade')!;
function party(run:StoryRun,leader:string){
  run.allies=STORY_RESCUES.filter(r=>r.chapter<=run.chapter&&r.fighter!==leader).map(r=>rescuedAlly(r.id));
}
function readable(beats:DialogueBeat[]){
  assert.ok(beats.length>=3&&beats.length<=6,`expected 3–6 beats, got ${beats.length}`);
  for(const beat of beats){
    assert.ok(beat.speaker&&beat.role);
    assert.ok(beat.line.length>0&&beat.line.length<230,`${beat.line.length} characters: ${beat.line}`);
    if(beat.portrait){
      const path=beat.portrait==='mara'?'public/portraits/mara-journey-v1.png':`public/portraits/${beat.portrait}-cinematic-v1.png`;
      assert.ok(existsSync(path),`portrait exists: ${path}`);
    }
  }
}

test('every act gives every hero a distinct short response and appropriate scenery',()=>{
  for(const hero of CHARACTERS){
    const responses=new Set<string>();
    for(let chapter=0;chapter<CAMPAIGN.length;chapter++){
      const run=createStoryRun('journey',42,chapter),beats=storyBeats(chapterCard(chapter),run,hero);
      readable(beats);const last=beats.at(-1)!;
      assert.equal(last.speaker,hero.name);assert.equal(last.portrait,hero.id);responses.add(last.line);
      assert.ok(existsSync(`public${sceneBackdrop(chapter)}`));
    }
    assert.equal(responses.size,5,`${hero.name} develops across five acts`);
  }
  assert.match(sceneBackdrop(0),/harbor/);
});

test('introductions never describe the selected hero or existing companion as a captive',()=>{
  const captivePhrases=['Ronin is bound','Bastion is chained','Sora is still trying','Kaito lies bound','Isana came here alone'];
  for(const [chapter,rescue] of STORY_RESCUES.entries()){
    const hero=CHARACTERS.find(h=>h.id===rescue.fighter)!,run=createStoryRun('journey',42,chapter);
    const selected=storyBeats(chapterCard(chapter),run,hero).map(b=>b.line).join(' ');
    assert.ok(!selected.includes(captivePhrases[chapter]));
    run.allies=[rescuedAlly(rescue.id)];
    const present=storyBeats(chapterCard(chapter),run,kade).map(b=>b.line).join(' ');
    assert.ok(!present.includes(captivePhrases[chapter]));
  }
});

test('new scene cards dispatch to their own authored exchanges',()=>{
  const run=createStoryRun('journey',42);
  const greeting=storyBeats(specialStoryCard('opening','greeting',run),run,kade);
  const theft=storyBeats(specialStoryCard('opening','theft',run),run,kade);
  readable(greeting);readable(theft);
  assert.equal(greeting[0].speaker,'Mara');
  assert.match(theft.map(b=>b.line).join(' '),/bronze heart/);
  assert.ok(theft.some(b=>b.speaker==='Kade'),'the theft keeps Kade’s response');
  assert.notDeepEqual(greeting,theft);
  for(const rescue of STORY_RESCUES){
    run.chapter=rescue.chapter;run.allies=[rescuedAlly(rescue.id)];
    const beats=storyBeats(specialStoryCard('recruitment',rescue.fighter,run),run,kade);
    readable(beats);assert.equal(beats[0].portrait,rescue.fighter);assert.equal(beats[1].speaker,'Kade');
  }
});

test('boss scenes include the relevant companion only when present',()=>{
  const reactions=['bastion','sora','kaito','isana'];
  for(let chapter=1;chapter<5;chapter++){
    const run=createStoryRun('journey',42,chapter);run.encounter=3;
    const absent=storyBeats(encounterCard(run),run,kade);readable(absent);
    assert.ok(!absent.some(b=>b.portrait===reactions[chapter-1]));
    party(run,kade.id);const beats=storyBeats(encounterCard(run),run,kade);readable(beats);
    assert.ok(beats[0].portrait?.startsWith('enemy-'));
    assert.ok(beats.some(b=>b.portrait===reactions[chapter-1]));
  }
});

test('camp and transition scenes stay readable and acknowledge both roads in every act',()=>{
  for(const hero of CHARACTERS)for(let chapter=0;chapter<5;chapter++)for(const route of ['refuge','challenge'] as const){
    const run=createStoryRun('journey',42,chapter);run.encounter=chapter===4?2:3;run.routes[chapter]=route;party(run,hero.id);
    const camp=storyBeats(specialStoryCard('camp-talk','',run),run,hero);readable(camp);
    assert.ok(camp.some(b=>b.line===routeAcknowledgement(run)));
    if(chapter<4){const transition=storyBeats(transitionCard(run),run,hero);readable(transition);assert.ok(transition.some(b=>b.line===routeAcknowledgement(run)));}
  }
  const run=createStoryRun('journey',42,3);run.routes[3]='refuge';const rescue=routeAcknowledgement(run);run.routes[3]='challenge';assert.notEqual(rescue,routeAcknowledgement(run));
});

test('arrival, optional conversations and final bell resolution are different scenes',()=>{
  const run=createStoryRun('journey',42,4);run.encounter=3;run.phase='epilogue';run.routes.fill('refuge');party(run,'kade');
  const arrival=storyBeats(specialStoryCard('epilogue-talk','return',run),run,kade);
  const ending=storyBeats(transitionCard(run),run,kade);readable(arrival);readable(ending);
  assert.match(arrival.at(-1)!.line,/ring the bell/);
  assert.match(ending[0].line,/restored bell rings/);
  assert.notDeepEqual(arrival,ending);
  for(const hero of CHARACTERS){
    const optional=storyBeats(specialStoryCard('epilogue-talk',hero.id,run),run,kade);
    readable(optional);assert.deepEqual(optional,companionEpilogueBeats(hero.id));
    readable(storyBeats(transitionCard(run),run,hero));
  }
  readable(storyBeats(specialStoryCard('finale-report','',run),run,kade));
});

test('boss replays receive complete shared scenes without requiring a personal hero arc',()=>{
  const run=createStoryRun('journey',42,4);run.encounter=3;
  for(const id of ['warden','sevrin','glasswitch','regent'] as const){
    const hero=playableBoss(id);
    readable(storyBeats(chapterCard(4),run,hero));
    readable(storyBeats(encounterCard(run),run,hero));
    readable(storyBeats(specialStoryCard('camp-talk','',run),run,hero));
    readable(storyBeats(transitionCard(run),run,hero));
  }
});
