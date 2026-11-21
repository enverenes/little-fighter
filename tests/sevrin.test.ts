import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { storyEnemyDef } from '../src/story-enemies';
import { playableBoss } from '../src/roster';
import { resolveUltimates } from '../src/ultimates';
import { zeroHour } from '../src/boss-ultimates';
import { SEVRIN_ANIMATIONS, sevrinGaitFrame, sevrinJumpFrame } from '../src/sevrin-sprites';
import { encounterQueue, readStorySave, unlockStoryBoss } from '../src/campaign';
import { endlessWave } from '../src/brawl';
import { resolveSkills, type Hazard } from '../src/skills';
import { pressureShape } from '../src/sevrin-skills';
import { skillFrame } from '../src/skill-animation';
import { extractSeparatedRow } from '../src/enemy-atlas';
const boss=()=>new Fighter('Sevrin',storyEnemyDef('sevrin'),500,410,1);
const hero=(x=650,z=410)=>new Fighter('Hero',CHARACTERS[0],x,z,-1);
function cast(){const a=boss();a.mp=100;a.ultimateCharge=100;a.update({...EMPTY_INTENT,ultimate:true});return a;}
function resolve(a:Fighter,targets:Fighter[],age:number){a.ultimateAge=age;resolveUltimates([a,...targets],(x,y)=>x===a&&y!==a,(_,b,p)=>b.takeHit(p));}

test('Zero Hour is a contracting perimeter, fixed at cast time, with jump and outside escapes',()=>{
 for(const facing of [1,-1] as const){
  const a=cast();a.ultimateFacing=facing;const cx=500+210*facing;
  const edge=hero(cx+160*facing),middle=hero(cx),outside=hero(cx+200*facing),jump=hero(cx+160*facing);jump.y=36;
  const targets=[edge,middle,outside,jump];resolve(a,targets,71);assert.ok(targets.every(f=>f.hp===f.maxHp));
  resolve(a,targets,72);assert.equal(edge.hp,edge.maxHp-40);assert.equal(middle.hp,middle.maxHp);
  edge.state='idle';edge.invuln=0;edge.y=0;resolve(a,targets,73);assert.equal(edge.hp,edge.maxHp-40);
  a.x+=100;a.z+=20;assert.equal(zeroHour(a).x,cx);assert.equal(zeroHour(a).z,410);
  resolve(a,targets,100);assert.equal(middle.hp,middle.maxHp);resolve(a,targets,120);assert.equal(middle.hp,middle.maxHp-40);
  assert.ok([outside,jump].every(f=>f.hp===f.maxHp));
 }
});
function skill(cmd:'D>A'|'D^A'|'D>J',targets:Fighter[]){
 const a=boss();a.startMove(cmd,a.def.kit[cmd]);let hazards:Hazard[]=[];
 const tick=()=>{a.update(EMPTY_INTENT);hazards=resolveSkills([a,...targets],(x,y)=>x===a&&y!==a,hazards,(_,e,p)=>e.takeHit(p)).hazards;};
 return {a,tick,hazards:()=>hazards};
}
test('Fault Needle stays planted and traverses its warning once; depth and jump evade it',()=>{
 const at=hero(650),side=hero(650,440),jump=hero(650);jump.y=32;
 const s=skill('D>A',[at,side,jump]);for(let i=0;i<23;i++)s.tick();assert.equal(at.hp,at.maxHp);assert.equal(s.a.x,500);
 const h=s.hazards()[0];assert.equal(h.kind,'fault_needle');const first=pressureShape(h)[0].x;
 for(let i=0;i<16;i++)s.tick();assert.ok(pressureShape(h)[0].x>first);assert.equal(at.hp,at.maxHp-20);assert.equal(side.hp,side.maxHp);assert.equal(jump.hp,jump.maxHp);
 assert.equal(s.a.inActiveFrames,false);for(let i=0;i<35;i++)s.tick();assert.equal(s.a.state,'idle');
});
test('Vice Meridian closes two depth jaws, keeps an open horizontal escape and permits interruption',()=>{
 const at=hero(630),side=hero(705),jump=hero(630);jump.y=32;
 const s=skill('D^A',[at,side,jump]);for(let i=0;i<27;i++)s.tick();assert.equal(at.hp,at.maxHp);
 const h=s.hazards()[0];assert.equal(h.kind,'vice_meridian');assert.equal(pressureShape(h).length,2);
 for(let i=0;i<26;i++)s.tick();assert.equal(at.hp,at.maxHp-24);assert.equal(side.hp,side.maxHp);assert.equal(jump.hp,jump.maxHp);
 const interrupted=skill('D^A',[hero(630)]);interrupted.tick();interrupted.a.takeHit({damage:1,fromX:540,knockdown:false});interrupted.tick();assert.equal(interrupted.hazards().length,0);
});
test('Backpressure retreats physically without invulnerability, arms a tripwire, and only triggers on proximity',()=>{
 const at=hero(600);const s=skill('D>J',[at]);for(let i=0;i<29;i++)s.tick();assert.equal(s.a.x,404);assert.equal(s.a.hidden,false);assert.equal(s.a.armored,false);assert.equal(s.a.invuln,0);
 s.tick();assert.equal(at.hp,at.maxHp);const h=s.hazards()[0];assert.equal(h.triggerAge,undefined);
 at.x=525;s.tick();assert.equal(at.hp,at.maxHp-18);assert.ok(h.triggerAge);at.state='idle';at.invuln=0;at.y=0;s.tick();assert.equal(at.hp,at.maxHp-18);
 const vulnerable=skill('D>J',[]);assert.notEqual(vulnerable.a.takeHit({damage:12,fromX:540,knockdown:false}),'counter');assert.equal(vulnerable.a.hp,vulnerable.a.maxHp-12);
});
test('Sevrin owns distinct move archetypes and every gait/attack intermediate is sampled in order',()=>{
 const kit=boss().def.kit;assert.deepEqual(Object.values(kit).map(m=>m.archetype),['fault_needle','vice_meridian','backpressure']);
 for(const state of ['walk','run'] as const){assert.equal(SEVRIN_ANIMATIONS[state].indices.length,8);const sampled=Array.from({length:state==='walk'?28:16},(_,t)=>sevrinGaitFrame(state,t));assert.deepEqual([...new Set(sampled)],[0,1,2,3,4,5,6,7]);}
 assert.deepEqual([9,4,0,-6].map(sevrinJumpFrame),[0,1,2,3]);
 for(const state of ['punch1','punch2','finisher','enemy-skill-a','enemy-skill-b','enemy-skill-c','enemy-ultimate']){const a=SEVRIN_ANIMATIONS[state];assert.equal(a.indices.length,8);const phase=a.clip.skill!;const sampled=Array.from({length:60},(_,t)=>skillFrame(t,{startup:24,active:12,recovery:24},phase));assert.deepEqual([...new Set(sampled)],[0,1,2,3,4,5,6,7]);}
 assert.ok(!SEVRIN_ANIMATIONS.punch1.indices.some(i=>SEVRIN_ANIMATIONS.punch2.indices.includes(i)));
});
test('Sevrin is encountered, unlocks persist, legacy saves do not grant his unlock, and his playable body is balanced',()=>{
 assert.equal(encounterQueue(2,3)[0].enemy,'sevrin');assert.equal(endlessWave(20)[0].enemy,'sevrin');
 const old=globalThis.localStorage,store=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)},configurable:true});
 try{
  store.set('little-fighter.story.v1',JSON.stringify({version:1,chapter:4,unlocked:4,fighter:'ronin',completed:true}));
  assert.ok(!readStorySave()?.bosses.includes('sevrin'));assert.equal(unlockStoryBoss('sevrin'),true);assert.equal(unlockStoryBoss('sevrin'),false);assert.ok(readStorySave()?.bosses.includes('sevrin'));
 }finally{Object.defineProperty(globalThis,'localStorage',{value:old,configurable:true});}
 const player=playableBoss('sevrin');assert.ok(player.maxHp<storyEnemyDef('sevrin').maxHp);assert.equal(player.ultimateId,'sevrin');
});
test('Replacement sprite set covers motion, every skill, ultimate and recovery, with all audio assets present',()=>{
 for(const state of ['idle','walk','run','jump','roll','enemy-skill-a','enemy-skill-b','enemy-skill-c','enemy-ultimate','fall','lying_dead','getup','pickup','catching','catchpunch','throwing','victory'])assert.ok(SEVRIN_ANIMATIONS[state],state);
 assert.equal(new Set(Object.values(SEVRIN_ANIMATIONS).flatMap(a=>a.indices)).size,99);
 for(const sheet of ['combat-v2','locomotion-v2','skills-v2'])assert.ok(existsSync(`public/sprites/sevrin/${sheet}.png`));
 for(const cue of ['boss_arrive_sevrin','boss_phase_sevrin','boss_pulse_sevrin','ult_charge_sevrin','ult_release_sevrin','sevrin_needle','sevrin_vice','sevrin_backpressure'])assert.ok(existsSync(`public/audio/sfx/${cue}.mp3`),cue);
 const index=JSON.parse(readFileSync('public/audio/performed/index.json','utf8'));
 for(const cue of ['intro','phase','quote','ultimate'])assert.ok(existsSync('public'+index[`sevrin_${cue}`]),cue);
});

