import type { Projectile } from './game';
import {drawHighEffect} from './high-priority-effects';
import type { Fighter } from './fighter';
import { STORY_ENEMIES, type EnemyKind } from './story-enemies';

export function drawEnemyProjectile(ctx: CanvasRenderingContext2D, p: Projectile, camX: number, tick: number): boolean {
  if (!['enemy-cinder','enemy-glasswitch','enemy-regent'].includes(p.caster ?? '')) return false;
  const x = Math.round(p.x - camX), y = Math.round(p.z - p.y), dir = Math.sign(p.vx);
  const row=p.caster==='enemy-cinder'?0:p.caster==='enemy-glasswitch'?1:2;
  if(drawHighEffect(ctx,'enemy',row,Math.floor(tick/3)%6,x,y,.5,dir||1,true))return true;
  ctx.save(); ctx.translate(x,y); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = p.glow; ctx.globalAlpha = .3;
  ctx.fillRect(-dir * 22 - 4, -2, 20, 4); ctx.globalAlpha = 1;
  if (p.caster === 'enemy-glasswitch') {
    ctx.scale(dir || 1,1); ctx.fillStyle = '#225e67'; ctx.beginPath(); ctx.moveTo(-10,0);ctx.lineTo(0,-6);ctx.lineTo(12,0);ctx.lineTo(0,6);ctx.closePath();ctx.fill();
    ctx.fillStyle=p.core;ctx.fillRect(-4,-2,12,3);ctx.fillStyle=p.glow;ctx.fillRect(-8,2,8,2);
  } else if (p.caster === 'enemy-cinder') {
    ctx.fillStyle='#9b402b';ctx.fillRect(-7,-7,14,14);ctx.fillStyle=p.glow;ctx.fillRect(-5,-5,10,10);ctx.fillStyle=p.core;ctx.fillRect(-2,-3,5,5);
    ctx.fillStyle='#e5b15b';ctx.fillRect(-dir*12,-4+(tick%5),4,3);
  } else {
    ctx.fillStyle=p.glow;ctx.fillRect(-9,-6,18,12);ctx.fillRect(-6,-9,12,18);
    ctx.fillStyle=p.core;ctx.fillRect(-6,-6,12,12);ctx.fillStyle='#ffffff';ctx.fillRect(-4,-5,4,3);
    ctx.strokeStyle='#a9bfe5';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,14,6,tick*.05,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore(); return true;
}

/** Committed boss attacks advertise their danger before the hit, including their second phase. */
export function drawBossTell(ctx: CanvasRenderingContext2D, f: Fighter, camX: number, tick: number) {
  const kind = f.def.spriteId?.replace('enemy-', '') as EnemyKind | undefined;
  if (!kind || !STORY_ENEMIES[kind]?.boss || !f.alive) return;
  const a = f.attacking, x = f.x - camX;
  ctx.save();
  if (f.hp < f.maxHp * .5) {
    ctx.strokeStyle=f.def.fx.aura;ctx.globalAlpha=.28+.1*Math.sin(tick*.15);ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(x,f.z+2,28,8,0,0,Math.PI*2);ctx.stroke();
  }
  if (a && f.activeMove && f.state!=='pressure' && f.t < a.startup) {
    const k=f.t/Math.max(1,a.startup);ctx.globalAlpha=.3+.55*k;ctx.strokeStyle='#ffcd82';ctx.lineWidth=2;
    if(f.state==='slam'){ctx.beginPath();ctx.ellipse(x,f.z,f.activeMove.radius??110,32,0,0,Math.PI*2);ctx.stroke();}
    else if(f.state==='dashatk'||f.state==='whirl'){ctx.strokeRect(x+(f.facing>0?0:-150),f.z-18,150,36);}
    ctx.fillStyle='#ffe3b0';ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillText(f.activeMove.name.toUpperCase(),x,f.z-f.y-100);
  }
  ctx.restore();
}
