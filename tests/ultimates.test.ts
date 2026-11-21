import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { resolveUltimates } from '../src/ultimates';
import { Match } from '../server/match';
const fighter=(id:string,x=800)=>new Fighter(id,CHARACTERS.find(c=>c.id===id)!,x,400,1);
const cast=(a:Fighter)=>{a.ultimateCharge=100;a.mp=100;a.update({...EMPTY_INTENT,ultimate:true});};
const resolve=(a:Fighter,b:Fighter)=>resolveUltimates([a,b],(x,y)=>x!==y,(_,target,p)=>target.takeHit(p));
test('all five ultimates affect all three enemies but never allies online',()=>{
 for(const def of CHARACTERS){
  const m=new Match('3v3',Array.from({length:6},(_,i)=>({id:String(i),fighter:i===0?def.id:'ronin',team:i%2 as 0|1})));
  m.intro=0;m.fighters.forEach(f=>{f.x=800;f.z=400;});
  const a=m.fighters[0];a.mp=100;a.ultimateCharge=100;m.input(0,{...EMPTY_INTENT,ultimate:true});
  m.tick();assert.equal(a.ultimateCharge,0);
  for(let i=1;i<110;i++)m.tick();
  for(const i of [1,3,5])assert.ok(m.fighters[i].hp<m.fighters[i].maxHp,def.id);
  for(const i of [2,4])assert.equal(m.fighters[i].hp,m.fighters[i].maxHp);
  // A finished ultimate may resume passive charge while the others are still resolving.
  assert.ok(a.ultimateCharge <= 110 * 100 / 3600);
  assert.equal(m.state(0).fighters[0].ultimateAge,a.ultimateAge);
 }
});
test('blade wave travels forward, pierces enemies, misses behind and hits each once',()=>{
 for(const facing of [1,-1] as const){
 const a=fighter('kaito'),b=fighter('ronin',800+220*facing),behind=fighter('ronin',800-100*facing);a.facing=facing;cast(a);
 a.ultimateAge=30;resolve(a,b);assert.equal(b.hp,b.maxHp);
 a.ultimateAge=50;resolve(a,b);assert.equal(b.state,'fall');assert.equal(b.vy,10);
 const hp=b.hp;b.state='idle';b.y=0;a.ultimateAge=51;resolve(a,b);assert.equal(b.hp,hp);
 a.ultimateAge=52;resolve(a,behind);assert.equal(behind.hp,behind.maxHp);
 }
});
test('water prison prevents movement and jumping, then bursts and releases',()=>{
 const a=fighter('sora'),b=fighter('ronin',850);cast(a);a.ultimateAge=30;resolve(a,b);assert.equal(b.prisonTicks,66);
 const x=b.x;for(let i=0;i<20;i++)b.update({...EMPTY_INTENT,moveX:1,jump:true});assert.equal(b.x,x);assert.equal(b.y,0);
 a.ultimateAge=96;resolve(a,b);assert.equal(b.prisonTicks,0);assert.equal(b.state,'fall');
 const inv=fighter('ronin',850);inv.invuln=20;a.ultimateAge=31;resolve(a,inv);assert.equal(inv.prisonTicks,0);
});
test('rock pillars erupt sequentially, hit once and can be jumped or sidestepped',()=>{
 const a=fighter('bastion'),b=fighter('ronin',970);cast(a);a.ultimateAge=30;resolve(a,b);assert.equal(b.hp,b.maxHp);
 a.ultimateAge=48;resolve(a,b);assert.ok(b.hp<b.maxHp);
 const hp=b.hp;b.state='idle';b.y=0;a.ultimateAge=49;resolve(a,b);assert.equal(b.hp,hp);
 const airborne=fighter('ronin',970);airborne.y=30;a.ultimateAge=50;resolve(a,airborne);assert.equal(airborne.hp,airborne.maxHp);
 const side=fighter('ronin',970);side.z=450;a.ultimateAge=51;resolve(a,side);assert.equal(side.hp,side.maxHp);
});
test('death cancels a persistent field and recasting requires new charge',()=>{
 const a=fighter('sora');cast(a);a.hp=0;a.update(EMPTY_INTENT);assert.equal(a.ultimateAge,-1);assert.ok(!a.ultimateReady);
});

test('Kade releases, gains power and hits on the same shortened charge tick',()=>{
 const a=fighter('kade'),b=fighter('ronin',850);cast(a);
 const hits:number[]=[];
 for(let i=0;i<66;i++){
  resolveUltimates([a,b],(x,y)=>x===a&&y===b,()=>hits.push(a.ultimateAge));
  if(a.ultimateAge<42)assert.equal(a.powerTicks,0);
  if(a.ultimateAge===42){assert.ok(a.powered);assert.equal(a.state,'idle');}
  a.update(EMPTY_INTENT);
 }
 assert.deepEqual(hits,[42]);assert.equal(a.ultimateAge,-1);
});
test('Ronin lands five accelerated cuts and only the last launches',()=>{
 const a=fighter('ronin'),b=fighter('kade',895);cast(a);
 const hits:{tick:number;damage:number;launch:boolean}[]=[];
 for(let i=0;i<62;i++){
  resolveUltimates([a,b],(x,y)=>x===a&&y===b,(_,__,p)=>hits.push({tick:a.ultimateAge,damage:p.damage,launch:!!p.knockdown}));
  a.update(EMPTY_INTENT);
 }
 assert.deepEqual(hits.map(h=>h.tick),[18,25,32,39,46]);
 assert.deepEqual(hits.map(h=>h.damage),[7,7,7,7,22]);
 assert.deepEqual(hits.map(h=>h.launch),[false,false,false,false,true]);
 assert.equal(a.state,'idle');assert.equal(a.ultimateAge,-1);
});
