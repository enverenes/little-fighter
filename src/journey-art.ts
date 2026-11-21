import { arenaCanvas } from './arena-registry';
export const HARBOR_DAWN='/arenas/harbor-dawn-v1.png';
let dawn:HTMLCanvasElement|null=null;
let loading:Promise<void>|null=null;
export function preloadJourneyArt():Promise<void>{
  if(typeof document==='undefined'||typeof Image==='undefined')return Promise.resolve();
  if(loading)return loading;
  loading=new Promise(resolve=>{
    dawn=document.createElement('canvas');dawn.width=800;dawn.height=270;
    const c=dawn.getContext('2d')!,fallback=arenaCanvas('harbor');
    if(fallback)c.drawImage(fallback,0,0);c.fillStyle='rgba(235,200,156,.12)';c.fillRect(0,0,800,270);
    const img=new Image();let done=false;
    const finish=(ok:boolean)=>{if(done)return;done=true;clearTimeout(timer);if(ok){c.imageSmoothingEnabled=false;c.drawImage(img,0,0,800,270);}resolve();};
    const timer=setTimeout(()=>finish(false),6000);img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=HARBOR_DAWN;
  });return loading;
}
export function drawJourneyDawn(ctx:CanvasRenderingContext2D,camX:number){
  if(dawn){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(dawn,-camX,0,1600,540);ctx.restore();}
}
