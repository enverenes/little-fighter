import test from 'node:test';
import assert from 'node:assert/strict';
import { meleeOverlaps, contactOrigin } from '../src/combat';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
test('melee hits at exact overlap and within the old eight-pixel dead zone in both directions',()=>{
 for(const facing of [1,-1] as const)for(const dx of [0,1,7,8,-10])assert.ok(meleeOverlaps({x:100,z:400,y:0,facing},{x:100+dx*facing,z:400,y:0},{reach:80}));
});
test('melee preserves reach, lane, height and facing boundaries',()=>{
 const a={x:100,z:400,y:0,facing:1 as const};
 assert.ok(!meleeOverlaps(a,{x:85,z:400,y:0},{reach:80}));
 assert.ok(meleeOverlaps(a,{x:194,z:400,y:0},{reach:80}));
 assert.ok(!meleeOverlaps(a,{x:195,z:400,y:0},{reach:80}));
 assert.ok(!meleeOverlaps(a,{x:100,z:429,y:0},{reach:80}));
 assert.ok(!meleeOverlaps(a,{x:100,z:400,y:51},{reach:80}));
 assert.ok(meleeOverlaps(a,{x:40,z:400,y:0},{reach:80,bothSides:true}));
});
test('overlapping guard and knockback respect incoming facing',()=>{
 for(const facing of [1,-1] as const){
 const a=new Fighter('A',CHARACTERS[0],100,400,facing),b=new Fighter('B',CHARACTERS[0],100,400,-facing as 1|-1);
 b.state='defend';assert.equal(b.takeHit({damage:10,fromX:contactOrigin(a,b),knockdown:false}),'blocked');
 }
});

test('unarmed Kade has shorter contact reach and all three specials recover correctly',()=>{
 const def=CHARACTERS.find(c=>c.id==='kade')!;
 assert.equal(def.weaponClass,'unarmed');
 assert.ok((def.attackOverrides?.punch1?.reach??999)<55);
 const commands=[{dir:'right',trigger:'attack',state:'dive',cost:26},{dir:'up',trigger:'attack',state:'multihit',cost:26},{dir:'right',trigger:'jump',state:'special',cost:28}] as const;
 for(const cmd of commands){
   const f=new Fighter('Kade',def,600,400,1);f.mp=100;
   f.update({moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:{dir:cmd.dir,trigger:cmd.trigger}});
   assert.equal(f.state,cmd.state);assert.ok(f.mp<=100-cmd.cost+.2);
   for(let i=0;i<180;i++)f.update({moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:null});
   assert.equal(f.state,'idle');assert.equal(f.y,0);
 }
});

test('ultimate requires both resources, consumes them once, ends and cannot self-charge',()=>{
 const def=CHARACTERS.find(c=>c.id==='kade')!;
 const idle={moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:null} as const;
 const f=new Fighter('Kade',def,600,400,1);
 f.mp=100;f.update({...idle,ultimate:true});assert.equal(f.state,'idle');
 f.ultimateCharge=100;f.mp=79;f.update({...idle,ultimate:true});assert.equal(f.state,'idle');
 f.mp=100;f.update({...idle,ultimate:true});assert.ok(f.isUltimate);assert.equal(f.ultimateCharge,0);assert.ok(f.mp<21);
 f.earnUltimate(50);assert.equal(f.ultimateCharge,0);
 assert.equal(f.state,'powerup');
 for(let i=0;i<42;i++)f.update(idle);
 assert.equal(f.state,'idle');assert.equal(f.powerTicks,720);assert.ok(f.isUltimate);
 f.state='punch1';assert.equal(f.attackDamage(),Math.round(def.punchDamage[0]*1.65));f.state='idle';
 f.mp=100;f.update({...idle,projectile:true});assert.equal(f.state,'special');assert.ok(f.mp<89);
 let bolts=0;for(let i=0;i<720;i++){f.update(idle);if(f.wantsBlast)bolts++;}
 assert.equal(bolts,1);assert.ok(!f.isUltimate);
 const other=new Fighter('Ronin',CHARACTERS[0],600,400,1);other.mp=100;other.ultimateCharge=100;other.update({...idle,ultimate:true});assert.ok(other.isUltimate);
});


