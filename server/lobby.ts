import type { QueueMode, Member } from '../src/match-protocol';
export interface Ticket {id:string; fighter:string; mode:QueueMode}
/** FIFO pools are separate by mode. A ticket can occupy only one pool. */
export class Lobby {
  tickets:Ticket[]=[];
  remove(id:string){this.tickets=this.tickets.filter(t=>t.id!==id);}
  join(ticket:Ticket){this.remove(ticket.id);this.tickets.push(ticket);}
  count(mode:QueueMode){return this.tickets.filter(t=>t.mode===mode).length;}
  take(mode:QueueMode):Member[]|null {
    const needed=mode==='1v1'?2:6;
    const group=this.tickets.filter(t=>t.mode===mode).slice(0,needed);
    if(group.length!==needed)return null;
    for(const t of group)this.remove(t.id);
    return group.map((t,i)=>({id:t.id,fighter:t.fighter,team:(i%2) as 0|1}));
  }
}
