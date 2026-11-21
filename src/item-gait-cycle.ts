import {WEAPONS,type WeaponKind} from './weapons';
/** Distance per two-step cycle. Heavy loads use shorter, grounded steps. */
export const ITEM_GAIT_DISTANCE:Record<string,{walk:number;run:number;heavy:number}>={
 ronin:{walk:60,run:108,heavy:44},kaito:{walk:62,run:110,heavy:44},
 bastion:{walk:58,run:104,heavy:42},kade:{walk:64,run:114,heavy:46},
 sora:{walk:60,run:108,heavy:44},isana:{walk:62,run:110,heavy:44},
 'enemy-warden':{walk:70,run:122,heavy:48},'enemy-glasswitch':{walk:64,run:114,heavy:46},
 'enemy-regent':{walk:72,run:126,heavy:50},'enemy-sevrin':{walk:68,run:120,heavy:48},
};
export function itemGaitDistance(id:string,state:string,weapon:WeaponKind|null):number|undefined{
 const distance=ITEM_GAIT_DISTANCE[id];
 if(!weapon||!distance||(state!=='walk'&&state!=='run'))return undefined;
 return WEAPONS[weapon].cls==='heavy'?distance.heavy:distance[state];
}
