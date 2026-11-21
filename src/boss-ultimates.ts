import type { CharacterDef } from './characters';
import type { Fighter, HitParams } from './fighter';

export const BOSS_SIGNATURES = {
  warden: { release:72, duration:146, recover:132, range:290, hint:'Jump the chains. The middle lane strikes last.', line:'Your sentence is silence.', color:'#efb66f' },
  glasswitch: { release:84, duration:154, recover:120, range:430, hint:'Get behind Veyra. The crown fires forward.', line:'Every shard remembers.', color:'#91f4e5' },
  regent: { release:90, duration:158, recover:142, range:370, hint:'Leave the marked tiles before the spears fall.', line:'Bring them unto me.', color:'#ccafff' },
  sevrin: { release:72, duration:150, recover:134, range:420, hint:'Escape the diamond before it closes, or jump its moving edge.', line:'Every second accounted for.', color:'#e8b459' },
} as const;
export type BossSignature = keyof typeof BOSS_SIGNATURES;
export const ultimateId = (def: Pick<CharacterDef,'id'|'ultimateId'>) => def.ultimateId ?? def.id;
export const bossSignature = (f: Fighter) => f.def.ultimateId ? BOSS_SIGNATURES[f.def.ultimateId] : null;

/** The renderer and combat use exactly the same marked geometry and release ticks. */
export function chainLanes(f:Fighter) {
  return [-60,60,0].map((dz,i)=>({x:f.ultimateX,z:f.ultimateZ+dz,halfWidth:280,halfDepth:23,age:f.ultimateAge-(i===2?110:72)}));
}
export function crownShards(f:Fighter) {
  const age=f.ultimateAge-84;
  return [-2,-1,0,1,2].map(lane=>({x:f.ultimateX+f.ultimateFacing*(48+Math.max(0,age)*9),z:f.ultimateZ+lane*43*Math.min(1,Math.max(0,age)/16),age,lane}));
}
export function courtTiles(f:Fighter) {
  return [[90,0],[170,-62],[170,62],[270,0],[0,0]].map(([dx,dz],i)=>({x:f.ultimateX+dx*f.ultimateFacing,z:f.ultimateZ+dz,age:f.ultimateAge-90-i*9}));
}
/** The perimeter contracts; the interior and exterior are safe until the edge reaches them. */
export function zeroHour(f:Fighter){
  const age=f.ultimateAge-72;
  return {x:f.ultimateX+210*f.ultimateFacing,z:f.ultimateZ,age,radius:160*(1-Math.max(0,Math.min(1,age/48))),depthScale:2.5,thickness:14};
}
export function resolveBossUltimate(a:Fighter,b:Fighter):HitParams|null {
  if(a.ultimateVictims.has(b))return null;
  let connects=false;
  if(a.def.ultimateId==='warden')connects=b.y<28&&chainLanes(a).some(p=>p.age>=0&&p.age<7&&Math.abs(b.x-p.x)<=p.halfWidth&&Math.abs(b.z-p.z)<=p.halfDepth);
  if(a.def.ultimateId==='glasswitch')connects=b.y<112&&crownShards(a).some(p=>p.age>=0&&p.age<60&&Math.abs(b.x-p.x)<36&&Math.abs(b.z-p.z)<19);
  if(a.def.ultimateId==='regent')connects=b.y<145&&courtTiles(a).some(p=>p.age>=0&&p.age<9&&Math.abs(b.x-p.x)<43&&Math.abs(b.z-p.z)<28);
  if(a.def.ultimateId==='sevrin'){const p=zeroHour(a);connects=b.y<36&&p.age>=0&&p.age<=48&&Math.abs(Math.abs(b.x-p.x)+p.depthScale*Math.abs(b.z-p.z)-p.radius)<=p.thickness;}
  if(!connects)return null;
  a.ultimateVictims.add(b);
  return {damage:a.def.ultimateId==='sevrin'?40:a.def.ultimateId==='warden'?38:a.def.ultimateId==='glasswitch'?42:44,fromX:a.ultimateX===b.x?b.x-a.ultimateFacing:a.ultimateX,knockdown:true,launchVy:9,knockVx:5,fall:70,guard:65};
}
