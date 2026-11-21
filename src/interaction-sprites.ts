import {INTERACTION_ANIMATIONS} from './interaction-animation';
import {loadPixelAtlas,atlasSprite,registerInteractionAtlas} from './pixel-atlas';
import type {ExternalSprite} from './sprites';
import type {Grip} from './item-grips';
import {loadItemGaits} from './item-gait-sprites';
import type {IdleAppearance} from './sprite-appearance';

export const INTERACTION_IDS=['ronin','kaito','bastion','kade','sora','isana','enemy-warden','enemy-glasswitch','enemy-regent','enemy-sevrin'];
// Authored hand sockets in the normalized atlas, relative to the feet.
const GRIPS:Grip[]=[
 [24,-34],[24,-34],[24,-34],[20,-20],[30,-34],[8,-20],
 [10,-25,-1.1],[-7,-42,-2.5],[30,-34,0],[20,-12,.6],[-5,-45,-2],[29,-34,0],
 [14,-4,0],[2,-60,0],[2,-60,0],[2,-60,0],[-9,-52,0],[30,-34,0],
 [9,-25,1.1],[13,-35,.2],[11,-42,-.55],[11,-42,-.65],[13,-35,.2],[9,-25,1.1],
 [10,-30,-1.1],[10,-30,-1.1],[10,-30,-1.1],[10,-30,-1.1],[18,-33,-1.1],[18,-33,-1.1],
 [10,-30,-1.1],[9,-20,-1.1],[12,-25,-1.1],[24,-31,0],[20,-14,0],[9,-25,-1.1],
];
const SOCKET_FRAMES=[6,7,8,9,10,13,16,18,19,20,21,22];
const SOCKETS:Record<string,number[][]>={
 ronin:[[14,-19],[-7,-46],[33,-33],[24,-19],[-19,-53],[-2,-56],[-8,-53],[14,-19],[19,-36],[7,-48],[7,-49],[20,-25]],
 kaito:[[3,-31],[-15,-53],[13,-43],[9,-22],[-11,-49],[-8,-54],[-20,-53],[0,-30],[5,-43],[0,-52],[0,-52],[6,-32]],
 bastion:[[3,-27],[-12,-47],[11,-38],[0,-21],[-10,-49],[-2,-56],[-18,-47],[3,-29],[0,-36],[3,-46],[6,-43],[0,-31]],
 kade:[[7,-26],[-16,-58],[19,-41],[10,-16],[-23,-56],[-14,-61],[-24,-60],[7,-25],[0,-39],[5,-53],[5,-52],[1,-36]],
 sora:[[2,-31],[-18,-54],[19,-42],[11,-22],[-18,-55],[-9,-62],[-13,-61],[1,-31],[2,-39],[0,-53],[0,-43],[1,-35]],
 isana:[[13,-18],[-5,-55],[32,-34],[8,-12],[-5,-54],[-6,-56],[-4,-49],[15,-20],[14,-37],[7,-45],[7,-43],[16,-31]],
 'enemy-warden':[[8,-34],[-19,-53],[16,-42],[4,-27],[-24,-67],[-13,-72],[-21,-64],[9,-32],[7,-49],[8,-64],[8,-63],[12,-41]],
 'enemy-glasswitch':[[-2,-34],[-14,-52],[8,-46],[-3,-25],[-24,-54],[-17,-61],[-22,-56],[-2,-32],[-8,-47],[-3,-52],[-3,-50],[-8,-36]],
 'enemy-regent':[[-9,-42],[-24,-60],[11,-50],[-13,-26],[-30,-67],[-23,-70],[-24,-62],[-8,-41],[-14,-52],[4,-65],[4,-62],[-17,-42]],
 'enemy-sevrin':[[-3,-32],[-22,-55],[12,-41],[-3,-23],[-32,-56],[-27,-62],[-17,-60],[-7,-32],[-5,-43],[10,-57],[5,-53],[-3,-32]],
};
const CARRY_SOCKETS:Record<string,number[][]>={
 ronin:[[14,-20],[2,-23],[9,-15],[0,-22],[9,-35],[19,-40]],
 kaito:[[-1,-31],[-2,-31],[1,-33],[1,-32],[0,-38],[-5,-42]],
 bastion:[[-12,-33],[-12,-32],[-10,-36],[-5,-36],[-4,-25],[-11,-30]],
 kade:[[4,-35],[2,-37],[6,-35],[2,-35],[8,-36],[8,-38]],
 sora:[[4,-28],[6,-15],[1,-29],[5,-34],[8,-29],[7,-33]],
 isana:[[17,-25],[17,-8],[6,-35],[50,-54],[10,-28],[9,-32]],
 'enemy-warden':[[13,-34],[7,-45],[17,-35],[6,-44],[14,-45],[27,-38]],
 'enemy-glasswitch':[[0,-39],[0,-43],[0,-41],[-1,-40],[-1,-45],[0,-42]],
 'enemy-regent':[[-8,-38],[-7,-46],[10,-34],[-8,-40],[15,-48],[12,-44]],
 'enemy-sevrin':[[26,-30],[17,-30],[26,-27],[14,-28],[23,-32],[27,-40]],
};
export async function loadInteractionSprites(id:string,appearance:IdleAppearance):Promise<Map<string,ExternalSprite>>{
 const [atlas,heavySockets]=await Promise.all([loadPixelAtlas(`/sprites/interactions/${id}`),fetch('/sprites/interactions/heavy-sockets.json').then(r=>r.json() as Promise<Record<string,Grip[]>>)]),out=new Map<string,ExternalSprite>();
 const height=atlas.boxes[35].h,grips=GRIPS.map(([x,y,a])=>[x*height/56,y*height/56,a] as Grip);
 SOCKETS[id]?.forEach(([x,y],i)=>{const frame=SOCKET_FRAMES[i];grips[frame]=[x,y,grips[frame][2]];});
 CARRY_SOCKETS[id]?.forEach(([x,y],i)=>{grips[24+i]=[x,y,-1.1];});
 if(id==='isana')grips[35]=[13,-19,-1.1];
 heavySockets[id]?.forEach((g,i)=>{grips[13+i]=g;});
 await registerInteractionAtlas(atlas,appearance,grips);
 for(const [state,animation] of Object.entries(INTERACTION_ANIMATIONS)){
  const frames=state==='carry_walk'&&id==='isana'?[24,35,24,35]:state==='carry_walk'&&id==='enemy-regent'?[24,25,27,25]:animation.frames;
  out.set(`${id}/interaction_${state}`,atlasSprite(atlas,frames,animation.clip,grips));
 }
 for(const [key,sprite]of await loadItemGaits(id,appearance))out.set(key,sprite);
 return out;
}
