export interface TrailSample {
  state:string; frozen:boolean; hidden:boolean; dx:number; dy:number; dz:number;
  advanced:boolean; active:boolean; tick:number;
}
/** Short pose echoes convey actual displacement; idle punches use authored limb smears. */
export function motionTrail(s:TrailSample):{life:number;alpha:number}|null {
  if(s.frozen||s.hidden)return null;
  const distance=Math.hypot(s.dx,s.dy,s.dz);
  if(distance>100)return null; // a teleport must never paint a streak across the arena
  if(s.state==='whirl'&&s.active&&s.advanced&&Math.floor(s.tick)%3===0)return {life:5,alpha:.13};
  // Basic strikes leave a pose echo while they are live: the chain reads as fast as it plays
  if(['punch1','punch2','finisher','jumpatk'].includes(s.state)&&s.active&&s.advanced&&distance>=1)return {life:6,alpha:.22};
  if(distance<2)return null;
  if(s.state==='run')return {life:4,alpha:.10};
  if(s.state==='airdash')return {life:7,alpha:.26};
  if(s.state==='fall'&&distance>5)return {life:5,alpha:.16};   // a launched or blasted body
  if(s.state==='jump'&&s.dy>7)return {life:5,alpha:.14};       // the high jump off a launcher
  if(['dashatk','rush','dive'].includes(s.state)&&s.active)return {life:7,alpha:s.state==='dashatk'?.23:.18};
  if(['runatk','uppercut'].includes(s.state)&&s.active)return {life:5,alpha:.14};
  return null;
}
export function trailOpacity(life:number,max:number,alpha:number):number {
  return alpha*Math.max(0,Math.min(1,life/max))**2;
}
