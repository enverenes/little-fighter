import {extractEnemyRow} from './enemy-atlas';
import {loadSpriteImage,PALETTES} from './core-sprites';
import {pixelPalette} from './pixel-palette';
import type {ExternalSprite} from './sprites';
export async function loadRoninUltimate():Promise<ExternalSprite> {
 const sheet=await loadSpriteImage('/sprites/ronin/ultimate-v2.png'),frames:HTMLImageElement[]=[];
 const rows=[0,385,704,1086],feet=[352,673,1022],centres=[180,520,860,1240],scale=56/253;
 for(let row=0;row<3;row++){
  const src=document.createElement('canvas');src.width=1448;src.height=rows[row+1]-rows[row];const sc=src.getContext('2d')!;
  sc.drawImage(sheet,0,rows[row],1448,src.height,0,0,1448,src.height);
  const parts=extractEnemyRow(sc.getImageData(0,0,1448,src.height).data,1448,src.height);
  for(let col=0;col<4;col++){
   const pixels=sc.createImageData(1448,src.height);pixels.data.set(parts[col]);sc.putImageData(pixels,0,0);
   const c=document.createElement('canvas');c.width=144;c.height=112;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
   ctx.drawImage(src,Math.round(56-centres[col]*scale),Math.round(94+(rows[row]-feet[row])*scale),Math.round(1448*scale),Math.round(src.height*scale));
   pixelPalette(ctx,PALETTES.ronin);frames.push(await loadSpriteImage(c.toDataURL()));
  }
 }
 // Hit drawings begin at 18,25,32,39,46, matching the authoritative cut ticks.
 return {frames,boxes:frames.map(()=>({x:0,y:0,w:144,h:112})),origins:frames.map(()=>({x:56,y:94})),bbox:{x:0,y:0,w:144,h:112},clip:{kind:'seq',tpf:3,tpfs:[10,8,3,2,2,4,3,4,3,7,4,4]},weaponBaked:true,ready:true,pixelScale:1,authoredMotion:true,bakedSmear:false};
}
