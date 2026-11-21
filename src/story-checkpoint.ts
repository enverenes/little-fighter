import { CAMPAIGN, RELICS, BOSS_UNLOCKS, STORY_DIFFICULTIES, createStoryRun, chapterCard, encounterCard, routeCard, campCard, rewardCard, transitionCard, specialStoryCard, type StoryRun, type RelicId, type StoryDifficulty, type RouteId, type StoryCard, type SpecialStoryKind } from './campaign';
import { WEAPONS } from './weapons';
import type { Fighter } from './fighter';
import type { FighterStats } from './brawl';
import { STORY_RESCUES, uniqueAllies, type StoryAlly } from './story-allies';
import { fighterDef } from './roster';
import { HERO_IDS } from './characters';

const KEY='little-fighter.story-run.v1';
// Encounter indexes are stable; older live fights restart at the same entrance.
export const CAMPAIGN_REVISION=4;
export interface StoryCheckpoint {version:1;revision:number;savedAt:number;fighter:string;run:StoryRun;hp:number;hpCap:number;mp:number;charge:number;weapon:Fighter['weapon'];weaponHp:number;weaponUses:number;stats:FighterStats;wave:number;cleared:number;wraiths:number;ticks:number}
const count=(n:unknown,max=10000000):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
const integer=(n:unknown,max:number):n is number=>count(n,max)&&Number.isInteger(n);
const copyStats=(s:FighterStats):FighterStats=>({kills:s.kills,damage:s.damage,taken:s.taken,mp:s.mp,picks:s.picks});
const validStats=(s:FighterStats)=>s&&['kills','damage','taken','mp','picks'].every(k=>count(s[k as keyof FighterStats]));
const validWeapon=(weapon:unknown)=>weapon===null||(typeof weapon==='string'&&Object.prototype.hasOwnProperty.call(WEAPONS,weapon));

/** A detached snapshot also works when browser storage is unavailable. */
export function captureStoryCheckpoint(run:StoryRun,f:Fighter,stats:FighterStats,stage:{wave:number;cleared:number;wraiths:number},ticks:number,fighter:string):StoryCheckpoint|null {
  if(!f.alive)return null;
  return JSON.parse(JSON.stringify({version:1,revision:CAMPAIGN_REVISION,savedAt:Date.now(),fighter,run,hp:f.hp,hpCap:f.hpCap,mp:f.mp,charge:f.ultimateCharge,weapon:f.weapon,weaponHp:f.weaponHp,weaponUses:f.weaponUses,stats:copyStats(stats),wave:stage.wave,cleared:stage.cleared,wraiths:stage.wraiths,ticks} satisfies StoryCheckpoint));
}
export function persistStoryCheckpoint(checkpoint:StoryCheckpoint):boolean {
  try{localStorage.setItem(KEY,JSON.stringify(checkpoint));return true;}catch{return false;}
}
export function saveActiveStory(run:StoryRun,f:Fighter,stats:FighterStats,stage:{wave:number;cleared:number;wraiths:number},ticks:number,fighter:string):boolean {
  const snapshot=captureStoryCheckpoint(run,f,stats,stage,ticks,fighter);
  return snapshot!==null&&persistStoryCheckpoint(snapshot);
}
export function clearActiveStory(){try{localStorage.removeItem(KEY);}catch{/* Storage may be unavailable. */}}
export function readActiveStory():StoryCheckpoint|null {
  try{return validateStoryCheckpoint(JSON.parse(localStorage.getItem(KEY)??'null'));}catch{return null;}
}

