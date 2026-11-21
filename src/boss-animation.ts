import type { ResolvedClip } from './sprites';
export type BossArtKind = 'warden' | 'glasswitch' | 'regent';
export interface BossAnimation { indices: number[]; clip: ResolvedClip }
const loop=(indices:number[],tpf:number):BossAnimation=>({indices,clip:{kind:'loop',tpf}});
const seq=(indices:number[],tpf=4):BossAnimation=>({indices,clip:{kind:'seq',tpf}});
const strike=(indices:number[]):BossAnimation=>({indices,clip:{kind:'phased',tpf:4,phased:{pre:[0],hit:1,post:indices.slice(2).map((_,i)=>i+2)}}});
const skill=(indices:number[],repeat=false):BossAnimation=>({indices,clip:{kind:'seq',tpf:4,skill:{pre:[0],active:repeat?[1,2]:[1],post:repeat?[3]:indices.slice(2).map((_,i)=>i+2),repeat,activeTpf:3}}});
const walk=Array.from({length:8},(_,i)=>8+i);
function animations(kind:BossArtKind):Record<string,BossAnimation>{
 const witch=kind==='glasswitch',ready=witch?42:50,knock=witch?43:51,lying=witch?44:52,kneel=witch?45:53,standing=witch?46:54;
 const a:Record<string,BossAnimation>={
  idle:loop([0,1,2,3],12),walk:loop(walk,4.5),run:loop(walk,2.5),
  defend:seq([4,5],6),counter:seq([4,5],6),hurt:seq([6,7],5),caught:seq([6]),guardbreak:seq([7]),dizzy:loop([6,7],12),
  jumpsquat:seq([16],1),land:seq([20,ready],3),
  jump:{indices:[16,17,18,19,20],clip:{kind:'jump',tpf:1,jump:{crouch:0,rising:1,apex:2,falling:3,land:4}}},
  roll:{indices:[16,21,22,23],clip:{kind:'seq',tpf:4,tpfs:[3,7,7,3]}},flip:seq([21,22,23],6),skid:seq([23,ready],4),
  punch1:strike([24,25,26,27]),punch2:strike([28,29,30,31]),
  finisher:strike(witch?[32,34,35,39]:[32,33,34,kind==='regent'?31:35]),
  runatk:strike(witch?[36,37,38,39]:[36,37,27]),jumpatk:strike(witch?[34,37,38,39]:[38,39,27]),
  fall:seq([knock,knock,lying],8),fall_ko:seq([knock,lying],7),
  lying:seq([lying]),lying_pre:seq([lying]),lying_dead:seq([lying]),getup:seq([lying,kneel,standing,ready],4),
  pickup:seq([ready,16,16,standing,ready],2),catching:seq([4,5],3),catchpunch:strike([24,25,26,27]),throwing:strike([28,29,30,ready]),
  victory:seq([witch?47:55],90),drink:loop([4,5],15),powered_idle:loop([0,1,2,3],12),powerup:seq([4,5,ready],6),
 };
 if(kind==='warden'){
  a['enemy-skill-a']=skill([40,41,42,43]); // Dead Bell: brace, floor impact, recovery.
  a['enemy-skill-b']=skill([44,45,46,47]); // Warden's Lunge.
  a['enemy-skill-c']=skill([36,45,46,47]); // Breakwater Rush: running brace, extended drive.
  a['enemy-ultimate']=skill([48,49,50]);
 }else if(witch){
  a['enemy-skill-a']=skill([40,41,42]); // Glass Choir: gather, palm release, ready.
  a['enemy-skill-b']=skill([36,37,38,39],true); // Stormwheel repeats its two active keys.
  a['enemy-skill-c']=skill([32,34,35,39]); // Prism Reversal: rising strike.
  a['enemy-ultimate']=skill([40,47,42]);
 }else{
  a['enemy-skill-a']=skill([40,41,42,43]); // Seeking Pearl.
  a['enemy-skill-b']=skill([44,45,46,47]); // Drowned Court.
  a['enemy-skill-c']=skill([36,37,34,31]); // Royal Procession.
  a['enemy-ultimate']=skill([48,49,50]);
 }
 for(const state of ['swing','throwatk','special','uppercut','dashatk','counterstrike','multihit','slam','sweep','charge','whirl','rush','cast','pressure','blink','flurry_right','flurry_finish'])a[state]??=a.punch1;
 for(const state of ['leap','dive'])a[state]=a.jump;
 return a;
}
export const BOSS_ANIMATIONS:Record<BossArtKind,Record<string,BossAnimation>>={warden:animations('warden'),glasswitch:animations('glasswitch'),regent:animations('regent')};
/** Every command has its own presentation, independently of the base fighter's id. */
export function bossSkillState(boss:string,command:string):string|undefined{
 const commands:Record<string,string[]>={warden:['D^A','D>A','D>J'],glasswitch:['D>A','D>J','D^A'],regent:['D>A','D^A','D>J'],sevrin:['D>A','D^A','D>J']};
 const index=commands[boss]?.indexOf(command)??-1;
 return index<0?undefined:`enemy-skill-${'abc'[index]}`;
}
export const SEVRIN_UTILITY_ANIMATIONS:Record<string,BossAnimation>={
 hurt:seq([0,1],5),caught:seq([0]),guardbreak:seq([1]),dizzy:loop([2,3],12),
 fall:seq([4,5,6],6),fall_ko:seq([4,5,6,7],5),lying:seq([8]),lying_pre:seq([7]),lying_dead:seq([7]),getup:seq([8,9,10,11],4),
 roll:{indices:[12,13,14,11],clip:{kind:'seq',tpf:4,tpfs:[3,10,4,3]}},flip:seq([13,14,11],6),victory:seq([15],90),
};
