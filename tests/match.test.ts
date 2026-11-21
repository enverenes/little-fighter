import test from 'node:test';
import assert from 'node:assert/strict';
import { Lobby } from '../server/lobby';
import { Match,validIntent } from '../server/match';
import { EMPTY_INTENT } from '../src/input';
const group=(n:number)=>Array.from({length:n},(_,i)=>({id:String(i),fighter:'ronin',team:i%2 as 0|1}));
test('queues isolate modes, cancel tickets and require six distinct players for 3v3',()=>{
 const l=new Lobby();l.join({id:'solo',fighter:'ronin',mode:'1v1'});
 for(let i=0;i<5;i++)l.join({id:String(i),fighter:'ronin',mode:'3v3'});
 assert.equal(l.take('3v3'),null);l.join({id:'0',fighter:'kade',mode:'3v3'});assert.equal(l.count('3v3'),5);
 l.remove('4');assert.equal(l.count('3v3'),4);l.join({id:'4',fighter:'ronin',mode:'3v3'});l.join({id:'5',fighter:'ronin',mode:'3v3'});
 const m=l.take('3v3')!;assert.equal(m.length,6);assert.equal(m.filter(x=>x.team===0).length,3);assert.equal(l.count('1v1'),1);assert.equal(l.count('3v3'),0);
});
test('all six players simulate, friendly fire is off and overlapping enemies get hit',()=>{
 const m=new Match('3v3',group(6));m.intro=0;
 m.fighters.forEach(f=>{f.x=800;f.z=400;});
 const a=m.fighters[0];a.state='punch1';a.t=a.getSpec('punch1')!.startup;a.facing=1;
 m.tick();assert.equal(m.fighters[2].hp,m.fighters[2].maxHp);assert.ok(m.fighters[1].hp<m.fighters[1].maxHp);assert.ok(m.fighters[3].hp<m.fighters[3].maxHp);assert.ok(m.fighters[5].hp<m.fighters[5].maxHp);
 for(let i=0;i<6;i++)assert.equal(m.state(i).snapshot.f[1].id,m.fighters[i].def.id);
});
test('team elimination needs all three, simultaneous elimination is a draw',()=>{
 const m=new Match('3v3',group(6));m.fighters[0].hp=0;m.tick();assert.equal(m.winner,null);
 m.fighters[2].hp=0;m.fighters[4].hp=0;m.tick();assert.equal(m.winner,1);
 const d=new Match('1v1',group(2));d.fighters.forEach(f=>f.hp=0);d.tick();assert.equal(d.winner,'draw');
});
test('stale movement expires and input cannot supply health or position',()=>{
 const m=new Match('1v1',group(2));m.intro=0;m.input(0,{...EMPTY_INTENT,moveX:1});for(let i=0;i<35;i++)m.tick();const x=m.fighters[0].x;m.tick();assert.equal(m.fighters[0].x,x);
 assert.equal(validIntent({...EMPTY_INTENT,moveX:999}),null);assert.equal(validIntent({...EMPTY_INTENT,command:{dir:'bad',trigger:'attack'}}),null);
 assert.deepEqual(validIntent({...EMPTY_INTENT,x:9999,hp:9999}),{...EMPTY_INTENT,ultimate:false,walkOnly:false});
});

test('online ultimate is server-gated, snapshotted and input edge is consumed',()=>{
 const members=group(2);members[0].fighter='kade';const m=new Match('1v1',members);m.intro=0;
 const f=m.fighters[0];f.mp=100;
 m.input(0,{...EMPTY_INTENT,ultimate:true});m.tick();assert.ok(!f.isUltimate);
 f.ultimateCharge=100;m.input(0,{...EMPTY_INTENT,ultimate:true});m.tick();
 assert.ok(f.isUltimate);assert.equal(m.state(0).fighters[0].ultimate,true);assert.equal(m.state(0).fighters[0].ultimateCharge,0);
 for(let i=0;i<100;i++)m.tick();assert.ok(f.powered);assert.ok(m.state(0).fighters[0].powerTicks!>0);
 for(let i=0;i<720;i++)m.tick();assert.ok(!f.isUltimate);
 assert.equal(validIntent({...EMPTY_INTENT,ultimate:'yes'}),null);
});

test('projectiles spawn once, appear online, hit enemies and skip teammates',()=>{
 const members=group(6);members[0].fighter='sora';
 const m=new Match('3v3',members);m.intro=0;
 const a=m.fighters[0];a.x=500;a.z=400;a.facing=1;a.mp=100;
 m.fighters.forEach((f,i)=>{if(i){f.x=1000;f.z=470;}});
 m.fighters[2].x=570;m.fighters[2].z=400;m.fighters[1].x=630;m.fighters[1].z=400;
 const hp=m.fighters[1].hp,friend=m.fighters[2].hp;
 m.input(0,{...EMPTY_INTENT,projectile:true});
 let seen=false;for(let i=0;i<45;i++){m.tick();if(m.state(0).projectiles!.length)seen=true;}
 assert.ok(seen);assert.ok(m.fighters[1].hp<hp);assert.equal(m.fighters[2].hp,friend);assert.equal(m.projectiles.length,0);assert.ok(a.mp<80);
});


test('Shadow Step teleports behind the nearest enemy online, strikes and skips allies',()=>{
 const m=new Match('3v3',group(6));m.intro=0;
 m.fighters.forEach((f,i)=>{f.x=i===0?600:i===1?800:1200;f.z=400;f.facing=-1;});
 const a=m.fighters[0],b=m.fighters[1],ally=m.fighters[2];ally.x=840;
 const hp=b.hp;a.mp=60;
 m.input(0,{...EMPTY_INTENT,command:{dir:'right',trigger:'jump'}});
 for(let i=0;i<11;i++)m.tick();
 assert.equal(a.x,842);assert.equal(a.facing,-1);assert.equal(a.activeMove?.name,'Shadow Step');
 assert.equal(m.state(0).fighters[0].move,'D>J');
 for(let i=0;i<25;i++)m.tick();
 assert.ok(b.hp<hp);assert.equal(ally.hp,ally.maxHp);assert.equal(m.projectiles.length,0);assert.ok(a.mp<7);
});

test('Ironclad Reversal hits enemies on both sides without hurting allies online',()=>{
 const members=group(6);members[0].fighter='bastion';const m=new Match('3v3',members);m.intro=0;
 m.fighters.forEach((f,i)=>{f.x=i===0?800:i%2?800+(i===1?-60:60):820;f.z=400;});
 const a=m.fighters[0];a.mp=45;m.input(0,{...EMPTY_INTENT,command:{dir:'right',trigger:'jump'}});m.tick();
 const hp=a.hp;assert.equal(a.takeHit({damage:35,fromX:740,knockdown:true}),'counter');assert.equal(a.hp,hp);
 for(let i=0;i<9;i++)m.tick();
 for(const i of [1,3,5])assert.ok(m.fighters[i].hp<m.fighters[i].maxHp);
 for(const i of [2,4])assert.equal(m.fighters[i].hp,m.fighters[i].maxHp);
 assert.equal(m.projectiles.length,0);assert.equal(m.state(0).fighters[0].move,'D>J');assert.ok(a.mp<12); // 45 spent, at most 3 back per enemy hit
});
