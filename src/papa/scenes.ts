// The scenes that run on the street itself, between two fights or in the middle of one. No words on screen, only what is heard and seen.
import { BARS, DEPTH, SUNK } from './breath';
import { CREW } from './forty';
import { MILL, RAM } from './hammer';
import { DEN, MART, RAFT, REED } from './kin';
import { GRAVE, meanwhile, morrowEnds, rest, sevrinEnds, underTheBell, veyraEnds } from './ends';
import { DOOR } from './homing';
import { KNEES } from './keeper';
import { Lad } from './lad';
import { Surf } from './surf';
import { AWAY } from './turned';
import type { Scene, World } from './world';

export type Script = Omit<Scene, 't' | 'next'>;
/** Far out in the sea something cries. Nobody who hears it knows what it is. He believes that it has taken her from him, and from here on he goes wherever it calls from. `x`: the side it comes from. Who it is he learns last of all (waif.ts). */
export function farCry(w: World, x: number, level = 1) { w.say({ k: 'cue', name: 'farcry', x, level }); w.shake(3); }
/** Out of the sea, with nothing in his hands (surf.ts). */
export function villageIntro(): Script {
  return {
    len: 480, beats: [], done: w => { w.surf = new Surf(w); },
  };
}
/** The last of them has fallen before what is left of his house. He stands there. It is quiet. */
export function hisHouse(): Script {
  return {
    len: 130, beats: [{ at: 0, act: w => { w.mood = 'cold'; w.hero.vx = 0; w.set(w.hero, 'lower'); } }, { at: 24, act: w => w.cue('creak', w.hero.x + 160, .7) }], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); },
  };
}
/** There is nothing left of her to bury but her shawl. He stands there with his blade in the ground. Then the bell rings again, as it did that night, and he goes where it rings. */
export function overHer(at = GRAVE): Script {
  return {
    len: 360, beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.lead = at - 58; } }, { at: 74, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'lower'); } }, { at: 150, act: w => w.cue('wail', w.cam + 200, .9) },
      { at: 276, act: w => { w.cue('toll', w.cam + 760, .8); w.shake(3); } }, { at: 320, act: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; } },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = 1; w.mood = 'rage'; w.yard!.later(90, q => { q.mood = 'hope'; }); },
  };
}
/** The same street, the other way. He passes the grave he has dug with his own hands, he looks at it, and he doesn't know whose it is. */
export function whoLiesThere(): Script {
  return {
    len: 330, beats: [
      { at: 0, act: w => { w.lead = GRAVE + 34; } }, { at: 90, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = -1; w.mood = 'cold'; } }, { at: 130, act: w => w.cue('wail', w.cam + 200, .9) },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); },
  };
}
export function intoReeds(): Script {
  return {
    len: 84, brief: [[0, 84]], beats: [{ at: 0, act: w => { w.hero.x = 22; w.lead = REED.from + 16; } }, { at: 30, act: w => w.cue('birds', w.hero.x + 300, .94) }], done: w => { w.lead = null; w.set(w.hero, 'idle'); },
  };
}
export function wreckIntro(): Script {
  return {
    len: 230, beats: [], done: w => { w.mood = 'hope'; w.set(w.hero, 'idle'); w.weary(150); },
  };
}
/** Far in the belly of the ship somebody sits over a net and sews, with her back to him. The lights in it are those who sailed with her, and she has all of them but one. A plank gives under his foot, and the needle stops. */
export function fortySailed(): Script {
  const her = (w: World) => w.mender!;
  return {
    len: 452, brief: [[286, 392]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); w.lead = her(w).x - 136; } },
      { at: 60, act: w => { w.set(her(w), 'sews'); w.closer(her(w), 58, 46); } },
      { at: 148, act: w => { w.closer(w.hero, 46, 44); } }, { at: 172, act: w => { w.lead = null; w.hero.vx = 0; w.set(w.hero, 'idle'); w.cue('plank', w.hero.x, .72); } },
      { at: 204, act: w => { w.set(her(w), 'halts'); w.closer(her(w), 58, 46, [74, 46, 70]); } },
      { at: 296, act: w => w.set(her(w), 'rise') }, { at: 326, act: w => w.whole() },
      { at: 374, act: w => { her(w).face = -1; } }, { at: 380, act: w => w.shove() },
    ], done: w => { w.lead = null; w.met = true; her(w).face = -1; w.set(w.hero, 'idle'); w.snare.begins(w); },
  };
}
/** Half of her net is cut through. She cries out, and every light in the ship goes out. */
export function lightsOut(): Script {
  return {
    len: 140, brief: [[0, 140]], beats: [
      { at: 50, act: w => { w.mender!.y = 0; w.set(w.mender!, 'wail'); } },
      { at: 62, act: w => { w.snare.dark = 1; w.shove(); } },
    ], done: w => { w.set(w.hero, 'idle'); },
  };
}
/** Only wet rope is left of her. Then the lights in it go up through the broken deck, thirty-nine of them, and after a while one more. She has them all. Later the bell, far away. It rang on that night too, before anybody could have seen them coming. */
export function theFortieth(): Script {
  const goes = (at: number, n: number) => ({ at, act: (w: World) => { const a = w.mender!; w.say({ k: 'leaves', x: a.x, z: a.z, n }); if (n % 8 === 1) w.cue('chime', a.x, 1 + n * .012, .3); } });
  return {
    len: 590, brief: [[0, 250]], beats: [
      { at: 10, act: w => w.shove() }, { at: 90, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; w.say({ k: 'quiet' }); } },
      { at: 112, act: w => w.closer(w.mender!, 56) }, ...Array.from({ length: CREW - 1 }, (_, i) => goes(130 + Math.round(i * 2.6 + i * 7 % 5), i + 1)), { at: 206, act: w => w.whole() },
      { at: 300, act: w => w.set(w.hero, 'lower') }, { at: 362, act: w => { const h = w.hero, a = w.mender!; h.face = a.x > h.x ? 1 : -1; w.closer({ x: (h.x + a.x) / 2, z: a.z, y: 0 }, 50); } }, goes(378, CREW), { at: 380, act: w => w.cue('mdrift', w.mender!.x, 1.3, .5) },
    ], done: w => { rest(w); w.yard!.later(200, q => { q.mood = 'rage'; q.cue('toll', q.cam + 760); q.shake(4); }); },
  };
}
/** A blow against his own bell: it goes through the whole nave, and through whoever stands in it. */
const tolls = (w: World) => { const g = w.giant!; w.beats.push({ k: 'peal', x: g.x - 20, z: 40 }); w.shake(12); w.shove(); };
/** He sits in the nave with a bell over his head, so that he doesn't have to hear the sea, and so he doesn't hear who comes either. Then it swells again, out there. He does what he always does against it, and it isn't meant for anybody. */
export function churchIntro(): Script {
  const he = (w: World) => w.giant!;
  return {
    len: 408, brief: [[230, 380]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); w.set(he(w), 'sits'); w.lead = he(w).x - 122; } },
      { at: 104, act: w => w.closer(he(w), 20, -26, [66, -26, 118]) }, { at: 236, act: w => { w.set(he(w), 'covers'); w.cue('seasurge', he(w).x + 300, .7); } },
      { at: 316, act: w => w.set(he(w), 'beats') }, { at: 334, act: w => { w.whole(); tolls(w); } },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.set(he(w), 'idle'); he(w).wait = 16; },
  };
}
/** The bell cracks, and for the first time in all those years he hears it. He strikes against it, again and again, and every time whoever stands beside him goes down. Until somebody is louder than the bell. */
export function hearsTheSea(): Script {
  const he = (w: World) => w.giant!, blow = (at: number) => [{ at, act: (w: World) => w.set(he(w), 'beats') }, { at: at + 18, act: tolls }];
  return {
    len: 610, brief: [[0, 130]], beats: [
      { at: 14, act: w => w.shove() }, { at: 16, act: w => { w.say({ k: 'quiet' }); w.set(he(w), 'bursts'); } },
      { at: 44, act: w => { w.closer(he(w), 62, -12); w.cue('seasurge', he(w).x, .8); } }, { at: 96, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 166, act: w => w.whole() }, ...blow(170), ...blow(216), ...blow(258),
      { at: 330, act: w => { w.mood = 'rage'; w.flash(.8, true); w.set(w.hero, 'howl'); } }, { at: 406, act: w => w.begin() },
    ], done: w => {
      w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.giant!.plan = []; w.giant!.poise = 0; w.set(w.giant!, 'idle'); w.giant!.wait = 40;
      if (w.hero.move !== 'rage') w.set(w.hero, 'idle');
      w.drown(w.hero.x - 170, 18, 20); w.drown(w.hero.x + 190, 62, 20);
    },
  };
}
/** The bell's voice goes over into his blade. `paid`: that has its price, and it is taken at once. Then the sea wants its dead back. */
export function floodComes(paid = false): Script {
  return {
    len: 250, brief: [[26, 62]], beats: [
      ...(paid ? [{ at: 100, act: (w: World) => w.say({ k: 'mine' as const, n: 1 as const }) }] : []),
      { at: 30, act: w => { w.cue('knell', w.giant!.x); w.flash(.5); w.shake(5); } },
      { at: 34, act: w => w.beats.push({ k: 'peal', x: w.giant!.x - 20, z: 40 }) },
      { at: 190, act: w => { w.mood = 'rage'; w.cue('burst', w.hero.x); w.cue('emerge', w.hero.x); w.shake(8); } },
    ], done: w => { w.mood = 'rage'; },
  };
}
/** The mast knocks, and he has a piece of wood on him that fits. He holds it up to the light. Something ought to come to his mind now, and nothing does. `far`: how far he has to go for it. */
export function onlyWood(far: number): Script {
  const n = 24 + Math.ceil(far / .52), at = RAFT.mast;
  return {
    len: n + 312, brief: [[0, n + 40], [n + 140, n + 240]], beats: [
      { at: 0, act: w => { w.lead = at + 20; w.say({ k: 'quiet' }); w.lad!.go(at + 88, 26, 'idle', 2.5); } }, { at: n, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'weighs'); } }, { at: n + 11, act: w => { w.raft!.wood = 'held'; w.cue('twig', at, .7); } }, { at: n + 96, act: w => w.lad!.does(w, 'idle', -1) },
      { at: n + 146, act: w => { w.hero.face = -1; w.set(w.hero, 'drives'); } }, { at: n + 154, act: w => { w.raft!.wood = 'driven'; w.cue('wood', at, 1.5); } }, { at: n + 186, act: w => { w.raft!.jolt = 6; w.raft!.hits = true; w.cue('wood', at, 1.1); w.cue('clack', at, .8); w.shake(3); } },
      { at: n + 215, act: w => w.raft!.breaks(w) }, { at: n + 221, act: w => w.lad!.does(w, 'start', -1) }, { at: n + 270, act: w => w.lad!.does(w, 'idle', -1) },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.raft!.finds(w); },
  };
}
/** He has it in his hand, nearly. There is no window, and there is no house around it. */
export function noWindow(): Script {
  return {
    len: 330, brief: [[20, 50], [150, 270]], beats: [
      { at: 0, act: w => { w.hero.face = 1; w.hero.vx = 0; } }, { at: 26, act: w => { w.raft!.shine = null; w.mood = 'cold'; w.say({ k: 'quiet' }); w.cue('quench', RAFT.light); } }, { at: 44, act: w => w.lad!.does(w, 'start', 1) },
      { at: 112, act: w => w.cue('creak', RAFT.light) }, { at: 150, act: w => { w.cue('under', RAFT.light, 1.1); w.shake(4); } }, { at: 186, act: w => w.raft!.maw.comes(w, RAFT.light) },
      { at: 246, act: w => { w.cue('mawcry', RAFT.light); w.shake(12); w.flash(.4); w.shove(); } },
    ], done: w => { const h = w.hero; h.hp = h.max; w.say({ k: 'mend', x: h.x, z: h.z }); w.raft!.hunts(w); w.raft!.maw.begins(w); },
  };
}
/** Quiet water. Nothing holds him here any more. */
export function seaGoesBack(): Script {
  return {
    len: 200, beats: [{ at: 60, act: w => { w.mood = 'hope'; } }], done: () => {},
  };
}
/** The water runs out of the bell, and he sits there and listens. There is nothing left that he could do against it. And it is only the sea. Then something cries in it, far out, and the fallen bell hums along. After that something rattles under it (ends.ts). */
export function bellFalls(): Script {
  return {
    len: 620, brief: [[0, 130]], beats: [
      { at: 24, act: w => w.shove() }, { at: 96, act: w => { w.set(w.hero, 'idle'); w.say({ k: 'quiet' }); } }, { at: 112, act: w => w.closer(w.giant!, 54, w.giant!.face * 16) }, { at: 236, act: w => { w.whole(); w.set(w.hero, 'lower'); } },
      { at: 350, act: w => farCry(w, w.cam + 760) }, { at: 374, act: w => w.say({ k: 'cue', name: 'toll', x: w.giant!.x, pitch: .5, level: .4 }) }, { at: 396, act: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.hero.face = 1; } },
    ], done: w => underTheBell(w),
  };
}
/** Back to where he lay in chains. Somewhere further in, iron is dragged over stone. */
export function cellsIntro(): Script {
  return {
    len: 260, beats: [
      { at: 90, act: w => w.cue('jkeys', w.cam + 700) },
      { at: 170, act: w => w.cue('gchain', w.cam + 760) },
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(140); },
  };
}
/** One of the doors stands open, and in front of it lies what held him. He looks in. Then he is in there again, for three years. */
export function hisCell(): Script {
  return {
    len: 96, beats: [
      { at: 0, act: w => { w.lead = 246; } }, { at: 34, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'lower'); } }, { at: 44, act: w => w.cue('gchain', 280, .7) },
      { at: 92, act: w => w.say({ k: 'seen', pic: 'years' }) },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.weary(140); },
  };
}
/** Quiet at last. Every door here is shut, and under the grating at his feet stands black water. He knows it, and he knows where it leads. */
export function onlyDown(): Script {
  return {
    len: 240, beats: [
      { at: 40, act: w => w.cue('jdoor', w.cam + 700, .8) }, { at: 130, act: w => { w.set(w.hero, 'idle'); w.hero.face = 1; w.cue('gurgle', w.cam + 520); } },
    ], done: w => { w.mood = 'hope'; },
  };
}
/** Black water, a hole in a floor, a hand on its edge. He has been here before. */
export function climbsOut(): Script {
  return {
    len: 120, brief: [[0, 120]], beats: [{ at: 0, act: w => { w.set(w.hero, 'climb'); w.cue('gurgle', w.hero.x); w.wet(w.hero.x, 0, 4); } }, { at: 30, act: w => w.wet(w.hero.x + 8, 0, 10) }], done: w => { w.set(w.hero, 'idle'); w.weary(150); },
  };
}
/** It isn't her. It is a boy, and he is just as frightened. He lets the blade sink, and then the boy comes. He asks him only one thing. The boy points out at the sea, and something cries there. */
export function someoneSmall(): Script {
  const lad = (w: World) => w.lad!;
  return {
    len: 860, brief: [[100, 180], [600, 680]], beats: [
      { at: 0, act: w => { w.lead = DEN.walls[0] + 76; } }, { at: 112, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'idle'); w.mood = 'cold'; } }, { at: 130, act: w => lad(w).does(w, 'hide', -1) }, { at: 176, act: w => w.set(w.hero, 'lower') },
      { at: 236, act: w => lad(w).go(DEN.walls[0] + 138, 8) }, { at: 372, act: w => w.voice('papa_where') }, { at: 610, act: w => lad(w).does(w, 'point', 1) },
      { at: 676, act: w => farCry(w, DEN.gap) }, { at: 696, act: w => lad(w).does(w, 'start', 1) }, { at: 730, act: w => { w.set(w.hero, 'idle'); lad(w).go(w.hero.x - 36, w.hero.z + 3, 'hide', 2.95); } },
    ], done: w => { w.lead = null; w.hero.face = 1; w.set(w.hero, 'idle'); w.mood = 'hope'; lad(w).go(DEN.bed - 8, 6, 'point', 2.95); w.den!.leads(w); },
  };
}
/** The last wall lies there, and behind it is a door. On the other side of it somebody looks for the right key. */
export function somebodyComes(): Script {
  const lad = (w: World) => w.lad!;
  return {
    len: 236, brief: [[110, 180]], beats: [
      { at: 0, act: w => { w.lead = DEN.walls[1] + 74; } }, { at: 30, act: w => lad(w).go(DEN.walls[1] + 20, 6, 'idle', 2.95) }, { at: 104, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'idle'); } },
      { at: 120, act: w => w.cue('jkeys', DEN.door) }, { at: 158, act: w => w.cue('jstep', DEN.door) }, { at: 170, act: w => lad(w).does(w, 'start', 1) }, { at: 196, act: w => w.cue('jstep', DEN.door) }, { at: 206, act: w => lad(w).go(DEN.walls[1] - 60, 2, 'hide', 2.95) },
    ], done: w => { w.lead = null; w.hero.face = 1; w.set(w.hero, 'idle'); lad(w).free(); w.den!.comes(w); },
  };
}
/** He winds the gates of this hall up and lets them down, and has done it for as long as there has been a sea to keep people away from. He doesn't have to turn around: he knows the chain that has just come in. So he opens his hand. */
export function morrowIntro(): Script {
  const he = (w: World) => w.morrow!, FALLS = 13;
  return {
    len: 436, brief: [[140, 196], [340, 436]], beats: [
      { at: 0, act: w => { he(w).face = 1; w.set(he(w), 'winds'); } }, { at: 6, act: w => { w.lead = 206; } }, { at: 74, act: w => w.closer(he(w), 60, 14) }, { at: 142, act: w => w.set(he(w), 'lets') },
      { at: 160, act: w => { w.whole(); w.lead = null; w.hero.vx = 0; w.set(w.hero, 'idle'); } }, ...Array.from({ length: FALLS }, (_, i) => ({ at: 168 + i, act: (w: World) => { const g = w.yard?.get('shut'); if (g) g.part = 1 - ((i + 1) / FALLS) ** 2; } })),
      { at: 181, act: w => { const x = w.yard?.get('shut')?.x ?? w.cam; w.cue('cslam', x, .84); w.cue('gheave', x, .7); w.shake(10); w.hero.face = -1; } }, { at: 236, act: w => { w.hero.face = 1; w.set(he(w), 'idle'); } },
      { at: 262, act: w => { w.closer(he(w), 18, 10, [78, 4, 110]); } }, { at: 284, act: w => w.voice('morrow_back') }, { at: 376, act: w => { he(w).face = -1; w.set(he(w), 'turns'); } }, { at: 422, act: w => w.whole() },
    ], done: w => { const g = w.yard?.get('shut'); if (g) g.part = 0; w.lead = null; w.hero.face = 1; w.set(w.hero, 'idle'); he(w).face = -1; w.set(he(w), 'idle'); he(w).wait = 12; w.mood = 'cold'; },
  };
}
/** Every chain in this hall ends in one ring in the floor. Now he tears it out, and nothing holds them any more. */
export function everyChain(): Script {
  return {
    len: 214, brief: [[44, 180]], beats: [
      { at: 14, act: w => w.shove() }, { at: 50, act: w => w.set(w.morrow!, 'tears') }, { at: 62, act: w => w.closer(w.morrow!, 26, w.morrow!.face * 12) }, { at: 98, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 126, act: w => w.whole() }, { at: 136, act: w => { w.mood = 'rage'; w.flash(.5); w.shake(14); w.cue('cslam', w.morrow!.x, .8); w.shove(); } }, ...[160, 176, 190].map((at, i) => ({ at, act: (w: World) => w.cue('grattle', w.cam + [80, 560, 300][i], 1 - i * .08) })),
    ], done: w => { w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.set(w.hero, 'idle'); w.morrow!.poise = 0; w.set(w.morrow!, 'idle'); w.morrow!.wait = 40; if (!w.gaol.runners.length) w.gaol.release(w); },
  };
}
/** Nobody has ever heard this one ask for anything, and he doesn't now. He takes the key from his belt and holds it out. What becomes of it is up to the other one. */
export function heldOut(): Script {
  const he = (w: World) => w.morrow!;
  return {
    len: 190, brief: [[0, 130]], beats: [
      { at: 0, act: w => { const h = w.hero, a = he(w), gap = Math.abs(h.x - a.x); w.say({ k: 'quiet' }); w.set(h, 'idle'); h.face = a.x > h.x ? 1 : -1; if (gap < 118) h.vx = -h.face * (118 - gap) * .18; } },
      { at: 40, act: w => w.closer(he(w), 44, he(w).face * 40) }, { at: 58, act: w => w.set(he(w), 'give') }, { at: 178, act: w => w.whole() },
    ], done: w => { if (he(w).move !== 'holds') w.gaol.holds(w); w.set(w.hero, 'idle'); },
  };
}
/** His hand is empty now, and he leaves it where it is. `his`: the father has taken the key himself; otherwise it lies before him. */
export function theKey(his: boolean): Script {
  return {
    len: 190, brief: [[20, 120]], beats: [
      { at: 0, act: w => { w.mood = 'hope'; w.hero.vx = 0; w.set(w.hero, his ? 'lower' : 'idle'); } }, { at: 26, act: w => w.set(w.morrow!, 'sinks') }, { at: 40, act: w => w.voice('papa_breathe') }, { at: 52, act: w => w.closer(w.morrow!, 40, w.morrow!.face * 40) }, { at: 166, act: w => { w.whole(); w.set(w.hero, 'idle'); w.hero.face = 1; } },
    ], done: w => morrowEnds(w, true),
  };
}
/** Nobody asks him to stop any more. */
export function enough(): Script {
  return {
    len: 150, brief: [[0, 70]], beats: [{ at: 60, act: w => w.set(w.hero, 'idle') }, { at: 120, act: w => w.cue('sob', w.cam + 40) }], done: w => { w.mood = 'cold'; if (w.lad) w.lad.shy = true; morrowEnds(w, false); },
  };
}
/** What lies behind this gate is nothing for him. He is to wait here, where it is warm. */
export function stayHere(): Script {
  return {
    len: 236, brief: [[0, 110]], beats: [
      { at: 4, act: w => { const h = w.hero; h.face = w.lad!.a.x > h.x ? 1 : -1; w.set(h, 'idle'); w.lad!.go(h.x + h.face * 62, 36, 'idle', 2.95); } }, { at: 56, act: w => w.set(w.hero, 'stay') },
      { at: 104, act: w => w.lad!.does(w, 'sad') }, { at: 176, act: w => w.lad!.go(w.lad!.a.x + w.hero.face * 26, 40, 'sit') }, // away from the coal, where one sees him sit there alone when the door has closed over the father
    ], done: w => w.set(w.hero, 'idle'),
  };
}
/** All over the prison doors swing open. */
export function openDoors(): Script {
  return {
    len: 210, beats: [
      { at: 24, act: w => w.cue('jdoor', w.cam + 560) },
      { at: 70, act: w => w.cue('jdoor', w.cam + 180) },
      { at: 116, act: w => w.cue('jdoor', w.cam + 700) },
    ], done: w => { w.set(w.hero, 'idle'); w.mood = w.out ? 'hope' : 'cold'; },
  };
}
/** The last door. Behind it there is wind. */
export function freshAir(): Script {
  return {
    len: 150, beats: [{ at: 40, act: w => w.cue('wail', w.cam + 760) }], done: w => { w.mood = 'hope'; w.set(w.hero, 'idle'); },
  };
}
/** At the end of the corridor somebody kneels with his back to them, and one sees only him. Then he hears Morrow's chain, and he knows that sound. He ties something on his back, and when he turns around, he has two heads. */
export function hisChain(): Script {
  const he = (w: World) => w.yoke!;
  return {
    len: 366, brief: [[152, 200], [270, 366]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); he(w).face = 1; w.lead = he(w).x - 172; } }, { at: 66, act: w => w.closer(he(w), 36) }, { at: 136, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.cue('hchain', w.hero.x); } }, { at: 152, act: w => w.set(he(w), 'lift') },
      { at: 270, act: w => { he(w).face = -1; w.cue('qdrag', he(w).x, .8); } }, { at: 304, act: w => w.set(he(w), 'raises') }, { at: 334, act: w => { w.whole(); w.set(he(w), 'warns'); w.shove(); } },
    ], done: w => { w.up = true; w.lead = null; w.set(w.hero, 'idle'); he(w).face = -1; w.set(he(w), 'idle'); he(w).wait = 12; },
  };
}
/** He can't fight like this. He carries his brother to the wall, unties the rope and lays him down, as carefully as if he could wake him. */
export function laysHimDown(): Script {
  return {
    len: 420, brief: [[0, 230]], beats: [
      { at: 8, act: w => w.shove() }, { at: 56, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } }, { at: 60, act: w => { const y = w.yoke!; w.bond.lead(w, y.x + (y.x > w.cam + 320 ? 26 : -26), 8, .95, 'walk', 'lay'); } },
    ], done: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 35); w.bond.settle(w); },
  };
}
/** The iron falls out of his hand. There is only one place he wants to be. */
export function bothOfThem(run: boolean): Script {
  return {
    len: run ? 400 : 640, brief: [[0, 230]], beats: [
      { at: 10, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'lower'); w.mood = 'cold'; } }, { at: 92, act: w => w.bond.toHim(w) },
      ...(run ? [] : [{ at: 530, act: (w: World) => { w.whole(); w.mood = 'hope' as const; } }]),
    ], done: w => { w.set(w.hero, 'idle'); w.bond.held(w, w.yoke!); w.locked = false; w.mood = 'hope'; if (run) w.spoil(); else { rest(w); meanwhile(w, freshAir()); } },
  };
}
/** The foundry. Heat, and far in there somebody strikes iron: once, twice, three times. */
export function foundryIntro(): Script {
  return {
    len: 300, beats: [
      ...[100, 150, 200].map((at, i) => ({ at, act: (w: World) => w.cue('vcount', w.cam + 760, [1, 1.18, 1.42][i]) })),
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(120); },
  };
}
/** Somebody sits there in the cold and warms his hands, and it is his own fire. It goes down in him while he looks at it. Then he feels that somebody is standing there who is still warm, and opens his door. */
export function tooCold(): Script {
  const he = (w: World) => w.stoker!;
  return {
    len: 330, brief: [[218, 330]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); w.lead = he(w).x - 176; } }, { at: 66, act: w => w.closer(he(w), 30) }, { at: 140, act: w => { w.lead = null; w.set(w.hero, 'idle'); } }, { at: 156, act: w => w.set(he(w), 'dims') },
      { at: 218, act: w => { he(w).face = w.hero.x > he(w).x ? 1 : -1; w.set(he(w), 'getup'); } }, { at: 300, act: w => w.furnace.opens(w) }, { at: 320, act: w => w.whole() },
    ], done: w => { w.up = true; w.lead = null; w.set(w.hero, 'idle'); const a = he(w); a.face = w.hero.x > a.x ? 1 : -1; a.wait = 34; if (a.move !== 'suck') w.furnace.opens(w); },
  };
}
/** The coals fall out of him, and he stuffs them back with his bare hands, all that he finds. */
export function stuffsItBack(): Script {
  return {
    len: 262, brief: [[36, 190]], beats: [{ at: 8, act: w => w.shove() }, { at: 40, act: w => w.set(w.stoker!, 'stuff') }, { at: 56, act: w => w.closer(w.stoker!, 30) }, { at: 60, act: w => w.set(w.hero, 'idle') }, { at: 160, act: w => w.whole() }, { at: 176, act: w => { w.mood = 'rage'; w.shove(); } }], done: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; w.furnace.settle(w); },
  };
}
/** He sits down as he sat there at the beginning, and warms his hands at himself, until there is nothing left to warm them. For a moment he stops shaking. */
export function fireGoesOut(run: boolean): Script {
  return {
    len: run ? 300 : 560, brief: [[0, 190]], beats: [{ at: 10, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'lower'); w.mood = 'cold'; } }, { at: 134, act: w => w.closer(w.stoker!, 30) }, ...(run ? [] : [{ at: 440, act: (w: World) => w.whole() }])], done: w => { w.set(w.hero, 'idle'); w.locked = false; w.mood = 'hope'; if (run) w.spoil(); else { rest(w); meanwhile(w, coldAnvil()); } },
  };
}
/** The last of them has fallen. An anvil stands there, and nobody at it. */
export function coldAnvil(): Script {
  return {
    len: 190, beats: [...[60, 100, 140].map((at, i) => ({ at, act: (w: World) => w.cue('vcount', w.cam + 700, [1, 1.18, 1.42][i]) }))], done: w => { w.mood = 'hope'; },
  };
}
/** He has hung the plate back and gone on with his work: one blow, and another. Then something answers from behind him, and he knows it by its sound, because he has made it. He holds out his hand for it, and he doesn't get it. So he begins to count. */
export function sevrinIntro(): Script {
  const he = (w: World) => w.sevrin!, blow = (at: number, i: number, hums: number) => [{ at, act: (w: World) => { he(w).move = ''; w.set(he(w), 'forges'); } }, { at: at + 23, act: (w: World) => { w.cue('vcount', he(w).x, [1, 1.18, 1.42][i]); if (hums) { w.say({ k: 'hums', n: hums }); w.say({ k: 'cue', name: 'knell', x: w.hero.x, pitch: 1.6, level: hums * .13 }); } } }];
  return {
    len: 452, brief: [[262, 340], [400, 452]], beats: [
      { at: 0, act: w => { he(w).face = 1; w.set(he(w), 'away'); w.lead = 214; w.say({ k: 'quiet' }); } }, { at: 60, act: w => w.closer(he(w), 48, 26) }, ...blow(76, 0, 0), ...blow(128, 1, 1), { at: 130, act: w => { w.lead = null; w.hero.vx = 0; w.set(w.hero, 'lower'); } },
      { at: 166, act: w => w.closer(w.hero, 26, 14) }, ...blow(178, 2, 3), { at: 270, act: w => { w.closer(he(w), 56, -26); he(w).move = ''; w.set(he(w), 'knows'); } }, { at: 300, act: w => { he(w).face = -1; } },
      { at: 366, act: w => w.whole() }, { at: 390, act: w => w.set(w.hero, 'idle') }, { at: 404, act: w => w.set(he(w), 'closes') }, { at: 420, act: w => { w.set(he(w), 'one'); w.voice('sevrin_one'); } },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); he(w).face = -1; w.set(he(w), 'idle'); he(w).wait = 12; w.mood = 'cold'; },
  };
}
/** When the light under the water begins, when he starts to speak out of it, when he comes up, and when the other one finds an answer. */
export const OATH = { glow: 170, from: 236, out: 645, answer: 212 };
/** The sea has put out his fire. He counts his dead, and one of them is missing. Behind his back something begins to burn under the water, and it speaks. */
export function counted(): Script {
  const { glow, from, out, answer } = OATH;
  return {
    len: out + answer + 268, brief: [[out - 60, out + 70]], beats: [
      { at: 20, act: w => w.cue('deep', w.hero.x) }, { at: 34, act: w => w.voice('sevrin_one') }, { at: 108, act: w => w.voice('sevrin_two') },
      { at: glow, act: w => { w.cue('gurgle', w.hero.x, .8); w.say({ k: 'quiet' }); } }, { at: from, act: w => w.voice('papa_vow') },
      ...[24, 80, 122, 170, 204, 236, 262, 284, 302, 318, 330].map(n => ({ at: Math.round(glow + n / 370 * (out - glow)), act: (w: World) => { const off = (n * 7 % 41 - 20) * (.4 + n / 500); w.say({ k: 'spark', x: w.hero.x + off, z: w.hero.z + n % 13 - 6, y: 1, dir: off < 0 ? -1 : 1, kind: 'water', big: false }); } })),
      { at: out - 40, act: w => { w.shake(5); w.cue('gdrag', w.hero.x); } },
      { at: out, act: w => { w.mood = 'rage'; w.flash(1); w.hot = 900; w.set(w.hero, 'burst'); w.hero.y = 1; w.hero.vy = 5.4; w.say({ k: 'melt', x: w.hero.x, z: w.hero.z, cold: true }); } },
      { at: out + 12, act: w => w.set(w.sevrin!, 'startle') }, { at: out + 56, act: w => w.voice('papa_vow2') },
      { at: out + answer, act: w => { w.set(w.sevrin!, 'idle'); w.voice('sevrin_counted'); } },
      { at: out + answer + 168, act: w => w.set(w.sevrin!, 'shout') },
    ], done: w => { w.mood = 'rage'; w.hot = 480; w.rage = Math.max(w.rage, 60); w.hero.y = 0; w.hero.vy = 0; w.set(w.hero, 'idle'); w.set(w.sevrin!, 'idle'); w.sevrin!.face = -1; w.sevrin!.wait = 20; },
  };
}
/** He takes the plate with the small hand out of a hand that can't close any more. Then nothing is left of the smith but slag, and from outside comes what no iron could hold. */
export function smallHand(): Script {
  return {
    len: 640, brief: [[0, 30], [90, 200]], beats: [
      { at: 0, act: w => { const h = w.hero; h.vx = 0; h.face = w.sevrin!.x > h.x ? 1 : -1; } }, { at: 12, act: w => w.set(w.hero, 'lower') }, { at: 96, act: w => w.set(w.sevrin!, 'crumble') },
      { at: 316, act: w => farCry(w, w.cam + 760) }, { at: 342, act: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.hero.face = 1; } },
      { at: 424, act: w => w.cue('whistle', w.cam + 20) }, { at: 458, act: w => { const h = w.hero; h.face = -1; w.mood = 'hope'; w.lad = new Lad(w, Math.max(20, w.cam - 20), 40); w.lad.go(h.x - 42, 40, 'smile', 2.95); } }, // he has waited long enough
    ], done: w => { w.set(w.hero, 'idle'); w.lad!.free(); },
  };
}
/** On his knees he holds out his hand, and in it lies a small one of iron (ends.ts). */
export function mercy(): Script {
  return {
    len: 170, brief: [[20, 120]], beats: [
      { at: 30, act: w => w.shove() },
      { at: 120, act: w => { w.hot = 0; w.set(w.hero, 'idle'); w.mood = 'cold'; } },
    ], done: w => sevrinEnds(w),
  };
}
/** He has reached his door. There is nothing behind it any more, but his hand is on it, and the sea lets go of him. The father only stands there and looks. He doesn't know yet what he has seen, and nobody tells him. */
export function atHisDoor(): Script {
  const side = (w: World) => w.hero.x < DOOR.at ? -1 : 1, stops = (w: World) => { w.lead = null; w.hero.vx = 0; w.hero.face = side(w) < 0 ? 1 : -1; w.set(w.hero, 'lower'); };
  return {
    len: 510, brief: [[0, 230]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.lead = DOOR.at + side(w) * Math.max(88, Math.min(150, Math.abs(w.hero.x - DOOR.at))); } }, { at: 46, act: w => w.closer({ x: DOOR.at + side(w) * 42, z: DOOR.kneels, y: 0 }, Math.min(46, 78 - w.hero.z)) },
      { at: 104, act: w => { if (Math.abs(w.hero.vx) < .3 && w.lead === null) stops(w); } }, { at: 150, act: stops }, { at: 404, act: w => w.whole() }, { at: 470, act: w => w.set(w.hero, 'idle') },
    ], done: w => { w.lead = null; if (w.hero.move !== 'idle') w.set(w.hero, 'idle'); },
  };
}
/** The bridge. Far ahead something with wings turns in the storm. */
export function bridgeIntro(): Script {
  return {
    len: 290, beats: [
      { at: 60, act: w => { w.storm.lit = 26; w.cue('thunder', w.cam + 500); } },
      { at: 130, act: w => w.cue('ycry', w.cam + 900, .8) },
      { at: 190, act: w => w.cue('kshriek', w.cam + 760) },
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(120); },
  };
}
/** Her birds are dead. The way to the end of the bridge is open, and from there somebody calls. */
export function pastHerWatch(): Script {
  return {
    len: 210, beats: [{ at: 70, act: w => w.cue('ycry', w.cam + 820, .8) }, { at: 90, act: w => { w.storm.lit = 26; w.cue('thunder', w.cam + 640); } }], done: w => { w.mood = 'cold'; },
  };
}
/** At the end of the bridge something stands that one could take for a black stone. Then it opens, and it has a face, and in its arms a cloth with nothing in it. She doesn't want to fight him, and he doesn't want to talk. */
export function veyraIntro(): Script {
  const she = (w: World) => w.veyra!;
  return {
    len: 502, brief: [[142, 230], [440, 502]], beats: [
      { at: 0, act: w => { w.set(she(w), 'shut'); w.say({ k: 'quiet' }); w.lead = 330; } }, { at: 88, act: w => { w.storm.lit = 26; w.cue('thunder', she(w).x + 300, .8); } }, { at: 96, act: w => w.closer(she(w), 46, -22) }, { at: 142, act: w => w.set(she(w), 'opens') },
      { at: 246, act: w => w.set(she(w), 'empty') }, { at: 312, act: w => { w.whole(); w.set(she(w), 'beg'); } }, { at: 326, act: w => w.voice('veyra_home') }, { at: 396, act: w => w.voice('papa_move') },
      { at: 446, act: w => { w.closer(she(w), 44); w.set(she(w), 'bar'); w.say({ k: 'stark' }); for (const s of [-1, 1]) w.storm.at(she(w).x + s * 82, 16, she(w), 13, 0); } }, { at: 492, act: w => w.whole() },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.set(she(w), 'idle'); she(w).wait = 30; w.mood = 'cold'; },
  };
}
/** Half of her strength is gone. She lands and looks at what she carries. Then she tells him the only thing he never wanted to hear. */
export function foundMine(): Script {
  return {
    len: 400, brief: [[0, 130]], beats: [
      { at: 0, act: w => { w.veyra!.y = 0; w.set(w.veyra!, 'look'); } }, { at: 26, act: w => w.shove() }, { at: 110, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } }, { at: 128, act: w => { const h = w.hero, v = w.veyra!, gap = h.x - v.x; v.face = gap > 0 ? 1 : -1; w.closer(v, 46, Math.abs(gap) < 220 ? gap / 2 : 0); } }, { at: 238, act: w => w.voice('veyra_found') },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He has reached her against all of her wind. Her hand is on him, and it holds nothing back. So she closes her wings around both of them and takes the light away. */
export function forgiveMe(): Script {
  return {
    len: 316, brief: [[110, 250]], beats: [
      { at: 4, act: w => w.set(w.veyra!, 'beg') }, { at: 14, act: w => { const h = w.hero, v = w.veyra!; w.closer({ x: (h.x + v.x) / 2, z: v.z, y: 0 }, 44); } }, { at: 124, act: w => w.set(w.veyra!, 'fold') }, { at: 162, act: w => { w.mother.dark = true; } }, { at: 206, act: w => w.whole() }, { at: 250, act: w => w.cue('yhum', w.hero.x + 200) },
    ], done: w => { const v = w.veyra!; w.set(w.hero, 'idle'); w.mood = 'cold'; w.rage = Math.max(w.rage, 50); w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.mother.dark = true; v.x = Math.min(930, w.hero.x + 170); v.wait = 90; v.poise = 0; w.set(v, 'idle'); },
  };
}
/** The light comes back and she is on her knees. What she says to him she says in the picture that follows (tale.ts, laid). */
export function putItDown(): Script {
  return {
    len: 175, brief: [[0, 120]], beats: [
      { at: 24, act: w => w.shove() },
      { at: 110, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 170, act: w => { w.veyra!.face = w.hero.x < w.veyra!.x ? -1 : 1; } },
    ], done: w => veyraEnds(w),
  };
}
/** Here the bridge ends. Her birds have nobody any more who tells them to be gentle, and nowhere else to go. */
export function galeComes(): Script {
  return {
    len: 190, brief: [[104, 190]], beats: [
      { at: 0, act: w => { w.lead = Math.max(w.hero.x, 8130); w.lad?.go(w.cam + 540, 6, 'start', 2.95); } }, { at: 70, act: w => { w.set(w.hero, 'idle'); w.hero.face = -1; } }, { at: 84, act: w => { w.cue('rfall', w.cam + 30, .8); w.shake(4); } },
      { at: 104, act: w => w.cue('kshriek', w.cam + 60) }, { at: 138, act: w => { w.cue('kshriek', w.cam + 580); w.storm.lit = 40; } },
    ], done: w => { w.lead = null; w.mood = 'rage'; w.locked = false; w.lad?.free(); w.lad?.stay(1); },
  };
}
/** For a moment the wind lies down. Then it takes hold of the bridge, because nobody holds it back any more. */
export function nobodyHolds(): Script {
  return {
    len: 330, brief: [[210, 286]], beats: [
      { at: 0, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; const h = w.hero; w.lad?.go(h.x + (w.lad.a.x < h.x ? -34 : 34), Math.max(4, h.z - 6)); } }, { at: 232, act: w => w.lad?.does(w, 'start', -1) },
      { at: 226, act: w => { w.mood = 'cold'; w.storm.lit = 40; w.cue('ybolt', w.hero.x - 200); w.cue('rbreak', w.hero.x - 160); w.shake(11); w.flash(.5); } }, { at: 250, act: w => { w.hero.face = -1; w.cue('rcrack', w.cam + 40); w.shake(5); } }, { at: 284, act: w => { w.cue('rbreak', w.cam + 60, .8); w.shake(9); } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He looks back. There is no bridge there any more. */
export function bridgeFalls(): Script {
  return {
    len: 176, brief: [[60, 142]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.lead = 190; } }, { at: 6, act: w => { w.cue('rfall', w.cam); w.shake(4); } }, { at: 70, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = -1; w.cue('rcrack', w.cam + 40); } },
      { at: 92, act: w => { w.ruin!.edge = 6; w.storm.lit = 30; w.cue('rbreak', w.cam + 30); w.shake(9); } }, { at: 118, act: w => { w.ruin!.edge = 44; w.cue('rfall', w.cam + 40); w.shake(6); } }, { at: 150, act: w => { w.hero.face = 1; } },
    ], done: w => { w.set(w.hero, 'idle'); w.ruin!.loose = true; },
  };
}
/** The storm has nothing left to take, and lies down. The boy says what he has been waiting to say all along. And it is true: he doesn't know whom he means.
 * Then it cries out there, and he lifts his head and goes. He has forgotten why he hunts it, only that he does. There is somebody else now who remembers it for him, and runs ahead. */
export function letsFind(): Script {
  const side = (w: World) => w.hero.x > w.lad!.a.x ? 1 : -1;
  return {
    len: 1240, brief: [[10, 110]], beats: [
      { at: 10, act: w => { w.set(w.hero, 'idle'); w.hero.vx = 0; w.storm.still(); } }, { at: 60, act: w => { w.mood = 'hope'; } }, { at: 110, act: w => w.cue('rfall', w.cam + 20, .7) },
      { at: 150, act: w => { const h = w.hero, l = w.lad!; l.go(h.x + (l.a.x < h.x ? -44 : 44), Math.max(4, h.z - 4), 'smile', 2.4); } }, { at: 300, act: w => { const h = w.hero, l = w.lad!; l.does(w, 'smile', h.x > l.a.x ? 1 : -1); w.voice('boy_find'); } },
      { at: 330, act: w => { w.hero.face = w.lad!.a.x > w.hero.x ? 1 : -1; } }, { at: 566, act: w => w.voice('papa_who') }, { at: 640, act: w => w.lad!.does(w, 'start', side(w)) }, { at: 700, act: w => w.lad!.does(w, 'sad') },
      { at: 880, act: w => farCry(w, w.cam + 760) }, { at: 904, act: w => { w.mood = 'cold'; w.hero.face = 1; w.lad!.does(w, 'start', 1); } }, { at: 1010, act: w => { w.lead = w.hero.x + 150; } }, { at: 1056, act: w => w.lad!.go(w.hero.x + 210, Math.max(4, w.hero.z - 6), 'point', 2.95) },
    ], done: w => { w.lead = null; w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** The water carries him. As long as he belongs to what lies underneath, it will. */
export function seaIntro(): Script {
  return {
    len: 330, beats: [
      { at: 40, act: w => w.cue('wade', w.hero.x) }, { at: 150, act: w => w.cue('nglow', w.cam + 520) },
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(110); },
  };
}
/** The village lies behind him, and it is quiet. Out there somebody groans, and he knows that groan. */
export function openWater(): Script {
  return {
    len: 260, beats: [{ at: 80, act: w => w.cue('obell', w.cam + 620, .9) }, { at: 170, act: w => w.cue('ocry', w.cam + 640, .9) }], done: w => { w.mood = 'cold'; },
  };
}
/** Four voices come out of the water, one after the other, and he has killed them all. Then what they belong to stands up. */
export function childIntro(): Script {
  return {
    len: 640, brief: [[126, 346], [474, 560]], beats: [
      { at: 0, act: w => { w.waif.up = 0; w.waif.show('fallen'); } }, { at: 6, act: w => { w.lead = 560; } },
      { at: 70, act: w => w.cue('deep', w.waif.x) }, { at: 110, act: w => { w.shake(5); w.cue('oshade', w.waif.x); } }, { at: 130, act: w => { w.waif.rising = 210; w.cue('orise', w.waif.x, .7); w.cue('obell', w.waif.x); } },
      { at: 210, act: w => { w.shake(4); w.cue('ochain', w.waif.x); } }, { at: 300, act: w => { w.waif.show('rise'); w.cue('oiron', w.waif.x); w.shake(4); } }, { at: 390, act: w => { w.waif.show('look'); w.cue('ostorm', w.waif.x); } },
      { at: 480, act: w => { w.waif.show('scream'); w.cue('ocry', w.waif.x, .8); w.shake(13); w.flash(.35); } }, { at: 590, act: w => w.waif.show('calm') },
    ], done: w => { w.waif.up = 1; w.waif.rising = 0; w.waif.show('calm'); w.mood = 'cold'; w.set(w.hero, 'idle'); w.child!.wait = 40; },
  };
}
/** Now he could end it. Then the water under them gets light, and it is an evening down there. */
export function finishIt(): Script {
  return {
    len: 330, beats: [
      { at: 0, act: w => w.waif.show('cry') }, { at: 20, act: w => w.cue('osob', w.waif.x) }, { at: 120, act: w => { w.waif.show('sing'); w.waif.once!.begun = true; w.cue('under', w.hero.x, 1.5); } }, { at: 160, act: w => { w.hero.face = 1; } },
    ], done: w => { w.waif.once!.begun = true; w.waif.show('sing'); w.set(w.hero, 'idle'); },
  };
}
/** His hand opens. In the water he bends down, and lays a stick into the sand. And because he does it, she does it too. */
export function letGo(): Script {
  return {
    len: 330, beats: [
      { at: 0, act: w => { const h = w.hero; h.y = 0; h.vx = 0; w.waif.once!.marks(h.x); w.waif.once!.lays(w); w.set(h, 'yield'); w.waif.show('look'); w.child!.move = ''; w.set(w.child!, 'idle'); } }, { at: 64, act: w => w.cue('osob', w.waif.x) },
      { at: 122, act: w => { w.set(w.hero, 'bare'); w.voice('papa_know'); } }, { at: 236, act: w => w.waif.show('calm') },
    ], done: w => { w.set(w.hero, 'bare'); w.waif.bare = 0; },
  };
}
/** He waits until she stands still. Then he hums, as he did every evening, and he gets as far as he always got. Nobody helps him. And then somebody does. */
export function heHums(): Script {
  return {
    len: 1190, beats: [
      { at: 0, act: w => { w.waif.bare = -1; w.voice('papa_hum2'); } }, { at: 130, act: w => w.waif.show('look') }, { at: 300, act: w => w.waif.show('cry') }, { at: 560, act: w => w.waif.show('sing') },
      { at: 690, act: w => { w.waif.show('open'); w.voice('child_sings'); } }, { at: 1036, act: w => w.waif.once!.run() }, { at: 1150, act: w => { w.flash(.9); w.cue('pact', w.hero.x, 1.4); } },
    ], done: w => { w.waif.bare = 0; w.over = true; w.say({ k: 'end' }); },
  };
}
/** Everything it had taken from him is his again. What it had built around her has nothing left to hold it up. */
export function whatIsLeft(): Script {
  return {
    len: 520, beats: [
      { at: 0, act: w => w.waif.waits(w) }, { at: 40, act: w => { w.waif.sinks = true; w.cue('osink', w.waif.x, .7); w.cue('deep', w.waif.x); w.shake(5); } }, { at: 120, act: w => { w.cue('ochain', w.waif.x, .8); w.shake(4); } }, { at: 190, act: w => { w.cue('obell', w.waif.x, .8); w.shake(3); } },
      { at: 318, act: w => w.voice('girl_looked') }, { at: 420, act: w => { w.waif.look = null; w.cue('wade', w.hero.x); } },
    ], done: w => { w.waif.up = 0; w.set(w.hero, 'bare'); w.waif.begin(w); },
  };
}
/** An arm's length. */
export function theyMeet(): Script {
  return {
    len: 96, beats: [{ at: 0, act: w => { w.set(w.hero, 'palm'); w.set(w.waif.small!, 'fly'); } }, { at: 40, act: w => w.cue('phuddle', w.hero.x) }],
    done: w => { w.over = true; w.say({ k: 'end' }); },
  };
}

/* ---------- the one who was here before him (keeper.ts) ---------- */
/** An arm's length. She has known the whole time that he would come. It is a long time since he has known why. */
export function sheIsHere(): Script {
  return {
    len: 70, beats: [{ at: 0, act: w => { w.say({ k: 'soon', pic: 'embrace' }); w.set(w.hero, 'offers'); w.set(w.waif.small!, 'reach'); w.cue('wade', w.hero.x); } }, { at: 58, act: w => w.say({ k: 'seen', pic: 'embrace' }) }],
    done: w => w.keeper!.boards(w),
  };
}
/** Who strikes down what stands here takes its place. The boy sees it first. He himself only pushes the boat away from him, and holds up his hand, and she takes it. */
export function itIsDue(): Script {
  return {
    len: 262, brief: [[0, 200]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.set(w.hero, 'leans'); w.set(w.lad!.a, 'sit'); w.cue('oshade', w.hero.x, .8); } }, { at: 34, act: w => { w.keeper!.comes(w); w.cue('ghands', w.hero.x); w.say({ k: 'soon', pic: 'parts' }); } },
      { at: 62, act: w => { const l = w.lad!.a; l.move = ''; w.set(l, 'start'); w.cue('boygasp', l.x); } }, { at: 70, act: w => { w.set(w.hero, 'struck'); w.cue('ggrab', w.hero.x); w.shake(8); } },
      { at: 124, act: w => { w.set(w.hero, 'upheld'); w.keeper!.drift = .34; } }, { at: 150, act: w => { w.keeper!.aboard = 'gt3'; w.cue('gdrag', w.hero.x); w.shake(4); } }, { at: 226, act: w => { w.keeper!.drift = 0; } }, { at: 250, act: w => w.say({ k: 'seen', pic: 'parts' }) },
    ], done: w => { w.over = true; },
  };
}
/** The boat goes home. Behind it something gets up, and it is the same as before; only that it wants nothing from them. It says what it has always said, and nobody understands it. It holds out its hand, as always, and the sea comes with it. She calls for her father. Then it takes its hand back, and goes where they can't see it. */
export function theyGoHome(): Script {
  return {
    len: 1130, brief: [[156, 352], [590, 716]], beats: [
      { at: 90, act: w => w.cue('deep', w.waif.x) }, { at: 130, act: w => { w.shake(4); w.cue('oshade', w.child!.x); } }, { at: 156, act: w => { const s = w.waif; s.x = w.child!.x; s.up = 0; s.show('fallen'); s.rising = 230; w.cue('orise', s.x, .7); w.cue('obell', s.x, .9); } }, { at: 240, act: w => { w.shake(3); w.cue('ochain', w.child!.x); } },
      { at: 262, act: w => { const l = w.lad!.a; l.move = ''; w.set(l, 'start'); w.keeper!.drift = .06; w.cue('boygasp', l.x); } }, { at: 330, act: w => { w.waif.show('rise'); w.cue('oiron', w.waif.x); w.shake(4); } }, { at: 410, act: w => w.waif.show('look') },
      { at: 470, act: w => { w.cue('voice_papa_here', w.waif.x, .46, 1.2); w.shake(5); } }, { at: 590, act: w => { w.waif.show('reach'); w.keeper!.touches(w); w.cue('orise', w.child!.x, .9); } }, { at: 606, act: w => w.keeper!.waves(w) }, { at: 628, act: w => w.voice('girl_scream') },
      { at: 700, act: w => { w.waif.show('pain'); const a = w.child!; a.move = ''; w.set(a, 'sinks'); w.keeper!.drift = .9; w.set(w.lad!.a, 'row'); } }, { at: 748, act: w => { w.waif.show('cry'); w.cue('osob', w.waif.x); } }, { at: 850, act: w => { w.waif.sinks = true; w.cue('osink', w.waif.x, .6, .8); w.cue('deep', w.waif.x, 1, .7); } }, { at: 960, act: w => w.say({ k: 'soon', pic: 'grows' }) },
    ], done: w => { w.waif.up = 0; w.over = true; w.say({ k: 'end' }); },
  };
}
/** Half of it is gone. The hand comes back up, but it doesn't strike. He holds his sword before him, and the hand stands up before him. He takes it down, and it falls. Then he cuts into the empty air, and gets out of the place where he stood. */
export function itListens(): Script {
  return {
    len: 380, brief: [[90, 166], [228, 345]], beats: [
      { at: 0, act: w => w.say({ k: 'quiet' }) }, { at: 34, act: w => { w.waif.show('scream'); w.cue('ocry', w.waif.x, .75); w.shake(11); } }, { at: 96, act: w => { const h = w.hero; h.y = 0; h.vy = 0; h.face = h.x < w.cam + 320 ? 1 : -1; w.set(h, 'idle'); w.waif.show('look'); w.mood = 'cold'; } },
      { at: 130, act: w => { w.braces = true; w.cue('cloth', w.hero.x); } }, { at: 228, act: w => { w.braces = false; w.set(w.hero, 'lower'); w.cue('adrag', w.hero.x, .8, .6); } },
      { at: 290, act: w => { w.hero.move = ''; w.set(w.hero, 'cut1'); } }, { at: 309, act: w => { const h = w.hero; h.face = -h.face as 1 | -1; w.set(h, 'roll'); } }, { at: 345, act: w => { const h = w.hero; h.face = -h.face as 1 | -1; w.set(h, 'idle'); w.waif.show('look'); } },
    ], done: w => { const h = w.hero; h.y = 0; if (!/^(idle|roll)$/.test(h.move)) w.set(h, 'idle'); w.mood = 'rage'; w.waif.show('calm'); w.keeper!.goesOn('fights'); },
  };
}
/** It has nothing left. It goes down on its knees, and what it wears tears open from the top to the bottom. There is light in it, and in the light somebody sits and sleeps, with a child in his arms. */
export function itKneels(): Script {
  return {
    len: 372, brief: [[0, 130], [190, 290]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.slow = 44; w.flash(.8); w.keeper!.quiet(w); const a = w.child!; a.move = ''; w.set(a, 'hurt'); w.waif.show('pain'); w.cue('ocry', w.waif.x, .8); w.shake(12); } }, { at: 40, act: w => { w.hero.y = 0; w.set(w.hero, 'idle'); w.waif.show('cry'); } },
      { at: 66, act: w => { w.waif.knees = KNEES.up; w.cue('osink', w.waif.x, .8); w.shake(5); } }, { at: 108, act: w => { w.cue('bknees', w.waif.x, .62, 1.5); w.cue('oslam', w.waif.x, .8, .5); w.shake(14); } }, { at: 124, act: w => { const a = w.child!; a.move = ''; w.set(a, 'limp'); } },
      { at: 150, act: w => { w.hero.face = w.hero.x < w.waif.x ? 1 : -1; w.set(w.hero, 'lower'); } }, { at: 168, act: w => w.say({ k: 'soon', pic: 'asleep' }) },
      { at: 200, act: w => { w.waif.show('sleeps'); w.cue('rip', w.waif.x, .7, 1.1); w.shake(3); } }, { at: 232, act: w => { w.cue('rip', w.waif.x, .6, 1.2); w.cue('eglow', w.waif.x, .7); } }, { at: 316, act: w => w.say({ k: 'seen', pic: 'asleep' }) },
    ], done: w => { const h = w.hero; h.y = 0; w.set(h, 'idle'); w.waif.up = w.waif.knees = KNEES.up; w.waif.show('sleeps'); w.mood = 'cold'; const a = w.child!; if (a.move !== 'limp') { a.move = ''; w.set(a, 'limp'); } w.keeper!.goesOn('open'); },
  };
}
/** He has come for this. Whoever sits in there opens his eyes, and he isn't a monster. Then the light goes out, and there is nothing in his arms. The sword stays where it is, and all of it goes down with him. */
export function itWasHe(): Script {
  return {
    len: 560, brief: [[0, 60], [120, 240], [372, 444]], beats: [
      { at: 0, act: w => { const h = w.hero, s = w.waif; w.say({ k: 'quiet' }); h.y = 0; h.vx = 0; h.face = h.x < s.x ? 1 : -1; w.keeper!.strikes = true; h.move = ''; w.set(h, 'pierces'); w.closer({ x: (h.x + s.x) / 2, z: KNEES.z, y: 0 }, 46); } },
      { at: 22, act: w => { w.waif.show('woken'); w.cue('thrust', w.hero.x, .8, 1.3); w.cue('flesh', w.waif.x, .8, 1.5); w.cue('knell', w.waif.x, .7, .7); w.shake(16); w.slow = 8; } }, { at: 34, act: w => w.say({ k: 'seen', pic: 'woke' }) },
      { at: 36, act: w => { const k = w.keeper!; k.strikes = false; k.stuck = { x: w.hero.x, face: w.hero.face }; w.whole(); w.waif.show('dark'); w.waif.sudden = true; w.set(w.hero, 'leaves'); } }, { at: 128, act: w => { w.set(w.hero, 'bare'); w.waif.knees = 0; w.waif.sinks = true; const a = w.child!; a.move = ''; w.set(a, 'sinks'); w.cue('osink', w.waif.x, .7); w.cue('deep', w.waif.x); w.shake(5); } },
      { at: 190, act: w => { w.cue('ochain', w.waif.x, .8); w.shake(4); } }, { at: 224, act: w => w.voice('demon_good') }, { at: 262, act: w => { w.cue('obell', w.waif.x, .8); w.shake(3); } },
      { at: 372, act: w => { w.keeper!.stuck = null; w.keeper!.bows(w); w.waif.look = w.waif.x; w.cuts(); } }, { at: 500, act: w => { w.waif.look = null; w.cuts(); } },
    ], done: w => { const k = w.keeper!; w.whole(); w.waif.look = null; w.waif.up = 0; k.strikes = false; k.stuck = null; if (k.part !== 'bows') k.bows(w); k.t = 0; w.hero.y = 0; w.set(w.hero, 'bare'); w.mood = 'hope'; },
  };
}

/* ---------- the same fight years later, and the other one is he (turned.ts) ---------- */
/** She comes over the water with his sword behind her. What gets up in front of her has got up like this before, and he remembers how it was to stand where she stands. It doesn't scream. It bends down to her. */
export function sheComes(): Script {
  return {
    len: 620, brief: [[136, 340], [396, 476]], beats: [
      { at: 0, act: w => { const h = w.hero; w.waif.up = 0; w.waif.show('fallen'); h.x = AWAY.comes; h.face = -1; } }, { at: 6, act: w => { w.lead = AWAY.stands; } },
      { at: 70, act: w => w.cue('deep', w.waif.x) }, { at: 110, act: w => { w.shake(5); w.cue('oshade', w.waif.x); } }, { at: 130, act: w => { w.waif.rising = 210; w.cue('orise', w.waif.x, .7); w.cue('obell', w.waif.x); } },
      { at: 210, act: w => { w.shake(4); w.cue('ochain', w.waif.x); } }, { at: 300, act: w => { w.waif.show('rise'); w.cue('oiron', w.waif.x); w.shake(4); } }, { at: 330, act: w => { w.hero.face = -1; w.set(w.hero, 'lower'); } }, { at: 396, act: w => { w.waif.show('look'); w.cue('ostorm', w.waif.x, 1, .5); } },
      { at: 506, act: w => { w.set(w.hero, 'idle'); w.cue('cloth', w.hero.x); } },
    ], done: w => { const h = w.hero; h.face = -1; w.set(h, 'idle'); w.waif.up = 1; w.waif.rising = 0; w.waif.show('look'); w.turned!.look = null; w.turned!.t = 0; },
  };
}
/** He has her in his fist, and he looks at her. The water under them turns into an evening, and then he isn't here any more: a girl of six hits him with a stick, he laughs, and she wants it once more. The second time it is a sword. */
export function heHoldsHer(): Script {
  return {
    len: 420, brief: [[0, 110], [210, 330]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.say({ k: 'soon', pic: 'twig' }); w.slow = 26; const a = w.child!; a.y = 0; a.move = ''; w.set(a, 'dives'); w.waif.show('deep'); } }, { at: 18, act: w => { w.cue('oshade', w.hero.x); w.turned!.goesUnder(w); } },
      { at: 62, act: w => { w.turned!.takesHer(w, w.child!); w.waif.show('look'); } }, { at: 96, act: w => { w.turned!.below.begun = true; w.cue('under', w.hero.x, 1.5, .7); } }, { at: 156, act: w => { w.waif.show('press'); w.cue('osob', w.waif.x); w.shake(3); } },
      { at: 214, act: w => { w.say({ k: 'seen', pic: 'twig' }); w.turned!.turnsAway(w); w.turned!.stabs(w); } }, { at: 219, act: w => { w.turned!.bleeds(w, w.child!); w.waif.show('pain'); } }, { at: 250, act: w => w.turned!.opens(w, w.child!) },
      { at: 290, act: w => { const h = w.hero; h.face = 1; h.y = 0; w.set(h, 'roll'); } }, { at: 318, act: w => { w.hero.face = -1; w.set(w.hero, 'idle'); w.waif.show('sing'); } }, { at: 328, act: w => { w.cue('voice_papa_here', w.waif.x, .46, 1.2); w.shake(4); } }, { at: 408, act: w => w.waif.show('look') },
    ], done: w => { const t = w.turned!, a = w.child!, h = w.hero; t.grip = 0; t.below.begun = true; if (h.y > 0) { h.y = 0; h.vy = 0; } h.face = h.x < a.x ? 1 : -1; w.set(h, 'idle'); if (!/^(lies|creeps)$/.test(a.move)) { a.move = ''; w.set(a, 'lies'); } w.waif.show('look', 60); t.goesOn('knows'); },
  };
}
/** Nothing is left of him that she could strike. What has grown on him goes back to where it came from, and so does the evening. She stands there, and the place is empty. It never is for long. */
export function nobodyLeft(): Script {
  return {
    len: 850, brief: [[0, 130], [206, 260], [350, 440]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.slow = 60; w.waif.show('cry'); w.cue('ocry', w.waif.x, .7, .8); const a = w.child!; a.move = ''; w.set(a, 'sinks'); } }, { at: 60, act: w => { w.set(w.hero, 'idle'); w.waif.show('fallen'); w.cue('osink', w.waif.x, .7); w.shake(6); } },
      { at: 110, act: w => { w.waif.sinks = true; w.cue('deep', w.waif.x); } }, { at: 170, act: w => { w.cue('ochain', w.waif.x, .8); w.shake(4); } }, { at: 210, act: w => { w.turned!.below.ends = true; } }, { at: 260, act: w => { w.cue('obell', w.waif.x, .8); w.set(w.hero, 'lower'); } }, { at: 350, act: w => w.turned!.goesDown(w) },
    ], done: w => { w.waif.up = 0; w.over = true; w.say({ k: 'lost' }); },
  };
}
/** He has come as far as something like him can come. The rest of it stays behind, and under his hand somebody stands up. */
export function fallsApart(): Script {
  return {
    len: 470, brief: [[0, 180], [330, 390]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.waif.show('cry'); const a = w.child!; a.move = ''; w.set(a, 'sinks'); w.set(w.hero, 'idle'); } }, { at: 40, act: w => { w.waif.sinks = true; w.cue('osink', w.waif.x, .7); w.cue('deep', w.waif.x); w.shake(5); } },
      { at: 90, act: w => { w.turned!.washes(w); } }, { at: 120, act: w => { w.cue('ochain', w.waif.x, .8); w.shake(4); } }, { at: 190, act: w => { w.cue('obell', w.waif.x, .8); w.shake(3); } }, { at: 200, act: w => { w.set(w.hero, 'idle'); w.hero.face = -1; } },
      { at: 330, act: w => w.turned!.standsUp(w, w.child!) }, { at: 400, act: w => w.cue('wade', w.turned!.man!.x) },
    ], done: w => { const h = w.hero; w.waif.up = 0; h.y = 0; h.face = -1; w.set(h, 'idle'); w.turned!.goesOn('man'); },
  };
}
/** He says to her what he said to her then, and now it is a voice. What she sees is the hand that was always held out like that. The sword is the last thing between them. */
export function sheKnows(): Script {
  return {
    len: 900, brief: [[0, 40], [318, 372], [440, 480]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.set(w.turned!.man!, 'bare'); w.hero.face = -1; w.set(w.hero, 'idle'); } }, { at: 46, act: w => { w.set(w.turned!.man!, 'offers'); w.say({ k: 'soon', pic: 'palm' }); } }, { at: 96, act: w => w.voice('papa_here') },
      { at: 222, act: w => { w.say({ k: 'seen', pic: 'palm' }); w.set(w.hero, 'yield'); } }, { at: 318, act: w => { w.turned!.nears = true; w.say({ k: 'soon', pic: 'arms' }); } }, { at: 372, act: w => { w.turned!.below.hugs = true; w.cue('phuddle', w.turned!.man!.x, 1, .5); } },
      { at: 470, act: w => { const t = w.turned!; w.say({ k: 'seen', pic: 'arms' }); t.below.hugs = false; t.look = w.cam; t.homewards = true; const h = w.hero; h.move = ''; w.set(h, 'wade'); h.step = 5; } }, // not in step with him
    ], done: w => { w.over = true; w.say({ k: 'end' }); },
  };
}

