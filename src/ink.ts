// Apply the same cool shadow ramp, warm key light and discrete rim to each
// costume in native sprite space. Preserve the exact silhouette and alpha.
const cache = new WeakMap<HTMLImageElement|HTMLCanvasElement,HTMLCanvasElement>();
export function ink(source:HTMLImageElement|HTMLCanvasElement) {
  const cached=cache.get(source);
  if(cached)return cached;
  const {width:w,height:h}=source;
  const out=document.createElement('canvas');out.width=w;out.height=h;
  const c=out.getContext('2d')!;
  c.drawImage(source,0,0);
  const pixels=c.getImageData(0,0,w,h),d=pixels.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(d[i+3]<96)continue;
    const l=(d[i]*3+d[i+1]*6+d[i+2])/10;
    const rim=(!y||d[i-4*w+3]<96)&&l>24;
    const base=(y===h-1||d[i+4*w+3]<96)&&l<170;
    const light=rim?34:base?-16:0;
    const shade=Math.max(0,1-l/118);
    const delta=(l-100)*.09+light;
    d[i]=Math.max(13,d[i]+delta+Math.max(0,l-134)*.08);
    d[i+1]=Math.max(15,d[i+1]+delta+shade*3);
    d[i+2]=Math.max(28,d[i+2]+delta+shade*16-(rim?10:0));
  }
  c.putImageData(pixels,0,0);cache.set(source,out);return out;
}
