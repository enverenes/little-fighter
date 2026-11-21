import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILL_ANIMATIONS, skillFrame, skillSpriteState, skillPresentationTick } from '../src/skill-animation';
import { motionTrail, trailOpacity } from '../src/motion-trails';
import { CHARACTERS } from '../src/characters';
import { Fighter, type FighterState } from '../src/fighter';

test('signature frames change at combat startup, contact and recovery boundaries',()=>{
 const phase=SKILL_ANIMATIONS.ronin.skill_dash.phase!,spec={startup:10,active:16,recovery:12};
 assert.equal(skillFrame(0,spec,phase),0);assert.equal(skillFrame(9,spec,phase),1);
 assert.equal(skillFrame(10,spec,phase),2);assert.equal(skillFrame(25,spec,phase),3);
 assert.equal(skillFrame(26,spec,phase),4);assert.equal(skillFrame(37,spec,phase),5);
 assert.equal(skillFrame(100,spec,phase),5);
});
test('volley release repeats on every actual projectile tick',()=>{
 for(let chain=0;chain<6;chain++)assert.equal(skillPresentationTick(18+chain*7,chain,7,18),18);
 assert.equal(skillPresentationTick(59,5,7,18),24);
});
test('all current character commands resolve to dedicated authored skill art',()=>{
 const states:Record<string,FighterState>={dash_slash:'dashatk',counter_stance:'counter',blink_strike:'blink',volley:'special',uppercut:'uppercut',cyclone:'whirl',fire_rush:'rush',ground_slam:'slam',ironclad_reversal:'counter',dive_kick:'dive',flurry:'multihit',homing:'special',mirror:'cast',geyser:'cast',projectile:'special',harpoon:'special',leap_slam:'leap',sweep:'sweep'};
 for(const def of CHARACTERS){
  const f=new Fighter(def.id,def,0,0,1);
  for(const move of Object.values(def.kit)){
   f.activeMove=move;f.state=states[move.archetype];
   const state=skillSpriteState(f);assert.ok(state,`${def.id}: ${move.name}`);
   assert.ok(SKILL_ANIMATIONS[def.id][state!],`${def.id}/${state}`);
  }
 }
});
test('motion echoes exclude stationary attacks, hitstop and teleport displacement',()=>{
 const sample={state:'dashatk',frozen:false,hidden:false,dx:8,dy:0,dz:0,advanced:true,active:true,tick:12};
 assert.ok(motionTrail(sample));
 for(const patch of [{dx:0},{frozen:true},{hidden:true},{dx:120},{active:false},{state:'punch'}])assert.equal(motionTrail({...sample,...patch}),null);
 assert.equal(trailOpacity(0,7,.23),0);assert.equal(trailOpacity(7,7,.23),.23);
 assert.equal(trailOpacity(3.5,7,.2),.05);
});
