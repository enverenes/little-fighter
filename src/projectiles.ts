import { WORLD_W, Z_MIN, Z_MAX, GRAB_DIST, type Fighter } from './fighter';
import type { Projectile } from './game';
export const PROJECTILE_NAMES:Record<string,string>={sora:'Jade Pulse',kade:'Falcon Spirit',ronin:'Ember Wave',kaito:'Storm Darts',bastion:'Furnace Shot',isana:'Harpoon Line'};
// Sora's jade pulse freezes the target in place
const EFFECTS:Record<string,'burn'|'freeze'>={sora:'freeze'};
const SHOT_Y=36; // flight height of a ground shot

export function makeProjectile(owner:Fighter):Projectile {
 const powered=owner.powered,m=owner.activeMove,f=owner.facing;
 // An air shot starts at the caster's height and dips to body height over its first metres
 const y=owner.y+SHOT_Y,vy=owner.y>0?-Math.min(4,owner.y/12):0;
 const enemy=owner.def.spriteId;
 if(enemy==='enemy-cinder')return {owner,x:owner.x+f*30,z:owner.z,y,vy,vx:f*6.8,life:85,damage:m?.damage??10,radius:8,core:'#ffe0a0',glow:'#e4773f',shape:'orb',caster:enemy,effect:'burn',kind:'orb',knockdown:false};
 if(enemy==='enemy-glasswitch')return {owner,x:owner.x+f*30,z:owner.z,y:y+4,vy,vx:f*9,life:75,damage:m?.damage??9,radius:6,core:'#e6fff7',glow:'#64d4cf',shape:'orb',caster:enemy,kind:'dart',knockdown:false};
 if(enemy==='enemy-regent')return {owner,x:owner.x+f*32,z:owner.z,y:y+8,vy:0,vz:0,vx:f*5.2,speed:5.2,life:150,damage:m?.damage??16,radius:10,core:'#f1e7df',glow:'#929bdf',shape:'orb',caster:enemy,kind:'orb',homing:true,passes:1,knockdown:true};
 if(owner.def.spriteId==='enemy-slinger')return {owner,x:owner.x+f*28,z:owner.z,y:y+4,vy,vx:f*8,life:70,damage:8,radius:5,core:'#b5b9ae',glow:'#737c76',shape:'orb',caster:'enemy-slinger',kind:'dart',knockdown:false};
 if(m?.archetype==='harpoon')return {owner,x:owner.x+f*26,z:owner.z,y:owner.y+38,vy:0,vx:f*(m.speed??13),life:90,damage:m.damage,radius:7,core:'#e2e8f0',glow:'#9b7bff',shape:'orb',caster:owner.def.id,kind:'harpoon',phase:'out',range:m.range??300,x0:owner.x,knockdown:false};
 if(m?.archetype==='volley')return {owner,x:owner.x+f*28,z:owner.z,y:y+4,vy,vx:f*11,life:60,damage:Math.round(m.damage*(powered?1.65:1)),radius:6,core:'#f2fdff',glow:'#4de3ff',shape:'orb',caster:owner.def.id,kind:'dart',knockdown:false};
 if(m?.archetype==='homing'){
  const speed=powered?8:6.5;
  return {owner,x:owner.x+f*26,z:owner.z,y:y+8,vy:0.5,vz:0,vx:f*speed,life:170,damage:Math.round(m.damage*(powered?1.65:1)),radius:12,core:'#fff1be',glow:'#e8ad4e',shape:'orb',caster:owner.def.id,kind:'falcon',knockdown:true,homing:true,passes:m.passes??2,speed};
 }
 return {owner,x:owner.x+f*32,z:owner.z,y,vy,vx:f*(powered?11:8),life:75,damage:powered?30:(m?.damage??18),radius:powered?16:10,core:owner.def.id==='sora'?'#bde5d0':'#ffe588',glow:owner.def.id==='sora'?'#5abdad':'#ff743c',shape:'orb',caster:owner.def.id,effect:EFFECTS[owner.def.id],kind:'orb'};
}

/** Hit parameters for a shot connecting: darts and freezing shots stagger instead of knocking down. */
export function shotHit(p:Projectile){
 return {damage:p.damage,fromX:p.x-p.vx,knockdown:p.knockdown??p.effect!=='freeze',effect:p.effect,fall:p.kind==='dart'?18:p.kind==='harpoon'?8:undefined};
}

export type ShotEvent={kind:'clash'|'reflect';x:number;y:number;z:number};

/**
 * LF2 ball rules before the shots move: an attack's active blade sends an enemy shot back at its
 * caster (the attacker now owns it), and shots from opposing sides that meet cancel each other.
 */