/* ---------- the run (run.ts): the same places, and nobody tells anything any more ---------- */
/** He walks in. Whoever sits there gets up first, and that takes `rises` ticks. */
export function stepsIn(rises = 0): Script {
  return {
    len: 64 + rises, brief: [[0, 64 + rises]], beats: [{ at: 0, act: w => { w.lead = w.hero.x + 78; } }, { at: 60, act: w => { w.lead = null; if (w.yoke) w.set(w.yoke, 'lift'); if (w.stoker) w.set(w.stoker, 'getup'); } }],
    done: w => { w.lead = null; w.set(w.hero, 'idle'); const k = w.yoke ?? w.stoker; if (k) w.set(k, 'idle'); },
  };
}
/** Half of a keeper is gone. It throws him back, and from here on it is angry. */
export function roused(): Script {
  return {
    len: 128, brief: [[0, 128]], beats: [
      { at: 8, act: w => w.shove() }, { at: 34, act: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; const k = w.giant ?? w.morrow ?? w.sevrin; if (k) w.set(k, k.who === 'giant' ? 'toll' : k.who === 'morrow' ? 'roar' : 'shout'); } },
      { at: 62, act: w => { if (w.veyra) { w.set(w.veyra, 'fold'); w.mother.dark = true; } } },
    ], done: w => { const k = w.giant ?? w.morrow ?? w.sevrin ?? w.veyra; if (!k) return; k.plan = []; k.poise = 0; w.set(k, 'idle'); k.wait = 26; if (w.veyra) k.x = w.hero.x + (w.hero.x > 500 ? -190 : 190); },
  };
}
/** A keeper has fallen, and what it had rises out of the ground. */
export function leavesIt(): Script {
  return { len: 170, brief: [[0, 170]], beats: [{ at: 20, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; } }], done: w => w.spoil() };
}
/** He looks at him, opens his hand and goes down. Nobody pushes him. */
export function laidDown(): Script {
  return {
    len: 400, brief: [[0, 230]], beats: [{ at: 24, act: w => w.shove() }, { at: 90, act: w => { const t = w.twin!; w.set(w.hero, 'idle'); w.mood = 'cold'; t.face = w.hero.x > t.x ? 1 : -1; } }, { at: 250, act: w => { w.mood = 'hope'; } }],
    done: w => { w.over = true; w.say({ k: 'end' }); },
  };
}
/* ---------- the night they came ---------- */
/** The door is broken, their house burns, and he has her hand. */
export function theyCame(): Script {
  return {
    len: 250, brief: [[0, 90]], beats: [
      { at: 4, act: w => { w.lead = 110; } }, { at: 30, act: w => { w.cue('toll', w.cam + 760, .8); } }, { at: 76, act: w => w.voice('girl_papa') }, { at: 128, act: w => { w.set(w.hero, 'down'); w.hero.face = -1; w.cue('pcrash', w.cam - 40, .9); w.shake(5); } },
      { at: 188, act: w => { w.hero.face = 1; } }, { at: 196, act: w => w.cue('plamp', w.cam + 600) },
    ], done: w => { w.set(w.hero, 'idle'); w.hero.face = 1; },
  };
}
/** The last house of the street comes down behind them, and every lantern turns round. He takes her in his arms. */
export function sheIsLight(): Script {
  return {
    len: 210, brief: [[0, 210]], beats: [
      { at: 0, act: w => { w.set(w.hero, 'down'); w.cue('pbeam', w.hero.x - 90); } }, { at: 34, act: w => { w.cue('pcrash', w.hero.x - 100); w.cue('pfire', w.hero.x - 100); w.shake(12); w.flash(.7); w.hero.face = -1; } },
      { at: 74, act: w => w.cue('palarm', w.cam - 30) }, { at: 100, act: w => { w.night!.gather(w); w.cue('palarm', w.cam - 60, .85); } },
      { at: 140, act: w => { w.set(w.hero, 'lift'); w.hero.face = 1; } }, { at: 158, act: w => { w.lead = w.hero.x + 90; } },
    ], done: w => { w.night!.gather(w); w.hero.face = 1; w.set(w.hero, 'held'); },
  };
}
/** Here lay their boat. */
export function noBoat(): Script {
  return {
    len: 560, brief: [[160, 396]], beats: [
      { at: 0, act: w => { w.set(w.hero, 'held'); w.lead = w.hero.x + 40; } }, { at: 60, act: w => { w.set(w.hero, 'held'); w.cue('wade', w.hero.x + 140); } },
      { at: 170, act: w => { w.set(w.hero, 'down'); w.hero.face = -1; w.cue('palarm', w.cam); } }, { at: 200, act: w => w.night!.rise(w) }, { at: 250, act: w => { w.hero.face = 1; w.set(w.hero, 'shield'); w.shake(3); } },
      { at: 350, act: w => { w.cue('hcatch', w.hero.x); w.shake(7); w.flash(.4); w.set(w.hero, 'reach'); } }, { at: 366, act: w => w.voice('girl_papa') },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Behind the last anvil the counting is so loud that the floor shakes. The first thing he sees of it comes down in front of him. */
export function millIntro(): Script {
  return {
    len: 250, beats: [{ at: 4, act: w => { w.lead = 168; } }, { at: 192, act: w => { w.set(w.hero, 'guard'); } }], done: w => { w.mood = 'cold'; w.lead = null; w.set(w.hero, 'idle'); },
  };
}
/** The moulds stand in a row, and everything holds still. The last one is only half as long as the others. */
export function oneIsSmall(): Script {
  return {
    len: 410, beats: [
      { at: 0, act: w => { w.mill!.still = true; w.mood = 'cold'; w.lead = MILL.row[3] - 30; } }, { at: 128, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = 1; } }, { at: 168, act: w => w.set(w.hero, 'lower') },
      { at: 210, act: w => { w.cue('under', w.hero.x); } }, { at: 330, act: w => { w.set(w.hero, 'idle'); } },
    ], done: w => { w.mill!.still = false; w.lead = null; w.mood = 'rage'; w.set(w.hero, 'idle'); },
  };
}
/** Before a closed gate somebody hauls at a chain. He can't see what hangs on it. */
export function ramWakes(): Script {
  return {
    len: 330, brief: [[182, 272]], beats: [
      { at: 0, act: w => { w.locked = true; w.lead = 5448; w.hero.hp = w.hero.max; w.say({ k: 'mend', x: w.hero.x, z: w.hero.z }); w.mill!.ram.wake(w); } }, { at: 96, act: w => w.cue('chaul', RAM.gate) }, { at: 110, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = 1; } }, { at: 150, act: w => w.cue('clift', RAM.gate) },
      { at: 200, act: w => w.mill!.ram.drop() }, { at: 211, act: w => { w.flash(.4); w.shove(); } }, { at: 262, act: w => { w.set(w.hero, 'idle'); w.cue('cpant', RAM.gate); } },
    ], done: w => { w.up = true; w.wave = 4; w.lead = null; w.set(w.hero, 'idle'); w.mill!.ram.begin(); },
  };
}
/** The iron is in pieces, the chain is slack, and for the first time his hands are empty. The father lets his sword sink. Nobody has ever done that before him, and he takes hold of the gate. */
export function letsGo(): Script {
  return {
    len: 430, brief: [[0, 110], [330, 400]], beats: [
      { at: 0, act: w => { w.mill!.ram.free = 0; } }, { at: 14, act: w => { w.cue('chainbreak', RAM.gate); w.cue('hchain', RAM.gate); w.shake(6); } }, { at: 70, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; w.cue('cpant', RAM.gate); } }, { at: 150, act: w => w.cue('crelief', RAM.gate) },
      { at: 210, act: w => w.set(w.hero, 'lower') }, { at: 330, act: w => { w.set(w.hero, 'idle'); w.mill!.ram.gate = 0; w.cue('chaul', RAM.gate); w.cue('cgate', RAM.gate); w.shake(4); } },
    ], done: w => { w.locked = false; w.mood = 'hope'; w.set(w.hero, 'idle'); },
  };
}
/** He holds the gate up until the father is through. Then he lets it down behind him and sits down before it. */
export function heHolds(): Script {
  return {
    len: 420, brief: [[0, 250]], beats: [
      { at: 0, act: w => { w.lead = RAM.gate - 6; } }, { at: 96, act: w => { w.lead = null; w.hero.x = RAM.gate - 6; w.mill!.ram.through = 0; w.set(w.hero, 'walk'); } }, { at: 176, act: w => { w.set(w.hero, 'under'); } },
      { at: 214, act: w => { w.mill!.ram.shut = 0; w.cue('cgate', RAM.gate); } }, { at: 236, act: w => { w.cue('cslam', RAM.gate, 1.3); w.shake(5); } }, { at: 262, act: w => w.cue('crelief', RAM.gate) },
    ], done: w => { w.over = true; w.say({ k: 'cleared' }); },
  };
}
/** He has let the last of the air of the yard go with him. */
export function goesDown(): Script {
  return {
    len: 300, brief: [[0, 110]], beats: [
      { at: 0, act: w => { w.hero.y = 262; w.hero.vy = -1.6; w.set(w.hero, 'idle'); w.sunk!.to = { x: 168, y: 128, v: .7 }; w.cue('seaplunge', w.hero.x); w.shake(4); } }, { at: 150, act: w => { w.sunk!.to = { x: 206, y: 112, v: .5 }; } },
    ], done: w => { w.mood = 'cold'; w.sunk!.to = null; w.hero.y = Math.min(w.hero.y, 200); w.set(w.hero, 'idle'); },
  };
}
/** It has opened its hand. He goes up faster than anything that wants to hold him, and with him go all those he has cut loose. */
export function goesUp(): Script {
  return {
    len: 124, brief: [[0, 124]], beats: [{ at: 20, act: w => w.cue('eglow', w.hero.x, 1.3) }, { at: 64, act: w => { w.cue('seaplunge', w.hero.x); w.shake(9); } }, { at: 82, act: w => w.flash(.9) }], done: w => { w.over = true; w.say({ k: 'cleared' }); },
  };
}
/** Under one of the gratings floats a small boat of wood. He knows who carved the notches into it, because he held the knife with her. */
export function herBoat(): Script {
  return {
    len: 330, brief: [[120, 170]], beats: [
      { at: 0, act: w => { w.sunk!.to = { x: SUNK.boat - 24, y: DEPTH.air, v: .5 }; w.hero.face = 1; w.set(w.hero, 'drink'); w.say({ k: 'quiet' }); } }, { at: 130, act: w => { w.sunk!.boat = 0; w.cue('seaair', SUNK.boat, .8); w.cue('under', SUNK.boat); w.flash(.16); } },
    ], done: w => { w.sunk!.boat = Math.max(0, w.sunk!.boat); w.sunk!.to = null; w.mood = 'hope'; w.set(w.hero, 'drink'); },
  };
}
/** The great drain. Something behind it has stopped moving, because he has. */
export function itHears(): Script {
  return {
    len: 420, brief: [[66, 150], [188, 292], [346, 404]], beats: [
      { at: 0, act: w => { const s = w.sunk!; w.locked = true; s.to = { x: BARS.at[0] - 70, y: 96, v: .6 }; w.hero.hp = w.hero.max; s.air = 100; w.say({ k: 'mend', x: w.hero.x, z: 0 }); w.mood = 'cold'; } }, { at: 70, act: w => { w.sunk!.eel.pass(w, 1, true); } },
      { at: 190, act: w => { const e = w.sunk!.eel; e.x = SUNK.drain; e.y = DEPTH.drain; e.dir = 1; e.far = false; e.state = 'peers'; e.t = 0; w.set(e.a, 'idle'); w.set(e.a, 'peer'); w.shake(5); } }, { at: 214, act: w => { w.hero.face = 1; w.sunk!.to = { x: BARS.at[0] - 86, y: 104, v: .7 }; } },
      { at: 270, act: w => { const e = w.sunk!.eel; e.state = 'sucks'; e.t = 0; w.set(e.a, 'swallow'); w.cue('eelcry', SUNK.drain); w.shake(11); w.flash(.25); } }, { at: 350, act: w => { const e = w.sunk!.eel; e.state = 'gone'; e.x = -999; w.set(e.a, 'idle'); w.sunk!.eel.shut[0] = 1; w.cue('seagate', BARS.at[0]); w.shake(8); } },
    ], done: w => { const s = w.sunk!; w.locked = w.up = true; w.wave = 4; s.to = null; s.boat = Math.max(0, s.boat); s.eel.state = 'gone'; s.eel.x = -999; s.eel.begin(); w.set(w.hero, 'idle'); },
  };
}
/** He has no air left, and it comes back. But those he has cut loose have not gone far. They hold on to it, and then to him. */
export function theyHold(): Script {
  const row = [0, 1, 2, 3, 4];
  return {
    len: 820, brief: [[150, 480]], beats: [
      { at: 0, act: w => { const s = w.sunk!; s.air = 0; s.to = { x: SUNK.drain - 60, y: 128, v: .5 }; w.mood = 'cold'; w.cue('seachoke', w.hero.x); w.set(w.hero, 'choke'); } }, { at: 96, act: w => { w.cue('gurgle', w.hero.x); w.hero.face = 1; } }, { at: 150, act: w => { w.sunk!.to = null; w.set(w.hero, 'drift'); } }, { at: 176, act: w => w.sunk!.eel.comes(w) },
      { at: 262, act: w => { w.sunk!.grip(w); w.cue('seachoir', w.cam + 420, .9); } }, ...row.map(i => ({ at: 270 + i * 13, act: (w: World) => w.cue('seagrab', w.cam + 400 + i * 40, .9 + i * .05) })), { at: 344, act: w => { w.set(w.sunk!.eel.a, 'hung'); w.shake(12); w.cue('eelcry', w.cam + 460, 1.1); w.sunk!.eel.shut = [0, 0]; } },
      { at: 420, act: w => { w.set(w.sunk!.eel.a, 'dying'); w.sunk!.back = 0; w.cue('eelthrash', w.cam + 520); w.shake(7); } }, { at: 520, act: w => { w.sunk!.lift = 0; w.cue('seachoir', w.hero.x); } }, { at: 640, act: w => w.cue('seachoir', w.hero.x, 1.12) },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He has waited for him where it is warm. At first he sees only something big and dark that comes out of the water. */
export function foundHim(): Script {
  return {
    len: 268, brief: [[20, 150]], beats: [
      { at: 0, act: w => { w.hero.vx = 0; w.hero.face = 1; } }, { at: 26, act: w => w.lad!.does(w, 'start', -1) }, { at: 76, act: w => w.lad!.does(w, 'smile', -1) },
      { at: 98, act: w => w.lad!.go(w.hero.x + 30, Math.max(5, w.hero.z - 4), 'smile', 2.95) }, { at: 150, act: w => w.set(w.hero, 'stay') }, { at: 236, act: w => w.lad!.go(MART.ears[0] + 40, 10, 'listen', 1.5) },
    ], done: w => { w.set(w.hero, 'idle'); if (w.lad!.a.move !== 'listen') w.lad!.go(MART.ears[0] + 40, 10, 'listen', 1.5); w.yard!.later(420, q => { if (q.lad!.a.move === 'listen' && q.market?.part === 'stalls' && !q.market.woken) q.lad!.free(); }); },
  };
}
/** He stands there with his hand on it, and waits for something in him to answer. Nothing does. So he lays her back and goes on. Only the boy hears how glad she was, and would like to give her to him.
 * Then somebody comes who would never put anything back. When she laughs in that one's hands he turns round after all, and doesn't know why. */
export function notHis(): Script {
  const it = (w: World) => w.market!.hoard;
  return {
    len: 966, brief: [[408, 640], [834, 950]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.set(w.hero, 'hark'); } }, { at: 124, act: w => w.set(w.hero, 'idle') }, { at: 150, act: w => { w.hero.face = 1; w.lead = MART.again; } }, { at: 206, act: w => w.lad!.go(MART.hers + 26, 9, 'listen', 1.5) }, // he lets him go ahead first
      { at: 302, act: w => w.lad!.does(w, 'smile', -1) }, { at: 356, act: w => w.lad!.does(w, 'give', 1) }, { at: 392, act: w => { w.cue('chime', MART.heap, .7); w.shake(1); } }, { at: 410, act: w => { it(w).a.move = ''; w.set(it(w).a, 'peek'); w.cue('creak', MART.heap); } },
      { at: 432, act: w => w.lad!.does(w, 'start', -1) }, { at: 468, act: w => w.lad!.go(MART.again + 34, 8, 'hide', 2.95) }, { at: 486, act: w => { it(w).goes = MART.hers - 60; } },
      { at: 568, act: w => { it(w).goes = null; it(w).a.x = MART.hers - 60; w.set(it(w).a, 'takes'); w.lead = null; w.hero.vx = 0; w.hero.x = MART.again + 46; w.closer(it(w).a, 36); } }, { at: 594, act: w => { const t = w.yard!.get('hers') ?? w.yard!.things.find(q => q.name === 'hers'); if (t) { t.pic = 'conch1'; t.still = true; } w.cue('mpick', MART.hers); } },
      { at: 642, act: w => { w.set(it(w).a, 'hears'); w.voice('wife_laugh', true); } }, { at: 686, act: w => { w.lead = null; w.set(w.hero, 'lower'); w.hero.face = -1; w.closer(w.hero, 26, -12); } }, { at: 770, act: w => w.closer(it(w).a, 36) }, { at: 778, act: w => w.cue('hoardlaugh', it(w).a.x) },
      { at: 834, act: w => w.set(it(w).a, 'stows') }, { at: 872, act: w => { w.set(it(w).a, 'wakes'); w.closer(it(w).a, 58); w.set(w.hero, 'idle'); w.shove(); } }, { at: 926, act: w => w.whole() },
    ], done: w => { const h = w.hero, t = w.yard!.things.find(q => q.name === 'hers'); if (t) { t.pic = 'conch1'; t.still = true; } it(w).goes = null; it(w).a.x = MART.hers - 60; h.x = Math.max(h.x, MART.again - 30); h.face = -1; h.hp = h.max; w.say({ k: 'mend', x: h.x, z: h.z }); w.market!.hunts(w); },
  };
}
/** What he has looked for in all of them, all his life. It was in the smallest one, and it is a child who can whistle. So he tries whether he still can. And out in the street somebody answers him. */
export function hisOwn(): Script {
  const he = (w: World) => w.market!.hoard.a, does = (m: string) => (w: World) => w.set(he(w), m);
  return {
    len: 652, brief: [[0, 240]], beats: [
      { at: 10, act: w => w.shove() }, { at: 74, act: w => { w.set(w.hero, 'lower'); w.mood = 'cold'; } }, { at: 96, act: w => { w.closer(he(w), 38, he(w).face * 46); w.set(he(w), 'seeks'); } }, { at: 168, act: does('keeps') }, { at: 214, act: does('heeds') },
      { at: 236, act: w => w.voice('lost_whistle', true) }, { at: 402, act: does('keeps') }, { at: 424, act: w => w.say({ k: 'cue', name: 'whistle', x: he(w).x, pitch: .58, level: 1.5 }) },
      { at: 500, act: w => { const l = w.lad, a = l?.a; if (!l || !a || l.away) return; l.does(w, 'idle', he(w).x > a.x ? 1 : -1); if (a.x > w.cam + 20 && a.x < w.cam + 620) w.closer(a, 22, a.face * -30); } }, { at: 526, act: w => w.lad?.does(w, 'whistle') },
      { at: 576, act: w => { w.closer(he(w), 38, he(w).face * 46); w.set(he(w), 'heeds'); } },
    ], done: w => { w.set(w.hero, 'idle'); w.market!.wins(w); },
  };
}
