// The scenes that run on the street itself, between two fights or in the middle of one. No words on screen, only what is heard and seen.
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
      w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(100, w.hero.hp + 40); w.giant!.plan = []; w.giant!.poise = 0; w.set(w.giant!, 'idle'); w.giant!.wait = 40;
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
    ], done: w => { w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(100, w.hero.hp + 40); w.set(w.hero, 'idle'); w.morrow!.poise = 0; w.set(w.morrow!, 'idle'); w.morrow!.wait = 24; },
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