/** Validate resources and rebuild narrative from authored data, never stored HTML. */
export function validateStoryCheckpoint(value:unknown):StoryCheckpoint|null {
  try{
    const p=value as StoryCheckpoint,r=p?.run;
    if(p?.version!==1||![2,3,CAMPAIGN_REVISION].includes(p.revision)||typeof p.fighter!=='string'||!fighterDef(p.fighter)||!count(p.savedAt,1e15)||!r||!integer(r.chapter,CAMPAIGN.length-1)||!integer(r.encounter,CAMPAIGN[r.chapter].encounters.length-1)||!integer(r.seed,0x7fffffff)||r.seed===0||!Object.prototype.hasOwnProperty.call(STORY_DIFFICULTIES,r.difficulty))return null;
    if(!Array.isArray(r.relics)||r.relics.length>100||r.relics.some((id:unknown)=>typeof id!=='string'||!Object.prototype.hasOwnProperty.call(RELICS,id)))return null;
    if((Object.keys(RELICS) as RelicId[]).some(id=>r.relics.filter((r:RelicId)=>r===id).length>RELICS[id].cap))return null;
    if(!Array.isArray(r.routes)||r.routes.length!==CAMPAIGN.length||r.routes.some((id:unknown)=>id!==null&&id!=='refuge'&&id!=='challenge'))return null;
    const sourceAllies:StoryAlly[]=p.revision===2?[]:r.allies;
    if(!Array.isArray(sourceAllies)||sourceAllies.length>STORY_RESCUES.length||(p.revision===CAMPAIGN_REVISION&&new Set(sourceAllies.map(a=>a?.id)).size!==sourceAllies.length))return null;
    const allies:StoryAlly[]=[];
    for(const a of sourceAllies){
      const rescue=STORY_RESCUES.find(s=>s.id===a?.id);
      // Revision 3's first captive was Kade, not Ronin. Preserve who was rescued.
      const identity=p.revision<4?(rescue?.id==='harbor-scout'?'kade':rescue?.fighter):a.fighter;
      const def=typeof identity==='string'?fighterDef(identity):undefined;
      if(!def||(!rescue&&a.id!==`leader-${identity}`))return null;
      if(rescue&&(rescue.chapter>r.chapter||(rescue.chapter===r.chapter&&rescue.encounter>r.encounter)))return null;
      const max=def.maxHp;
      if(!count(a.hp,max)||!count(a.hpCap,max)||a.hpCap<a.hp||!count(a.mp,100)||!count(a.charge,100)||!count(a.weaponHp)||!count(a.weaponUses,1)||!validWeapon(a.weapon)||!validStats(a.stats))return null;
      allies.push({id:a.id,fighter:identity!,hp:a.hp,hpCap:a.hpCap,mp:a.mp,charge:a.charge,weapon:a.weapon,weaponHp:a.weaponHp,weaponUses:a.weaponUses,stats:copyStats(a.stats)});
    }
    const allyOrder=p.revision===2?'fight':r.allyOrder;
    if(!['fight','follow','stay'].includes(allyOrder))return null;
    if(!integer(r.score,1e7)||!integer(r.challenges,20)||!integer(r.rerolls,30)||!integer(r.rewardRoll,1000)||typeof r.revived!=='boolean'||typeof r.complete!=='boolean')return null;
    if(!r.metrics||!integer(r.metrics.ticks,1e7)||!count(r.metrics.taken)||!integer(r.metrics.guards,1e6)||!integer(r.metrics.skills,1e6))return null;
    if(!count(p.hp,10000)||p.hp<=0||!count(p.hpCap,10000)||p.hpCap<p.hp||!count(p.mp,10000)||!count(p.charge,100)||!integer(p.wave,20)||!integer(p.cleared,20)||!integer(p.wraiths,1000)||!integer(p.ticks,1e7))return null;
    if(!validWeapon(p.weapon)||!count(p.weaponHp)||!count(p.weaponUses,1)||!validStats(p.stats))return null;
    if(r.gateX!==null&&!count(r.gateX,1500))return null;
    const kind=r.card?.kind as StoryCard['kind']|undefined;
    const specialKinds:SpecialStoryKind[]=['opening','recruitment','camp-talk','finale-report','epilogue-talk'];
    if(r.card&&!['intro','boss','reward','route','camp','transition','ending',...specialKinds].includes(kind!))return null;
    if((r.complete||kind==='ending')&&(r.chapter!==CAMPAIGN.length-1||r.encounter!==CAMPAIGN[r.chapter].encounters.length-1))return null;
    if(kind==='route'&&r.encounter!==1)return null;
    if(kind==='transition'&&(r.chapter===CAMPAIGN.length-1||r.encounter!==CAMPAIGN[r.chapter].encounters.length-1))return null;
    if((kind==='camp'||kind==='camp-talk')&&!((r.chapter<CAMPAIGN.length-1&&r.encounter===3)||(r.chapter===CAMPAIGN.length-1&&r.encounter===2)))return null;
    const phase=p.revision<4?(r.complete||kind==='ending'?'epilogue':'campaign'):r.phase;
    const sceneStep=p.revision<4?(phase==='epilogue'?'home':'greeting'):r.sceneStep;
    const finalCampDone=p.revision<4?(r.chapter===4&&r.encounter===3):r.finalCampDone;
    const seenRecruits=p.revision<4?[...new Set(allies.map(a=>a.fighter).filter(id=>HERO_IDS.includes(id as typeof HERO_IDS[number])))]:r.seenRecruits;
    if(!['opening','campaign','epilogue'].includes(phase)||!['greeting','bell','theft','return','pilot','guide','berthed','home'].includes(sceneStep)||typeof finalCampDone!=='boolean')return null;
    if(!Array.isArray(seenRecruits)||seenRecruits.length>HERO_IDS.length||new Set(seenRecruits).size!==seenRecruits.length||seenRecruits.some(id=>!HERO_IDS.includes(id as typeof HERO_IDS[number])))return null;
    if(phase==='opening'&&(r.chapter!==0||r.encounter!==0||r.complete||r.gateX!==null))return null;
    if(phase==='epilogue'&&(r.chapter!==4||r.encounter!==3))return null;
    if(kind==='opening'&&(phase!=='opening'||!['greeting','theft'].includes(r.card!.scene??'')))return null;
    if(kind==='epilogue-talk'&&(phase!=='epilogue'||(!['return','moored'].includes(r.card!.scene??'')&&!fighterDef(r.card!.scene??''))))return null;
    if(kind==='finale-report'&&(phase!=='campaign'||r.chapter!==4||r.encounter!==3))return null;
    if(kind==='recruitment'&&(!HERO_IDS.includes(r.card!.scene as typeof HERO_IDS[number])||!allies.some(a=>a.fighter===r.card!.scene)))return null;
    if((kind==='opening'||kind==='epilogue-talk')&&p.revision<4)return null;
    const run=createStoryRun(r.difficulty as StoryDifficulty,r.seed,r.chapter);
    Object.assign(run,{phase,sceneStep,finalCampDone,seenRecruits:[...seenRecruits],encounter:r.encounter,gateX:r.gateX,complete:r.complete,relics:[...r.relics] as RelicId[],routes:[...r.routes] as (RouteId|null)[],score:r.score,challenges:r.challenges,rerolls:r.rerolls,rewardRoll:r.rewardRoll,revived:r.revived,metrics:{ticks:r.metrics.ticks,taken:r.metrics.taken,guards:r.metrics.guards,skills:r.metrics.skills}});
    run.allies=uniqueAllies(allies,p.fighter);run.allyOrder=allyOrder;
    if(r.report){
      if(!['S','A','B','C'].includes(r.report.grade)||!integer(r.report.score,100000)||!integer(r.report.seconds,1e7)||!count(r.report.taken)||typeof r.report.challenge!=='boolean')return null;
      run.report={grade:r.report.grade,score:r.report.score,seconds:r.report.seconds,taken:r.report.taken,challenge:r.report.challenge};
    }
    const maxHp=fighterDef(p.fighter)!.maxHp+r.relics.filter(id=>id==='ironheart').length*20;
    run.card=kind==='intro'?chapterCard(run.chapter):kind==='boss'?encounterCard(run):kind==='route'?routeCard(run):kind==='camp'?campCard(run):kind==='transition'||kind==='ending'?transitionCard(run):kind==='reward'?rewardCard(run,p.hp/maxHp,p.charge):kind&&specialKinds.includes(kind as SpecialStoryKind)?specialStoryCard(kind as SpecialStoryKind,r.card?.scene??'',run):null;
    if(kind==='reward'){
      const ids=r.card!.rewards;
      if(!Array.isArray(ids)||ids.length<1||ids.length>4||new Set(ids).size!==ids.length||ids.some((id:unknown)=>typeof id!=='string'||!Object.prototype.hasOwnProperty.call(RELICS,id)))return null;
      run.card!.rewards=[...ids];
      if(r.card!.unlock&&BOSS_UNLOCKS.includes(r.card!.unlock!))run.card!.unlock=r.card!.unlock;
    }
    if(run.card&&r.card?.unlockHeroes!==undefined){
      if(!Array.isArray(r.card.unlockHeroes)||r.card.unlockHeroes.length>HERO_IDS.length||new Set(r.card.unlockHeroes).size!==r.card.unlockHeroes.length||r.card.unlockHeroes.some(id=>!HERO_IDS.includes(id as typeof HERO_IDS[number])))return null;
      run.card.unlockHeroes=[...r.card.unlockHeroes];
    }
    return {version:1,revision:CAMPAIGN_REVISION,savedAt:p.savedAt,fighter:p.fighter,run,hp:p.hp,hpCap:p.hpCap,mp:p.mp,charge:p.charge,weapon:p.weapon,weaponHp:p.weaponHp,weaponUses:p.weaponUses,stats:copyStats(p.stats),wave:p.wave,cleared:p.cleared,wraiths:p.wraiths,ticks:p.ticks};
  }catch{return null;}
}
