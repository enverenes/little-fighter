import { HITSTOP, HIT_INDEX, classifyHit } from '../src/combat-feedback';
import { resolveUltimates } from '../src/ultimates';
import { resolveGrabs } from '../src/grab';
import { resolveSkills, makeClones, tickClones, type Hazard } from '../src/skills';
import { makeProjectile, advanceProjectiles, interactProjectiles, shotHit } from '../src/projectiles';
import type { Projectile } from '../src/game';
import { Fighter, WORLD_W, type HitParams } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { meleeOverlaps, contactOrigin, finisherInReach } from '../src/combat';
import type { Member, QueueMode, MatchState } from '../src/match-protocol';
import type { FighterSnap } from '../src/net';

export function validIntent(raw:any): Intent | null {
  if (!raw || ![-1,0,1].includes(raw.moveX)||![-1,0,1].includes(raw.moveZ)||![-1,0,1].includes(raw.runX)) return null;
  if (['attack','jump','defend'].some(k=>typeof raw[k]!=='boolean')) return null;
  if (raw.ultimate !== undefined && typeof raw.ultimate !== 'boolean') return null;
  if(raw.projectile!==undefined && typeof raw.projectile!=='boolean')return null;
  if(raw.attackHeld!==undefined && typeof raw.attackHeld!=='boolean')return null;
  if(raw.guard!==undefined && typeof raw.guard!=='boolean')return null;
  const c=raw.command;
  if(c!==null && (!c||!['left','right','up'].includes(c.dir)||!['attack','jump'].includes(c.trigger)))return null;
  return {projectile:raw.projectile===true,ultimate:raw.ultimate===true,attackHeld:raw.attackHeld===true,moveX:raw.moveX,moveZ:raw.moveZ,runX:raw.runX,attack:raw.attack,jump:raw.jump,defend:raw.defend,guard:raw.guard===true,walkOnly:raw.walkOnly===true,command:c?{dir:c.dir,trigger:c.trigger}:null};
}
const serialize=(f:Fighter):FighterSnap=>({id:f.def.id,name:f.name,color:f.color,x:f.x,z:f.z,y:f.y,vx:f.vx,vy:f.vy,facing:f.facing,hp:f.hp,maxHp:f.maxHp,mp:f.mp,ultimateCharge:f.ultimateCharge,ultimate:f.isUltimate,powerTicks:f.powerTicks,bellTicks:f.bellTicks,bellCast:f.bellCast,empowered:f.activeMove?.empowered,ultimateAge:f.ultimateAge,ultimateX:f.ultimateX,ultimateZ:f.ultimateZ,ultimateFacing:f.ultimateFacing,slowTicks:f.slowTicks,prisonTicks:f.prisonTicks,state:f.state,t:f.t,gaitPhase:f.gaitPhase,freeze:f.freeze,weapon:f.weapon,move:f.moveCmd,seg:f.segIndex,hidden:f.hidden,armored:f.armored,inv:f.invuln,hit:f.hit,cap:f.hpCap,burn:f.burnTicks,xh:f.extraHits,cs:f.chainStep,ac:f.airChain,ch:f.comboHits,cd:f.comboDmg});

