import type { WaveSpawn } from './brawl';
import type { EnemyKind } from './story-enemies';
import type { ArenaId, Difficulty } from './preferences';
import type { StoryAlly, AllyOrder } from './story-allies';
import { HERO_IDS, type HeroId } from './characters';

export type EncounterRule = 'skirmish' | 'ambush' | 'elite' | 'gauntlet' | 'boss';
export interface StoryChallenge { kind: 'swift' | 'unbroken' | 'guard' | 'skills'; target: number; label: string }
export interface StoryEncounter { name: string; objective: string; enemies: EnemyKind[]; boss?: EnemyKind; line?: string; rule: EncounterRule; tip: string; challenge: StoryChallenge }
export interface StoryRoute { name: string; detail: string; line: string; enemies: EnemyKind[]; elite?: EnemyKind }
export interface StoryChapter { name: string; location: string; arena: ArenaId; tint: string; intro: string; speaker: string; line: string; outro: string; routes: [StoryRoute, StoryRoute]; encounters: StoryEncounter[] }
const swift = (seconds: number): StoryChallenge => ({kind:'swift',target:seconds,label:`Clear in ${seconds} seconds`});
const unbroken = (damage: number): StoryChallenge => ({kind:'unbroken',target:damage,label:`Lose no more than ${damage} HP`});
const guard = (count: number): StoryChallenge => ({kind:'guard',target:count,label:`Block ${count} attacks`});
const skills = (count: number): StoryChallenge => ({kind:'skills',target:count,label:`Land ${count} skill hits`});