export function interactProjectiles(shots:Projectile[],fighters:Fighter[],opponents:(a:Fighter,b:Fighter)=>boolean):ShotEvent[] {
 const events:ShotEvent[]=[];
 for(const f of fighters){
  if(!f.alive||!f.inActiveFrames)continue;
  const spec=f.attacking;if(!spec||spec.reach<=0)continue;
  for(const p of shots){
   if(p.kind==='harpoon')continue; // a harpoon is still on its line: it cannot be batted back
   if(p.life<=0||!opponents(p.owner,f)||Math.sign(p.vx)!==-f.facing)continue;
   const forward=(p.x-f.x)*f.facing;
   if(forward<-12||forward>spec.reach+24||Math.abs(p.z-f.z)>28||p.y<f.y+8||p.y>f.y+80)continue;
   p.vx=f.facing*Math.min(14,Math.abs(p.vx)*1.2);p.owner=f;p.life=75;p.reflected=true;
   if(p.homing){p.vz=0;p.cooldown=12;} // a batted falcon flies off before it hunts the other side
   events.push({kind:'reflect',x:p.x,y:p.y,z:p.z});
  }
 }
 for(let i=0;i<shots.length;i++)for(let j=i+1;j<shots.length;j++){
  const a=shots[i],b=shots[j];
  if(a.kind==='harpoon'||b.kind==='harpoon')continue;
  if(a.life<=0||b.life<=0||!opponents(a.owner,b.owner))continue;
  if(Math.abs(a.z-b.z)>24||Math.abs(a.y-b.y)>30)continue;
  // Closing on each other within this tick's travel, or already overlapping
  if(Math.abs(a.x-b.x)>a.radius+b.radius+Math.abs(a.vx-b.vx))continue;
  a.life=0;b.life=0;
  events.push({kind:'clash',x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2});
 }
 return events;
}

/** A homing shot turns toward the nearest enemy it can still hit, at a constant speed. */
function steer(p:Projectile,fighters:Fighter[],opponents:(a:Fighter,b:Fighter)=>boolean){
 if(p.cooldown){p.cooldown--;return;}
 let best:Fighter|null=null,bestD=Infinity;
 for(const f of fighters){
  if(!opponents(p.owner,f)||!f.hittable)continue;
  const d=Math.hypot(f.x-p.x,(f.z-p.z)*2);
  if(d<bestD){best=f;bestD=d;}
 }
 const sp=p.speed??6.5;
 if(best){
  if(p.kind==='falcon') {
   // A raptor banks into its target instead of cancelling its velocity and snapping backwards.
   const heading=Math.atan2(p.vz??0,p.vx),desired=Math.atan2(best.z-p.z,best.x-p.x);
   const delta=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
   const next=heading+Math.max(-.13,Math.min(.13,delta));
   p.vy=(p.vy??0)+((best.y+34-p.y)*.12-(p.vy??0))*.16;
   p.vy=Math.max(-sp*.5,Math.min(sp*.5,p.vy));
   const flat=Math.sqrt(sp*sp-p.vy*p.vy);p.vx=Math.cos(next)*flat;p.vz=Math.sin(next)*flat;return;
  }
  const dx=best.x-p.x,dz=best.z-p.z,dy=best.y+34-p.y,d=Math.hypot(dx,dz,dy)||1,turn=0.12;
  p.vx+=(dx/d*sp-p.vx)*turn;p.vz=(p.vz??0)+(dz/d*sp-(p.vz??0))*turn;p.vy=(p.vy??0)+(dy/d*sp-(p.vy??0))*turn;
 }
 const v=Math.hypot(p.vx,p.vz??0,p.vy??0)||1;p.vx*=sp/v;p.vz=(p.vz??0)*sp/v;p.vy=(p.vy??0)*sp/v;
}

/** Rivals a shot moving from `old` to `p.x` this tick passes through, nearest first. */
function swept(p:Projectile,old:number,fighters:Fighter[],opponents:(a:Fighter,b:Fighter)=>boolean){
 return fighters.filter(f=>opponents(p.owner,f)&&f.hittable&&Math.abs(f.z-p.z)<28&&Math.abs((f.y+30)-p.y)<30&&f.x>=Math.min(old,p.x)-14-p.radius&&f.x<=Math.max(old,p.x)+14+p.radius).sort((a,b)=>Math.abs(a.x-old)-Math.abs(b.x-old));
}

const REEL_SPEED=12;   // world units a hooked rival is dragged per tick
const RETURN_SPEED=16; // the empty harpoon coming back along its line
const clampX=(x:number)=>Math.max(30,Math.min(WORLD_W-30,x));

