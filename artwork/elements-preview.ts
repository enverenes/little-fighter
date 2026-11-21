import {drawHazardFloor,drawGeyserColumn} from '../src/skill-art';
import {Fighter} from '../src/fighter';
import {CHARACTERS} from '../src/characters';
import {loadExternalSprites} from '../src/sprites';
import {drawFighter,beginRenderFrame} from '../src/render';
import type {Hazard} from '../src/skills';
loadExternalSprites();
const c=document.querySelector<HTMLCanvasElement>('#preview')!,ctx=c.getContext('2d')!;
let rendered=0,ticks=0,last=performance.now(),paused=false;
document.querySelector('#pause')!.addEventListener('click',e=>{paused=!paused;(e.target as HTMLElement).textContent=paused?'Play':'Pause';});
document.querySelector('#step')!.addEventListener('click',()=>{paused=true;ticks++;document.querySelector('#pause')!.textContent='Play';});
document.querySelector('#impact')!.addEventListener('click',()=>{ticks=Math.ceil(ticks/65)*65+20;paused=true;document.querySelector('#pause')!.textContent='Play';});
const owner=new Fighter('Bastion',CHARACTERS.find(c=>c.id==='bastion')!,0,0,1);
function draw(now:number){
 if(!paused)ticks+=Math.min(100,now-last)*.06*Number((document.querySelector('#speed') as HTMLSelectElement).value);last=now;
 const frame=Math.floor(ticks);while(rendered<frame){beginRenderFrame();rendered++;}
 ctx.fillStyle='#192631';ctx.fillRect(0,0,640,380);ctx.imageSmoothingEnabled=false;
 ctx.font='12px system-ui';ctx.fillStyle='#dfbc79';ctx.fillText('FURNACE RUSH / GROUND FIRE',22,28);ctx.fillText('FROST GEYSER / ERUPTION & SHATTER',330,28);
 ctx.fillText('BURNING / EMBERS',22,208);ctx.fillText('FROZEN / FACETED ICE',330,208);
 ctx.fillStyle='#3a4d58';for(const y of [150,335]){ctx.fillRect(20,y,270,1);ctx.fillRect(330,y,280,1);}
 for(let i=0;i<7;i++)drawHazardFloor(ctx,{kind:'fire',x:48+i*34,z:150,age:(frame+i*7)%180,life:180,damage:4,owner},0,frame);
 const hz:Hazard={kind:'geyser',x:468,z:150,age:frame%65,life:40,delay:16,damage:16,owner};
 drawHazardFloor(ctx,hz,0,frame);drawGeyserColumn(ctx,hz,0);
 const burning=new Fighter('Ronin',CHARACTERS.find(c=>c.id==='ronin')!,150,335,1);burning.burnTicks=80;burning.t=frame;drawFighter(ctx,burning,0);
 const frozen=new Fighter('Kade',CHARACTERS.find(c=>c.id==='kade')!,465,335,1);frozen.state='frozen';frozen.t=frame;drawFighter(ctx,frozen,0);
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
