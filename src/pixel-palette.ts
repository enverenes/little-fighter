/** Native-size sprite import: exact palette entries and binary transparency. */
export function pixelPalette(ctx:CanvasRenderingContext2D,hex:string[]) {
 const p=hex.map(h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));});
 const px=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height),d=px.data;
 for(let i=0;i<d.length;i+=4){if(d[i+3]<128){d[i+3]=0;continue;}let best=p[0],score=Infinity;for(const c of p){const n=(c[0]-d[i])**2+(c[1]-d[i+1])**2+(c[2]-d[i+2])**2;if(n<score){score=n;best=c;}}d.set([...best,255],i);}
 ctx.putImageData(px,0,0);
}
