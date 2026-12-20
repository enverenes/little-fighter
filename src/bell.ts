import type { MoveSpec } from './characters';

// A clean guard buys one improved cast. Never mutate the shared kit (including
// when a mirror opponent or a companion is playing the same character).
export const BELL_WINDOW = 96;
export function bellMove(m:MoveSpec):MoveSpec {
  m={...m,empowered:true};
  switch(m.archetype) {
    case 'flurry': return {...m,hits:(m.hits??5)+2,segTicks:7};
    case 'homing': return {...m,passes:3};
    case 'dive_kick': return {...m,damage:m.damage+5,guard:45};
    case 'dash_slash': return {...m,speed:11,launchVy:8};
    case 'blink_strike': return {...m,damage:m.damage+6,guard:48};
    case 'counter_stance': return {...m,windowTicks:34,damage:m.damage+4};
    case 'volley': return {...m,every:5,extraMp:2};
    case 'cyclone': return {...m,pull:180,drain:.25};
    case 'uppercut': return {...m,launchVy:13,damage:m.damage+3};
    case 'fire_rush': return {...m,speed:7.5,guard:50};
    case 'ground_slam': return {...m,radius:125,selfStunTicks:0};
    case 'ironclad_reversal': return {...m,radius:145,damage:m.damage+5};
    case 'mirror': return {...m,lifetime:480};
    case 'geyser': return {...m,range:Math.max(340,m.range??0),delay:Math.ceil((m.delay??16)*.65)};
    case 'projectile': return {...m,damage:m.damage+5};
    case 'harpoon': return {...m,range:400,speed:16};
    case 'leap_slam': return {...m,radius:128};
    case 'sweep': return {...m,launchVy:11,damage:m.damage+4};
    case 'whirlwind': return {...m,ticks:40,hitInterval:8};
    case 'fault_needle': return {...m,damage:m.damage+4,range:360};
    case 'vice_meridian': return {...m,damage:m.damage+3,ticks:30};
    case 'backpressure': return {...m,damage:m.damage+3,lifetime:200};
    default: return {...m,damage:m.damage+3};
  }
}
