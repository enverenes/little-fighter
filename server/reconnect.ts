/** A cumulative budget per player per match prevents unlimited disconnect pauses. */
export class ReconnectBudget {
  private remaining:number;
  private since:number|null=null;
  constructor(milliseconds=15000){this.remaining=milliseconds;}
  disconnect(now:number){if(this.since===null)this.since=now;}
  left(now:number){return Math.max(0,this.remaining-(this.since===null?0:now-this.since));}
  resume(now:number){if(this.left(now)<=0)return false;this.remaining=this.left(now);this.since=null;return true;}
  get disconnected(){return this.since!==null;}
}
