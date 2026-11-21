import type {BossArtKind} from './boss-animation';
/** Measured head positions in the neutral/stride rows, in master-sheet pixels. */
const HEADS:Record<BossArtKind,{idle:number[];walk:number[]}>= {
 warden:{idle:[89,241,396.6,550.1],walk:[87.6,246.6,393.6,550.7,710.4,863.8,1024.1,1184.5]},
 glasswitch:{idle:[72.8,181.8,296.9,419.2],walk:[72.5,188,305.8,418.6,539.9,658.4,781.3,901.2]},
 regent:{idle:[112.1,265.8,425.2,587],walk:[110.4,280,435.1,595.1,757.3,924.2,1085.9,1244.7]},
};
/** Calibrate each source column once; preserve the displacement of attack/recoil poses. */
export function bossSourceOrigin(kind:BossArtKind|'sevrin',index:number,width:number):number{
 if(kind==='sevrin')return(index%4+.5)*width/4;
 if(kind==='regent'&&index===36)return 703;
 return index<4?HEADS[kind].idle[index]:HEADS[kind].walk[index%8];
}
