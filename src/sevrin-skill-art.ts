import type { Hazard } from './skills';
import { pressureShape } from './sevrin-skills';
import {drawSevrinEffect,pressureEffectFrame} from './sevrin-effects';

/** Ground warnings stay precise and understated; the authored sprites supply the actual strike. */
export function drawPressure(c:CanvasRenderingContext2D,h:Hazard,camX:number){
 const x=Math.round(h.x-camX),z=Math.round(h.z),waiting=h.age<(h.delay??24);
 c.save();c.fillStyle='#e5a546';c.globalAlpha=waiting?.35+.35*h.age/(h.delay??24):.25;
 if(h.kind==='fault_needle'){
  const dir=h.facing??1;
  for(let i=35;i<=295;i+=20)for(const side of [-1,1])c.fillRect(Math.round(x+i*dir),z+side*12-1,10,2);
 }else if(h.kind==='vice_meridian'&&waiting){
  // The box remains open at its left/right exits; teeth close only across depth.
  for(let i=-55;i<55;i+=12)for(const side of [-1,1])c.fillRect(x+i,z+side*64-1,6,2);
 }
 c.restore();
}
/** Raised cuts/jaws/trap sparks are depth-sorted at their actual contact positions. */
export function drawPressurePart(c:CanvasRenderingContext2D,h:Hazard,camX:number,part=0){
 const points=pressureShape(h),p=points[part];if(!p)return;
 const waiting=h.age<(h.delay??24),a=h.age-(h.delay??24),frame=pressureEffectFrame(h.kind as 'fault_needle'|'vice_meridian'|'backpressure',h.age,h.delay??24,h.triggerAge);
 c.save();if(!waiting&&h.kind!=='backpressure'&&a>=(h.kind==='vice_meridian'?24:12))c.globalAlpha*=.65;
 c.globalAlpha*=waiting?.35+.35*h.age/(h.delay??24):Math.min(1,(h.life-h.age)/5);
 if(h.kind==='fault_needle'){
  // A held assembly seam stays planted until release; the hot fang then sweeps the warning.
  const x=waiting?h.x+35*(h.facing??1):p.x;
  drawSevrinEffect(c,'fault_needle',frame,x-camX,p.z,(h.facing??1)*.85,.85);
 }else if(h.kind==='vice_meridian'){
  // Flip the opposite jaw vertically so both sets of teeth bite toward the interior.
  drawSevrinEffect(c,'vice_meridian',frame,p.x-camX,p.z,.65*2,part===0?.65*2:-.65*2);
 }else{
  drawSevrinEffect(c,'backpressure',frame,p.x-camX,p.z,.62*2,.54*2);
 }
 // No lingering solid impact block: frames six/seven are authored fragments only.
 c.restore();
}
