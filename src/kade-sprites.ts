import { loadKadeMotion } from './kade-motion';
import type { ExternalSprite, FrameBox, ResolvedClip } from './sprites';

// Authored atlas indices: base rows idle/run/punch/kick; special rows dive/flurry/sweep/utility.
const S=24;
export const KADE_ANIMATIONS:Record<string,{frames:number[];clip:ResolvedClip}>={};
const seq=(state:string,frames:number[],tpf=4,loop=false)=>KADE_ANIMATIONS[state]={frames,clip:{kind:loop?'loop':'seq',tpf}};
const strike=(state:string,frames:number[],impact=3)=>KADE_ANIMATIONS[state]={frames,clip:{kind:'phased',tpf:4,phased:{pre:Array.from({length:impact},(_,i)=>i),hit:impact,post:Array.from({length:frames.length-impact-1},(_,i)=>impact+1+i)}}};
seq('idle',[0,1,2,3,2,1],8,true);
seq('walk',[8,9,10,11,12,13,14,15],6,true);seq('run',[8,9,10,11,12,13,14,15],3,true);
strike('punch1',[16,17,18,19,20,21,22,23],4);
strike('punch2',[24,25,26,27,28,29,30,31],4);
strike('finisher',[40,42,43,44,39],3);strike('runatk',[24,25,26,27,28,29,30,31],4);
strike('sweep',[6,40,45,36,0],2);
strike('multihit',[40,42,41,42,0],2);strike('flurry_right',[40,42,43,42,0],2);strike('flurry_finish',[37,38,44,39],2);
strike('uppercut',[37,38,44,39],2);strike('jumpatk',[25,26,27,28,29,30],3);
seq('dive',[35]);
KADE_ANIMATIONS.powerup = { frames: [48,49,50,51,52,51,52,53], clip: { kind: 'seq', tpf: 12, tpfs: [8,12,10,12,12,12,16,14] } };
seq('powered_idle',[54,55,56,57,58,59],6,true);
seq('aura',[66,67,68,69,70,71],5,true);
strike('special',[60,61,62,63,64,65],3);
seq('defend',[4]);seq('counter',[4]);seq('hurt',[5],14);seq('guardbreak',[5]);seq('dizzy',[5,0],10,true);
seq('jumpsquat',[6]);seq('land',[36,6,0],3);seq('skid',[36]);
KADE_ANIMATIONS.jump={frames:[6,33,34,35,36],clip:{kind:'jump',tpf:4,jump:{crouch:0,rising:1,apex:2,falling:3,land:4}}};
seq('fall',[5]);seq('fall_ko',[5,47,46],10);seq('lying',[46]);seq('lying_pre',[46]);seq('lying_dead',[46]);
seq('getup',[46,47,6,0],4);seq('pickup',[0,6,47,47,6,0],2);seq('victory',[7],999);
for(const state of ['swing','throwatk','counterstrike','charge','slam','dashatk','blink'])KADE_ANIMATIONS[state]=KADE_ANIMATIONS.punch1;
KADE_ANIMATIONS.leap=KADE_ANIMATIONS.jump;seq('whirl',[19,21,22,23],3,true);
// Catch / throw placeholders until grab art exists: clinch guard, short jab, uppercut heave
seq('catching',[40]);strike('catchpunch',[40,41,42],1);strike('throwing',[37,38,39],1);seq('caught',[5]);

function image(src:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});}

/** Atlas import only: normalize to the game's pixel scale, trim alpha fringe and register feet. */
export async function loadKadeSprites():Promise<Map<string,ExternalSprite>> {
  const sheets=await Promise.all([image('/sprites/kade-unarmed/base.png'),Promise.resolve(null),image('/sprites/kade-unarmed/power.png')]);
  const frames:HTMLImageElement[]=[],boxes:FrameBox[]=[];
  for(let index=0;index<72;index++){
    if(index>0&&index<48)continue;
    const sheet=sheets[Math.floor(index/24)]!,local=index%24,row=Math.floor(local/6),col=local%6;
    // The generated sweep/knockdown extends beyond column four; isolate it from column five.
    const extended=index<48 && col===3 && (index<S && row===3 || index>=S && [0,2,3].includes(row));
    const inset=index>=S&&index<48&&col===4&&(row===2||row===3)?64:0;
    const crop=document.createElement('canvas');crop.width=extended?(index>=S && row>=2 ? 320 : 280):256-inset;crop.height=256;
    const c=crop.getContext('2d')!;c.drawImage(sheet,col*256+inset,row*256,crop.width,256,0,0,crop.width,256);
    const pixels=c.getImageData(0,0,crop.width,crop.height);let bottom=0;
    for(let y=0;y<256;y++)for(let x=0;x<crop.width;x++){
      const a=(y*crop.width+x)*4+3;pixels.data[a]=pixels.data[a]>=128?255:0;if(pixels.data[a])bottom=Math.max(bottom,y);
    }
    // Keep feet registered from the original body; effects may extend below them.
    c.putImageData(pixels,0,0);
    const frame=document.createElement('canvas');frame.width=112;frame.height=88;
    const ctx=frame.getContext('2d')!;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(crop,Math.round(inset/3),80-Math.round((bottom+1)/3),Math.round(crop.width/3),Math.round(256/3));
    const img=await image(frame.toDataURL('image/png'));frames[index]=img;
    const data=ctx.getImageData(0,0,112,88).data;let left=112,top=88,right=0,down=0;
    for(let y=0;y<88;y++)for(let x=0;x<112;x++)if(data[(y*112+x)*4+3]){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);down=Math.max(down,y);}
    boxes[index]={x:left,y:top,w:right-left+1,h:down-top+1};
  }
  // Keep the existing ascension poses at the same body scale as the new native sheet.
  const legacyScale=56/boxes[0].h;
  for(let i=48;i<72;i++){
    const canvas=document.createElement('canvas');canvas.width=112;canvas.height=88;
    const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(frames[i],Math.round(43-43*legacyScale),Math.round(80-80*legacyScale),Math.round(112*legacyScale),Math.round(88*legacyScale));
    const d=ctx.getImageData(0,0,112,88).data;let x=112,y=88,r=0,b=0;
    for(let yy=0;yy<88;yy++)for(let xx=0;xx<112;xx++)if(d[(yy*112+xx)*4+3]){x=Math.min(x,xx);y=Math.min(y,yy);r=Math.max(r,xx);b=Math.max(b,yy);}
    frames[i]=await image(canvas.toDataURL());boxes[i]={x,y,w:r-x+1,h:b-y+1};
  }
  const motion=await loadKadeMotion();
  for(let i=0;i<48;i++){frames[i]=motion.frames[i];boxes[i]=motion.boxes[i];}
  const out=new Map<string,ExternalSprite>();
  for(const [state,animation] of Object.entries(KADE_ANIMATIONS)){
    const b=animation.frames.map(i=>boxes[i]);const x=Math.min(...b.map(v=>v.x)),y=Math.min(...b.map(v=>v.y));
    out.set(`kade/${state}`,{frames:animation.frames.map(i=>frames[i]),boxes:b,origins:b.map(()=>({x:43,y:80})),bbox:{x,y,w:Math.max(...b.map(v=>v.x+v.w))-x,h:Math.max(...b.map(v=>v.y+v.h))-y},clip:animation.clip,weaponBaked:false,ready:true});
  }
  return out;
}
