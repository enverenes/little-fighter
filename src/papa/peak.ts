// What happens under the bells on top of the tower (belfry.ts): he sits there with one of them over his head, he hears it swell, and he falls silent.
import type { Script } from './scenes';
import type { World } from './world';

/** A blow against his own bell: it goes through whoever stands there. */
const tolls = (w: World) => { const g = w.giant!; w.beats.push({ k: 'peal', x: g.x - 20, z: g.z }); w.shake(12); w.shove(); };
const he = (w: World) => w.giant!;

/** The hatch has fallen shut. He hasn't heard it. Then the wind brings the sea up to him, and he does what he always does against it. */
export function ringerSees(): Script {
  return {
    len: 250, brief: [[60, 250]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); w.set(he(w), 'sits'); he(w).face = -1; w.lead = he(w).x - 190; } },
      { at: 84, act: w => { w.set(he(w), 'covers'); w.cue('seasurge', he(w).x, .7); } }, { at: 164, act: w => w.set(he(w), 'beats') }, { at: 182, act: tolls },
    ], done: w => { w.lead = null; w.set(w.hero, 'idle'); w.set(he(w), 'idle'); he(w).wait = 20; },
  };
}
/** The bell cracks, and what he has never wanted to hear comes in. He strikes against it, twice, and then he sees who it was. */
export function ringerHears(): Script {
  const blow = (at: number) => [{ at, act: (w: World) => w.set(he(w), 'beats') }, { at: at + 18, act: tolls }];
  return {
    len: 262, brief: [[14, 96], [160, 262]], beats: [{ at: 14, act: w => w.shove() }, { at: 16, act: w => { w.say({ k: 'quiet' }); w.set(he(w), 'bursts'); } }, { at: 60, act: w => { w.set(w.hero, 'idle'); w.cue('seasurge', he(w).x, .8); } }, ...blow(168), ...blow(212)],
    done: w => { w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(w.hero.max, w.hero.hp + 40); he(w).plan = []; he(w).poise = 0; w.set(he(w), 'idle'); he(w).wait = 30; if (w.hero.move !== 'rage') w.set(w.hero, 'idle'); w.begin(); },
  };
}
/** Then nobody rings any more. One can hear how high it is. */
export function ringerFalls(): Script {
  return {
    len: 560, brief: [[0, 230], [340, 450]], beats: [
      { at: 24, act: w => w.shove() }, { at: 96, act: w => { w.set(w.hero, 'idle'); w.say({ k: 'quiet' }); w.mood = 'hope'; } }, { at: 250, act: w => w.set(w.hero, 'lower') },
      { at: 374, act: w => w.say({ k: 'cue', name: 'toll', x: he(w).x, pitch: .5, level: .4 }) }, { at: 420, act: w => { w.set(w.hero, 'idle'); w.hero.face = -1; } },
    ], done: w => { if (w.gifts.has('bell')) { w.over = true; w.say({ k: 'cleared' }); } else w.stretch!.wins!(w); },
  };
}
/** Its voice goes over into his blade, and out over the town. Then it is quiet, and far below something answers. */
export function takesIt(): Script {
  return {
    len: 210, brief: [[0, 118]], beats: [
      { at: 3, act: w => { w.cue('knell', he(w).x); w.flash(.5); w.shake(7); } }, { at: 6, act: w => { w.beats.push({ k: 'peal', x: he(w).x + he(w).face * 34, z: he(w).z }); } },
      { at: 62, act: w => { w.set(w.hero, 'idle'); w.cue('ostorm', w.hero.x, .7); w.cue('groar', w.hero.x, .5, .7); w.shake(6); } }, { at: 88, act: w => { w.cue('seasurge', w.hero.x, .8); w.shake(9); } },
    ], done: w => { w.mood = 'rage'; w.set(w.hero, 'idle'); },
  };
}
