import { loadRoninUltimate } from './ronin-ultimate-sprites';
import type { ExternalSprite, FrameBox } from './sprites';
import { PALETTES, loadSpriteImage as image, spriteBounds as bounds } from './core-sprites';
import { isKeyedPixel } from './core-animation';
import { SKILL_ANIMATIONS } from './skill-animation';

// Measured clear gutters: the generator's poses sometimes extend beyond nominal
// 256px cells. Preserve complete swords/boots without importing a neighbour's tip.
const CUTS:Record<string,{y:number[];x:number[][]}>={
 ronin:{y:[0,256,512,762,1024],x:[[0,256,512,768,1045,1280,1536],[0,256,512,768,1032,1280,1536],[0,256,512,768,1024,1314,1536],[0,256,507,788,1025,1280,1536]]},
 kaito:{y:[0,256,521,768,1024],x:[[0,256,512,785,1024,1280,1536],[0,256,512,768,1024,1280,1536],[0,256,522,768,1043,1295,1536],[0,256,512,768,1024,1280,1536]]},
 bastion:{y:[0,302,560,784,1024],x:[[0,256,495,801,1066,1312,1536],[0,256,512,768,1024,1280,1536],[0,256,512,768,1032,1322,1536],[0,280,512,768,1024,1280,1536]]},
 kade:{y:[0,287,537,782,1024],x:[[0,256,512,779,1045,1280,1536],[0,256,512,768,1045,1280,1536],[0,256,512,787,1024,1280,1536],[0,256,512,768,1024,1280,1536]]},
 sora:{y:[0,258,512,768,1024],x:[[0,256,512,768,1024,1280,1536],[0,256,512,768,1024,1280,1536],[0,256,512,798,1024,1280,1536],[0,256,512,768,1024,1280,1536]]},
};
const FX:Record<string,string[]>={ronin:['791d39','d63855','ff7c86','fff1e0'],kaito:['236c96','47bfdf','a2efff','f2ffff'],bastion:['946329','e5ad49','ffe297','fff8d4'],kade:['728f33','bbe476','e8e6bc','fff5de'],sora:['397d88','61bec2','b3e7dc','effbe0']};

export async function loadSkillSprites(id:string):Promise<Map<string,ExternalSprite>> {
  if(!CUTS[id])return new Map();
  const sheet=await image(`/sprites/${id}/skills-v1.png`),cuts=CUTS[id];
  if(sheet.width!==1536||sheet.height!==1024)throw new Error(`Invalid ${id} skill atlas`);
  const palette=[...PALETTES[id],...FX[id]].map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
  const cells:HTMLCanvasElement[]=[],source:FrameBox[]=[];
  for(let i=0;i<24;i++){
    const row=Math.floor(i/6),col=i%6,x=cuts.x[row][col],y=cuts.y[row];
    const c=document.createElement('canvas');c.width=cuts.x[row][col+1]-x;c.height=cuts.y[row+1]-y;
    const ctx=c.getContext('2d')!;ctx.drawImage(sheet,x,y,c.width,c.height,0,0,c.width,c.height);
    const px=ctx.getImageData(0,0,c.width,c.height);
    for(let j=0;j<px.data.length;j+=4)px.data[j+3]=isKeyedPixel(px.data[j],px.data[j+1],px.data[j+2],px.data[j+3])?0:255;
    ctx.putImageData(px,0,0);cells.push(c);source.push(bounds(px.data,c.width,c.height));
  }
  const scale=56/source[23].h,frames:HTMLImageElement[]=[],boxes:FrameBox[]=[],origins:Array<{x:number;y:number}>=[];
  for(let i=0;i<24;i++){
    const row=Math.floor(i/6),col=i%6,c=document.createElement('canvas');c.width=128;c.height=112;
    const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
    // Weapon smears must not decide where the feet are. A ready pose at the end
    // of each row supplies the ground; airborne legs retain their authored lift.
    const ground=source[row*6+5].y+source[row*6+5].h;
    const offset=cuts.x[row][col]-col*256;
    ctx.drawImage(cells[i],Math.round(48+(offset-120)*scale),Math.round(88-ground*scale),Math.round(cells[i].width*scale),Math.round(cells[i].height*scale));
    const px=ctx.getImageData(0,0,128,112);
    for(let j=0;j<px.data.length;j+=4){
      if(px.data[j+3]<128){px.data[j+3]=0;continue;}
      let best=palette[0],score=Infinity;
      for(const color of palette){const d=(color[0]-px.data[j])**2+(color[1]-px.data[j+1])**2+(color[2]-px.data[j+2])**2;if(d<score){score=d;best=color;}}
      px.data.set([...best,255],j);
    }
    ctx.putImageData(px,0,0);boxes.push(bounds(px.data,128,112));origins.push({x:48,y:88});frames.push(await image(c.toDataURL()));
  }
  const out=new Map<string,ExternalSprite>();
  for(const [state,a] of Object.entries(SKILL_ANIMATIONS[id])){
    const b=a.frames.map(i=>boxes[i]),x=Math.min(...b.map(v=>v.x)),y=Math.min(...b.map(v=>v.y));
    out.set(`${id}/${state}`,{frames:a.frames.map(i=>frames[i]),boxes:b,origins:a.frames.map(i=>origins[i]),bbox:{x,y,w:Math.max(...b.map(v=>v.x+v.w))-x,h:Math.max(...b.map(v=>v.y+v.h))-y},
      clip:{kind:'seq',tpf:a.tpf??4,tpfs:a.tpfs,skill:a.phase},weaponBaked:false,ready:true,pixelScale:1,authoredMotion:true,bakedSmear:true});
  }
  if(id==='ronin')out.set('ronin/skill_ultimate',await loadRoninUltimate());
  return out;
}
