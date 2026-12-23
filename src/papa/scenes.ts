// The scenes that run on the street itself, between two fights or in the middle of one. No words on screen, only what is heard and seen.
import { BARS, DEPTH, SUNK } from './breath';
import { MILL, RAM } from './hammer';
import type { Scene, World } from './world';

export type Script = Omit<Scene, 't' | 'next'>;
// Her humming is the thread through all of it. It leads him, and the bell keeps trying to drown it.
export function villageIntro(): Script {
  return {
    len: 480, beats: [
      { at: 20, act: w => { w.lead = 128; } }, // out of the sea, dragging the sword
      { at: 150, act: w => w.voice('girl_hum', true) },
      { at: 405, act: w => { w.mood = 'hope'; w.lead = 200; } },
    ], done: w => { w.set(w.hero, 'idle'); w.weary(200); },
  };
}
/** He asks the empty street, and out of the stranded ship somebody hums. */
export function whereIsShe(): Script {
  return {
    len: 400, beats: [
      { at: 30, act: w => { w.set(w.hero, 'idle'); w.voice('papa_where'); } },
      { at: 200, act: w => { w.mood = 'hope'; w.voice('girl_hum', true); } },
    ], done: w => { w.mood = 'hope'; },
  };
}
export function wreckIntro(): Script {
  return {
    len: 230, beats: [{ at: 10, act: w => { w.lead = 116; } }], done: w => { w.mood = 'hope'; },
  };
}
/** A child with a lantern hums his daughter's song. He walks up to her, and the song goes wrong. */
export function notHer(): Script {
  return {
    len: 735, beats: [
      { at: 4, act: w => { w.mood = 'hope'; w.lead = w.mender!.x - 84; } },
      { at: 24, act: w => w.voice('false_hum') },
      { at: 300, act: w => { w.mood = 'cold'; } },
      { at: 452, act: w => w.voice('false_papa') },
      { at: 560, act: w => w.set(w.mender!, 'rise') },
      { at: 640, act: w => w.shove() },
      { at: 700, act: w => w.set(w.hero, 'idle') },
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
/** Only wet rope and a small lantern. Then the bell, far away: that is where the real song comes from. */
export function onlyANet(): Script {
  return {
    len: 720, beats: [
      { at: 10, act: w => w.shove() },
      { at: 90, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 300, act: w => { const h = w.hero, m = w.mender!, side = h.x < m.x ? -1 : 1; if (Math.abs(h.x - m.x) > 46) w.lead = m.x + side * 42; } },
      { at: 560, act: w => { w.lead = null; w.mood = 'rage'; w.cue('toll', w.cam + 760); w.shake(4); } },
    ], done: w => { w.mood = 'rage'; w.over = true; w.beats.push({ k: 'cleared' }); },
  };
}
/** Under the bell somebody hums. The giant hears it too, and rings until it stops. */
export function churchIntro(): Script {
  return {
    len: 560, beats: [
      { at: 60, act: w => w.voice('girl_hum', true) },
      { at: 290, act: w => w.voice('boss_fear') },
      { at: 420, act: w => { w.set(w.giant!, 'toll'); } },
    ], done: w => { w.giant!.wait = 30; },
  };
}
/** The bell cracks and her voice comes out of it, until he smothers it. Behind him something whispers. */
export function herVoice(): Script {
  return {
    len: 980, beats: [
      { at: 14, act: w => w.shove() },
      { at: 100, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; w.voice('girl_hum', true); } },
      { at: 330, act: w => { w.giant!.plan = []; w.set(w.giant!, 'toll'); } },
      { at: 338, act: w => w.voice('girl_scream', true) },
      { at: 420, act: w => { w.mood = 'cold'; w.lead = w.hero.x + w.hero.face * 34; } },
      { at: 520, act: w => w.voice('demon_hear') },
      { at: 700, act: w => { w.mood = 'rage'; w.flash(.8, true); w.set(w.hero, 'howl'); } },
      { at: 776, act: w => w.begin() },
    ], done: w => {
      w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.giant!.plan = []; w.giant!.poise = 0; w.set(w.giant!, 'idle'); w.giant!.wait = 40;
      if (w.hero.move !== 'rage') w.set(w.hero, 'idle');
      w.drown(w.hero.x - 170, 18, 20); w.drown(w.hero.x + 190, 62, 20);
    },
  };
}
/** The bell's voice goes over into his blade. Then the sea wants its dead back. */
export function floodComes(): Script {
  return {
    len: 250, beats: [
      { at: 30, act: w => { w.cue('knell', w.giant!.x); w.flash(.5); w.shake(5); } },
      { at: 34, act: w => w.beats.push({ k: 'peal', x: w.giant!.x - 20, z: 40 }) },
      { at: 190, act: w => { w.mood = 'rage'; w.cue('burst', w.hero.x); w.cue('emerge', w.hero.x); w.shake(8); } },
    ], done: w => { w.mood = 'rage'; },
  };
}
/** Quiet water. Far away she hums, and he goes after her. */
export function seaGoesBack(): Script {
  return {
    len: 520, beats: [
      { at: 60, act: w => { w.mood = 'hope'; w.voice('girl_hum', true); } },
      { at: 200, act: w => { w.lead = 900; } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Silence. Then the same tune, from inside the fallen bell, and he walks to it. What he finds there is told in pictures (tale.ts). */
export function bellFalls(): Script {
  return {
    len: 830, beats: [
      { at: 24, act: w => w.shove() },
      { at: 210, act: w => { w.set(w.hero, 'idle'); w.voice('boss_heard'); } },
      { at: 440, act: w => { w.mood = 'hope'; w.voice('girl_song', true); } },
      { at: 530, act: w => { const h = w.hero, g = w.giant!, side = h.x < g.x ? -1 : 1, near = side === g.face ? 116 : 66; if (Math.abs(h.x - g.x) > near) w.lead = g.x + side * near; } }, // up to the anchor, or right to the bell from behind
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Back to where he lay in chains. Somewhere further in, iron is dragged over stone. */
export function cellsIntro(): Script {
  return {
    len: 260, beats: [
      { at: 8, act: w => { w.lead = 122; } },
      { at: 90, act: w => w.cue('jkeys', w.cam + 700) },
      { at: 170, act: w => w.cue('gchain', w.cam + 760) },
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(140); },
  };
}
/** Quiet at last. Behind the last wall she hums. */
export function behindTheWall(): Script {
  return {
    len: 300, beats: [
      { at: 30, act: w => w.set(w.hero, 'idle') },
      { at: 60, act: w => { w.mood = 'hope'; w.voice('girl_hum', true); } },
    ], done: w => { w.mood = 'hope'; },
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
/** Every night she sang through that wall, and somebody else was listening too. */
export function sheSang(): Script {
  return {
    len: 590, beats: [
      { at: 14, act: w => w.shove() },
      { at: 100, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 126, act: w => w.voice('morrow_sang') },
      { at: 392, act: w => { w.mood = 'rage'; w.flash(.8, true); w.set(w.hero, 'howl'); } },
      { at: 486, act: w => { w.set(w.hero, 'idle'); w.set(w.morrow!, 'roar'); } },
    ], done: w => { w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); w.set(w.hero, 'idle'); w.morrow!.poise = 0; w.set(w.morrow!, 'idle'); w.morrow!.wait = 24; },
  };
}
/** He lets the blade sink. The one on his knees holds out a key. */
export function theKey(): Script {
  return {
    len: 470, beats: [
      { at: 30, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; } },
      { at: 60, act: w => { const h = w.hero, m = w.morrow!; if (Math.abs(h.x - m.x) > 88) w.lead = m.x + m.face * 84; } },
      { at: 390, act: w => { w.lead = null; w.cue('hcatch', w.hero.x); } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Nobody asks him to stop any more. */
export function enough(): Script {
  return {
    len: 500, beats: [
      { at: 60, act: w => w.set(w.hero, 'idle') },
      { at: 130, act: w => { const h = w.hero, m = w.morrow!, side = h.x < m.x ? -1 : 1; w.lead = m.x + side * 150; } }, // he turns his back on him
      { at: 290, act: w => w.cue('sob', w.cam + 40) },
      { at: 400, act: w => { w.mood = 'cold'; } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** All over the prison doors swing open. */
export function openDoors(): Script {
  return {
    len: 210, beats: [
      { at: 6, act: w => { w.lead = 118; } },
      { at: 24, act: w => w.cue('jdoor', w.cam + 560) },
      { at: 70, act: w => w.cue('jdoor', w.cam + 180) },
      { at: 116, act: w => w.cue('jdoor', w.cam + 700) },
    ], done: w => { w.set(w.hero, 'idle'); w.mood = w.out ? 'hope' : 'cold'; },
  };
}
/** The last door. Behind it there is wind. */
export function freshAir(): Script {
  return {
    len: 150, beats: [{ at: 20, act: w => w.set(w.hero, 'idle') }, { at: 40, act: w => w.cue('wail', w.cam + 760) }], done: w => { w.mood = 'hope'; },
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
    ], done: w => { w.bond.held(w, w.yoke!); w.locked = false; w.mood = 'hope'; if (run) w.spoil(); else w.play(freshAir()); },
  };
}
/** The foundry. Heat, and far in there somebody strikes iron: once, twice, three times. */
export function foundryIntro(): Script {
  return {
    len: 300, beats: [
      { at: 8, act: w => { w.lead = 122; } },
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
    len: run ? 300 : 560, beats: [{ at: 10, act: w => w.shove() }, { at: 84, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } }], done: w => { w.locked = false; w.mood = 'hope'; if (run) w.spoil(); else w.play(coldAnvil()); },
  };
}
/** The last of them has fallen. An anvil stands there, and nobody at it. */
export function coldAnvil(): Script {
  return {
    len: 190, beats: [{ at: 24, act: w => w.set(w.hero, 'idle') }, ...[60, 100, 140].map((at, i) => ({ at, act: (w: World) => w.cue('vcount', w.cam + 700, [1, 1.18, 1.42][i]) }))], done: w => { w.mood = 'hope'; },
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
/** The sea has put out his fire. He counts his dead, and one of them is missing. */
export function counted(): Script {
  return {
    len: 500, beats: [
      { at: 20, act: w => w.cue('deep', w.hero.x) },
      { at: 70, act: w => { w.shake(5); w.cue('gdrag', w.hero.x); } },
      { at: 110, act: w => { w.mood = 'rage'; w.flash(1); w.hot = 900; w.set(w.hero, 'burst'); w.hero.y = 1; w.hero.vy = 5.4; w.say({ k: 'melt', x: w.hero.x, z: w.hero.z, cold: true }); } },
      { at: 122, act: w => w.set(w.sevrin!, 'startle') },
      { at: 232, act: w => { w.set(w.sevrin!, 'idle'); w.voice('sevrin_counted'); } },
      { at: 400, act: w => w.set(w.sevrin!, 'shout') },
    ], done: w => { w.mood = 'rage'; w.hot = 480; w.rage = Math.max(w.rage, 60); w.hero.y = 0; w.hero.vy = 0; w.set(w.hero, 'idle'); w.set(w.sevrin!, 'idle'); w.sevrin!.face = -1; w.sevrin!.wait = 20; },
  };
}
/** On his knees he holds out his hand. Why he lied he says in the picture that follows (tale.ts, mercy), and nobody explains it. */
export function mercy(): Script {
  return {
    len: 400, beats: [
      { at: 30, act: w => w.shove() },
      { at: 120, act: w => { w.hot = 0; w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 190, act: w => { const h = w.hero, m = w.sevrin!, side = h.x < m.x ? -1 : 1; if (Math.abs(h.x - m.x) > 90) w.lead = m.x + side * 86; } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** The iron is stronger than he was. The father goes on without looking back. */
export function crumbles(): Script {
  return {
    len: 600, beats: [{ at: 270, act: w => { w.lead = 940; } }], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** The bridge. Far ahead something with wings turns in the storm. */
export function bridgeIntro(): Script {
  return {
    len: 290, beats: [
      { at: 8, act: w => { w.lead = 122; } },
      { at: 60, act: w => { w.storm.lit = 26; w.cue('thunder', w.cam + 500); } },
      { at: 130, act: w => w.cue('ycry', w.cam + 900, .8) },
      { at: 190, act: w => w.cue('kshriek', w.cam + 760) },
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(120); },
  };
}
/** Her birds are dead. The way to the end of the bridge is open, and from there somebody calls. */
export function pastHerWatch(): Script {
  return {
    len: 210, beats: [{ at: 24, act: w => w.set(w.hero, 'idle') }, { at: 70, act: w => w.cue('ycry', w.cam + 820, .8) }, { at: 90, act: w => { w.storm.lit = 26; w.cue('thunder', w.cam + 640); } }], done: w => { w.mood = 'cold'; },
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
    len: 420, beats: [
      { at: 24, act: w => w.shove() },
      { at: 110, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 170, act: w => { const h = w.hero, v = w.veyra!, side = h.x < v.x ? -1 : 1; v.face = side as 1 | -1; if (Math.abs(h.x - v.x) > 64) w.lead = v.x + side * 58; } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Her storm goes into his blade. Her birds have nobody any more who tells them to be gentle. */
export function galeComes(): Script {
  return {
    len: 210, beats: [
      { at: 20, act: w => { w.storm.lit = 40; w.cue('ybolt', w.hero.x); w.flash(.7); w.shake(8); } },
      { at: 34, act: w => w.cue('flit', w.hero.x) },
      { at: 120, act: w => w.cue('kshriek', w.cam + 60) }, { at: 150, act: w => w.cue('kshriek', w.cam + 580) },
    ], done: w => { w.mood = 'rage'; },
  };
}
/** For a moment the wind lies down. Then it takes hold of the bridge, because nobody holds it back any more. */
export function nobodyHolds(): Script {
  return {
    len: 330, beats: [
      { at: 40, act: w => w.set(w.hero, 'idle') }, { at: 70, act: w => { w.mood = 'hope'; } }, { at: 110, act: w => w.voice('girl_hum', true) },
      { at: 226, act: w => { w.mood = 'cold'; w.storm.lit = 40; w.cue('ybolt', w.hero.x - 200); w.cue('rbreak', w.hero.x - 160); w.shake(11); w.flash(.5); } }, { at: 250, act: w => { w.hero.face = -1; w.cue('rcrack', w.cam + 40); w.shake(5); } }, { at: 284, act: w => { w.cue('rbreak', w.cam + 60, .8); w.shake(9); } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** He looks back. There is no bridge there any more. */
export function bridgeFalls(): Script {
  return {
    len: 176, beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.lead = 190; } }, { at: 6, act: w => { w.cue('rfall', w.cam); w.shake(4); } }, { at: 70, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = -1; w.cue('rcrack', w.cam + 40); } },
      { at: 92, act: w => { w.ruin!.edge = 6; w.storm.lit = 30; w.cue('rbreak', w.cam + 30); w.shake(9); } }, { at: 118, act: w => { w.ruin!.edge = 44; w.cue('rfall', w.cam + 40); w.shake(6); } }, { at: 130, act: w => w.voice('girl_papa', true) }, { at: 150, act: w => { w.hero.face = 1; } },
    ], done: w => { w.set(w.hero, 'idle'); w.ruin!.loose = true; },
  };
}
/** The last arch stands. The storm has what it wanted, and lies down. */
export function itStops(): Script {
  return {
    len: 520, beats: [
      { at: 10, act: w => { w.set(w.hero, 'idle'); w.hero.vx = 0; } }, { at: 40, act: w => { w.hero.face = -1; w.cue('rfall', w.cam + 40, .8); } }, { at: 96, act: w => { w.mood = 'hope'; } }, { at: 150, act: w => w.cue('gfall', w.hero.x, .9) },
      { at: 230, act: w => { w.hero.face = 1; w.lead = RUIN_END; } }, { at: 330, act: w => w.voice('girl_hum', true) },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Where he looks out over the water. */
const RUIN_END = 7360;
/** The water carries him. As long as he belongs to what lies underneath, it will. */
export function seaIntro(): Script {
  return {
    len: 330, beats: [
      { at: 6, act: w => { w.lead = 126; } }, { at: 40, act: w => w.cue('wade', w.hero.x) }, { at: 150, act: w => w.cue('nglow', w.cam + 520) }, { at: 210, act: w => w.voice('girl_hum', true) },
    ], done: w => { w.mood = 'cold'; w.set(w.hero, 'idle'); w.weary(110); },
  };
}
/** The village lies behind him, and it is quiet. Out there somebody groans, and he knows that groan. */
export function openWater(): Script {
  return {
    len: 260, beats: [{ at: 24, act: w => w.set(w.hero, 'idle') }, { at: 80, act: w => w.cue('obell', w.cam + 620, .9) }, { at: 170, act: w => w.cue('ocry', w.cam + 640, .9) }], done: w => { w.mood = 'cold'; },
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
/** Half of her is gone. She holds her head, and everything is still. Then she sings, and it is not one of the four. */
export function herOwnVoice(): Script {
  return {
    len: 930, beats: [
      { at: 34, act: w => { w.waif.show('scream'); w.cue('ocry', w.waif.x, .75); w.shake(11); } }, { at: 120, act: w => { w.waif.show('press'); w.set(w.hero, 'idle'); w.mood = 'hope'; } }, { at: 150, act: w => w.cue('osob', w.waif.x) },
      { at: 250, act: w => { w.waif.show('sing'); w.voice('child_song'); } },
      { at: 420, act: w => { const h = w.hero, side = h.x < w.waif.x ? -1 : 1; w.lead = w.waif.x + side * 84; } }, { at: 640, act: w => w.voice('papa_breathe') }, { at: 700, act: w => w.waif.show('open') },
    ], done: w => { w.over = true; w.say({ k: 'end' }); },
  };
}
/** What he made his deal with wants the end of it. */
export function finishIt(): Script {
  return {
    len: 210, beats: [{ at: 0, act: w => w.waif.show('cry') }, { at: 20, act: w => w.cue('osob', w.waif.x) }, { at: 70, act: w => w.voice('demon_finish') }, { at: 180, act: w => w.waif.show('press') }], done: w => { w.waif.show('sing'); w.set(w.hero, 'idle'); w.child!.wait = 50; },
  };
}
/** His hand opens. She backs away from him, further than anybody ever did. */
export function letGo(): Script {
  return {
    len: 380, beats: [
      { at: 0, act: w => { w.hero.y = 0; w.hero.vx = 0; w.set(w.hero, 'yield'); w.waif.show('look'); w.child!.move = ''; w.set(w.child!, 'idle'); } }, { at: 64, act: w => w.cue('osob', w.waif.x) },
      { at: 120, act: w => { w.set(w.hero, 'bare'); w.voice('papa_know'); } }, { at: 170, act: w => { w.waif.show('press'); w.waif.back(w); } }, { at: 300, act: w => w.cue('wade', w.hero.x) },
    ], done: w => { w.set(w.hero, 'bare'); w.waif.begin(w); },
  };
}
/** Her hand is over him, and it doesn't come down. */
export function itIsPapa(): Script {
  return {
    len: 620, beats: [
      { at: 0, act: w => { w.waif.show('press'); w.set(w.child!, 'tremble'); } }, { at: 90, act: w => { w.set(w.child!, 'stay'); w.set(w.hero, 'palm'); } }, { at: 130, act: w => w.voice('papa_here') },
      { at: 370, act: w => { w.set(w.child!, 'offer'); w.waif.show('cry'); w.cue('osob', w.waif.x); } }, { at: 480, act: w => w.waif.show('open') },
    ], done: w => { w.over = true; w.say({ k: 'end' }); },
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
    len: 400, beats: [{ at: 24, act: w => w.shove() }, { at: 90, act: w => { const t = w.twin!; w.set(w.hero, 'idle'); w.mood = 'cold'; t.face = w.hero.x > t.x ? 1 : -1; } }, { at: 250, act: w => { w.mood = 'hope'; w.voice('girl_hum', true); } }],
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
      { at: 74, act: w => w.cue('palarm', w.cam - 30) }, { at: 100, act: w => { w.night!.gather(w); w.cue('palarm', w.cam - 60, .85); } }, { at: 112, act: w => w.voice('girl_papa') },
      { at: 140, act: w => { w.set(w.hero, 'lift'); w.hero.face = 1; } }, { at: 158, act: w => { w.lead = w.hero.x + 90; } },
    ], done: w => { w.night!.gather(w); w.hero.face = 1; w.set(w.hero, 'held'); },
  };
}
/** Here lay their boat. */
export function noBoat(): Script {
  return {
    len: 560, beats: [
      { at: 0, act: w => { w.set(w.hero, 'held'); w.lead = w.hero.x + 40; } }, { at: 60, act: w => { w.set(w.hero, 'held'); w.cue('wade', w.hero.x + 140); } }, { at: 104, act: w => w.voice('girl_papa') },
      { at: 170, act: w => { w.set(w.hero, 'down'); w.hero.face = -1; w.cue('palarm', w.cam); } }, { at: 200, act: w => w.night!.rise(w) }, { at: 250, act: w => { w.hero.face = 1; w.set(w.hero, 'shield'); w.shake(3); } }, { at: 262, act: w => w.voice('papa_roar') },
      { at: 350, act: w => { w.cue('hcatch', w.hero.x); w.shake(7); w.flash(.4); w.set(w.hero, 'reach'); } }, { at: 366, act: w => w.voice('girl_scream') },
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
    len: 452, beats: [
      { at: 0, act: w => { w.mill!.still = true; w.mood = 'cold'; w.lead = MILL.row[3] - 30; } }, { at: 128, act: w => { w.lead = null; w.set(w.hero, 'idle'); w.hero.face = 1; } }, { at: 168, act: w => w.set(w.hero, 'lower') },
      { at: 200, act: w => w.voice('girl_hum', true) }, { at: 372, act: w => { w.set(w.hero, 'idle'); w.voice('papa_breathe'); } },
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
/** The iron is in pieces, the chain is slack, and for the first time his hands are empty. Somewhere behind the gate she hums, and he hears it too. */
export function letsGo(): Script {
  return {
    len: 520, beats: [
      { at: 0, act: w => { w.mill!.ram.free = 0; } }, { at: 14, act: w => { w.cue('chainbreak', RAM.gate); w.cue('hchain', RAM.gate); w.shake(6); } }, { at: 70, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; w.cue('cpant', RAM.gate); } }, { at: 150, act: w => w.cue('crelief', RAM.gate) },
      { at: 232, act: w => w.voice('girl_hum', true) }, { at: 420, act: w => { w.mill!.ram.gate = 0; w.cue('chaul', RAM.gate); w.cue('cgate', RAM.gate); w.shake(4); } },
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
/** He has let the last of the air of the yard go with him. Down here somebody hums. */
export function goesDown(): Script {
  return {
    len: 300, beats: [
      { at: 0, act: w => { w.hero.y = 262; w.hero.vy = -1.6; w.set(w.hero, 'idle'); w.sunk!.to = { x: 168, y: 128, v: .7 }; w.cue('seaplunge', w.hero.x); w.shake(4); } }, { at: 90, act: w => w.voice('girl_hum', true) }, { at: 150, act: w => { w.sunk!.to = { x: 206, y: 112, v: .5 }; } },
    ], done: w => { w.mood = 'cold'; w.sunk!.to = null; w.hero.y = Math.min(w.hero.y, 200); w.set(w.hero, 'idle'); },
  };
}
/** Under one of the gratings floats a small boat of wood. He knows who carved the notches into it, because he held the knife with her. */
export function herBoat(): Script {
  return {
    len: 440, beats: [
      { at: 0, act: w => { w.sunk!.to = { x: SUNK.boat - 24, y: DEPTH.air, v: .5 }; w.hero.face = 1; w.set(w.hero, 'drink'); w.say({ k: 'quiet' }); } }, { at: 46, act: w => w.voice('girl_hum', true) }, { at: 236, act: w => { w.sunk!.boat = 0; w.cue('seaair', SUNK.boat, .8); w.flash(.16); } }, { at: 300, act: w => w.voice('girl_papa', true) },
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
      { at: 420, act: w => { w.set(w.sunk!.eel.a, 'dying'); w.sunk!.back = 0; w.cue('eelthrash', w.cam + 520); w.shake(7); } }, { at: 520, act: w => { w.sunk!.lift = 0; w.cue('seachoir', w.hero.x); } }, { at: 606, act: w => w.voice('girl_papa', true) }, { at: 640, act: w => w.cue('seachoir', w.hero.x, 1.12) },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
