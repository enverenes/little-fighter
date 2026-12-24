// The scenes that run on the street itself, between two fights or in the middle of one. No words on screen, only what is heard and seen.
import { BARS, DEPTH, SUNK } from './breath';
import { MILL, RAM } from './hammer';
import { DEN, MART, RAFT, REED } from './kin';
import { GRAVE, meanwhile, morrowEnds, rest, sevrinEnds, underTheBell, veyraEnds } from './ends';
import { Lad } from './lad';
import { Surf } from './surf';
import { note, until } from './tune';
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
/** There is nothing left of her to bury but her shawl. He hums what he hummed every evening, and he doesn't get any further than the middle. Then the bell rings again, as it did that night, and he goes where it rings. */
export function overHer(): Script {
  return {
    len: 700, beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.lead = GRAVE - 58; } }, { at: 74, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'lower'); } }, { at: 124, act: w => w.voice('papa_hum') },
      { at: 616, act: w => { w.cue('toll', w.cam + 760, .8); w.shake(3); } }, { at: 660, act: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; } },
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
    len: 84, beats: [{ at: 0, act: w => { w.hero.x = 22; w.lead = REED.from + 16; } }, { at: 30, act: w => w.cue('birds', w.hero.x + 300, .94) }], done: w => { w.lead = null; w.set(w.hero, 'idle'); },
  };
}
export function wreckIntro(): Script {
  return {
    len: 230, beats: [], done: w => { w.mood = 'hope'; w.set(w.hero, 'idle'); w.weary(150); },
  };
}
/** A child with a lantern sits in the dark and calls him. He walks up to her. The second time it is no child any more. */
export function notHer(): Script {
  return {
    len: 560, beats: [
      { at: 4, act: w => { w.mood = 'hope'; w.lead = w.mender!.x - 84; } },
      { at: 40, act: w => w.voice('girl_papa') },
      { at: 230, act: w => { w.mood = 'cold'; } },
      { at: 270, act: w => w.voice('false_papa') },
      { at: 380, act: w => w.set(w.mender!, 'rise') },
      { at: 460, act: w => w.shove() },
      { at: 520, act: w => w.set(w.hero, 'idle') },
    ], done: w => { w.met = true; w.mood = 'cold'; w.set(w.mender!, 'idle'); w.mender!.wait = 40; w.set(w.hero, 'idle'); },
  };
}
/** Half of her net is cut through. She cries out, and every light in the ship goes out. */
export function lightsOut(): Script {
  return {
    len: 140, beats: [
      { at: 50, act: w => { w.mender!.y = 0; w.set(w.mender!, 'wail'); } },
      { at: 62, act: w => { w.snare.dark = 1; w.shove(); } },
    ], done: w => { w.set(w.hero, 'idle'); },
  };
}
/** Only wet rope and a small lantern. Then the bell, far away. It rang on that night too, before anybody could have seen them coming. */
export function onlyANet(): Script {
  return {
    len: 130, beats: [
      { at: 10, act: w => w.shove() },
      { at: 90, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
    ], done: w => { rest(w); w.yard!.later(200, q => { q.mood = 'rage'; q.cue('toll', q.cam + 760); q.shake(4); }); },
  };
}
/** He who rings the bell hears somebody coming, and he knows for whom he rang it. */
export function churchIntro(): Script {
  return {
    len: 400, beats: [
      { at: 110, act: w => w.voice('boss_fear') },
      { at: 280, act: w => { w.set(w.giant!, 'toll'); } },
    ], done: w => { w.giant!.wait = 30; },
  };
}
/** The bell cracks. He says what they promised him for it, that night. */
export function heRang(): Script {
  return {
    len: 690, beats: [
      { at: 14, act: w => w.shove() },
      { at: 96, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 120, act: w => w.voice('boss_rang') },
      { at: 410, act: w => { w.mood = 'rage'; w.flash(.8, true); w.set(w.hero, 'howl'); } },
      { at: 486, act: w => w.begin() },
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
    len: 250, beats: [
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
    len: n + 312, beats: [
      { at: 0, act: w => { w.lead = at + 20; w.say({ k: 'quiet' }); w.lad!.go(at + 88, 26, 'idle', 2.5); } }, { at: n, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'weighs'); } }, { at: n + 11, act: w => { w.raft!.wood = 'held'; w.cue('twig', at, .7); } }, { at: n + 96, act: w => w.lad!.does(w, 'idle', -1) },
      { at: n + 146, act: w => { w.hero.face = -1; w.set(w.hero, 'drives'); } }, { at: n + 154, act: w => { w.raft!.wood = 'driven'; w.cue('wood', at, 1.5); } }, { at: n + 186, act: w => { w.raft!.jolt = 6; w.raft!.hits = true; w.cue('wood', at, 1.1); w.cue('clack', at, .8); w.shake(3); } },
      { at: n + 215, act: w => w.raft!.breaks(w) }, { at: n + 221, act: w => w.lad!.does(w, 'start', -1) }, { at: n + 270, act: w => w.lad!.does(w, 'idle', -1) },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.raft!.finds(w); },
  };
}
/** He has it in his hand, nearly. There is no window, and there is no house around it. */
export function noWindow(): Script {
  return {
    len: 330, beats: [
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
/** All the time he was afraid that somebody could hear him. Now somebody has. It comes from far out, and the fallen bell hums with it. Then something rattles under the bell (ends.ts). */
export function bellFalls(): Script {
  return {
    len: 620, beats: [
      { at: 24, act: w => w.shove() }, { at: 140, act: w => w.set(w.hero, 'idle') }, { at: 176, act: w => w.voice('boss_heard') },
      { at: 350, act: w => farCry(w, w.cam + 760) }, { at: 374, act: w => w.say({ k: 'cue', name: 'toll', x: w.giant!.x, pitch: .5, level: .4 }) }, { at: 396, act: w => { w.mood = 'cold'; w.hero.face = 1; } },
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
/** Quiet at last. And then he hears it again, from below, from under the water: somebody knocks, the way somebody knocked on his wall for three years. This time he doesn't tell anybody to be quiet. */
export function onlyDown(): Script {
  return {
    len: 480, beats: [
      { at: 50, act: w => w.cue('jdoor', w.cam + 700, .8) }, ...Array.from({ length: 5 }, (_, i) => ({ at: 140 + Math.round(until(i) * 60), act: (w: World) => w.say({ k: 'cue', name: 'tapwall', x: w.cam + 560, pitch: note(i), level: .55 }) })),
      { at: 230, act: w => { w.set(w.hero, 'idle'); w.hero.face = 1; w.mood = 'hope'; } },
    ], done: w => { w.mood = 'hope'; },
  };
}
/** Black water, a hole in a floor, a hand on its edge. He has been here before. */
export function climbsOut(): Script {
  return {
    len: 120, beats: [{ at: 0, act: w => { w.set(w.hero, 'climb'); w.cue('gurgle', w.hero.x); w.wet(w.hero.x, 0, 4); } }, { at: 30, act: w => w.wet(w.hero.x + 8, 0, 10) }], done: w => { w.set(w.hero, 'idle'); w.weary(150); },
  };
}
/** It isn't her. It is a boy, and he is just as frightened. He tells him who knocked, and what she taught him, and where it stopped. */
export function whoKnocked(): Script {
  const lad = (w: World) => w.lad!;
  return {
    len: 1150, beats: [
      { at: 0, act: w => { w.lead = DEN.walls[1] + 82; } }, { at: 44, act: w => lad(w).go(DEN.bunk, 0, 'hide', 2.95) }, { at: 156, act: w => { w.lead = null; w.hero.vx = 0; w.hero.face = 1; w.set(w.hero, 'idle'); } }, { at: 196, act: w => w.set(w.hero, 'lower') },
      { at: 236, act: w => lad(w).go(DEN.walls[1] + 150, 12) }, { at: 316, act: w => w.voice('boy_knock') }, { at: 330, act: w => lad(w).does(w, 'knock', -1) },
      { at: 556, act: w => lad(w).does(w, 'listen', -1) }, { at: 580, act: w => w.voice('boy_hum') }, { at: 858, act: w => lad(w).does(w, 'idle', -1) }, { at: 866, act: w => w.voice('boy_end') }, { at: 1010, act: w => lad(w).does(w, 'sad', -1) },
    ], done: w => { w.lead = null; w.hero.face = 1; w.set(w.hero, 'idle'); lad(w).a.x = DEN.walls[1] + 150; lad(w).a.z = 12; lad(w).does(w, 'idle', -1); w.mood = 'hope'; w.den!.sings(w); },
  };
}
/** He hums it, and he stops at the same note. The boy looks at him. Then he says when it was, and that nobody has let her out: she was taken. And through the hole in her wall comes what he believes to be the one who took her. */
export function theSame(): Script {
  const lad = (w: World) => w.lad!;
  return {
    len: 1190, beats: [
      { at: 0, act: w => { w.hero.face = lad(w).a.x > w.hero.x ? 1 : -1; w.set(w.hero, 'lower'); } }, { at: 20, act: w => w.voice('papa_hum0') }, { at: 346, act: w => { const h = w.hero, a = lad(w).a; lad(w).go(h.x + (a.x > h.x ? 38 : -38), Math.max(4, h.z - 4)); } }, { at: 384, act: w => w.voice('boy_stop') },
      { at: 520, act: w => lad(w).does(w, 'point', -1) }, { at: 540, act: w => w.voice('boy_night') }, { at: 640, act: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.hero.face = -1; } }, { at: 800, act: w => farCry(w, w.cam - 60) }, { at: 824, act: w => lad(w).does(w, 'start', -1) }, { at: 852, act: w => lad(w).go(w.hero.x + 47, w.hero.z + 3, 'hide', 2.95) },
      { at: 1080, act: w => w.cue('jkeys', DEN.door) }, { at: 1110, act: w => w.cue('jstep', DEN.door) }, { at: 1122, act: w => { lad(w).does(w, 'start', 1); w.hero.face = 1; w.set(w.hero, 'idle'); } }, { at: 1146, act: w => w.cue('jstep', DEN.door) },
    ], done: w => { w.hero.face = 1; w.set(w.hero, 'idle'); lad(w).free(); w.den!.comes(w); },
  };
}
/** He knows him. For three years there was nobody else. */
export function morrowIntro(): Script {
  return {
    len: 440, beats: [
      { at: 6, act: w => { w.lead = 214; } },
      { at: 80, act: w => w.cue('gwheel', w.morrow!.x) },
      { at: 176, act: w => w.voice('morrow_back') },
      { at: 330, act: w => w.set(w.morrow!, 'roar') },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.set(w.morrow!, 'idle'); w.morrow!.wait = 34; w.mood = 'cold'; },
  };
}
/** He knows who let her down, and it wasn't him. */
export function notMe(): Script {
  return {
    len: 610, beats: [
      { at: 14, act: w => w.shove() },
      { at: 100, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 126, act: w => w.voice('morrow_quiet') },
      { at: 412, act: w => { w.mood = 'rage'; w.flash(.8, true); w.set(w.hero, 'howl'); } },
      { at: 506, act: w => { w.set(w.hero, 'idle'); w.set(w.morrow!, 'roar'); } },
    ], done: w => { w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.set(w.hero, 'idle'); w.morrow!.poise = 0; w.set(w.morrow!, 'idle'); w.morrow!.wait = 24; },
  };
}
/** He lets the blade sink. The one on his knees holds out a key. */
export function theKey(): Script {
  return {
    len: 70, beats: [{ at: 30, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; } }], done: w => morrowEnds(w, true),
  };
}
/** Nobody asks him to stop any more. */
export function enough(): Script {
  return {
    len: 150, beats: [{ at: 60, act: w => w.set(w.hero, 'idle') }, { at: 120, act: w => w.cue('sob', w.cam + 40) }], done: w => { w.mood = 'cold'; if (w.lad) w.lad.shy = true; morrowEnds(w, false); },
  };
}
/** What lies behind this gate is nothing for him. He is to wait here, where it is warm. */
export function stayHere(): Script {
  return {
    len: 236, beats: [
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
/** At the end of the corridor somebody kneels with his back to the way out. He hears Morrow's chain on the father's arm, and he knows that sound. */
export function hisChain(): Script {
  return {
    len: 372, beats: [
      { at: 4, act: w => { w.mood = 'cold'; w.lead = w.yoke!.x - 172; } }, { at: 118, act: w => w.cue('hchain', w.hero.x) }, { at: 136, act: w => { w.lead = null; w.set(w.hero, 'idle'); } },
      { at: 158, act: w => { w.yoke!.face = w.hero.x > w.yoke!.x ? 1 : -1; w.set(w.yoke!, 'lift'); } }, { at: 282, act: w => w.set(w.yoke!, 'roar') },
    ], done: w => { w.up = true; w.lead = null; w.set(w.hero, 'idle'); w.set(w.yoke!, 'idle'); w.yoke!.wait = 34; },
  };
}
/** He can't fight like this. He carries his brother to the wall, unties the rope and lays him down, as carefully as if he could wake him. */
export function laysHimDown(): Script {
  return {
    len: 420, beats: [
      { at: 8, act: w => w.shove() }, { at: 56, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } }, { at: 60, act: w => { const y = w.yoke!; w.bond.lead(w, y.x + (y.x > w.cam + 320 ? 26 : -26), 8, .95, 'walk', 'lay'); } },
    ], done: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 35); w.bond.settle(w); },
  };
}
/** The iron falls out of his hand. There is only one place he wants to be. */
export function bothOfThem(run: boolean): Script {
  return {
    len: run ? 400 : 640, beats: [
      { at: 10, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } }, { at: 92, act: w => w.bond.toHim(w) },
      ...(run ? [] : [{ at: 520, act: (w: World) => { w.mood = 'hope' as const; } }]),
    ], done: w => { w.bond.held(w, w.yoke!); w.locked = false; w.mood = 'hope'; if (run) w.spoil(); else { rest(w); meanwhile(w, freshAir()); } },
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
/** Beside the last coal somebody sits and warms his hands, and it is his own fire. Then he feels that somebody is standing there who is still warm. */
export function tooCold(): Script {
  return {
    len: 330, beats: [
      { at: 4, act: w => { w.mood = 'cold'; w.lead = w.stoker!.x - 176; } }, { at: 90, act: w => w.cue('tshiver', w.stoker!.x) }, { at: 140, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.stoker!.face = w.hero.x > w.stoker!.x ? 1 : -1; w.set(w.stoker!, 'getup'); } }, { at: 216, act: w => w.set(w.stoker!, 'roar') },
    ], done: w => { w.up = true; w.lead = null; w.set(w.hero, 'idle'); w.set(w.stoker!, 'idle'); w.stoker!.wait = 34; },
  };
}
/** The coals fall out of him, and he stuffs them back with his bare hands, all that he finds. */
export function stuffsItBack(): Script {
  return {
    len: 262, beats: [{ at: 8, act: w => w.shove() }, { at: 40, act: w => w.set(w.stoker!, 'stuff') }, { at: 60, act: w => w.set(w.hero, 'idle') }, { at: 176, act: w => { w.mood = 'rage'; w.shove(); } }], done: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; w.furnace.settle(w); },
  };
}
/** The fire in him goes out. For a moment he stops shaking. */
export function fireGoesOut(run: boolean): Script {
  return {
    len: run ? 300 : 560, beats: [{ at: 10, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } }], done: w => { w.locked = false; w.mood = 'hope'; if (run) w.spoil(); else { rest(w); meanwhile(w, coldAnvil()); } },
  };
}
/** The last of them has fallen. An anvil stands there, and nobody at it. */
export function coldAnvil(): Script {
  return {
    len: 190, beats: [...[60, 100, 140].map((at, i) => ({ at, act: (w: World) => w.cue('vcount', w.cam + 700, [1, 1.18, 1.42][i]) }))], done: w => { w.mood = 'hope'; },
  };
}
/** He has said what he had to say (tale.ts, plate). Now he picks up his hammer. */
export function sevrinIntro(): Script {
  return {
    len: 270, beats: [
      { at: 6, act: w => { w.lead = 214; } },
      { at: 100, act: w => { w.set(w.sevrin!, 'three'); w.cue('vcount', w.sevrin!.x, 1.42); } },
      { at: 176, act: w => w.set(w.sevrin!, 'shout') },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.set(w.sevrin!, 'idle'); w.sevrin!.wait = 34; w.mood = 'cold'; },
  };
}
/** When the light under the water begins, when he starts to speak out of it, when he comes up, and when the other one finds an answer. */
export const OATH = { glow: 170, from: 236, out: 645, answer: 212 };
/** The sea has put out his fire. He counts his dead, and one of them is missing. Behind his back something begins to burn under the water, and it speaks. */
export function counted(): Script {
  const { glow, from, out, answer } = OATH;
  return {
    len: out + answer + 268, beats: [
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
/** He takes the plate with the small hand out of a hand that can't close any more. He has lied, says the smith: he had her here, in iron, and she broke it like glass. Then there is nothing left of him, and from outside comes what the iron couldn't hold. */
export function heLied(): Script {
  return {
    len: 940, beats: [
      { at: 0, act: w => { const h = w.hero; h.vx = 0; h.face = w.sevrin!.x > h.x ? 1 : -1; } }, { at: 12, act: w => w.set(w.hero, 'lower') }, { at: 24, act: w => w.voice('sevrin_lied') }, { at: 396, act: w => w.set(w.sevrin!, 'crumble') },
      { at: 616, act: w => farCry(w, w.cam + 760) }, { at: 642, act: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.hero.face = 1; } },
      { at: 724, act: w => w.cue('whistle', w.cam + 20) }, { at: 758, act: w => { const h = w.hero; h.face = -1; w.mood = 'hope'; w.lad = new Lad(w, Math.max(20, w.cam - 20), 40); w.lad.go(h.x - 42, 40, 'smile', 2.95); } }, // he has waited long enough
    ], done: w => { w.set(w.hero, 'idle'); w.lad!.free(); },
  };
}
/** On his knees he holds out his hand, and in it lies a small one of iron (ends.ts). */
export function mercy(): Script {
  return {
    len: 170, beats: [
      { at: 30, act: w => w.shove() },
      { at: 120, act: w => { w.hot = 0; w.set(w.hero, 'idle'); w.mood = 'cold'; } },
    ], done: w => sevrinEnds(w),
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
/** She rocks a cloth with nothing in it. She doesn't want to fight him, and he doesn't want to talk. */
export function veyraIntro(): Script {
  return {
    len: 500, beats: [
      { at: 0, act: w => w.set(w.veyra!, 'rock') },
      { at: 6, act: w => { w.lead = 330; } },
      { at: 40, act: w => w.cue('yhum', w.veyra!.x) },
      { at: 214, act: w => w.set(w.veyra!, 'beg') },
      { at: 232, act: w => w.voice('veyra_turn') },
      { at: 416, act: w => w.voice('papa_move') },
      { at: 440, act: w => w.set(w.veyra!, 'bar') },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.set(w.veyra!, 'idle'); w.veyra!.wait = 46; w.mood = 'cold'; },
  };
}
/** Half of her strength is gone. She lands and looks at what she carries. Then she tells him the only thing he never wanted to hear. */
export function foundMine(): Script {
  return {
    len: 470, beats: [
      { at: 0, act: w => { w.veyra!.y = 0; w.set(w.veyra!, 'look'); } },
      { at: 26, act: w => w.shove() },
      { at: 110, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 190, act: w => { const h = w.hero, v = w.veyra!; v.face = h.x > v.x ? 1 : -1; } },
      { at: 300, act: w => w.voice('veyra_found') },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He has reached her against all of her wind. She asks him to forgive her, and takes the light away from both of them. */
export function forgiveMe(): Script {
  return {
    len: 330, beats: [
      { at: 4, act: w => w.set(w.veyra!, 'beg') },
      { at: 70, act: w => w.voice('veyra_sorry') },
      { at: 150, act: w => w.set(w.veyra!, 'fold') },
      { at: 184, act: w => { w.mother.dark = true; } },
      { at: 262, act: w => w.cue('yhum', w.hero.x + 200) },
    ], done: w => { const v = w.veyra!; w.set(w.hero, 'idle'); w.mood = 'cold'; w.rage = Math.max(w.rage, 50); w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.mother.dark = true; v.x = Math.min(930, w.hero.x + 170); v.wait = 90; v.poise = 0; w.set(v, 'idle'); },
  };
}
/** The light comes back and she is on her knees. What she says to him she says in the picture that follows (tale.ts, laid). */
export function putItDown(): Script {
  return {
    len: 175, beats: [
      { at: 24, act: w => w.shove() },
      { at: 110, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 170, act: w => { w.veyra!.face = w.hero.x < w.veyra!.x ? -1 : 1; } },
    ], done: w => veyraEnds(w),
  };
}
/** Here the bridge ends. Her birds have nobody any more who tells them to be gentle, and nowhere else to go. */
export function galeComes(): Script {
  return {
    len: 190, beats: [
      { at: 0, act: w => { w.lead = Math.max(w.hero.x, 8130); w.lad?.go(w.cam + 540, 6, 'start', 2.95); } }, { at: 70, act: w => { w.set(w.hero, 'idle'); w.hero.face = -1; } }, { at: 84, act: w => { w.cue('rfall', w.cam + 30, .8); w.shake(4); } },
      { at: 104, act: w => w.cue('kshriek', w.cam + 60) }, { at: 138, act: w => { w.cue('kshriek', w.cam + 580); w.storm.lit = 40; } },
    ], done: w => { w.lead = null; w.mood = 'rage'; w.locked = false; w.lad?.free(); w.lad?.stay(1); },
  };
}
/** For a moment the wind lies down. Then it takes hold of the bridge, because nobody holds it back any more. */
export function nobodyHolds(): Script {
  return {
    len: 330, beats: [
      { at: 0, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; const h = w.hero; w.lad?.go(h.x + (w.lad.a.x < h.x ? -34 : 34), Math.max(4, h.z - 6)); } }, { at: 232, act: w => w.lad?.does(w, 'start', -1) },
      { at: 226, act: w => { w.mood = 'cold'; w.storm.lit = 40; w.cue('ybolt', w.hero.x - 200); w.cue('rbreak', w.hero.x - 160); w.shake(11); w.flash(.5); } }, { at: 250, act: w => { w.hero.face = -1; w.cue('rcrack', w.cam + 40); w.shake(5); } }, { at: 284, act: w => { w.cue('rbreak', w.cam + 60, .8); w.shake(9); } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He looks back. There is no bridge there any more. */
export function bridgeFalls(): Script {
  return {
    len: 176, beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.lead = 190; } }, { at: 6, act: w => { w.cue('rfall', w.cam); w.shake(4); } }, { at: 70, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = -1; w.cue('rcrack', w.cam + 40); } },
      { at: 92, act: w => { w.ruin!.edge = 6; w.storm.lit = 30; w.cue('rbreak', w.cam + 30); w.shake(9); } }, { at: 118, act: w => { w.ruin!.edge = 44; w.cue('rfall', w.cam + 40); w.shake(6); } }, { at: 150, act: w => { w.hero.face = 1; } },
    ], done: w => { w.set(w.hero, 'idle'); w.ruin!.loose = true; },
  };
}
/** The storm has nothing left to take, and lies down. The boy says what he has been waiting to say all along. And it is true: he doesn't know whom he means. The boy tries it with the song. Nothing.
 * Then it cries out there, and he lifts his head and goes. He has forgotten why he hunts it, only that he does. There is somebody else now who remembers it for him, and runs ahead. */
export function letsFind(): Script {
  const side = (w: World) => w.hero.x > w.lad!.a.x ? 1 : -1;
  return {
    len: 1560, beats: [
      { at: 10, act: w => { w.set(w.hero, 'idle'); w.hero.vx = 0; w.storm.still(); } }, { at: 60, act: w => { w.mood = 'hope'; } }, { at: 110, act: w => w.cue('rfall', w.cam + 20, .7) },
      { at: 150, act: w => { const h = w.hero, l = w.lad!; l.go(h.x + (l.a.x < h.x ? -44 : 44), Math.max(4, h.z - 4), 'smile', 2.4); } }, { at: 300, act: w => { const h = w.hero, l = w.lad!; l.does(w, 'smile', h.x > l.a.x ? 1 : -1); w.voice('boy_find'); } },
      { at: 330, act: w => { w.hero.face = w.lad!.a.x > w.hero.x ? 1 : -1; } }, { at: 566, act: w => w.voice('papa_who') }, { at: 640, act: w => w.lad!.does(w, 'start', side(w)) }, { at: 700, act: w => w.lad!.does(w, 'sad') },
      { at: 850, act: w => { w.lad!.does(w, 'idle', side(w)); w.voice('boy_hum'); } }, { at: 1130, act: w => w.lad!.does(w, 'sad', side(w)) },
      { at: 1200, act: w => farCry(w, w.cam + 760) }, { at: 1224, act: w => { w.mood = 'cold'; w.hero.face = 1; w.lad!.does(w, 'start', 1); } }, { at: 1330, act: w => { w.lead = w.hero.x + 150; } }, { at: 1376, act: w => w.lad!.go(w.hero.x + 210, Math.max(4, w.hero.z - 6), 'point', 2.95) },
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
    len: 640, beats: [
      { at: 0, act: w => { w.waif.up = 0; w.waif.show('fallen'); } }, { at: 6, act: w => { w.lead = 560; } },
      { at: 70, act: w => w.cue('deep', w.waif.x) }, { at: 110, act: w => { w.shake(5); w.cue('oshade', w.waif.x); } }, { at: 130, act: w => { w.waif.rising = 210; w.cue('orise', w.waif.x, .7); w.cue('obell', w.waif.x); } },
      { at: 210, act: w => { w.shake(4); w.cue('ochain', w.waif.x); } }, { at: 300, act: w => { w.waif.show('rise'); w.cue('oiron', w.waif.x); w.shake(4); } }, { at: 390, act: w => { w.waif.show('look'); w.cue('ostorm', w.waif.x); } },
      { at: 480, act: w => { w.waif.show('scream'); w.cue('ocry', w.waif.x, .8); w.shake(13); w.flash(.35); } }, { at: 590, act: w => w.waif.show('calm') },
    ], done: w => { w.waif.up = 1; w.waif.rising = 0; w.waif.show('calm'); w.mood = 'cold'; w.set(w.hero, 'idle'); w.child!.wait = 40; },
  };
}
/** When his sword begins to burn once more, when he begins to say it once more, and when somebody answers. */
export const ANSWER = { lights: 196, says: 238, her: 428 };
/** Half of her is gone. She holds her head, and everything is still. He says to her what he said to the other one. He gets as far as "you were". Then somebody says a word, and it is not one of the four. */
export function herOwnVoice(): Script {
  const { lights, says, her } = ANSWER;
  return {
    len: her + 238, beats: [
      { at: 34, act: w => { w.waif.show('scream'); w.cue('ocry', w.waif.x, .75); w.shake(11); } }, { at: 120, act: w => { w.waif.show('press'); w.set(w.hero, 'idle'); w.mood = 'hope'; } }, { at: 150, act: w => w.cue('osob', w.waif.x) },
      { at: lights, act: w => { w.hero.face = w.hero.x < w.waif.x ? 1 : -1; w.set(w.hero, 'kindle'); } }, { at: says, act: w => w.voice('papa_vow3') },
      { at: her, act: w => { w.waif.show('sing'); w.voice('child_papa'); } }, { at: her + 22, act: w => { w.hot = 0; w.cue('eend', w.hero.x); } },
      { at: her + 60, act: w => { const h = w.hero, side = h.x < w.waif.x ? -1 : 1; w.lead = w.waif.x + side * 84; } }, { at: her + 132, act: w => { w.lad?.does(w, 'start', 1); } },
    ], done: w => { w.hot = 0; w.over = true; w.say({ k: 'end' }); },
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

/* ---------- the run (run.ts): the same places, and nobody tells anything any more ---------- */
/** He walks in. Whoever sits there gets up first, and that takes `rises` ticks. */
export function stepsIn(rises = 0): Script {
  return {
    len: 64 + rises, beats: [{ at: 0, act: w => { w.lead = w.hero.x + 78; } }, { at: 60, act: w => { w.lead = null; if (w.yoke) w.set(w.yoke, 'lift'); if (w.stoker) w.set(w.stoker, 'getup'); } }],
    done: w => { w.lead = null; w.set(w.hero, 'idle'); const k = w.yoke ?? w.stoker; if (k) w.set(k, 'idle'); },
  };
}
/** Half of a keeper is gone. It throws him back, and from here on it is angry. */
export function roused(): Script {
  return {
    len: 128, beats: [
      { at: 8, act: w => w.shove() }, { at: 34, act: w => { w.set(w.hero, 'idle'); w.mood = 'rage'; const k = w.giant ?? w.morrow ?? w.sevrin; if (k) w.set(k, k.who === 'giant' ? 'toll' : k.who === 'morrow' ? 'roar' : 'shout'); } },
      { at: 62, act: w => { if (w.veyra) { w.set(w.veyra, 'fold'); w.mother.dark = true; } } },
    ], done: w => { const k = w.giant ?? w.morrow ?? w.sevrin ?? w.veyra; if (!k) return; k.plan = []; k.poise = 0; w.set(k, 'idle'); k.wait = 26; if (w.veyra) k.x = w.hero.x + (w.hero.x > 500 ? -190 : 190); },
  };
}
/** A keeper has fallen, and what it had rises out of the ground. */
export function leavesIt(): Script {
  return { len: 170, beats: [{ at: 20, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; } }], done: w => w.spoil() };
}
/** He looks at him, opens his hand and goes down. Nobody pushes him. */
export function laidDown(): Script {
  return {
    len: 400, beats: [{ at: 24, act: w => w.shove() }, { at: 90, act: w => { const t = w.twin!; w.set(w.hero, 'idle'); w.mood = 'cold'; t.face = w.hero.x > t.x ? 1 : -1; } }, { at: 250, act: w => { w.mood = 'hope'; } }],
    done: w => { w.over = true; w.say({ k: 'end' }); },
  };
}
/* ---------- the night they came ---------- */
/** The door is broken, their house burns, and he has her hand. */
export function theyCame(): Script {
  return {
    len: 250, beats: [
      { at: 4, act: w => { w.lead = 110; } }, { at: 30, act: w => { w.cue('toll', w.cam + 760, .8); } }, { at: 76, act: w => w.voice('girl_papa') }, { at: 128, act: w => { w.set(w.hero, 'down'); w.hero.face = -1; w.cue('pcrash', w.cam - 40, .9); w.shake(5); } },
      { at: 188, act: w => { w.hero.face = 1; } }, { at: 196, act: w => w.cue('plamp', w.cam + 600) },
    ], done: w => { w.set(w.hero, 'idle'); w.hero.face = 1; },
  };
}
/** The last house of the street comes down behind them, and every lantern turns round. He takes her in his arms. */
export function sheIsLight(): Script {
  return {
    len: 210, beats: [
      { at: 0, act: w => { w.set(w.hero, 'down'); w.cue('pbeam', w.hero.x - 90); } }, { at: 34, act: w => { w.cue('pcrash', w.hero.x - 100); w.cue('pfire', w.hero.x - 100); w.shake(12); w.flash(.7); w.hero.face = -1; } },
      { at: 74, act: w => w.cue('palarm', w.cam - 30) }, { at: 100, act: w => { w.night!.gather(w); w.cue('palarm', w.cam - 60, .85); } },
      { at: 140, act: w => { w.set(w.hero, 'lift'); w.hero.face = 1; } }, { at: 158, act: w => { w.lead = w.hero.x + 90; } },
    ], done: w => { w.night!.gather(w); w.hero.face = 1; w.set(w.hero, 'held'); },
  };
}
/** Here lay their boat. */
export function noBoat(): Script {
  return {
    len: 560, beats: [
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
    len: 330, beats: [
      { at: 0, act: w => { w.locked = true; w.lead = 5448; w.hero.hp = w.hero.max; w.say({ k: 'mend', x: w.hero.x, z: w.hero.z }); w.mill!.ram.wake(w); } }, { at: 96, act: w => w.cue('chaul', RAM.gate) }, { at: 110, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = 1; } }, { at: 150, act: w => w.cue('clift', RAM.gate) },
      { at: 200, act: w => w.mill!.ram.drop() }, { at: 211, act: w => { w.flash(.4); w.shove(); } }, { at: 262, act: w => { w.set(w.hero, 'idle'); w.cue('cpant', RAM.gate); } },
    ], done: w => { w.up = true; w.wave = 4; w.lead = null; w.set(w.hero, 'idle'); w.mill!.ram.begin(); },
  };
}
/** The iron is in pieces, the chain is slack, and for the first time his hands are empty. The father lets his sword sink. Nobody has ever done that before him, and he takes hold of the gate. */
export function letsGo(): Script {
  return {
    len: 430, beats: [
      { at: 0, act: w => { w.mill!.ram.free = 0; } }, { at: 14, act: w => { w.cue('chainbreak', RAM.gate); w.cue('hchain', RAM.gate); w.shake(6); } }, { at: 70, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; w.cue('cpant', RAM.gate); } }, { at: 150, act: w => w.cue('crelief', RAM.gate) },
      { at: 210, act: w => w.set(w.hero, 'lower') }, { at: 330, act: w => { w.set(w.hero, 'idle'); w.mill!.ram.gate = 0; w.cue('chaul', RAM.gate); w.cue('cgate', RAM.gate); w.shake(4); } },
    ], done: w => { w.locked = false; w.mood = 'hope'; w.set(w.hero, 'idle'); },
  };
}
/** He holds the gate up until the father is through. Then he lets it down behind him and sits down before it. */
export function heHolds(): Script {
  return {
    len: 420, beats: [
      { at: 0, act: w => { w.lead = RAM.gate - 6; } }, { at: 96, act: w => { w.lead = null; w.hero.x = RAM.gate - 6; w.mill!.ram.through = 0; w.set(w.hero, 'walk'); } }, { at: 176, act: w => { w.set(w.hero, 'under'); } },
      { at: 214, act: w => { w.mill!.ram.shut = 0; w.cue('cgate', RAM.gate); } }, { at: 236, act: w => { w.cue('cslam', RAM.gate, 1.3); w.shake(5); } }, { at: 262, act: w => w.cue('crelief', RAM.gate) },
    ], done: w => { w.over = true; w.say({ k: 'cleared' }); },
  };
}
/** He has let the last of the air of the yard go with him. */
export function goesDown(): Script {
  return {
    len: 300, beats: [
      { at: 0, act: w => { w.hero.y = 262; w.hero.vy = -1.6; w.set(w.hero, 'idle'); w.sunk!.to = { x: 168, y: 128, v: .7 }; w.cue('seaplunge', w.hero.x); w.shake(4); } }, { at: 150, act: w => { w.sunk!.to = { x: 206, y: 112, v: .5 }; } },
    ], done: w => { w.mood = 'cold'; w.sunk!.to = null; w.hero.y = Math.min(w.hero.y, 200); w.set(w.hero, 'idle'); },
  };
}
/** It has opened its hand. He goes up faster than anything that wants to hold him, and with him go all those he has cut loose. */
export function goesUp(): Script {
  return {
    len: 124, beats: [{ at: 20, act: w => w.cue('eglow', w.hero.x, 1.3) }, { at: 64, act: w => { w.cue('seaplunge', w.hero.x); w.shake(9); } }, { at: 82, act: w => w.flash(.9) }], done: w => { w.over = true; w.say({ k: 'cleared' }); },
  };
}
/** Under one of the gratings floats a small boat of wood. He knows who carved the notches into it, because he held the knife with her. */
export function herBoat(): Script {
  return {
    len: 330, beats: [
      { at: 0, act: w => { w.sunk!.to = { x: SUNK.boat - 24, y: DEPTH.air, v: .5 }; w.hero.face = 1; w.set(w.hero, 'drink'); w.say({ k: 'quiet' }); } }, { at: 130, act: w => { w.sunk!.boat = 0; w.cue('seaair', SUNK.boat, .8); w.cue('under', SUNK.boat); w.flash(.16); } },
    ], done: w => { w.sunk!.boat = Math.max(0, w.sunk!.boat); w.sunk!.to = null; w.mood = 'hope'; w.set(w.hero, 'drink'); },
  };
}
/** The great drain. Something behind it has stopped moving, because he has. */
export function itHears(): Script {
  return {
    len: 420, beats: [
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
    len: 820, beats: [
      { at: 0, act: w => { const s = w.sunk!; s.air = 0; s.to = { x: SUNK.drain - 60, y: 128, v: .5 }; w.mood = 'cold'; w.cue('seachoke', w.hero.x); w.set(w.hero, 'choke'); } }, { at: 96, act: w => { w.cue('gurgle', w.hero.x); w.hero.face = 1; } }, { at: 150, act: w => { w.sunk!.to = null; w.set(w.hero, 'drift'); } }, { at: 176, act: w => w.sunk!.eel.comes(w) },
      { at: 262, act: w => { w.sunk!.grip(w); w.cue('seachoir', w.cam + 420, .9); } }, ...row.map(i => ({ at: 270 + i * 13, act: (w: World) => w.cue('seagrab', w.cam + 400 + i * 40, .9 + i * .05) })), { at: 344, act: w => { w.set(w.sunk!.eel.a, 'hung'); w.shake(12); w.cue('eelcry', w.cam + 460, 1.1); w.sunk!.eel.shut = [0, 0]; } },
      { at: 420, act: w => { w.set(w.sunk!.eel.a, 'dying'); w.sunk!.back = 0; w.cue('eelthrash', w.cam + 520); w.shake(7); } }, { at: 520, act: w => { w.sunk!.lift = 0; w.cue('seachoir', w.hero.x); } }, { at: 640, act: w => w.cue('seachoir', w.hero.x, 1.12) },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He has waited for him where it is warm. At first he sees only something big and dark that comes out of the water. */
export function foundHim(): Script {
  return {
    len: 268, beats: [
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
    len: 966, beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); w.set(w.hero, 'hark'); } }, { at: 124, act: w => w.set(w.hero, 'idle') }, { at: 150, act: w => { w.hero.face = 1; w.lead = MART.again; } }, { at: 206, act: w => w.lad!.go(MART.hers + 26, 9, 'listen', 1.5) }, // he lets him go ahead first
      { at: 302, act: w => w.lad!.does(w, 'smile', -1) }, { at: 356, act: w => w.lad!.does(w, 'give', 1) }, { at: 392, act: w => { w.cue('chime', MART.heap, .7); w.shake(1); } }, { at: 410, act: w => { it(w).a.move = ''; w.set(it(w).a, 'peek'); w.cue('creak', MART.heap); } },
      { at: 432, act: w => w.lad!.does(w, 'start', -1) }, { at: 468, act: w => w.lad!.go(MART.again + 34, 8, 'hide', 2.95) }, { at: 486, act: w => { it(w).goes = MART.hers - 60; } },
      { at: 568, act: w => { it(w).goes = null; it(w).a.x = MART.hers - 60; w.set(it(w).a, 'takes'); } }, { at: 594, act: w => { const t = w.yard!.get('hers') ?? w.yard!.things.find(q => q.name === 'hers'); if (t) { t.pic = 'conch1'; t.still = true; } w.cue('mpick', MART.hers); } },
      { at: 642, act: w => { w.set(it(w).a, 'hears'); w.voice('wife_laugh', true); } }, { at: 686, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = -1; } }, { at: 778, act: w => w.cue('hoardlaugh', it(w).a.x) },
      { at: 834, act: w => w.set(it(w).a, 'stows') }, { at: 872, act: w => { w.set(it(w).a, 'wakes'); w.flash(.3); w.shove(); } },
    ], done: w => { const h = w.hero, t = w.yard!.things.find(q => q.name === 'hers'); if (t) { t.pic = 'conch1'; t.still = true; } it(w).goes = null; it(w).a.x = MART.hers - 60; h.x = Math.max(h.x, MART.again - 30); h.face = -1; h.hp = h.max; w.say({ k: 'mend', x: h.x, z: h.z }); w.market!.hunts(w); },
  };
}
