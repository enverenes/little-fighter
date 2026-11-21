import type { Fighter } from './fighter';
import type { Hazard, SkillHit } from './skills';

export const isPressure=(h:Hazard)=>h.kind==='fault_needle'||h.kind==='vice_meridian'||h.kind==='backpressure';
const victims=new WeakMap<Hazard,Set<Fighter>>();
/** Geometry is shared by telegraphs and collision; every mark is fixed at cast time. */
export function pressureShape(h:Hazard){
 const age=h.age-(h.delay??24),k=Math.max(0,Math.min(1,age/(h.kind==='vice_meridian'?23:11)));
 if(h.kind==='fault_needle')return [{x:h.x+(35+260*k)*(h.facing??1),z:h.z,rx:22,rz:12}];
 if(h.kind==='vice_meridian')return [-1,1].map(side=>({x:h.x,z:h.z+side*64*(1-k),rx:55,rz:10}));
 return [{x:h.x,z:h.z,rx:h.triggerAge===undefined?14:50,rz:45}];
}
export function spawnPressure(f:Fighter):Hazard|null{
 const m=f.activeMove;if(!m||!['fault_needle','vice_meridian','backpressure'].includes(m.archetype))return null;
 const kind=m.archetype as Hazard['kind'],delay=m.delay??24;
 return {kind,x:f.pressureX+(kind==='vice_meridian'?130:kind==='backpressure'?25:0)*f.pressureFacing,z:f.pressureZ,facing:f.pressureFacing,age:0,delay,life:kind==='backpressure'?m.lifetime??160:delay+(m.ticks??12)+10,damage:m.damage,owner:f};
}
export function resolvePressure(h:Hazard,fighters:Fighter[],enemies:(a:Fighter,b:Fighter)=>boolean,hit:SkillHit){
 // Interrupted wind-ups leave no invisible attack. Released cuts outlive recovery.
 if(!h.owner.alive||(h.age<(h.delay??24)&&(h.owner.state!=='pressure'||h.owner.activeMove?.archetype!==h.kind))){h.life=0;return;}
 if(h.age<(h.delay??24))return;
 const eligible=fighters.filter(e=>e!==h.owner&&enemies(h.owner,e)&&e.hittable&&e.y<32);
 if(h.kind==='backpressure'&&h.triggerAge===undefined){
  if(!eligible.some(e=>Math.abs(e.x-h.x)<=14&&Math.abs(e.z-h.z)<=45))return;
  h.triggerAge=h.age;h.life=Math.min(h.life,h.age+8);
 }
 if(h.kind!=='backpressure'&&h.age>=(h.delay??24)+(h.kind==='vice_meridian'?24:12))return;
 let seen=victims.get(h);if(!seen){seen=new Set();victims.set(h,seen);}
 for(const e of eligible){
  if(seen.has(e)||!pressureShape(h).some(p=>Math.abs(e.x-p.x)<=p.rx&&Math.abs(e.z-p.z)<=p.rz))continue;
  seen.add(e);
  // These are blockable pressure impacts. Jumping and leaving the marks avoid them.
  hit(h.owner,e,{damage:h.damage,fromX:h.x-e.x===0?e.x-(h.facing??1):h.x,knockdown:true,launchVy:4,knockVx:3,fall:60,guard:28},{x:e.x,y:16});
 }
}
