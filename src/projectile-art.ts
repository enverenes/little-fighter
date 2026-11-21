// BDragon1727's published fire atlas uses 3× pixels and a solid preview matte.
// Import only the four animated fire-orb cells; remove that exact matte on load.
const frames:HTMLCanvasElement[]=[];
if(typeof Image!=='undefined'){
 const img=new Image();img.onload=()=>{
  for(let i=0;i<4;i++){
   const c=document.createElement('canvas');c.width=c.height=16;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;
   ctx.drawImage(img,768+i*48,288,48,48,0,0,16,16);
   const px=ctx.getImageData(0,0,16,16);
   for(let j=0;j<px.data.length;j+=4)if(px.data[j]<65&&px.data[j+1]<45&&px.data[j+2]<75)px.data[j+3]=0;
   ctx.putImageData(px,0,0);frames.push(c);
  }
 };img.src='/fx/bdragon/fire-bullets.png';
}
export function drawFireShot(ctx:CanvasRenderingContext2D,x:number,y:number,vx:number,radius:number,tick:number,jade=false){
 if(!frames.length)return false;
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(vx<0?-1:1,1);ctx.imageSmoothingEnabled=false;
 if(jade)ctx.filter='hue-rotate(125deg)';
 const size=radius>12?48:32;ctx.drawImage(frames[Math.floor(tick/5)%4],-size/2,-size/2,size,size);ctx.restore();return true;
}