test('Atlas separation keeps eight nonempty poses even when neighbouring coat hems touch',()=>{
 const w=160,h=24,data=new Uint8ClampedArray(w*h*4);
 const ink=(x:number,y:number)=>{data[(y*w+x)*4+3]=255;};
 for(let col=0;col<8;col++)for(let y=2;y<22;y++)for(let x=col*20+4;x<col*20+17;x++)ink(x,y);
 for(let x=4;x<157;x++)ink(x,18); // one connected component across all eight columns
 const cells=extractSeparatedRow(data,w,h,8);
 assert.equal(cells.length,8);for(const c of cells)assert.ok(c.filter((_,i)=>i%4===3).reduce((a,b)=>a+(b>0?1:0),0)>200);
 for(let i=3;i<data.length;i+=4)assert.equal(cells.reduce((sum,c)=>sum+c[i],0),data[i],'Every source pixel is assigned once');
});

test('Pressure cuts respect allies, guarding, death cancellation and both facings',()=>{
 for(const facing of [1,-1] as const){
  const a=boss();a.facing=facing;const target=hero(500+150*facing),ally=hero(500+150*facing);target.facing=-facing;target.setState('defend');
  a.startMove('D>A',a.def.kit['D>A']);let hazards:Hazard[]=[];let contacts=0;
  for(let i=0;i<37;i++){a.update(EMPTY_INTENT);hazards=resolveSkills([a,target,ally],(x,y)=>x===a&&y===target,hazards,(_,e,p)=>{contacts++;assert.equal(e.takeHit(p),'blocked');}).hazards;}
  assert.equal(contacts,1);assert.equal(ally.hp,ally.maxHp);assert.equal(target.hp,target.maxHp-2,'Normal guard chip applies');
  const s=skill('D>J',[]);for(let i=0;i<31;i++)s.tick();s.a.hp=0;s.tick();assert.equal(s.hazards().length,0);
 }
});
