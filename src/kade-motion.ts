import { isolateConnectedPose } from './sprite-pixels';
import { kadeGroundReference } from './kade-registration';
import type { FrameBox } from './sprites';
const colors=['171820','302720','554131','8b5a35','bd8048','e8af6a','ffe0a0','343a29','555f36','899354','2a303b','454c58','687080','a3a995','dbd4b0','fff3d0'].map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
const image=(url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;});
/** Register an authored eight-column atlas on one native pixel grid. */
export async function loadKadeMotion(){
 const [sheet,kicks,punch]=await Promise.all([image('/sprites/kade-unarmed/motion-v2.png'),image('/sprites/kade-unarmed/kicks-v2.png'),image('/sprites/kade-unarmed/punch-v3.png')]);
 const boxes:FrameBox[]=[],frames:HTMLImageElement[]=[];
 const bounds=(data:Uint8ClampedArray,w:number,h:number):FrameBox=>{
  let x=w,y=h,r=-1,b=-1;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(data[(j*w+i)*4+3]){x=Math.min(x,i);y=Math.min(y,j);r=Math.max(r,i);b=Math.max(b,j);}
  if(r<0)throw new Error('Empty Kade motion frame');return{x,y,w:r-x+1,h:b-y+1};
 };
 const cells:HTMLCanvasElement[]=[];const source:FrameBox[]=[];
 for(let i=0;i<48;i++){
  const c=document.createElement('canvas');c.width=96;c.height=160;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  const jab=i>=16&&i<24,kick=i>=24&&i<32,atlas=jab?punch:kick?kicks:sheet,cols=jab||kick?4:8,index=jab?i-16:kick?i-24:i>=32?i-8:i;
  const cuts=jab||kick?[0,atlas.height/2,atlas.height]:[0,211,407,594,806,1086];
  const row=Math.floor(index/cols),cw=atlas.width/cols,ch=cuts[row+1]-cuts[row];
  // Punch trails overhang the nominal right seam; move the crop into the empty left margin.
  ctx.drawImage(atlas,(index%cols)*cw+(jab?32:0),cuts[row],cw,ch,0,0,96,Math.round(ch/cw*96));
  const px=ctx.getImageData(0,0,96,160);
  for(let j=0;j<px.data.length;j+=4){const d=px.data;
   if(d[j+3]<128||d[j]>170&&d[j+2]>130&&d[j+1]<100){d[j+3]=0;continue;}
   let best=colors[0],score=Infinity;for(const c of colors){const v=(d[j]-c[0])**2+(d[j+1]-c[1])**2+(d[j+2]-c[2])**2;if(v<score){best=c;score=v;}}
   d.set([...best,255],j);
  }
  isolateConnectedPose(px.data,96,160);
  ctx.putImageData(px,0,0);cells.push(c);source.push(bounds(px.data,96,160));
 }
 // One fixed scale and anchor per authored sheet, never per attack/effect bounds.
 for(let i=0;i<48;i++){
  const reference=source[i>=16&&i<24?16:i>=24&&i<32?24:0],scale=56/reference.h,anchor=reference.x+reference.w/2;
  const c=document.createElement('canvas');c.width=112;c.height=88;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  const ground=source[kadeGroundReference(i)];
  ctx.drawImage(cells[i],Math.round(43-anchor*scale),Math.round(80-(ground.y+ground.h)*scale),Math.round(96*scale),Math.round(160*scale));
  const px=ctx.getImageData(0,0,112,88);
  isolateConnectedPose(px.data,112,88);ctx.putImageData(px,0,0);
  boxes.push(bounds(px.data,112,88));frames.push(await image(c.toDataURL()));
 }
 return {frames,boxes};
}
