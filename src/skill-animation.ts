import type { Fighter } from './fighter';
import { isanaFrame as fi } from './isana-frames';

export interface SkillPhase { pre:number[]; active:number[]; post:number[]; repeat?:boolean; activeTpf?:number }
/** `jump`: the pose follows the flight (crouch, rising, apex, falling, land) instead of the clock. */
export interface SkillAnimation { frames:number[]; phase?:SkillPhase; tpf?:number; tpfs?:number[]; jump?:boolean }
const strike = (frames:number[], pre=[0,1], active=[2,3], post=[4,5], repeat=false):SkillAnimation =>
  ({frames,phase:{pre,active,post,repeat,activeTpf:3}});
const row = (r:number) => Array.from({length:6},(_,i)=>r*6+i);
const ultimate = ():SkillAnimation => strike([18,19,20,21,22],[0,1],[2,3],[4]);
export const SKILL_ANIMATIONS:Record<string,Record<string,SkillAnimation>> = {
  ronin: {
    skill_dash: strike(row(0)), skill_counter: {frames:[6,7],tpf:5},
    skill_riposte: strike([8,9,10,11],[0],[1],[2,3]),
    skill_blink: strike(row(2),[0,1,2],[3],[4,5]), skill_ultimate:{frames:[18,19,20,21,20,21,20,21,22],tpfs:[8,10,4,3,4,3,7,7,8],tpf:4},
  },
  kaito: {
    skill_shot:strike(row(0)), skill_launcher:strike(row(1)),
    skill_spin:strike(row(2),[0],[1,2,3,4],[5],true), skill_ultimate:ultimate(),
  },
  bastion: {
    skill_rush:strike(row(0)), skill_slam:strike(row(1)),
    skill_counter:{frames:[12,13],tpf:5}, skill_riposte:strike([14,15,16,17],[0],[1],[2,3]), skill_ultimate:ultimate(),
  },
  kade: {
    skill_dive:{frames:[2,3],tpf:4}, skill_dive_rise:{frames:[0,1],tpf:3},
    skill_flurry:strike([6,7,11],[0],[1],[2]), skill_flurry_right:strike([8,9,11],[0],[1],[2]),
    skill_flurry_finish:strike([8,10,11],[0],[1],[2]), skill_shot:strike(row(2)),
    skill_power:{frames:[18,19,20,21,22],tpfs:[7,8,9,10,8],tpf:8},
  },
  sora: {skill_mirror:strike(row(0)),skill_geyser:strike(row(1)),skill_shot:strike(row(2)),skill_ultimate:ultimate()},
  // Frame numbers index Isana's rig atlas (isana-frames.ts), not a 6x4 skills sheet
  isana: {
    skill_harpoon:strike([fi('hl_wind'),fi('hl_release'),fi('hl_hold')],[0],[1],[2]),
    skill_reel:{frames:[fi('hl_reel0'),fi('hl_reel1')],phase:{pre:[],active:[0,1],post:[],repeat:true,activeTpf:4}},
    skill_catch:{frames:[fi('p1_recover')]},
    skill_leap:{frames:[fi('wf_gather'),fi('wf_rise'),fi('wf_turn'),fi('wf_plunge'),fi('wf_impact')],jump:true},
    skill_slam:strike([fi('wf_plunge'),fi('wf_impact'),fi('wf_impact'),fi('wf_recover')],[0],[1],[2,3]),
    skill_sweep:{frames:[fi('sw_raise'),fi('wf_impact'),fi('hl_reel0'),fi('fin_raise'),fi('hl_reel1'),fi('rt_recover')],phase:{pre:[0,1],active:[2,3],post:[4,5],activeTpf:3}},
    skill_ultimate:{frames:[fi('hl_wind'),fi('hl_release'),fi('hl_hold'),fi('hl_reel0'),fi('hl_reel1'),fi('rt_front'),fi('rt_recover')],tpfs:[10,8,12,12,12,6,4],tpf:4},
  },
};

/** Resolve presentation from the current kit, not outdated character names/prompts. */
export function skillSpriteState(f: Pick<Fighter,'state'|'def'|'activeMove'|'vy'|'segIndex'|'moveHits'>):string|null {
  if(f.state==='ultimate')return 'skill_ultimate';
  if(f.state==='powerup'&&f.def.id==='kade')return 'skill_power';
  const a=f.activeMove?.archetype;
  if(!a)return null;
  if(f.state==='special'&&['projectile','volley','homing'].includes(a))return 'skill_shot';
  if(f.state==='cast')return a==='mirror'?'skill_mirror':a==='geyser'?'skill_geyser':null;
  if(f.state==='dashatk'&&a==='dash_slash')return 'skill_dash';
  if(f.state==='counter')return 'skill_counter';
  if(f.state==='counterstrike')return 'skill_riposte';
  if(f.state==='blink')return 'skill_blink';
  if(f.state==='uppercut')return 'skill_launcher';
  if(f.state==='whirl')return 'skill_spin';
  if(f.state==='rush')return 'skill_rush';
  if(f.state==='slam')return 'skill_slam';
  if(f.state==='dive')return f.vy>0?'skill_dive_rise':'skill_dive';
  if(f.state==='multihit'&&a==='flurry')return f.segIndex>=f.moveHits-1?'skill_flurry_finish':f.segIndex%2?'skill_flurry_right':'skill_flurry';
  // Harpoon Line: throw, haul a hooked rival in (segIndex 1), take the harpoon back (segIndex = return tick)
  if(f.state==='special'&&a==='harpoon')return f.segIndex===1?'skill_reel':f.segIndex>=2?'skill_catch':'skill_harpoon';
  if(f.state==='leap')return 'skill_leap';
  if(f.state==='sweep')return 'skill_sweep';
  return null;
}

export function skillFrame(t:number,spec:{startup:number;active:number;recovery:number},phase:SkillPhase):number {
  if(t<spec.startup&&phase.pre.length)return phase.pre[Math.min(phase.pre.length-1,Math.floor(t/Math.max(1,spec.startup)*phase.pre.length))];
  if(t<spec.startup+spec.active||!phase.post.length){
    const frame=Math.floor(Math.max(0,t-spec.startup)/(phase.activeTpf??3));
    return phase.active[phase.repeat?frame%phase.active.length:Math.min(phase.active.length-1,frame)];
  }
  return phase.post[Math.min(phase.post.length-1,Math.floor(Math.max(0,t-spec.startup-spec.active)/Math.max(1,spec.recovery)*phase.post.length))];
}

/** Repeated darts replay their release pose exactly when another projectile is emitted. */
export function skillPresentationTick(t:number,chain:number,every:number,startup:number):number {
  return chain>0?Math.max(startup,t-chain*every):t;
}
