import { type Fighter, type HitParams } from './fighter';
import { BOSS_SIGNATURES, ultimateId, resolveBossUltimate, type BossSignature } from './boss-ultimates';

export const RONIN_CUTS = [18,25,32,39,46];
export const ultimateRelease = (id: string) => BOSS_SIGNATURES[id as BossSignature]?.release ?? (id === 'kade' ? 42 : id === 'ronin' ? 18 : 30);
export const ultimateDuration = (id: string) => BOSS_SIGNATURES[id as BossSignature]?.duration ?? (id === 'sora' ? 120 : id === 'kade' ? 66 : id === 'ronin' ? 62 : id === 'isana' ? 92 : 114);
/** Undertow: the water rupture tick and the marked lane ahead of Isana. Legacy constant names preserve the shared simulation contract. */
export const LEVIATHAN_CRASH = 58;
export const LEVIATHAN_BAND: [number, number] = [0, 440];
export const ultimateDescription: Record<string, string> = {
  ronin: 'Blade prison: repeated cuts trap a group, then launch them.',
  kaito: 'Heaven Splitter: a huge piercing blade wave launches every enemy in its path.',
  bastion: 'Fault Line: five rock pillars erupt forward in sequence. Jump or sidestep to evade.',
  sora: 'Jade Prison: catches nearby enemies in water cages, then bursts and launches them.',
  kade: 'Scream shockwave: clears nearby enemies and powers up for 12 seconds.',
  isana: 'Undertow: casts a harpoon line, hauls a tidal surge through the marked lane, then ruptures it. Get behind her to evade.',
  warden: BOSS_SIGNATURES.warden.hint,
  glasswitch: BOSS_SIGNATURES.glasswitch.hint,
  regent: BOSS_SIGNATURES.regent.hint,
  sevrin: BOSS_SIGNATURES.sevrin.hint,
};
export function ultimateCenter(f: Fighter) {
  return { x: f.ultimateX + (f.def.id === 'kaito' ? Math.max(0,f.ultimateAge-30)*11 : f.def.id === 'ronin' ? 95 : f.def.id === 'sora' ? 65 : f.def.id === 'isana' ? (LEVIATHAN_BAND[0] + LEVIATHAN_BAND[1]) / 2 : 0) * f.ultimateFacing, z: f.ultimateZ };
}
export function rockPillars(f: Fighter) {
  return Array.from({length:5},(_,i)=>({x:f.ultimateX+i*85*f.ultimateFacing,z:f.ultimateZ,age:f.ultimateAge-30-i*9}));
}
export function ultimateRadius(f: Fighter) {
  return f.def.id === 'bastion' ? Math.min(230, Math.max(0, (f.ultimateAge - 30) * 5)) : f.def.id === 'ronin' ? 115 : f.def.id === 'kade' ? 160 : f.def.id === 'isana' ? (LEVIATHAN_BAND[1] - LEVIATHAN_BAND[0]) / 2 : 180;
}

/** Shared by local and authoritative online combat. One resolution per simulation tick. */
export function resolveUltimates(fighters: Fighter[], enemies: (a: Fighter,b: Fighter)=>boolean,
  hit: (source: Fighter,target: Fighter,params: HitParams)=>void) {
  for (const a of fighters) {
    const t = a.ultimateAge;
    if (t < 0 || !a.alive || a.ultimateResolvedAge === t) continue;
    a.ultimateResolvedAge = t;
    const id = ultimateId(a.def), release = ultimateRelease(id);
    if (t < release) continue;
    if(a.def.ultimateId){
      for(const b of fighters)if(a!==b&&enemies(a,b)&&b.hittable){const params=resolveBossUltimate(a,b);if(params)hit(a,b,params);}
      continue;
    }
    const c = ultimateCenter(a), radius = ultimateRadius(a);
    for (const b of fighters) {
      if (a === b || !enemies(a,b) || !b.hittable) continue;
      const dx = b.x-c.x, dz = b.z-c.z;
      const distance = Math.hypot(dx, dz*2);
      if(id==='kaito'){if(Math.abs(dx)>44||Math.abs(dz)>34||b.y>125)continue;}
      else if(id==='bastion'){if(b.y>22||!rockPillars(a).some(p=>p.age>=0&&p.age<9&&Math.abs(b.x-p.x)<55&&Math.abs(b.z-p.z)<34))continue;}
      else if(id==='isana'){const ahead=(b.x-a.ultimateX)*a.ultimateFacing;if(ahead<LEVIATHAN_BAND[0]||ahead>LEVIATHAN_BAND[1]||Math.abs(dz)>80||b.y>120)continue;}
      else if (distance > radius || b.y > 110) continue;
      let pulse = false, finish = false, damage = 0;
      if (id === 'ronin') { pulse = RONIN_CUTS.includes(t); finish=t===46; damage=finish?22:7; }
      if (id === 'kaito' || id === 'bastion') {
        pulse=!a.ultimateVictims.has(b);finish=true;damage=id==='kaito'?54:48;
        if(pulse)a.ultimateVictims.add(b);
      }
      if (id === 'sora') {
        if(t>=30&&t<=42&&!a.ultimateVictims.has(b)&&b.y<10){
          a.ultimateVictims.add(b);b.prisonTicks=96-t;pulse=true;damage=10;
        }
        if(t===96&&a.ultimateVictims.has(b)){b.prisonTicks=0;pulse=true;finish=true;damage=36;}
      }
      if (id === 'kade') { pulse=t===ultimateRelease(id);finish=true;damage=24; }
      // The whole band is buried at once, on the crash (a body already flying is safe)
      if (id === 'isana') { pulse=t>=LEVIATHAN_CRASH&&t<LEVIATHAN_CRASH+4&&!a.ultimateVictims.has(b);finish=true;damage=50; if(pulse)a.ultimateVictims.add(b); }
      if(pulse)hit(a,b,{damage,fromX:c.x===b.x?b.x-a.ultimateFacing:c.x,knockdown:finish,
        launchVy:id==='kaito'?10:id==='sora'||id==='isana'?12:9,knockVx:finish?(id==='kade'?10:id==='bastion'?5:id==='kaito'?11:id==='isana'?6:3):0,
        fall:finish?70:0,guard:finish?60:8});
    }
  }
}
