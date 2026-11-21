export type BossGaitKind='warden'|'glasswitch'|'regent'|'sevrin';
export type GaitState='walk'|'run';
/** World distance per full two-step cycle; cadence follows movement, including slows. */
export const BOSS_GAIT_DISTANCE:Record<BossGaitKind,Record<GaitState,number>>={
 warden:{walk:82,run:142},glasswitch:{walk:72,run:128},regent:{walk:84,run:148},sevrin:{walk:78,run:136},
};
export const HERO_GAIT_DISTANCE:Record<string,Record<GaitState,number>>={
 ronin:{walk:64,run:114},kaito:{walk:64,run:116},bastion:{walk:66,run:118},
 kade:{walk:66,run:120},sora:{walk:64,run:116},isana:{walk:66,run:118},
};
export function advanceBossGait(phase:number,distance:number,cycleDistance:number):number{
 return (phase+Math.max(0,distance)/cycleDistance)%1;
}
export function bossGaitFrame(phase:number,frames=8):number{
 return Math.floor(((phase%1+1)%1)*frames)%frames;
}