export const CAMPAIGN: StoryChapter[] = [
  { name:'The Stolen Bell', location:'Harbor Road', arena:'harbor', tint:'#dfb55b',
    intro:'The Tidebrand ended the Salt War, then became the bronze heart of Harbor Road’s warning bell. Now raiders have stolen it. Mara hears an old ruler’s voice in the silence. Kade knows the families crowding the quay; before he can chase the cart, he must get them off it.',
    speaker:'Mara', line:'You know everyone on this road, Kade. Bring them home with the bell.',
    outro:'The last ferry clears the quay. The abandoned cart holds a map of five resonators, all answering to the stolen bell heart. From beneath the water, Nacre promises to give his drowned city a voice. Kade follows the tracks to the saltworks, carrying Mara’s promise with him.',
    routes:[
      {name:'The fishing quarter',detail:'Help the dock families. Smaller patrol; recover 25 HP and 30 MP after the fight.',line:'Mara sends the dock families along the high road. They will reach Storm Bridge before the tide. One child leaves Kade a little bronze bell for luck.',enemies:['raider','slinger','raider']},
      {name:'The smugglers’ cut',detail:'Intercept the convoy. An elite brute joins the ambush; earn a fourth relic option and a reroll.',line:'The convoy manifest reveals the saltworks patrol schedule. You send a false order to draw one pikeguard away from the pumps. Sevrin has already taken the real bell heart onward.',enemies:['slinger','raider','slinger'],elite:'bruiser'},
    ],
    encounters:[
      {name:'Broken Watch',objective:'Clear the harbor road.',enemies:['raider','raider','raider'],rule:'skirmish',tip:'Face a raider. Guard just before impact to ring the bell, then fire a half-cost skill.',challenge:skills(3)},
      {name:'Cart Ambush',objective:'Open a route through the docks.',enemies:['slinger','raider','slinger','raider'],rule:'ambush',tip:'Slingers hold a firing lane. Move up or down, then close in from their flank.',challenge:swift(65)},
      {name:'The Last Ferry',objective:'Break both mooring locks and launch the last ferry.',enemies:['raider','bruiser','slinger','raider','slinger'],rule:'gauntlet',tip:'Strike each mooring lock twice. Clear both patrols so the families can leave the quay.',challenge:unbroken(35)},
      {name:'The Toll',objective:'Defeat the brute guarding the abandoned cart.',enemies:['bruiser','raider','raider','slinger'],rule:'elite',line:'The bell belongs to the Regent now.',tip:'The elite brute hits harder. Jump its heavy swing, then punish its recovery.',challenge:guard(2)},
    ] },
  { name:'Chains of Salt',location:'The Saltworks',arena:'saltworks',tint:'#ae8759',
    intro:'Prisoners turn the saltworks wheels under Morrow’s watch. Their chains power the pumps feeding a sealed road beneath the sea. Morrow once guarded this coast. Now he believes obedience is the only way to keep it alive.',
    speaker:'Morrow',line:'If the gates open, the tide takes them. I will not give that order again.',
    outro:'Morrow lowers his broken gauntlets. He lifts the prison gate himself and holds it while the last workers pass. “I kept counting the doors. I stopped counting the people.” Beyond the salt beds, Sevrin’s furnace answers the stolen bell.',
    routes:[
      {name:'The prison sluice',detail:'Open the cells. Smaller patrol; recover 25 HP and 30 MP after the fight.',line:'The freed pump crew takes the upper road to the foundry. They know its cooling valves and promise to disable a pressure seal before you arrive.',enemies:['pikeguard','raider','slinger']},
      {name:'The wheelhouse',detail:'Cut off Morrow’s supply. An elite pikeguard leads the defense; earn a fourth relic option and a reroll.',line:'You cut the wheelhouse supply line. Sevrin must send his pikeguard escort to recover it, leaving one fewer guard at his engine.',enemies:['bruiser','slinger','pikeguard'],elite:'pikeguard'},
    ],
    encounters:[
      {name:'White Yard',objective:'Get past the pike line.',enemies:['pikeguard','raider','pikeguard','slinger'],rule:'skirmish',tip:'Pikeguards reach farther than raiders. Guard facing them, then attack during their recovery.',challenge:guard(3)},
      {name:'Chain Gang',objective:'Break the pump platform’s guard.',enemies:['bruiser','pikeguard','raider','slinger'],rule:'ambush',tip:'A dizzy enemy can be grabbed by walking into it. Throw it into the rest of the patrol.',challenge:skills(4)},
      {name:'The Prison Pumps',objective:'Secure the wheel, stop the pumps, and defeat the guards.',enemies:['pikeguard','raider','slinger','bruiser','pikeguard','raider'],rule:'gauntlet',tip:'Stay at the marked wheel for six safe seconds. Nearby guards interrupt your work; progress is kept when you move away.',challenge:swift(100)},
      {name:'Morrow’s Watch',objective:'Defeat Morrow, the Chain Warden.',enemies:['pikeguard','raider'],boss:'warden',rule:'boss',line:'I opened a gate once. The sea took everyone behind it. Never again.',tip:'Leave the marked ring before Morrow’s slam. His pressure rises below half health.',challenge:unbroken(50)},
    ] },
  { name:'Lanterns Below',location:'Ember Foundry',arena:'foundry',tint:'#e68147',
    intro:'Sevrin has fitted the stolen bell heart to a pressure engine, waking the old resonator network. Workers are trapped between cooling valves and armed guards. He knows the coast will drown, and calls the people below an acceptable loss.',
    speaker:'Sevrin',line:'The engine is already turning. Spending your lives on theirs changes nothing.',
    outro:'The cooling water splits Sevrin’s engine. His hands shake as the workers he dismissed pull one another from the smoke. The bell heart has gone ahead to Nacre; a glass relay carries its note toward Veyra and Storm Bridge.',
    routes:[
      {name:'The cooling channel',detail:'Escort the furnace workers out. Smaller patrol; recover 25 HP and 30 MP after the fight.',line:'The workers douse the lower furnaces. A passage that would have burned stays open for the refugees.',enemies:['cinder','raider','pikeguard']},
      {name:'The pressure vault',detail:'Raid Sevrin’s reserves. An elite Cinder Keeper protects them; earn a fourth relic option and a reroll.',line:'In the vault, you find Nacre’s order: the resonator must ring even if the city is still occupied.',enemies:['cinder','slinger','bruiser'],elite:'cinder'},
    ],
    encounters:[
      {name:'Coal Steps',objective:'Reach the furnace approach.',enemies:['cinder','raider','bruiser','cinder'],rule:'skirmish',tip:'Cinder Keepers leave warning circles. Step across depth lanes before the fire erupts.',challenge:unbroken(35)},
      {name:'Hot Channel',objective:'Clear the fire keepers and their guards.',enemies:['pikeguard','cinder','slinger','bruiser'],rule:'ambush',tip:'Use a travelling skill to break a crowded lane; keep a route away from the fire.',challenge:skills(5)},
      {name:'The Cooling Channel',objective:'Break both pressure seals and reach the cooling-channel exit.',enemies:['cinder','pikeguard','bruiser','slinger'],rule:'elite',tip:'Watch the narrow steam warnings and change depth lanes. Strike each seal twice to shut its vent, then take the exit.',challenge:swift(90)},
      {name:'The Stillhand',objective:'Defeat Sevrin and break the pressure engine.',enemies:['cinder','pikeguard'],boss:'sevrin',rule:'boss',line:'You are already out of time.',tip:'Fault Needle follows a fixed seam. Move across depth lanes; jump or leave the Zero Hour perimeter.',challenge:guard(3)},
    ] },
  { name:'The Glass Tempest',location:'Storm Bridge',arena:'tidegate',tint:'#70d9d4',
    intro:'Veyra’s glass bells carry Nacre’s promise through the storm: the drowned city will rise again. Refugees crowd the bridge beneath her. She orders her guards to hold them back, but cannot stop watching the small lanterns among them.',
    speaker:'Veyra',line:'You hear a warning. I hear a world being made whole.',
    outro:'Veyra turns her last glass note against the storm. The final bridge settles beneath the refugees’ feet. “I wanted the lights back,” she says, “and forgot who lit them.” She opens the way to Nacre’s sanctum and stays to guide the stragglers.',
    routes:[
      {name:'The lantern crossing',detail:'Guide the bridge refugees. Smaller patrol; recover 25 HP and 30 MP after the fight.',line:'You guide the lantern families past Veyra’s watch. Their voices reach her through the storm. When she turns against Nacre, she will open one sanctum anchor for them.',enemies:['slinger','pikeguard','raider','cinder']},
      {name:'The glass belfry',detail:'Silence the storm amplifiers. An elite slinger guards the height; earn a fourth relic option and a reroll.',line:'The amplifiers fall silent. Their inscriptions reveal that Nacre’s machine can only repeat the dead. With no signal to summon them, fewer Cinder Keepers will reach the sanctum anchors.',enemies:['cinder','pikeguard','slinger'],elite:'slinger'},
    ],
    encounters:[
      {name:'Crosswind',objective:'Cross the bridge patrol.',enemies:['slinger','pikeguard','raider','slinger'],rule:'ambush',tip:'Ambushes enter quickly from opposite edges. Avoid staying between two firing lanes.',challenge:swift(80)},
      {name:'Glass Choir',objective:'Silence the bridge escort.',enemies:['cinder','pikeguard','bruiser','slinger'],rule:'skirmish',tip:'Attack a projectile to send it back. A reflected shot can open a ranged enemy’s guard.',challenge:guard(3)},
      {name:'The Lantern Crossing',objective:'Hold the crossing while three refugee groups escape.',enemies:['slinger','cinder','pikeguard','bruiser','slinger','pikeguard'],rule:'gauntlet',tip:'Stay near the crossing and drive guards away. Each group needs eight safe seconds; leaving the marker pauses their progress.',challenge:skills(6)},
      {name:'Veyra’s Answer',objective:'Defeat Veyra, the Glass Tempest.',enemies:['slinger','pikeguard'],boss:'glasswitch',rule:'boss',line:'I can hear my city again. Do not ask me to lose it twice.',tip:'Leave her marked area before the glass erupts. Close the distance after her volley.',challenge:unbroken(55)},
    ] },
  { name:'A Bell for the Living',location:'Pearl Sanctum',arena:'tidegate',tint:'#c4c2f0',
    intro:'Nacre wears the relics of his drowned city around an empty suit of armor. The stolen bell heart hangs within it. Its note will pull the coast under so his lost subjects can speak again. Between Kade and the Regent stand three anchors feeding the black tide.',
    speaker:'Nacre',line:'You ask me to abandon them. A ruler does not leave his people in the dark.',
    outro:'The resonator breaks. Nacre hears his city’s last echo, then releases the bell heart. The black tide carries his empty armor into the deep. Kade turns toward Harbor Road. This time, there are people walking home beside him.',
    routes:[
      {name:'The refuge stair',detail:'Open an escape for the last families. Smaller patrol; recover 25 HP and 30 MP after the fight.',line:'The last families reach high ground. When the tide breaks, there will be people left to answer the bell.',enemies:['pikeguard','cinder','slinger','raider']},
      {name:'The drowned treasury',detail:'Seize the Regent’s relics. An elite brute holds the treasury; earn a fourth relic option and a reroll.',line:'The treasury is full of bells that never rang. You take their clappers; the Regent will not silence another coast.',enemies:['pikeguard','cinder','slinger','bruiser'],elite:'bruiser'},
    ],
    encounters:[
      {name:'Drowned Court',objective:'Enter the sanctum.',enemies:['pikeguard','cinder','bruiser','slinger','pikeguard'],rule:'skirmish',tip:'Separate the casters from the front line. Leave enough energy to escape a surrounded lane.',challenge:skills(6)},
      {name:'Last Procession',objective:'Break the inner guard.',enemies:['bruiser','pikeguard','cinder','slinger'],rule:'ambush',tip:'This is your last route choice. Decide whether you need recovery or a wider relic selection.',challenge:swift(90)},
      {name:'The Three Anchors',objective:'Break all three resonator anchors and defeat their guards.',enemies:['pikeguard','cinder','slinger','bruiser','pikeguard','cinder'],rule:'gauntlet',tip:'Strike the active anchor twice. Defeat its guards to expose the next one; camp before facing Nacre.',challenge:unbroken(60)},
      {name:'The Hollow Regent',objective:'Defeat Nacre and save the coast.',enemies:[],boss:'regent',rule:'boss',line:'You rang that bronze every morning. Did anybody ever tell you whose gate it came from?',tip:'Watch the ultimate warning. Nacre’s last phase is dangerous; attack after the tide passes.',challenge:swift(150)},
    ] },
];
export const STORY_ENCOUNTERS = CAMPAIGN.reduce((n,c)=>n+c.encounters.length,0);
export const RULES: Record<EncounterRule,{name:string;detail:string}> = {
  skirmish:{name:'Skirmish',detail:'A steady patrol. Control your lane and pick your openings.'},
  ambush:{name:'Ambush',detail:'Enemies enter twice as quickly. Watch both edges.'},
  elite:{name:'Elite guard',detail:'The first guard has 40% more health and deals 15% more damage.'},
  gauntlet:{name:'Two patrols',detail:'Two groups fight in sequence, with a short breather between them.'},
  boss:{name:'Boss encounter',detail:'A named boss with signature attacks. Watch the warnings.'},
};
export type RouteId = 'refuge' | 'challenge';
export type StoryDifficulty = 'journey' | 'veteran' | 'tempest';
export const STORY_DIFFICULTIES: Record<StoryDifficulty,{name:string;detail:string;ai:Difficulty;health:number;damage:number}> = {
  journey:{name:'Journey',detail:'Enemies gang up on you and grow tougher each act.',ai:'normal',health:1,damage:.85},
  veteran:{name:'Veteran',detail:'Faster, sturdier enemies who use skills often.',ai:'hard',health:1.05,damage:.9},
  tempest:{name:'Tempest',detail:'Unlocked by finishing the story. Relentless.',ai:'crazy',health:1.3,damage:1.1},
};
/** Enemies harden every act so later acts keep pace with your relics and party (bot-playtested, 2026-11-06). */
export const actScale=(chapter:number)=>({health:1+.1*chapter,damage:1+.06*chapter});
export function storyEncounter(chapter:number,encounter:number,route:RouteId|null=null):StoryEncounter {
  const e=CAMPAIGN[chapter].encounters[encounter];
  if(encounter!==1||!route)return e;
  const r=CAMPAIGN[chapter].routes[route==='refuge'?0:1];
  return {...e,name:r.name,objective:`Clear ${r.name.toLowerCase()}.`,enemies:[...r.enemies],rule:route==='challenge'?'elite':e.rule};
}
/** Named bosses stay fixed. Variants never erase an encounter's introductory enemy. */
export function encounterQueue(chapter:number,encounter:number,seed=0,route:RouteId|null=null,allies=0):WaveSpawn[] {
  const chapterDef=CAMPAIGN[chapter];if(!chapterDef?.encounters[encounter])return [];
  const e=storyEncounter(chapter,encounter,route),enemies=[...e.enemies];
  if(seed&&enemies.length>2){
    const pool:EnemyKind[]=chapter<2?['raider','slinger','bruiser','pikeguard']:['slinger','bruiser','pikeguard','cinder'];
    const n=Math.abs((seed^(chapter+1)*73856093^(encounter+1)*19349663)|0);
    const index=1+n%(enemies.length-1);enemies[index]=pool[Math.floor(n/7)%pool.length];
  }
  const elite=encounter===1&&route==='challenge'?chapterDef.routes[1].elite:undefined;
  const escort:EnemyKind[]=chapter<2?['raider','slinger','pikeguard']:['pikeguard','slinger','cinder'];
  const reinforcements:WaveSpawn[]=Array.from({length:Math.ceil(Math.min(5,Math.max(0,allies))/2)},(_,i)=>({role:'wraith',enemy:escort[(chapter+encounter+i)%escort.length]}));
  // A second wave arrives as the first thins out: every area is a real brawl, and later acts send more
  const second=Array.from({length:enemies.length?Math.ceil(enemies.length*.2)+Math.floor(chapter/1.5):0},(_,i)=>enemies[(i+1)%enemies.length]);
  return [...(e.boss?[{role:'boss' as const,enemy:e.boss}]:[]),...(elite?[{role:'champion' as const,enemy:elite}]:[]),...enemies.map((enemy,i)=>({role:e.rule==='elite'&&!elite&&i===0?'champion' as const:'wraith' as const,enemy})),...second.map(enemy=>({role:'wraith' as const,enemy})),...reinforcements];
}
export const BOSS_UNLOCKS=['warden','glasswitch','regent','sevrin'] as const;
export type BossUnlock=typeof BOSS_UNLOCKS[number];
export interface StorySave {version:3;chapter:number;unlocked:number;fighter:string;completed:boolean;heroes:HeroId[];bosses:BossUnlock[];bestScore:number;clears:number;discoveries:RelicId[]}
const KEY='little-fighter.story.v1';
export function readStorySave():StorySave|null {
  try{
    const s=JSON.parse(localStorage.getItem(KEY)??'null');
    if(![1,2,3].includes(s?.version)||!Number.isInteger(s.chapter)||!Number.isInteger(s.unlocked)||s.chapter<0||s.chapter>=CAMPAIGN.length||s.unlocked<s.chapter||s.unlocked>=CAMPAIGN.length||typeof s.fighter!=='string')return null;
    const legacy:BossUnlock[]=s.version===1?[...(s.unlocked>=2?['warden' as const]:[]),...(s.unlocked>=4?['glasswitch' as const]:[]),...(s.completed?['regent' as const]:[])]:[];
    const heroes=HERO_IDS.filter(id=>s.version<3||id==='kade'||(Array.isArray(s.heroes)&&s.heroes.includes(id)));
    return {version:3,chapter:s.chapter,unlocked:s.unlocked,fighter:s.fighter,completed:s.completed===true,heroes,bosses:BOSS_UNLOCKS.filter(b=>(Array.isArray(s.bosses)&&s.bosses.includes(b))||legacy.includes(b)),bestScore:validCount(s.bestScore),clears:validCount(s.clears),discoveries:(Object.keys(RELICS) as RelicId[]).filter(id=>Array.isArray(s.discoveries)&&s.discoveries.includes(id))};
  }catch{return null;}
}
const validCount=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>=0?Number(n):0;
function writeSave(s:StorySave):boolean {try{localStorage.setItem(KEY,JSON.stringify(s));return true;}catch{return false;}}
const freshSave=():StorySave=>({version:3,chapter:0,unlocked:0,fighter:'kade',completed:false,heroes:['kade'],bosses:[],bestScore:0,clears:0,discoveries:[]});
export function saveStoryCheckpoint(chapter:number,fighter:string,completed=false){
  if(!Number.isInteger(chapter)||chapter<0||chapter>=CAMPAIGN.length)return;
  const prior=readStorySave()??freshSave();writeSave({...prior,chapter,fighter,completed:completed||prior.completed,unlocked:Math.max(chapter,prior.unlocked)});
}
export function unlockStoryBoss(boss:BossUnlock):boolean {
  if(!BOSS_UNLOCKS.includes(boss))return false;
  const prior=readStorySave()??freshSave();if(prior.bosses.includes(boss))return false;
  return writeSave({...prior,bosses:[...prior.bosses,boss]});
}
/** Recruitment becomes permanent only at a successful encounter checkpoint. */
export function unlockStoryHero(hero:string):boolean {
  if(!HERO_IDS.includes(hero as HeroId))return false;
  const prior=readStorySave()??freshSave();if(prior.heroes.includes(hero as HeroId))return false;
  return writeSave({...prior,heroes:[...prior.heroes,hero as HeroId]});
}
export function recordStoryResult(score:number,clear:boolean,relics:RelicId[]){
  const prior=readStorySave()??freshSave();writeSave({...prior,bestScore:Math.max(prior.bestScore,validCount(score)),clears:prior.clears+(clear?1:0),discoveries:[...new Set([...prior.discoveries,...relics])]});
}
export function discoverStoryRelic(id:RelicId){
  const prior=readStorySave()??freshSave();if(!prior.discoveries.includes(id))writeSave({...prior,discoveries:[...prior.discoveries,id]});
}
export type RelicId='ironheart'|'battlebrew'|'edge'|'deepwell'|'quickstep'|'stormseal'|'bloodpearl'|'saltguard'|'tidecharm'|'secondwind'|'spellthread'|'huntersmark';
export const RELICS:Record<RelicId,{name:string;detail:string;icon:string;family:string;cap:number}>={
  ironheart:{name:'Iron Heart',detail:'+20 max HP and heal 20 HP',icon:'♥',family:'Vitality',cap:5},
  battlebrew:{name:'Battle Brew',detail:'Heal 45 HP now',icon:'✚',family:'Recovery',cap:99},
  edge:{name:'Honed Edge',detail:'+12% punch and skill damage this run',icon:'✦',family:'Power',cap:4},
  deepwell:{name:'Deep Well',detail:'+15 max MP, +0.07 MP regeneration',icon:'◈',family:'Energy',cap:4},
  quickstep:{name:'Quickstep',detail:'+7% movement speed this run',icon:'➟',family:'Movement',cap:3},
  stormseal:{name:'Storm Seal',detail:'+30 ultimate charge now',icon:'✧',family:'Ultimate',cap:99},
  bloodpearl:{name:'Blood Pearl',detail:'Heal 6 HP whenever you defeat an enemy',icon:'●',family:'Vitality',cap:3},
  saltguard:{name:'Salt Guard',detail:'Take 8% less hit damage (up to 24%)',icon:'◇',family:'Defense',cap:3},
  tidecharm:{name:'Tide Charm',detail:'A blocked attack restores 5 MP and 2 ultimate charge',icon:'≈',family:'Defense',cap:3},
  secondwind:{name:'Second Wind',detail:'Once this run, revive at 35% HP. One per run.',icon:'↻',family:'Recovery',cap:1},
  spellthread:{name:'Spell Thread',detail:'Skills cost 10% less energy, including sustained skill costs',icon:'⌁',family:'Energy',cap:3},
  huntersmark:{name:'Hunter’s Mark',detail:'Deal 15% more hit damage to bosses and elites',icon:'✳',family:'Power',cap:3},
};
export function eligibleRelics(hpRatio:number,charge:number,collected:RelicId[]):RelicId[]{
  return (Object.keys(RELICS) as RelicId[]).filter(id=>(id!=='battlebrew'||hpRatio<.8)&&(id!=='stormseal'||charge<=70)&&collected.filter(r=>r===id).length<RELICS[id].cap);
}
export function rewardChoices(seed:number,chapter:number,encounter:number,hpRatio=0,charge=0,collected:RelicId[]=[],size=3):RelicId[]{
  const pool=eligibleRelics(hpRatio,charge,collected);
  let n=(seed^(chapter+1)*73856093^(encounter+1)*19349663)>>>0;
  for(let i=pool.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.slice(0,size);
}
export interface StoryReport {grade:'S'|'A'|'B'|'C';score:number;seconds:number;taken:number;challenge:boolean}
export type SpecialStoryKind='opening'|'recruitment'|'camp-talk'|'finale-report'|'epilogue-talk';
export interface StoryCard {kind:'intro'|'boss'|'transition'|'ending'|'reward'|'route'|'camp'|SpecialStoryKind;scene?:string;unlockHeroes?:string[];eyebrow:string;title:string;text:string;speaker:string;line:string;action:string;rewards?:RelicId[];unlock?:BossUnlock;report?:StoryReport}
export interface StoryRun {phase:'opening'|'campaign'|'epilogue';sceneStep:'greeting'|'bell'|'theft'|'return'|'pilot'|'guide'|'berthed'|'home';finalCampDone:boolean;seenRecruits:string[];chapter:number;encounter:number;gateX:number|null;card:StoryCard|null;complete:boolean;seed:number;relics:RelicId[];difficulty:StoryDifficulty;routes:(RouteId|null)[];allies:StoryAlly[];allyOrder:AllyOrder;score:number;challenges:number;rerolls:number;rewardRoll:number;revived:boolean;metrics:{ticks:number;taken:number;guards:number;skills:number};report:StoryReport|null}
export function createStoryRun(difficulty:StoryDifficulty='journey',seed=Math.floor(Math.random()*0x7fffffff)+1,chapter=0):StoryRun {
  return {phase:'campaign',sceneStep:'greeting',finalCampDone:false,seenRecruits:[],chapter,encounter:0,gateX:null,card:chapterCard(chapter),complete:false,seed,relics:[],difficulty,routes:CAMPAIGN.map(()=>null),allies:[],allyOrder:'fight',score:0,challenges:0,rerolls:1,rewardRoll:0,revived:false,metrics:{ticks:0,taken:0,guards:0,skills:0},report:null};
}
export function chapterCard(chapter:number):StoryCard {
  const c=CAMPAIGN[chapter];return {kind:'intro',eyebrow:`ACT ${chapter+1} / ${CAMPAIGN.length} · ${c.location}`,title:c.name,text:c.intro,speaker:c.speaker,line:c.line,action:'Enter act'};
}
export function encounterReport(e:StoryEncounter,m:StoryRun['metrics']):StoryReport {
  const seconds=Math.round(m.ticks/60),c=e.challenge;
  const success=c.kind==='swift'?m.ticks<=c.target*60:c.kind==='unbroken'?m.taken<=c.target:c.kind==='guard'?m.guards>=c.target:m.skills>=c.target;
  const quality=(m.taken===0?3:m.taken<=25?2:m.taken<=60?1:0)+(success?1:0);
  const grade=(['C','B','A','S','S'] as const)[quality];
  const score=500+(e.boss?500:e.rule==='elite'?200:0)+Math.max(0,300-Math.floor(m.taken*3))+Math.max(0,200-seconds)+(success?250:0);
  return {grade,score,seconds,taken:Math.round(m.taken),challenge:success};
}
export function routeCard(s:StoryRun):StoryCard {
  return {kind:'route',eyebrow:`ACT ${s.chapter+1} · CHOOSE YOUR ROAD`,title:'Who needs you next?',text:'Help the stranded families or chase the convoy. The people you bring home will help you rebuild the bell.',speaker:'The road ahead',line:'The coast will remember the path you took.',action:'Choose route'};
}
export const CAMP_CHOICES={mend:{name:'Tend your wounds',detail:'Heal 60% of max HP. Restore all MP.',icon:'✚'},attune:{name:'Listen to the bell',detail:'Heal 20% of max HP. Restore all MP and gain 40 ultimate charge.',icon:'✧'},train:{name:'Sharpen your resolve',detail:'Heal 20% of max HP. Restore all MP and gain Honed Edge (up to its cap).',icon:'✦'}} as const;
export type CampId=keyof typeof CAMP_CHOICES;
export function campCard(s:StoryRun):StoryCard {
  return {kind:'camp',eyebrow:s.chapter===4?'BEFORE THE LAST BELL · CAMP':`ACT ${s.chapter+1} COMPLETE · CAMP`,title:'A light before the tide',text:'Choose how to prepare for the next act. Every camp also heals your companions by 35% of max HP, brings fallen friends back at half health, and restores their MP.',speaker:'Mara',line:'Rest is part of the journey. Make it count.',action:'Prepare'};
}
export function endingText(s:StoryRun):string {
  const rescued=s.routes.filter(r=>r==='refuge').length;
  return `${CAMPAIGN[s.chapter].outro} ${rescued>=3?'Lanterns line the high road. The people you sheltered return together to hang the bell.':rescued>0?'The families you helped reach the harbor first. They keep a lantern burning for the rest.':'The amplifiers and supply lines lie broken behind you. The coast begins the long work of rebuilding.'}`;
}
export function rewardCard(s:StoryRun,hpRatio:number,charge:number,unlock?:BossUnlock):StoryCard {
  const route=s.encounter===1?s.routes[s.chapter]:null,e=storyEncounter(s.chapter,s.encounter,s.routes[s.chapter]);
  const text=route?CAMPAIGN[s.chapter].routes[route==='refuge'?0:1].line:'Take one upgrade for the fights ahead.';
  return {kind:'reward',eyebrow:`ACT ${s.chapter+1} · AREA ${s.encounter+1} CLEARED`,title:unlock?'A new fighter joins you':'The road is yours',text,
    speaker:'The coast',line:'Take what you need.',action:'Choose relic',report:s.report??undefined,unlock,
    rewards:rewardChoices(s.seed+s.rewardRoll*7919,s.chapter,s.encounter,hpRatio,charge,s.relics,route==='challenge'?4:3)};
}
export function encounterCard(s:StoryRun):StoryCard {
  const c=CAMPAIGN[s.chapter],e=storyEncounter(s.chapter,s.encounter,s.routes[s.chapter]);
  return {kind:'boss',eyebrow:`${c.location} · ${RULES[e.rule].name.toUpperCase()}`,title:e.name,text:`${e.objective} ${RULES[e.rule].detail}`,speaker:e.boss?e.name:'The road ahead',line:e.line??e.tip,action:'Fight'};
}
export function transitionCard(s:StoryRun):StoryCard {
  const last=s.chapter===CAMPAIGN.length-1,c=CAMPAIGN[s.chapter];
  return {kind:last?'ending':'transition',eyebrow:last?'STORY COMPLETE':`ACT ${s.chapter+1} COMPLETE`,title:last?'A bell for the living':c.name,text:last?endingText(s):c.outro,speaker:last?'The Sundered Coast':'The road ahead',line:last?'At last, a morning without fear.':'There is time for one quiet fire.',action:last?'View results':'Make camp'};
}

/** Scene shells contain trusted metadata; dialogue is authored in story-scenes. */
export function specialStoryCard(kind:SpecialStoryKind,scene='',run?:StoryRun):StoryCard {
  const titles:Record<SpecialStoryKind,string>={opening:scene==='theft'?'The stolen heart':'Before the silence',recruitment:'A friend on the road','camp-talk':'One quiet fire','finale-report':'The engines fall silent','epilogue-talk':scene==='return'?'One boat short':scene==='moored'?'Hands on the rope':'A morning together'};
  return {kind,scene,eyebrow:kind==='opening'?'HARBOR ROAD · KADE’S JOURNEY':kind==='epilogue-talk'?'HARBOR ROAD · DAWN':`ACT ${(run?.chapter??0)+1} · THE SUNDERED COAST`,title:titles[kind],text:kind==='finale-report'?'Nacre has fallen. Carry the bell’s heart home.':'',speaker:'Mara',line:'We bring each other home.',action:kind==='finale-report'?'Return to Harbor':kind==='camp-talk'?'Prepare together':'Continue',report:kind==='finale-report'?run?.report??undefined:undefined};
}