/**
 * Harpoon Line, shared by the local game and the online match. Out: it flies along the lane until the
 * line runs out. A clean hit (the rival flinches, not blocked, armored or knocked down) hooks it: the
 * rival is dragged to arm's length and the thrower catches it (grab.ts runs the hold from there).
 * Anything else, or the thrower being interrupted, sends the harpoon back to the hand.
 */
function flyHarpoon(p:Projectile,fighters:Fighter[],opponents:(a:Fighter,b:Fighter)=>boolean,hit:(p:Projectile,f:Fighter)=>unknown){
 const o=p.owner;
 const holding=o.alive&&o.state==='special'&&o.activeMove?.archetype==='harpoon'&&o.lineOut;
 if(!holding&&p.phase!=='back'){o.unhook();p.phase='back';}
 if(p.phase==='out'){
  const old=p.x;p.x+=p.vx;p.life--;
  const target=swept(p,old,fighters,opponents)[0];
  if(target){
   hit(p,target);
   const clean=target.alive&&(target.state==='hurt'||target.state==='dizzy')&&target.y<=0&&!target.grabbedBy&&!target.grabbed&&!target.reeledBy;
   if(clean&&o.state==='special'){o.hook(target);p.phase='reel';}
   else p.phase='back';
  } else if(Math.abs(p.x-(p.x0??o.x))>=(p.range??300)||p.life<=0||p.x<0||p.x>WORLD_W)p.phase='back';
  return;
 }
 if(p.phase==='reel'){
  const v=o.reelTarget;
  if(!v||v.reeledBy!==o||v.state!=='caught'||!v.alive){o.unhook();p.phase='back';return;}
  const dest=clampX(o.x+o.facing*GRAB_DIST),dx=dest-v.x;
  v.x=clampX(v.x+Math.sign(dx)*Math.min(Math.abs(dx),REEL_SPEED));
  v.z+=Math.max(-2.5,Math.min(2.5,o.z-v.z));
  v.facing=-o.facing as 1|-1;
  p.x=v.x-o.facing*4;p.y=v.y+36;p.z=v.z;
  if(Math.abs(dest-v.x)<0.5&&Math.abs(o.z-v.z)<3){
   // Arrived at arm's length: the line becomes a hold
   v.reeledBy=null;o.reelTarget=null;o.lineOut=false;p.life=0;
   o.startCatch(v);
  }
  return;
 }
 // Back to the hand
 const hx=o.x+o.facing*22,dx=hx-p.x;
 p.x+=Math.sign(dx)*Math.min(Math.abs(dx),RETURN_SPEED);
 p.y+=(o.y+38-p.y)*.35;p.z+=(o.z-p.z)*.35;
 if(Math.abs(dx)<=RETURN_SPEED||!o.alive){p.life=0;if(o.lineOut&&o.state==='special')o.lineOut=false;}
}

/** Swept horizontal contact prevents fast shots skipping a target. First enemy contact consumes a shot. */
export function advanceProjectiles(shots:Projectile[],fighters:Fighter[],opponents:(a:Fighter,b:Fighter)=>boolean,hit:(p:Projectile,f:Fighter)=>unknown):Projectile[] {
 for(const p of shots){
  if(p.life<=0)continue;
  if(p.kind==='harpoon'){flyHarpoon(p,fighters,opponents,hit);continue;}
  if(p.homing)steer(p,fighters,opponents);
  const old=p.x;p.x+=p.vx;p.life--;
  if(p.homing){p.z=Math.max(Z_MIN-10,Math.min(Z_MAX+10,p.z+(p.vz??0)));p.y=Math.max(10,Math.min(120,p.y+(p.vy??0)));}
  else if(p.vy){p.y=Math.max(SHOT_Y,p.y+p.vy);if(p.y<=SHOT_Y)p.vy=0;}
  if(p.life<=0||p.cooldown)continue;
  const targets=fighters.filter(f=>opponents(p.owner,f)&&f.hittable&&Math.abs(f.z-p.z)<28&&Math.abs((f.y+30)-p.y)<30&&f.x>=Math.min(old,p.x)-14-p.radius&&f.x<=Math.max(old,p.x)+14+p.radius).sort((a,b)=>Math.abs(a.x-old)-Math.abs(b.x-old));
  if(targets[0]){
   hit(p,targets[0]);
   // A falcon circles back for another pass; everything else is spent on contact
   if(p.homing&&(p.passes??1)>1){p.passes!--;p.cooldown=24;p.life=Math.max(p.life,70);}
   else p.life=0;
  }
 }
 return shots.filter(p=>p.life>0&&p.x>-40&&p.x<WORLD_W+40);
}