test('every fighter has three skills; projectile third skills cast once without melee contact',()=>{
 const idle={moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:null} as const;
 for(const def of CHARACTERS){
  assert.equal(Object.keys(def.kit).length,3);
  if(def.kit['D>J'].archetype!=='projectile')continue;
  const f=new Fighter(def.name,def,600,400,1);f.mp=100;
  f.update({...idle,command:{dir:'left',trigger:'jump'}});
  assert.equal(f.state,'special');assert.equal(f.moveCmd,'D>J');assert.equal(f.facing,-1);
  assert.ok(f.mp<73);let shots=0;
  for(let i=0;i<60;i++){f.update(idle);assert.equal(f.inActiveFrames,false);if(f.wantsBlast)shots++;}
  assert.equal(shots,1);assert.equal(f.state,'idle');
 }
});

test('each sword ultimate spends full charge and 80 mana, then recovers',()=>{
 const idle={moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:null} as const;
 for(const def of CHARACTERS.filter(c=>c.id!=='kade')){
  const f=new Fighter(def.name,def,600,400,1);f.mp=100;
  f.update({...idle,ultimate:true});assert.equal(f.state,'idle');
  f.ultimateCharge=100;f.update({...idle,ultimate:true});
  assert.ok(f.isUltimate);assert.equal(f.ultimateCharge,0);assert.ok(f.mp<21);
  f.earnUltimate(100);assert.equal(f.ultimateCharge,0);
  for(let i=0;i<180;i++)f.update(idle);
  assert.equal(f.state,'idle');assert.ok(!f.isUltimate);
 }
});


test('Ronin Shadow Step requires 60 MP, charges once and never creates a projectile',()=>{
 const def=CHARACTERS.find(c=>c.id==='ronin')!;
 const f=new Fighter('Ronin',def,600,400,1);
 const idle={moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:null} as const;
 const cast={...idle,command:{dir:'right',trigger:'jump'}} as const;
 f.mp=59;f.update(cast);assert.equal(f.state,'idle');
 f.mp=60;f.update(cast);assert.equal(f.state,'blink');assert.ok(f.mp<1);assert.equal(f.activeMove?.name,'Shadow Step');
 let teleports=0;
 for(let i=0;i<40;i++){f.update(idle);if(f.wantsBlink)teleports++;assert.equal(f.wantsBlast,false);}
 assert.equal(teleports,1);assert.equal(f.state,'idle');assert.equal(f.hidden,false);assert.ok(f.mp<7);
});

test('Ironclad Reversal costs 45 MP and requires an incoming hit to retaliate',()=>{
 const f=new Fighter('Bastion',CHARACTERS.find(c=>c.id==='bastion')!,600,400,1);
 const idle={moveX:0,moveZ:0,attack:false,jump:false,defend:false,runX:0,command:null} as const;
 const cast={...idle,command:{dir:'right',trigger:'jump'}} as const;
 f.mp=44;f.update(cast);assert.equal(f.state,'idle');
 f.mp=45;f.update(cast);assert.equal(f.state,'counter');assert.ok(f.mp<1);
 for(let i=0;i<40;i++){f.update(idle);assert.equal(f.wantsSlam,false);assert.equal(f.wantsBlast,false);}
 assert.equal(f.state,'idle');
 f.mp=45;f.update(cast);const hp=f.hp;
 assert.equal(f.takeHit({damage:40,fromX:650,knockdown:true}),'counter');assert.equal(f.hp,hp);assert.equal(f.state,'counterstrike');
 let blasts=0;for(let i=0;i<40;i++){f.update(idle);if(f.wantsSlam)blasts++;assert.equal(f.inActiveFrames,false);assert.equal(f.wantsBlast,false);}
 assert.equal(blasts,1);assert.equal(f.state,'idle');assert.equal(f.armored,false);
});

test('Kade dive catches nearby depth lanes without widening normal punches',()=>{
 const f=new Fighter('Kade',CHARACTERS.find(c=>c.id==='kade')!,500,400,1);
 for(const facing of [-1,1] as const){f.facing=facing;
  for(const dz of [-44,-35,35,44]){
   const target={x:500+facing*60,z:400+dz,y:0};
   assert.ok(meleeOverlaps(f,target,f.getSpec('dive')!));
   assert.ok(!meleeOverlaps(f,target,f.getSpec('punch1')!));
  }
  assert.ok(!meleeOverlaps(f,{x:500+facing*60,z:445,y:0},f.getSpec('dive')!));
  assert.ok(!meleeOverlaps(f,{x:500-facing*30,z:400,y:0},f.getSpec('dive')!));
 }
});
