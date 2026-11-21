import {drawPressure} from './sevrin-skill-art';
import {drawHighEffect} from './high-priority-effects';
import {isPressure} from './sevrin-skills';
import {pixelPalette} from './pixel-palette';
import { spiritFalcon } from './arcane-art';
import { drawFlames, drawIceEruption, fireEnvelope } from './elemental-art';
import type { Fighter } from './fighter';
import type { Projectile } from './game';
import type { Hazard } from './skills';

// Procedural pixel art for the signature skills: floor flames, the Frost Geyser, the Cyclone's
// wind, Kade's falcon and Kaito's darts. Everything snaps to whole pixels to sit with the sprites.

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) =>
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));

/** Floor decals: burning patches and the geyser's warning ring (drawn before the fighters). */
export function drawHazardFloor(ctx: CanvasRenderingContext2D, h: Hazard, camX: number, frame: number) {
  if(isPressure(h)){drawPressure(ctx,h,camX);return;}
  const x = h.x - camX, y = h.z;
  ctx.save();
  if (h.kind === 'fire') {
    const fade=fireEnvelope(h.age,h.life),alpha=ctx.globalAlpha;
    ctx.globalAlpha*=fade*.65;ctx.fillStyle='#54271c';px(ctx,x-14,y-2,28,4);
    ctx.globalAlpha=alpha;drawFlames(ctx,x,y,26,25,frame,Math.floor(h.x+h.z),fade);
  } else if (h.age < (h.delay ?? 16)) {
    // Telegraph: a cracking ring of frost where the column will burst
    const k = h.age / (h.delay ?? 16);
    ctx.globalAlpha = 0.35 + 0.45 * k;
    ctx.strokeStyle = h.owner.def.spriteId === 'enemy-cinder' ? '#ffb66e' : h.owner.def.spriteId === 'enemy-regent' ? '#d6ceff' : '#bfefff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 18 + 8 * k, 6 + 2 * k, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle='#85cbdc';ctx.lineWidth=1;
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,r=8+20*k,dx=Math.cos(a),dy=Math.sin(a)*.35;
      ctx.beginPath();ctx.moveTo(Math.round(x+dx*4),Math.round(y+dy*4));ctx.lineTo(Math.round(x+dx*r*.6+2),Math.round(y+dy*r*.6));ctx.lineTo(Math.round(x+dx*r),Math.round(y+dy*r));ctx.stroke();
    }
    ctx.fillStyle = '#e8fbff';
    for (let i = 0; i < 4; i++) px(ctx, x - 14 + i * 9, y - 1 - (i % 2) * 2, 3, 2);
  }
  ctx.restore();
}

/** The geyser column itself, depth-sorted with the fighters once it erupts. */
export function drawGeyserColumn(ctx: CanvasRenderingContext2D, h: Hazard, camX: number) {
  if(h.kind !== 'geyser') return;
  const enemy = h.owner.def.spriteId;
  if (enemy !== 'enemy-cinder' && enemy !== 'enemy-regent') { drawIceEruption(ctx,h.x-camX,h.z,h.age,h.delay??16); return; }
  const age = h.age - (h.delay ?? 16); if (age < 0) return;
  if(enemy==='enemy-regent'&&drawHighEffect(ctx,'enemy',3,age<4?Math.floor(age/2):age<14?2+Math.floor((age-4)/5):4+Math.min(1,Math.floor((age-14)/5)),h.x-camX,h.z))return;
  const k = Math.min(1, (age + 1) / 4) * Math.min(1, (24 - age) / 8), x = h.x - camX;
  ctx.save(); ctx.globalAlpha = Math.max(0,k);
  if (enemy === 'enemy-cinder') drawFlames(ctx, x, h.z, 48, 90, h.age, Math.floor(h.x), k);
  else {
    for (let i = -2; i <= 2; i++) { const height = (92 - Math.abs(i)*18)*k; ctx.fillStyle = i%2 ? '#969ed1' : '#dddce9'; ctx.fillRect(Math.round(x+i*12-5),Math.round(h.z-height),10,Math.round(height)); ctx.fillStyle='#f5f0e6';ctx.fillRect(Math.round(x+i*12-3),Math.round(h.z-height),3,Math.round(height)); }
  }
  ctx.restore();
}

/** Wind bands whipping around a fighter inside a Cyclone. */
export function drawCyclone(ctx: CanvasRenderingContext2D, f: Fighter, camX: number, frame: number) {
  const x = f.x - camX, base = f.z - f.y;
  ctx.save();
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = base - 10 - i * 16, r = 26 + i * 7, a = frame * 0.35 + i * 1.3;
    ctx.globalAlpha = 0.55 - i * 0.08;
    ctx.strokeStyle = i % 2 ? '#e0fbff' : '#4de3ff';
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), r, 5 + i, 0, a, a + Math.PI * 1.2); ctx.stroke();
  }
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#e0fbff';
  for (let i = 0; i < 5; i++) {
    const a = frame * 0.3 + i * 1.26;
    px(ctx, x + Math.cos(a) * (30 + i * 4), base - 12 - i * 11 + Math.sin(a) * 4, 3, 2);
  }
  ctx.restore();
}

const falconFrames:HTMLCanvasElement[]=[];
function falconFrame(frame:number) {
 const i=Math.floor(frame/3)%8;if(falconFrames[i])return falconFrames[i];
 const c=document.createElement('canvas');c.width=72;c.height=64;const ctx=c.getContext('2d')!;
 ctx.translate(40,32);spiritFalcon(ctx,i*3,1.1);ctx.resetTransform();
 pixelPalette(ctx,['513328','af6829','d69135','ffe09a','fff1be','e8ad4e']);falconFrames[i]=c;return c;
}
/** Eight wing beats on the native pixel grid, a tapering feather wake and bright hooked beak. */
export function drawFalcon(ctx:CanvasRenderingContext2D,p:Projectile,camX:number,frame:number) {
 ctx.save();ctx.translate(Math.round(p.x-camX),Math.round(p.z-p.y));ctx.imageSmoothingEnabled=false;
 // Quantized banking avoids blurred arbitrary-angle rotations of a pixel sprite.
 const angle=Math.atan2((p.vz??0)-(p.vy??0),p.vx);ctx.rotate(Math.round(angle/(Math.PI/12))*Math.PI/12);
 const size=p.owner.powered?1.25:1;ctx.scale(size,size);
 for(let i=0;i<6;i++){
  const age=(frame+i*4)%24;ctx.fillStyle=i%2?'#d69135':'#ffe09a';
  ctx.fillRect(-22-age*1.8,Math.round(Math.sin(i*2.4)*age*.22),Math.max(1,5-age*.16),1);
 }
 ctx.drawImage(falconFrame(frame),-40,-32);ctx.restore();
}

/** Kaito's storm dart: a short bright streak with a crackle. */
export function drawDart(ctx: CanvasRenderingContext2D, p: Projectile, camX: number, frame: number) {
  const x = Math.round(p.x - camX), y = Math.round(p.z - p.y), dir = p.vx < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.fillStyle = '#4de3ff'; px(ctx, -16, -1, 12, 2);
  ctx.fillStyle = '#f2fdff'; px(ctx, -5, -2, 10, 4); px(ctx, 5, -1, 3, 2);
  if (frame % 4 < 2) { ctx.fillStyle = '#e0fbff'; px(ctx, -10, -4, 2, 2); px(ctx, -7, 2, 2, 2); }
  ctx.restore();
}
