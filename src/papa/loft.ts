// What happens before her net and after it, on the deck of the ship (hulk.ts): she sews, she hears him, the lights go out, and then they all go up.
import { rest } from './ends';
import { CREW } from './forty';
import { HALL } from './hulk';
import type { Script } from './scenes';
import type { World } from './world';

const her = (w: World) => w.mender!;
/** She has sat there all the time with her back to him. A plank gives under his foot, and the needle stops. */
export function netStops(): Script {
  return {
    len: 330, brief: [[60, 330]], beats: [
      { at: 0, act: w => { w.mood = 'cold'; w.say({ k: 'quiet' }); w.set(her(w), 'sews'); w.lead = her(w).x - 210; } }, { at: 74, act: w => { w.lead = null; w.hero.vx = 0; w.set(w.hero, 'idle'); w.cue('plank', w.hero.x, .72); } },
      { at: 92, act: w => { w.set(her(w), 'halts'); w.cue('mdrip', her(w).x); } }, { at: 156, act: w => w.set(her(w), 'rise') }, { at: 240, act: w => { her(w).face = w.hero.x < her(w).x ? -1 : 1; w.shove(); } },
    ], done: w => { w.lead = null; w.met = true; her(w).face = w.hero.x < her(w).x ? -1 : 1; w.set(w.hero, 'idle'); w.snare.begins(w); },
  };
}
/** Only wet rope is left of her. The lights in it go up past the mast, one after the other, and the last one after a while. */
export function allSailed(): Script {
  const goes = (at: number, n: number) => ({ at, act: (w: World) => { const a = her(w); w.say({ k: 'leaves', x: a.x, z: a.z, n }); if (n % 8 === 1) w.cue('chime', a.x, 1 + n * .012, .3); } });
  return {
    len: 470, brief: [[0, 470]], beats: [
      { at: 10, act: w => w.shove() }, { at: 90, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; w.say({ k: 'quiet' }); } }, ...Array.from({ length: CREW - 1 }, (_, i) => goes(120 + Math.round(i * 2.6 + i * 7 % 5), i + 1)),
      { at: 268, act: w => w.set(w.hero, 'lower') }, goes(330, CREW), { at: 332, act: w => w.cue('mdrift', her(w).x, 1.3, .5) }, { at: 400, act: w => { w.set(w.hero, 'idle'); w.cue('toll', w.hero.x + 500, .8, .5); } },
    ], done: w => { rest(w); if (w.gifts.has('eddy')) goesOn(w, 50); else comesDown(w); },
  };
}
const goesOn = (w: World, ticks: number) => w.yard!.later(ticks, q => { if (!q.over) { q.over = true; q.say({ k: 'cleared' }); } });
/** It falls out of the dark over him, knocks on the planks a few times and lies there. How high it hangs, how fast it falls, what is left of that after each knock, how far from what is left of her, and how long he then has to try what it gives him. */
const FLOAT = { high: 190, beside: 46, falls: .22, left: .4, knocks: 4, tries: 480 } as const;
/** What has held her net up all these years: a ball of glass. Whoever has it on him finds water under his boots, even in the air. The ship doesn't let him go before he has it. */
function comesDown(w: World) {
  let v = 0, n = 0, lies = false; const t = w.yard!.put({ name: 'float', pic: 'float', x: her(w).x + FLOAT.beside * (her(w).x < HALL.sits ? 1 : -1), z: -HALL.at, y: FLOAT.high, near: 34, waits: () => !lies, done: q => { const h = q.hero; q.gifts.add('eddy'); q.cue('eddy', h.x); q.say({ k: 'won', gift: 'eddy', x: h.x, up: HALL.at + 30 }); learns(q, FLOAT.tries); } });
  const falls = (q: World) => { v -= FLOAT.falls; t.y += v; if (t.y <= 0) { t.y = 0; v *= -FLOAT.left; q.cue('glassfall', t.x, 1 + n * .05, 1 / (n + 1)); if (++n >= FLOAT.knocks) { lies = true; return; } } q.yard!.later(1, falls); }; w.yard!.later(30, falls);
}
/** He may try it at once. Once he has come down from it, or doesn't want to, it goes on. */
function learns(w: World, left: number) { if (left <= 0 || w.land!.hopped && w.hero.y <= 0) goesOn(w, 50); else w.yard!.later(1, q => learns(q, left - 1)); }
