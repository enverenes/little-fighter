import type { MatchState } from './match-protocol';
/** One snapshot of presentation delay. Combat remains entirely server-owned. */
export class OnlineSmoothing {
  private frames: Array<{ at:number; state:MatchState }> = [];
  clear(){ this.frames=[]; }
  push(state:MatchState,at:number){
    if(this.frames.length && this.frames[0].state.members.map(m=>m.id).join()!==state.members.map(m=>m.id).join())this.clear();
    this.frames.push({at,state});this.frames=this.frames.slice(-12);
  }
  sample(now:number):MatchState|null {
    if(!this.frames.length)return null;
    const target=now-50;
    while(this.frames.length>2 && this.frames[1].at<=target)this.frames.shift();
    const a=this.frames[0],b=this.frames[1];
    if(!b||target<=a.at)return a.state;
    if(target>=b.at)return b.state;
    const q=(target-a.at)/(b.at-a.at),mix=(x:number,y:number)=>x+(y-x)*q;
    const fighters=a.state.fighters.map((f,i)=>{
      const g=b.state.fighters[i];
      // Blinks, respawns and visibility changes must never sweep across the arena.
      if(!g||f.id!==g.id||f.hidden!==g.hidden||Math.hypot(g.x-f.x,g.z-f.z)>100)return f;
      const gaitPhase=f.gaitPhase!==undefined&&g.gaitPhase!==undefined&&f.state===g.state&&f.weapon===g.weapon
        ? (f.gaitPhase+q*((g.gaitPhase-f.gaitPhase+1)%1))%1:f.gaitPhase;
      return {...f,x:mix(f.x,g.x),z:mix(f.z,g.z),y:mix(f.y,g.y),gaitPhase};
    });
    const self=a.state.self,enemy=a.state.members.findIndex(m=>m.team!==a.state.members[self].team);
    return {...a.state,fighters,snapshot:{...a.state.snapshot,f:[fighters[enemy],fighters[self]],camX:mix(a.state.snapshot.camX,b.state.snapshot.camX)}};
  }
}