export class Match {
  fighters:Fighter[];
  projectiles:Projectile[]=[];
  clones:Fighter[]=[];   // Tide Mirror reflections, fighting for their owner's team
  hazards:Hazard[]=[];   // burning floor, frost geysers
  ticks=0;
  intro=120;
  winner:0|1|'draw'|null=null;
  endedAt=0;
  private inputs:Intent[];
  private lastInput:number[];
  constructor(public mode:QueueMode, public members:Member[]) {
    this.fighters=members.map((m,i)=>new Fighter(CHARACTERS.find(c=>c.id===m.fighter)!.name,CHARACTERS.find(c=>c.id===m.fighter)!,m.team===0?650-Math.floor(i/2)*65:950+Math.floor(i/2)*65,365+(Math.floor(i/2)%3)*45,m.team===0?1:-1));
    this.inputs=members.map(()=>({...EMPTY_INTENT}));this.lastInput=members.map(()=>0);
  }
  input(slot:number,intent:Intent) {
    if(!this.fighters[slot]||this.winner!==null)return;
    const old=this.inputs[slot];
    this.inputs[slot]={...intent,ultimate:intent.ultimate||old.ultimate,projectile:intent.projectile||old.projectile,attack:intent.attack||old.attack,jump:intent.jump||old.jump,guard:!!(intent.guard||old.guard),command:intent.command||old.command};
    this.lastInput[slot]=this.ticks;
  }
  clearInputs(){this.inputs=this.members.map(()=>({...EMPTY_INTENT}));}
  tick() {
    this.ticks++;
    if(this.winner!==null)return;
    if(this.intro>0)this.intro--;
    // Decide availability before any fighter moves, using the same contact rule as local play.
    for (const [i, f] of this.fighters.entries()) {
      f.finisherReady = this.fighters.some((o, j) => this.members[j].team !== this.members[i].team && finisherInReach(f, o));
      f.finisherOppositeReady = this.fighters.some((o, j) => this.members[j].team !== this.members[i].team && finisherInReach(f, o, -f.facing as 1 | -1));
    }
    const used:Intent[]=[]; // what each member played this tick
    for(const [i,f] of this.fighters.entries()) {
      const opponents=this.fighters.filter((x,j)=>this.members[j].team!==this.members[i].team&&x.alive);
      const nearest=opponents.sort((a,b)=>Math.hypot(a.x-f.x,a.z-f.z)-Math.hypot(b.x-f.x,b.z-f.z))[0];
      used[i]=this.intro>0||!f.alive||this.ticks-this.lastInput[i]>20?EMPTY_INTENT:this.inputs[i];
      f.update(used[i]);
      this.inputs[i]={...this.inputs[i],ultimate:false,projectile:false,attack:false,jump:false,guard:false,command:null,runX:0};
      if(f.wantsBlast){this.projectiles.push(makeProjectile(f));f.wantsBlast=false;}
      if(f.wantsBlink) { f.wantsBlink=false;if(nearest){f.x=Math.max(30,Math.min(WORLD_W-30,nearest.x-nearest.facing*42));f.z=nearest.z;f.y=0;f.vy=0;f.facing=nearest.x>=f.x?1:-1;} }
    }
    // Clones fight for their owner's team
    const teamOf=(f:Fighter)=>this.members[this.fighters.indexOf(f.cloneOf??f)].team;
    const rivals=(a:Fighter,b:Fighter)=>teamOf(a)!==teamOf(b);
    this.clones=tickClones(this.clones,[...this.fighters,...this.clones],rivals);
    const all=[...this.fighters,...this.clones];
    const apply=(a:Fighter,b:Fighter,p:HitParams,c:{x:number;y:number})=>{
      const hp=b.hp;const result=b.takeHit(p);
      if(result!=='blocked')a.creditDamage(hp-b.hp);
      if(result!=='none'&&result!=='counter'){
        b.hit={n:++b.hitSeq,k:HIT_INDEX[classifyHit(result,b.hp,p)],x:c.x,y:c.y};
        b.freeze=HITSTOP[classifyHit(result,b.hp,p)];if(!p.slam)a.freeze=(a.state==='multihit'&&!p.knockdown)||(a.sweeping&&a.hitVictims.size>1)?3:b.freeze;
      }
    };
    // Catches, grab strikes and thrown bodies (a ground slam freezes only the body)
    resolveGrabs(this.fighters,(a,b)=>this.members[this.fighters.indexOf(a)].team!==this.members[this.fighters.indexOf(b)].team,(a,b,p,c)=>{
      const hp=b.hp;const result=b.takeHit(p);
      if(result!=='blocked')a.creditDamage(hp-b.hp);
      if(result!=='none'&&result!=='counter'){
        b.hit={n:++b.hitSeq,k:HIT_INDEX[classifyHit(result,b.hp,p)],x:c.x,y:c.y};
        b.freeze=HITSTOP[classifyHit(result,b.hp,p)];if(!p.slam)a.freeze=(a.state==='multihit'&&!p.knockdown)||(a.sweeping&&a.hitVictims.size>1)?3:b.freeze;
      }
    });
    resolveUltimates(all,rivals,(a,b,p)=>{
      const result=b.takeHit(p);
      if(result!=='none' && result!=='counter'){
        b.hit={n:++b.hitSeq,k:HIT_INDEX[classifyHit(result,b.hp,p)],x:b.x,y:36};
        b.freeze=HITSTOP[classifyHit(result,b.hp,p)];
      }
    });
    // Collect every contact first: trades and cleaves do not depend on player order.
    const contacts:Array<{a:Fighter;b:Fighter;slam:boolean}> = [];
    for(const a of all) {
      for(const b of all) {
        if(!rivals(a,b)||!b.hittable)continue;
        const slam=a.wantsSlam&&Math.abs(a.x-b.x)<=(a.activeMove?.radius??90)&&Math.abs(a.z-b.z)<=40&&b.y<25;
        if(slam || a.canStrike(b)&&a.attacking&&meleeOverlaps(a,b,a.attacking))contacts.push({a,b,slam});
      }
    }
    const hits=contacts.map(({a,b,slam})=>{
      const s=a.attacking;
      return {a,b,damage:slam?(a.activeMove?.damage??14):Math.round(a.attackDamage()*(a.state==='jumpatk'&&a.dashing?1.6:1)),fromX:s?.bothSides&&a.state==='dashatk'?a.x+a.facing*120:contactOrigin(a,b),knockdown:slam||!!s?.knockdown,launchVy:slam?7.5:s?.launchVy,ignoreBlock:s?.ignoreBlock,guard:slam?60:s?.guard,fall:slam?70:s?.fall,knockVx:s?.knockVx,finisher:a.state==='finisher'&&!a.launching,spike:!slam&&a.state==='jumpatk'&&s?.launchVy===0};
    });
    for(const f of all)f.wantsSlam=false;
    for(const hit of hits) {
      hit.a.hitRegistered=true;hit.a.hitVictims.add(hit.b); // a sweep goes on to the next rival in its path
      const beforeHp=hit.b.hp;
      const result=hit.b.takeHit(hit);
      if(result!=='blocked')hit.a.creditDamage(beforeHp-hit.b.hp);
      if(result!=='none'&&result!=='counter') {
        hit.b.hit={n:++hit.b.hitSeq,k:HIT_INDEX[classifyHit(result,hit.b.hp,hit)],x:hit.b.x,y:36};
        hit.b.freeze=HITSTOP[classifyHit(result,hit.b.hp,hit)];
        hit.a.freeze=(hit.a.state==='multihit'&&!hit.knockdown)||(hit.a.sweeping&&hit.a.hitVictims.size>1)?3:hit.b.freeze;
      }
    }
    // Cyclone pulls, burning floor, frost geysers, new reflections
    const skills=resolveSkills(all,rivals,this.hazards,apply);
    this.hazards=skills.hazards;
    for(const sp of skills.spawns)this.clones=this.clones.filter(c=>c.cloneOf!==sp.owner).concat(makeClones(sp));
    interactProjectiles(this.projectiles,all,rivals); // blades reflect shots, opposing shots cancel
    this.projectiles=advanceProjectiles(this.projectiles,all,rivals,(p,f)=>{
      const hp=f.hp;const result=f.takeHit(shotHit(p));
      if(result!=='none'){if(result!=='blocked')p.owner.creditDamage(hp-f.hp);f.hit={n:++f.hitSeq,k:HIT_INDEX[classifyHit(result,f.hp,shotHit(p))],x:p.x,y:p.y};f.freeze=HITSTOP[classifyHit(result,f.hp,shotHit(p))];}
    });
    const alive=[0,1].map(team=>this.fighters.some((f,i)=>this.members[i].team===team&&f.alive));
    if(!alive[0]||!alive[1])this.finish(!alive[0]&&!alive[1]?'draw':alive[0]?0:1);
    else if(this.ticks>=60*180) {
      const health=[0,1].map(team=>this.fighters.reduce((sum,f,i)=>sum+(this.members[i].team===team?f.hp/f.maxHp:0),0));
      this.finish(Math.abs(health[0]-health[1])<.0001?'draw':health[0]>health[1]?0:1);
    }
  }
  private finish(winner:0|1|'draw') {this.winner=winner;this.endedAt=this.ticks;}
  state(self:number):MatchState {
    const team=this.members[self].team;
    const enemy=this.members.findIndex(m=>m.team!==team);
    const fighters=this.fighters.map(serialize),you=fighters[self],other=fighters[enemy];
    const ownerOf=(f:Fighter)=>this.fighters.indexOf(f.cloneOf??f);
    return {t:'state',projectiles:this.projectiles.map(p=>({...p,owner:ownerOf(p.owner)})),
      clones:this.clones.map(c=>({...serialize(c),owner:ownerOf(c),ticks:c.cloneTicks})),
      hazards:this.hazards.map(h=>({...h,owner:ownerOf(h.owner)})),fighters,members:this.members,self,seconds:Math.max(0,180-Math.floor(this.ticks/60)),winner:this.winner,
      snapshot:{phase:'fight',p1Sel:CHARACTERS.findIndex(c=>c.id===other.id),p2Sel:CHARACTERS.findIndex(c=>c.id===you.id),p1Locked:true,p2Locked:true,starting:false,introTimer:this.intro,wins:[0,0],koTimer:0,camX:Math.max(0,Math.min(WORLD_W-960,you.x-480)),shake:0,combo:[0,0],f:[other,you],pr:[],w:[],sp:[],ev:[]}};
  }
}
