import { portraitSource } from './sprites';
import type { Game } from './game';
/** All six players stay visible in the roster even when the camera follows you. */
export class OnlineHUD {
  private root=document.createElement('div');
  private result='';
  constructor(private game:Game){this.root.id='online-team-hud';this.root.hidden=true;document.body.append(this.root);}
  update(){
    const s=this.game.matchState;this.root.hidden=!s||this.game.phase!=='fight';if(!s)return;
    const yourTeam=s.members[s.self].team;
    const outcome=s.winner===null?'':s.winner==='draw'?'Draw':s.winner===yourTeam?'Victory':'Defeat';
    if(this.root.dataset.match!==s.members.map(m=>m.id).join(',')){
      this.root.dataset.match=s.members.map(m=>m.id).join(',');this.result='';
      this.root.innerHTML=`<div class="team-roster">${s.members.map((m,i)=>`<div class="team-member ${m.team===yourTeam?'ally':'rival'}"><img src="${portraitSource(m.fighter)}" alt=""><span>${i===s.self?'YOU':m.team===yourTeam?'ALLY':'RIVAL'}</span><i><b></b></i></div>`).join('')}</div><div class="match-clock"></div><div class="match-outcome" role="status" aria-live="polite" hidden></div>`;
    }
    this.root.querySelectorAll<HTMLElement>('.team-member').forEach((el,i)=>{el.classList.toggle('eliminated',s.fighters[i].hp<=0);el.querySelector<HTMLElement>('b')!.style.transform=`scaleX(${s.fighters[i].hp/s.fighters[i].maxHp})`;el.title=`${s.fighters[i].name}: ${Math.ceil(s.fighters[i].hp)} health`;});
    this.root.querySelector('.match-clock')!.textContent=`${Math.floor(s.seconds/60)}:${String(s.seconds%60).padStart(2,'0')} · ${s.members.length===6?'3v3':'1v1'}`;
    const message=outcome||this.game.matchmaking.connectionNotice||(s.fighters[s.self].hp<=0?'You’re down · Your team is still fighting':'');
    if(message!==this.result){this.result=message;const el=this.root.querySelector<HTMLElement>('.match-outcome')!;el.hidden=!message;el.textContent=outcome?`${outcome} · Returning to matchmaking…`:message;}
  }
}
