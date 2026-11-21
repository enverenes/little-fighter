import type { FrameBox } from './sprites';
export interface BossPose { pixels:number[]; box:FrameBox }
/**
 * Preserve whole bodies even when an extended hand crosses a nominal grid edge.
 * These masters contain one connected silhouette per pose and no detached FX.
 * Grid assignment happens after extraction, so a rectangular crop cannot sever it.
 */
export function extractBossPoses(data:Uint8ClampedArray,width:number,height:number,columns:number,rowCuts:number[],emptySlots:number[]=[]):Array<BossPose|undefined>{
 const seen=new Uint8Array(width*height),poses:Array<BossPose|undefined>=Array(columns*(rowCuts.length-1));
 const rows:BossPose[][]=Array.from({length:rowCuts.length-1},()=>[]);
 for(let start=0;start<seen.length;start++){
  if(seen[start]||data[start*4+3]<160)continue;
  const pending=[start],pixels:number[]=[];seen[start]=1;
  let x=width,y=height,right=-1,bottom=-1;
  while(pending.length){
   const p=pending.pop()!,px=p%width,py=Math.floor(p/width);pixels.push(p);
   x=Math.min(x,px);y=Math.min(y,py);right=Math.max(right,px);bottom=Math.max(bottom,py);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=width||ny>=height)continue;
    const n=ny*width+nx;if(seen[n]||data[n*4+3]<160)continue;
    seen[n]=1;pending.push(n);
   }
  }
  const centerY=(y+bottom)/2,row=rowCuts.findIndex((cut,i)=>i<rowCuts.length-1&&centerY>=cut&&centerY<rowCuts[i+1]);
  if(row>=0)rows[row].push({pixels,box:{x,y,w:right-x+1,h:bottom-y+1}});
 }
 for(let row=0;row<rows.length;row++){
  const slots=Array.from({length:columns},(_,col)=>row*columns+col).filter(i=>!emptySlots.includes(i));
  // Leaning/horizontal bodies can cross a column midpoint. Preserve authored left-to-right order.
  const bodies=rows[row].sort((a,b)=>b.pixels.length-a.pixels.length).slice(0,slots.length).sort((a,b)=>(a.box.x+a.box.w/2)-(b.box.x+b.box.w/2));
  bodies.forEach((body,i)=>poses[slots[i]]=body);
 }
 return poses;
}
