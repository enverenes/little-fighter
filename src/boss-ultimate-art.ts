import {drawSevrinEffect,zeroHourEffectFrame} from './sevrin-effects';
import type { Fighter } from './fighter';
import { BOSS_SIGNATURES, chainLanes, crownShards, courtTiles, zeroHour } from './boss-ultimates';

// Whole-pixel silhouettes and stepped highlights match the enemy sprite grid.
function diamond(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string){
  c.fillStyle=color;
  for(let row=-ry;row<=ry;row+=3){const w=Math.max(3,Math.round(rx*(1-Math.abs(row)/ry)/3)*3);c.fillRect(Math.round(x-w),Math.round(y+row),w*2,3);}
}
function chain(c:CanvasRenderingContext2D,x:number,y:number,width:number,t:number){
  for(let n=-width;n<width;n+=18){
    const yy=Math.round(y+Math.sin(n*.018+t*.15)*3);
    c.fillStyle='#132537';c.fillRect(x+n,yy-4,17,8);c.fillRect(x+n+3,yy-6,11,12);
    c.fillStyle='#718d9f';c.fillRect(x+n+2,yy-3,13,3);c.fillRect(x+n+2,yy+2,13,3);
    c.fillStyle='#d6eef1';c.fillRect(x+n+4,yy-5,8,2);
    c.fillStyle='#3f566c';c.fillRect(x+n+6,yy-1,4,3);
  }
}
function fragments(c:CanvasRenderingContext2D,x:number,y:number,age:number,color:string){
  for(let j=0;j<10;j++){const dx=Math.sin(j*7.1)*(10+age*2),dy=-Math.abs(Math.cos(j*4.3))*age*4+age*age*.08;c.fillStyle=j%3?color:'#fff0cd';c.fillRect(Math.round(x+dx),Math.round(y+dy),j%2?3:6,3);}
}
export function drawBossUltimate(c:CanvasRenderingContext2D,f:Fighter,camX:number,ground:boolean){
  const id=f.def.ultimateId;if(!id||f.ultimateAge<0)return;
  const t=f.ultimateAge,s=BOSS_SIGNATURES[id],x=Math.round(f.ultimateX-camX),z=Math.round(f.ultimateZ);
  c.save();c.imageSmoothingEnabled=false;
  if(id==='warden')for(const lane of chainLanes(f)){
    const y=Math.round(lane.z),a=lane.age;
    if(ground&&a<7){
      c.globalAlpha=a<0?.2+.2*Math.min(1,(t+15)/72):.65;c.fillStyle='#dc8348';c.fillRect(x-280,y-23,560,46);
      c.globalAlpha=1;c.fillStyle='#ffdca0';for(let i=-280;i<280;i+=24){c.fillRect(x+i,y-23,12,3);c.fillRect(x+i,y+20,12,3);}
    }else if(!ground&&a<22){
      c.globalAlpha=a<0?Math.min(.85,t/36):Math.max(0,1-(a-8)/14);
      const lift=a<0?12+Math.sin(Math.min(1,t/72)*Math.PI)*50:Math.max(0,12-a*3);
      chain(c,x,y-lift,280,t);
      if(a>=0){for(let n=-240;n<=240;n+=80){diamond(c,x+n,y-6,12,18,'#ffe6a5');fragments(c,x+n,y,a,'#a8d8e5');}}
    }
  }
  if(id==='glasswitch'){
    if(ground&&t<84){c.fillStyle='#7ed7c6';c.globalAlpha=.35;for(let lane=-2;lane<=2;lane++){for(let i=36;i<480;i+=24)c.fillRect(x+f.ultimateFacing*i-4,z+lane*43*Math.min(1,i/144)-2,12,3);}}
    if(!ground)for(const p of crownShards(f)){
      const gather=Math.min(1,t/45),a=p.age;
      const px=a<0?x+(f.ultimateFacing*14+p.lane*23)*gather:p.x-camX;
      const py=a<0?z-98-Math.cos(p.lane*.62)*40*gather:p.z-44;
      c.globalAlpha=Math.min(1,(154-t)/15);
      if(a>=0)for(let j=1;j<=4;j++){c.globalAlpha=.5/j;diamond(c,px-f.ultimateFacing*j*15,py,24,7,'#239791');}
      c.globalAlpha=Math.min(1,(154-t)/15);
      diamond(c,px,py,a<0?10:38,a<0?27:12,'#164d61');
      diamond(c,px,py,a<0?7:30,a<0?23:8,'#72e6d6');
      diamond(c,px+f.ultimateFacing*3,py-2,a<0?3:20,a<0?16:3,'#efffdd');
      if(a>=0&&a<10)fragments(c,x,z-95,a,'#80f0df');
    }
  }
  if(id==='regent')for(const p of courtTiles(f)){
    const px=Math.round(p.x-camX),py=Math.round(p.z),a=p.age;
    if(ground&&a<12){
      c.globalAlpha=a<0?.6:.85;diamond(c,px,py,47,31,'#b78aec');diamond(c,px,py,40,25,'#362848');
      if(a<0){c.fillStyle='#e3bcff';c.fillRect(px-24,py-2,48,3);c.fillRect(px-2,py-15,3,30);}
    }else if(!ground&&a>-28&&a<28){
      c.globalAlpha=a<0?Math.min(1,(a+28)/18):Math.min(1,(28-a)/12);
      const tip=py-(a<0?Math.min(220,-a*8):0);
      diamond(c,px,tip-62,20,68,'#30223e');diamond(c,px-3,tip-62,13,63,'#b6a7e1');diamond(c,px-4,tip-64,5,55,'#f7e6ff');
      if(a>=0){diamond(c,px,py,55,16,'#ddd0ff');fragments(c,px,py,a,'#be9ee3');}
    }
  }
  // Small floating charge runes gather over the casting sprite, with no full-screen veil.
  if(id==='sevrin'){
    const p=zeroHour(f),px=Math.round(p.x-camX),py=Math.round(p.z);
    if(ground&&p.age<=63){
      const r=p.age<=48?p.radius:Math.min(70,(p.age-48)*5+12);
      c.globalAlpha=p.age<0?.4+.4*t/72:p.age<=48?1:Math.max(0,1-(p.age-48)/16);
      // Fixed ground axes map the authored perimeter directly to Zero Hour's collision diamond.
      drawSevrinEffect(c,'zero_hour',zeroHourEffectFrame(t),px,py,Math.max(p.thickness,r)/40,Math.max(p.thickness,r)/(p.depthScale*29));
    }
  }
  if(id!=='sevrin'&&!ground&&t<s.release){c.globalAlpha=.8;for(let i=0;i<5;i++){const px=x+Math.sin(i*1.25+t*.025)*(24+t*.15),py=z-65-i*10-Math.sin(t*.09+i)*4;diamond(c,px,py,3,5,s.color);}}
  c.restore();
}
