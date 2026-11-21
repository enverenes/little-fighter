import { loadExternalSprites,getExternalSprite } from '../src/sprites';
import { CHARACTERS } from '../src/characters';
import { Fighter,type FighterState } from '../src/fighter';
import { drawFighter } from '../src/render';
import { SKILL_ANIMATIONS } from '../src/skill-animation';
import { motionTrail,trailOpacity } from '../src/motion-trails';
loadExternalSprites();
const canvas=document.querySelector<HTMLCanvasElement>('#preview')!,ctx=canvas.getContext('2d')!;
const states:Record<string,FighterState>={dash_slash:'dashatk',counter_stance:'counterstrike',blink_strike:'blink',volley:'special',uppercut:'uppercut',cyclone:'whirl',fire_rush:'rush',ground_slam:'slam',ironclad_reversal:'counterstrike',dive_kick:'dive',flurry:'multihit',homing:'special',mirror:'cast',geyser:'cast',projectile:'special'};
let paused=false,ticks=0,previous=performance.now();
document.querySelector('#pause')!.addEventListener('click',e=>{paused=!paused;(e.target as HTMLElement).textContent=paused?'Oynat':'Duraklat';});
document.querySelector('#step')!.addEventListener('click',()=>{paused=true;ticks++;document.querySelector('#pause')!.textContent='Oynat';});
function pose(row:number,col:number,age:number){
 const def=CHARACTERS[row],f=new Fighter(def.id,def,128+col*178,104+row*113,(document.querySelector('#mirror') as HTMLInputElement).checked?-1:1);
 if(col<3){f.activeMove=Object.values(def.kit)[col];f.state=states[f.activeMove.archetype];}
 else f.state=def.id==='kade'?'powerup':'ultimate';
 const spec=f.attacking,total=f.state==='powerup'?96:spec?spec.startup+spec.active+spec.recovery:60;
 f.t=Math.floor(age%(total+26));
 if(f.state==='multihit'){f.t=Math.floor(age%(f.segLen*f.moveHits+26));f.segIndex=Math.floor(f.t/f.segLen);if(f.segIndex>=f.moveHits)f.state='idle';}
 else if(f.t>=total)f.state='idle';
 if(['dashatk','rush'].includes(f.state)&&spec)f.x+=Math.min(spec.active,Math.max(0,f.t-spec.startup))*1.5*f.facing-20*f.facing;
 if(['dive','uppercut'].includes(f.state)){f.y=Math.max(0,Math.sin(f.t/total*Math.PI)*25);f.vy=f.t<total/2?2:-2;}
 return f;
}
function draw(now:number){
 if(!paused)ticks+=Math.min(100,now-previous)*.06*Number((document.querySelector('#speed') as HTMLSelectElement).value);previous=now;
 ctx.fillStyle='#18232c';ctx.fillRect(0,0,760,590);ctx.imageSmoothingEnabled=false;
 CHARACTERS.forEach((def,row)=>{
  ctx.fillStyle='#dfbc79';ctx.font='bold 10px system-ui';ctx.fillText(def.id.toUpperCase(),8,73+row*113);
  for(let col=0;col<4;col++){
   const f=pose(row,col,ticks),spec=f.attacking,active=!!spec&&f.animT>=spec.startup&&f.animT<spec.startup+spec.active;
   ctx.fillStyle='#9db0b9';ctx.font='10px system-ui';ctx.fillText(col<3?Object.values(def.kit)[col].name:'ULTIMATE',76+col*178,26+row*113);
   ctx.fillStyle='#344952';ctx.fillRect(70+col*178,f.z,135,1);
   for(let back=6;back>=2;back-=2){
    const ghost=pose(row,col,Math.max(0,ticks-back));
    const trail=motionTrail({state:f.state,frozen:false,hidden:false,dx:f.x-ghost.x,dy:f.y-ghost.y,dz:0,advanced:true,active,tick:f.t});
    if(trail&&ghost.state===f.state){ctx.save();ctx.globalAlpha=trailOpacity(trail.life-back,trail.life,trail.alpha);drawFighter(ctx,ghost,0,true,f.def.fx.ghost);ctx.restore();}
   }
   drawFighter(ctx,f,0);
  }
 });
 const keys=Object.entries(SKILL_ANIMATIONS).flatMap(([id,a])=>Object.keys(a).map(state=>[id,state]));
 const loaded=keys.filter(([id,state])=>getExternalSprite(id,state)?.bakedSmear).length;
 document.querySelector('#status')!.textContent=`${loaded} / ${keys.length} animasyon hazır`;
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
