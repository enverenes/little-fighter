import type {ExternalSprite} from './sprites';

export interface IdleAppearance {
  /** Head-to-floor height in world pixels; a raised intrinsic weapon is excluded. */
  height:number;
  /** Full idle silhouette, including the resting intrinsic weapon. */
  silhouetteHeight:number;
  headRight:number;
  palette:number[][];
}

const key=(r:number,g:number,b:number)=>(r<<16)|(g<<8)|b;
const rgb=(n:number)=>[n>>16,(n>>8)&255,n&255];

/** All palette entries come from actual idle pixels, including rare costume accents. */
export function idlePalette(colors:Map<number,number>,limit=96):number[][] {
  if(colors.size<=limit)return [...colors.keys()].map(rgb);
  // Painted boss idles contain thousands of close shades. Keep representatives of
  // occupied colour buckets, rather than inventing a new quantized costume colour.
  const buckets=new Map<number,{color:number;count:number}>();
  for(const [color,count]of colors){
    const [r,g,b]=rgb(color),bucket=((r>>4)<<8)|((g>>4)<<4)|(b>>4),old=buckets.get(bucket);
    if(!old||count>old.count)buckets.set(bucket,{color,count});
  }
  const candidates=[...buckets.values()].sort((a,b)=>b.count-a.count),selected=candidates.splice(0,Math.min(24,limit)).map(v=>v.color);
  while(selected.length<limit&&candidates.length){
    let best=0,score=-1;
    for(let i=0;i<candidates.length;i++){
      const c=rgb(candidates[i].color),distance=Math.min(...selected.map(n=>{const s=rgb(n);return(c[0]-s[0])**2+(c[1]-s[1])**2+(c[2]-s[2])**2;}));
      if(distance>score){score=distance;best=i;}
    }
    selected.push(candidates.splice(best,1)[0].color);
  }
  return selected.map(rgb);
}

/** Capture the original idle after its own loader has completed, never an interaction ready pose. */
export function captureIdleAppearance(id:string,idle:ExternalSprite,scale:number):IdleAppearance {
  const colors=new Map<number,number>();let height=0,silhouetteHeight=0,headRight=0;
  idle.frames.forEach((img,index)=>{
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
    const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0);const data=ctx.getImageData(0,0,c.width,c.height).data;
    let top=c.height,bottom=-1;const edges=new Map<number,number>();
    for(let p=0;p<data.length;p+=4)if(data[p+3]>=128){
      const n=key(data[p],data[p+1],data[p+2]);colors.set(n,(colors.get(n)??0)+1);
      const y=Math.floor(p/4/c.width),x=p/4%c.width;top=Math.min(top,y);bottom=Math.max(bottom,y);edges.set(y,Math.max(edges.get(y)??-1,x));
    }
    c.width=c.height=0;
    if(index!==0)return;
    // Bastion's original sword tip sits six native pixels above his helmet.
    silhouetteHeight=(bottom-top+1)*scale;
    const bodyTop=top+(id==='bastion'?6:0);height=(bottom-bodyTop+1)*scale;
    const xs=[...edges].filter(([y])=>y>=bodyTop&&y<bodyTop+(bottom-bodyTop+1)*.2).map(([,x])=>x).sort((a,b)=>a-b);
    headRight=(xs[Math.floor(xs.length/2)]-idle.origins[0].x)*scale;
  });
  return {height,silhouetteHeight,headRight,palette:idlePalette(colors)};
}

/** Exact idle-palette mapping at the final native game resolution. */
export function lockIdlePalette(data:Uint8ClampedArray,palette:number[][],cache=new Map<number,number[]>()):void {
  for(let p=0;p<data.length;p+=4){
    if(data[p+3]<128){data.fill(0,p,p+4);continue;}
    const color=key(data[p],data[p+1],data[p+2]);let best=cache.get(color);
    if(!best){
      let score=Infinity;best=palette[0];
      for(const c of palette){const distance=(c[0]-data[p])**2+(c[1]-data[p+1])**2+(c[2]-data[p+2])**2;if(distance<score){score=distance;best=c;}}
      cache.set(color,best);
    }
    data.set([...best,255],p);
  }
}

/** Reuse authored geometry/timing; only costume pixels are mapped to the idle palette. */
export async function lockSpriteColors(sprite:ExternalSprite,appearance:IdleAppearance,cache:WeakMap<HTMLImageElement,Promise<HTMLImageElement>>):Promise<ExternalSprite>{
 const frames=await Promise.all(sprite.frames.map(image=>{
  let ready=cache.get(image);if(ready)return ready;
  ready=new Promise<HTMLImageElement>((resolve,reject)=>{
   const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d')!;
   ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height);lockIdlePalette(pixels.data,appearance.palette);ctx.putImageData(pixels,0,0);
   const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Could not register sprite palette'));img.src=c.toDataURL();c.width=c.height=0;
  });cache.set(image,ready);return ready;
 }));
 return {...sprite,frames};
}
