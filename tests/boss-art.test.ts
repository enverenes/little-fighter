import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOSS_ANIMATIONS,SEVRIN_UTILITY_ANIMATIONS,bossSkillState} from '../src/boss-animation';
import {extractBossPoses} from '../src/boss-atlas';
import {BOSS_PORTRAITS} from '../src/boss-portraits';
import {playableBoss,playableRoster} from '../src/roster';
import {BOSS_UNLOCKS} from '../src/campaign';
import {CHARACTERS} from '../src/characters';
import {Fighter} from '../src/fighter';
import {EMPTY_INTENT} from '../src/input';
import {skillFrame} from '../src/skill-animation';
import {bossSourceOrigin} from '../src/boss-registration';
import {extractSeparatedRow,extractEnemyRow} from '../src/enemy-atlas';
import {cleanSevrinFrame} from '../src/sevrin-sprites';

test('bosses have complete bodies, separate basic strikes and three command presentations',()=>{
 const required=['idle','walk','run','defend','hurt','caught','guardbreak','dizzy','jumpsquat','jump','land','roll','flip','punch1','punch2','finisher','runatk','jumpatk','fall','fall_ko','lying','lying_pre','lying_dead','getup','pickup','catching','catchpunch','throwing','victory','enemy-ultimate'];
 for(const [kind,animations]of Object.entries(BOSS_ANIMATIONS)){
  for(const state of required)assert.ok(animations[state],`${kind}/${state}`);
  const mapped=Object.keys(playableBoss(kind as 'warden').kit).map(cmd=>bossSkillState(kind,cmd));
  assert.equal(new Set(mapped).size,3);assert.ok(mapped.every(state=>state&&animations[state]));
  assert.equal(animations.walk.indices.length,8);assert.equal(animations.jump.indices.length,5);
  assert.deepEqual(Object.values(animations.jump.clip.jump!),[0,1,2,3,4]);
  const punches=['punch1','punch2','finisher'].map(state=>animations[state].indices);
  assert.ok(punches[0].every(i=>!punches[1].includes(i)));assert.ok(punches[0].every(i=>!punches[2].includes(i)));
  for(const a of Object.values(animations)){
   assert.ok(a.indices.every(i=>i>=0&&i<(kind==='glasswitch'?48:56)&&!(kind==='regent'&&i===35)));
   const phase=a.clip.skill;if(!phase)continue;
   const sampled=Array.from({length:60},(_,t)=>skillFrame(t,{startup:20,active:20,recovery:20},phase));
   assert.deepEqual([...new Set(sampled)].sort(),a.indices.map((_,i)=>i),`${kind} visits every phase`);
  }
 }
 assert.equal(bossSkillState('glasswitch','D^A'),'enemy-skill-c');
 assert.equal(bossSkillState('regent','D>J'),'enemy-skill-c');
 assert.equal(bossSkillState('warden','invalid'),undefined);
});
test('Sevrin has authored damage, knockdown, recovery, roll and victory poses',()=>{
 for(const state of ['hurt','dizzy','fall','fall_ko','lying','lying_dead','getup','roll','flip','victory'])assert.ok(SEVRIN_UTILITY_ANIMATIONS[state],state);
 assert.deepEqual(SEVRIN_UTILITY_ANIMATIONS.fall.indices,[4,5,6]);
 assert.deepEqual(SEVRIN_UTILITY_ANIMATIONS.getup.indices,[8,9,10,11]);
 assert.equal(new Set(Object.values(SEVRIN_UTILITY_ANIMATIONS).flatMap(a=>a.indices)).size,16);
});
test('boss registration keeps neutral heads steady without centering the attack silhouette',()=>{
 assert.equal(bossSourceOrigin('regent',0,1340),112.1);
 assert.equal(bossSourceOrigin('regent',1,1340),265.8);
 assert.equal(bossSourceOrigin('regent',36,1340),703);
 for(const kind of ['warden','glasswitch','regent'] as const)for(let col=0;col<8;col++){
  const origin=bossSourceOrigin(kind,8+col,1254);
  for(const row of [3,5,6])assert.equal(bossSourceOrigin(kind,row*8+col,1254),origin,'attack silhouette does not move its own origin');
 }
});
test('boss body extraction keeps extended limbs and leaning poses in authored order',()=>{
 const width=20,height=12,data=new Uint8ClampedArray(width*height*4);
 const fill=(x:number,y:number,w:number,h:number)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.set([80,120,160,255],(j*width+i)*4);};
 fill(2,1,3,3);fill(4,2,7,1); // First pose's fist crosses the nominal column boundary.
 fill(14,1,3,3);fill(8,8,4,2);fill(16,8,3,2); // Third pose leans across its own column midpoint.
 data.set([255,255,255,120],0);data.set([255,0,0,255],(5*width+19)*4);
 const poses=extractBossPoses(data,width,height,2,[0,6,12]);
 assert.equal(poses.length,4);assert.deepEqual(poses.map(p=>p?.box.x),[2,14,8,16]);
 assert.equal(poses[0]?.box.w,9);assert.equal(poses[0]?.pixels.length,15);
 const missing=extractBossPoses(data,width,height,3,[0,6,12],[2,4]);
 assert.equal(missing[2],undefined);assert.equal(missing[4],undefined);
});
test('wide skill seams preserve hands that extend beyond the old seam search window',()=>{
 const w=100,h=30,data=new Uint8ClampedArray(w*h*4);
 const fill=(x:number,y:number,width:number,height:number)=>{for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)data.set([200,140,70,255],(j*w+i)*4);};
 fill(12,2,10,26);fill(21,5,44,4);fill(70,2,10,26);
 const separated=extractSeparatedRow(data,w,h,2,.45),connected=extractEnemyRow(data,w,h,2);
 const hand=(6*w+64)*4+3;
 assert.equal(separated[0][hand],255);assert.equal(separated[1][hand],0);
 assert.equal(connected[0][hand],255);assert.equal(connected[1][hand],0);
});
test('Sevrin cleanup removes only the measured contaminated body keys',()=>{
 const w=20,h=20,make=()=>{const data=new Uint8ClampedArray(w*h*4);for(let y=3;y<15;y++)for(let x=3;x<10;x++)data.set([200,140,70,255],(y*w+x)*4);for(let x=13;x<19;x++)data.set([200,140,70,255],(4*w+x)*4);return data;};
 const contaminated=make();cleanSevrinFrame(76,contaminated,w,h);assert.equal(contaminated[(4*w+13)*4+3],0);assert.equal(contaminated[(4*w+3)*4+3],255);
 const unchanged=make(),original=unchanged.slice();cleanSevrinFrame(75,unchanged,w,h);assert.deepEqual(unchanged,original);
 const flecks=make();flecks.set([255,180,80,255],0);cleanSevrinFrame(83,flecks,w,h);assert.equal(flecks[3],0);assert.equal(flecks[(4*w+13)*4+3],255,'larger intentional details remain');
});
test('all bosses are available in practice without writing story unlocks, with unarmed attack ranges',()=>{
 const old=globalThis.localStorage,store=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)},configurable:true});
 try{
  assert.equal(playableRoster().length,1);
  assert.equal(playableRoster(true,true).length,CHARACTERS.length+4);
  assert.equal(playableRoster(false,true).length,CHARACTERS.length);assert.equal(store.size,0);
  for(const kind of BOSS_UNLOCKS){
   const f=new Fighter(kind,playableBoss(kind),420,400,1);
   for(const state of ['punch1','punch2','finisher','runatk','jumpatk'] as const)assert.ok(f.getSpec(state)!.reach<=60,`${kind}/${state} uses body reach`);
   for(const [cmd,move]of Object.entries(f.def.kit)){
    f.mp=100;f.startMove(cmd,move);assert.ok(f.attacking);assert.ok(bossSkillState(kind,cmd));
    for(let t=0;t<240;t++)f.update(EMPTY_INTENT);assert.equal(f.state,'idle',`${kind}/${cmd} recovers`);
   }
  }
 }finally{Object.defineProperty(globalThis,'localStorage',{value:old,configurable:true});}
});
test('dedicated portraits and transparent animation masters exist for all bosses',()=>{
 for(const kind of BOSS_UNLOCKS){
  const portrait=readFileSync('public'+BOSS_PORTRAITS[`enemy-${kind}`]);
  assert.equal(portrait.toString('hex',1,4),'504e47');
  // Pixel portraits are authored for a 256px source/display asset; the complete
  // generated atlas is retained separately from transparent animation masters.
  assert.equal(portrait.readUInt32BE(16),256);assert.equal(portrait.readUInt32BE(20),256);
  const sheet=readFileSync(`public/sprites/bosses/${kind==='sevrin'?'sevrin-utility':kind}-v1.png`);
  assert.equal(sheet[25],6,'RGBA master');assert.ok(sheet.readUInt32BE(16)>=900);
 }
});
