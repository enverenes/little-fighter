import {loadMotionMaster,registeredMotion} from './idle-motion-sprites';
import type {IdleAppearance} from './sprite-appearance';
import type {ExternalSprite} from './sprites';

export async function loadIdleMovement(id:string,appearance:IdleAppearance):Promise<Map<string,ExternalSprite>>{
 const sheet=await loadMotionMaster(`/sprites/idle-movement/${id}-${id==='ronin'||id==='bastion'?'v2':'v1'}.png`,4,5,undefined,MOVEMENT_CUTS[id]),out=new Map<string,ExternalSprite>();
 const heights=sheet.poses.slice(4,12).map(p=>p!.box.h).sort((a,b)=>a-b),bodyHeight=(heights[3]+heights[4])/2;
 for(const state of ['walk','run']as const){
  const indices=Array.from({length:8},(_,i)=>i+(state==='walk'?4:12));
  // Bastion's resting sword extends above the helmet in both idle and movement.
  const registrationAppearance=id==='bastion'?{...appearance,height:appearance.silhouetteHeight}:appearance;
  out.set(`${id}/${state}`,await registeredMotion(sheet,{indices,registration:0,bodyHeight,appearance:registrationAppearance,kind:state,clip:{kind:'loop',tpf:state==='walk'?4.5:3}}));
 }
 return out;
}
// Authored row gutters vary. Equal fifths cut through boots and then enlarge the
// remaining head and torso when registering height. Keep each full silhouette.
const MOVEMENT_CUTS:Record<string,number[]>={
 'ronin':[0,240,476,709,941,1199],
 'kaito':[0,260,498,740,957,1185],
 'bastion':[0,251,488,722,946,1185],
 'kade':[0,262,505,740,950,1173],
 'sora':[0,274,527,776,991,1199],
 'isana':[0,230,454,671,858,1060],
 'enemy-warden':[0,258,490,724,944,1195],
 'enemy-glasswitch':[0,258,501,745,957,1196],
 'enemy-regent':[0,262,513,764,976,1196],
 'enemy-sevrin':[0,265,510,757,969,1199],
};
