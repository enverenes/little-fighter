import type { FrameBox } from './sprites';

/** Measured empty horizontal gutters in the 24-pose campaign sheets. */
export const ENEMY_ROWS: Record<string, number[]> = {
  pikeguard: [0,256,512,768,1024,1259,1536],
  cinder: [0,256,512,768,1010,1236,1536],
  warden: [0,256,512,768,999,1280,1536],
  glasswitch: [0,256,512,768,1001,1251,1536],
  regent: [0,256,512,768,1019,1266,1536],
};

/**
 * Separate connected silhouettes before slicing. A pike or fallen body may cross a
 * nominal column boundary without belonging to its neighbour's animation frame.
 * Tiny detached effects stay with the nearest nominal body column.
 */
export function extractEnemyRow(data: Uint8ClampedArray, w: number, h: number, columns=4): Uint8ClampedArray[] {
  const out = Array.from({length:columns},()=>new Uint8ClampedArray(data.length));
  const seen = new Uint8Array(w*h), stack: number[] = [];
  for(let start=0;start<w*h;start++) {
    if(seen[start] || data[start*4+3]<160) continue;
    const component:number[]=[];let sumX=0;
    stack.push(start);seen[start]=1;
    while(stack.length) {
      const p=stack.pop()!,x=p%w,y=Math.floor(p/w);component.push(p);sumX+=x;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
        const nx=x+dx,ny=y+dy;if(nx<0||nx>=w||ny<0||ny>=h)continue;
        const n=ny*w+nx;if(seen[n]||data[n*4+3]<160)continue;seen[n]=1;stack.push(n);
      }
    }
    if(component.length<4)continue;
    const col=Math.max(0,Math.min(columns-1,Math.floor((sumX/component.length)/(w/columns))));
    for(const p of component){out[col].set(data.subarray(p*4,p*4+4),p*4);out[col][p*4+3]=255;}
  }
  return out;
}
export interface AtlasCells { cells: HTMLCanvasElement[]; source: FrameBox[]; origins: number[] }
export function campaignCells(atlas: HTMLImageElement, kind: string, bounds: (ctx:CanvasRenderingContext2D)=>FrameBox): AtlasCells {
  const rows=ENEMY_ROWS[kind];const cells:HTMLCanvasElement[]=[],source:FrameBox[]=[],origins:number[]=[];
  for(let r=0;r<6;r++) {
    const c=document.createElement('canvas');c.width=atlas.width;c.height=rows[r+1]-rows[r];const ctx=c.getContext('2d')!;
    ctx.drawImage(atlas,0,rows[r],c.width,c.height,0,0,c.width,c.height);
    const split=extractEnemyRow(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
    for(let col=0;col<4;col++) {
      const frame=document.createElement('canvas');frame.width=c.width;frame.height=c.height;const fc=frame.getContext('2d')!;
      const pixels=fc.createImageData(c.width,c.height);pixels.data.set(split[col]);fc.putImageData(pixels,0,0);
      cells.push(frame);source.push(bounds(fc));origins.push(col*256+128);
    }
  }
  return {cells,source,origins};
}

/** Separate tightly packed poses at minimum-ink seams, including touching coat hems. */
export function extractSeparatedRow(data:Uint8ClampedArray,w:number,h:number,columns:number,seamReach=.22):Uint8ClampedArray[]{
 const seams:number[][]=[];
 for(let boundary=1;boundary<columns;boundary++){
  const center=boundary*w/columns,lo=Math.max(1,Math.floor(center-w/columns*seamReach)),hi=Math.min(w-1,Math.ceil(center+w/columns*seamReach)),width=hi-lo+1;
  const parents=new Int16Array(width*h);let prev=new Float64Array(width);
  for(let y=0;y<h;y++){
   const next=new Float64Array(width);
   for(let k=0;k<width;k++){
    let best=k,value=prev[k];
    for(const n of [k-1,k+1])if(n>=0&&n<width&&prev[n]+2<value){best=n;value=prev[n]+2;}
    const alpha=data[(y*w+lo+k)*4+3];
    next[k]=value+(alpha>=160?1000:0)+Math.abs(lo+k-center)*.08;parents[y*width+k]=best;
   }
   prev=next;
  }
  let k=0;for(let i=1;i<width;i++)if(prev[i]<prev[k])k=i;
  const seam=new Array<number>(h);for(let y=h-1;y>=0;y--){seam[y]=lo+k;k=parents[y*width+k];}seams.push(seam);
 }
 const out=Array.from({length:columns},()=>new Uint8ClampedArray(data.length));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(data[i+3]<160)continue;
  let col=0;while(col<seams.length&&x>=seams[col][y])col++;
  out[col].set(data.subarray(i,i+4),i);out[col][i+3]=255;
 }
 return out;
}
