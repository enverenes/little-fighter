import {pixelPalette} from './pixel-palette';
import { extractEnemyRow } from './enemy-atlas';
import type { IsanaFrame } from './isana-frames';

// Coordinates measured on the generated 1254px masters. Origins are pose pivots,
// not bounding-box centres: a braid, outstretched fist, or falling leg must not move the body.
const ISANA_PALETTE=['241d30','393047','674775','936095','c093b2','eee1d1','746778','a6a0ba','d9d4de','744631','ab7047','dda16b','2b303e','454758','655d67','704b31','ae803b','e3b66a'];
const SHEETS = [
  { name: 'movement', rows: [0,318,637,934,1254], feet: [[160,310],[475,310],[790,310],[1100,310],[165,625],[480,625],[795,625],[1110,625],[175,923],[490,923],[805,923],[1120,923],[170,1235],[480,1200],[790,1235],[1100,1235]], hands: [[213,118],[528,118],[843,118],[1157,118],[234,486],[530,485],[814,487],[1128,487],[275,742],[590,742],[878,734],[1200,739],[255,1213],[558,1020],[865,1060],[1190,1212]] },
  { name: 'combat', rows: [0,316,631,883,1254], feet: [[160,309],[470,309],[790,309],[1110,309],[160,625],[480,625],[800,625],[1120,625],[160,897],[470,897],[790,912],[1110,912],[160,1240],[470,1240],[790,1240],[1120,1240]], hands: [[242,103],[592,91],[880,102],[1210,100],[174,326],[526,595],[931,420],[1150,470],[183,659],[610,850],[924,809],[1220,790],[140,908],[490,1225],[929,1021],[1124,927]] },
  { name: 'reactions', rows: [0,365,657,929,1254], feet: [[158,345],[475,345],[790,345],[1105,345],[175,610],[480,625],[790,643],[1110,637],[180,915],[490,915],[795,918],[1110,921],[170,1214],[480,1214],[790,1214],[1110,1214]], hands: [[223,115],[548,169],[865,137],[1170,204],[204,475],[468,453],[811,630],[1080,624],[133,896],[482,855],[818,900],[1192,743],[212,1198],[491,1201],[915,1009],[1212,1031]] },
  { name:'gait-v2',rows:[0,327,640,943,1254],feet:[[175,322],[465,322],[790,324],[1100,322],[175,635],[475,635],[795,637],[1110,637],[180,934],[490,934],[800,939],[1110,934],[180,1238],[490,1238],[800,1240],[1110,1240]],hands:[[249,178],[520,160],[853,174],[1175,146],[215,497],[554,489],[843,507],[1180,487],[260,756],[576,750],[884,732],[1211,737],[270,1070],[575,1052],[899,1045],[1230,1049]] },
];
const groups: [number, number, string][] = [
  ...[0,1,2,3].map(i=>[0,i,`idle${i}`] as [number,number,string]),
  ...Array.from({length:8},(_,i)=>i).map((p,i)=>[3,p,`walk${i}`] as [number,number,string]),
  ...Array.from({length:8},(_,i)=>i).map((p,i)=>[3,8+p,`run${i}`] as [number,number,string]),
  [0,12,'crouch'],[0,13,'jump_rise'],[0,14,'jump_apex jump_fall'],[0,15,'skid'],
  [1,0,'p1_chamber p1_recover ra_brace ta_cock'],[1,1,'p1_thrust ra_thrust ra_follow'],
  [1,2,'p2_wind'],[1,3,'p2_slash p2_follow cp_strike'],[1,4,'fin_raise sw_raise th_lift'],
  [1,5,'fin_smash fin_hold sw_strike sw_follow'],[1,6,'hl_release hl_hold ta_release th_release'],
  [1,7,'hl_wind hl_reel0 hl_reel1 cp_pull'],[1,8,'ja_wind wf_rise wf_turn'],[1,9,'ja_stab wf_plunge'],
  [1,10,'rt_front rt_back'],[1,11,'rt_wind rt_recover wf_recover'],[1,12,'ult_raise'],
  [1,13,'ult_drive wf_impact'],[1,14,'ult_hold'],[1,15,'vic0 vic1'],
  [2,0,'def0'],[2,1,'def1'],[2,2,'hurt0 ko0'],[2,3,'hurt1 dz0 dz1 dz2'],
  [2,4,'fall0'],[2,5,'fall1 ko1'],[2,6,'fall2 lying'],[2,8,'gu0'],[2,9,'gu1'],
  [2,10,'gu2 wf_gather'],[2,11,'gu3'],[2,12,'pk1'],[2,13,'pk2'],[2,14,'catch'],[2,15,'th_follow'],
];
export interface PaintedFrame { canvas: HTMLCanvasElement; hand: number[] }
export async function loadPaintedIsana(): Promise<Map<IsanaFrame, PaintedFrame>> {
  const frames: PaintedFrame[][] = [];
  for (const spec of SHEETS) {
    const img = new Image(); img.src = `/sprites/isana/${spec.name}.png`;
    await img.decode();
    const ratio = img.width / 1254, scale = 0.185 / ratio;
    const poses: PaintedFrame[] = [];
    for(let row=0;row<4;row++) {
      const top=Math.round(spec.rows[row]*ratio), bottom=Math.round(spec.rows[row+1]*ratio);
      const src=document.createElement('canvas'); src.width=img.width;src.height=bottom-top;
      const sc=src.getContext('2d')!;sc.drawImage(img,0,top,img.width,bottom-top,0,0,img.width,bottom-top);
      const columns=extractEnemyRow(sc.getImageData(0,0,src.width,src.height).data,src.width,src.height);
      for(let col=0;col<4;col++) {
        const p=row*4+col, [ox,oy]=spec.feet[p], [hx,hy]=spec.hands[p];
        let sourceTop=top, source=src;
        let column=columns[col];
        // The apex braid enters the neighbouring row's empty gutter. Its column
        // needs an earlier cut so the hair stays intact without trimming the run boots.
        if(spec.name==='movement' && col===2 && row>=2) {
          sourceTop=Math.round((row===2?637:909)*ratio);
          const end=Math.round((row===2?909:1254)*ratio);
          source=document.createElement('canvas');source.width=img.width;source.height=end-sourceTop;
          const cc=source.getContext('2d')!;
          cc.drawImage(img,0,sourceTop,img.width,end-sourceTop,0,0,img.width,end-sourceTop);
          column=extractEnemyRow(cc.getImageData(0,0,source.width,source.height).data,source.width,source.height)[col];
        }
        const cc=source.getContext('2d')!;
        const pixels=cc.createImageData(source.width,source.height);pixels.data.set(column);cc.putImageData(pixels,0,0);
        const canvas=document.createElement('canvas');canvas.width=120;canvas.height=100;
        const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.drawImage(source,60-ox*ratio*scale,90+(sourceTop-oy*ratio)*scale,source.width*scale,source.height*scale);
        pixelPalette(ctx,ISANA_PALETTE);
        poses.push({canvas,hand:[(hx-ox)*.185,(hy-oy)*.185]});
      }
    }
    frames.push(poses);
  }
  const out=new Map<IsanaFrame, PaintedFrame>();
  for(const [sheet,pose,names] of groups)for(const name of names.split(' '))out.set(name as IsanaFrame,frames[sheet][pose]);
  return out;
}
