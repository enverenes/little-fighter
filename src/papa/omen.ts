// How the Crowned One comes, how he gives the sea a sign, and how he goes. What he does in between is in crown.ts. Nobody says a word in any of it.
import type { Ebb } from './ebb';
import { FOOT } from './scythe';
import type { Scene, World } from './world';

type Script = Omit<Scene, 't' | 'next'>;
/** So far away from him somebody stands when he goes down before him. */
export const BEFORE = 98;
const he = (w: World) => (w.stretch as Ebb).crown!;
const own = (w: World, what: string, x: number, z = 30, n = 1) => w.say({ k: 'own', what, x, z, y: 0, n });
/** He turns to where he is needed, and stands. */
const stands = (w: World, face: 1 | -1) => { const h = w.hero; h.y = 0; h.vx = 0; h.face = face; h.move = ''; w.set(h, 'idle'); };

/** A scythe in the sand, taller than a man. The boy has found it first, and he puts out his hand. The birds go. Then something black runs up along the shaft and stands there, and last of all comes the crown. He takes it out of the ground as somebody takes up his work. */
export function heStands(): Script {
  return {
    len: 424, brief: [[78, 250], [312, 400]], beats: [
      { at: 0, act: w => { const c = he(w); w.say({ k: 'quiet' }); w.lead = c.a.x - 166; w.lad!.go(c.a.x + 7, 38, 'idle', 2.95); } }, { at: 50, act: w => w.lad!.does(w, 'point', -1) },
      { at: 78, act: w => { const x = he(w).a.x; w.cue('cwhum', x - FOOT, 1.3, 1.6); own(w, 'rings', x - FOOT); w.shake(2); } }, { at: 92, act: w => { w.cue('birds', w.cam + 400, .8); own(w, 'gulls', w.cam + 400, 0); w.lad!.does(w, 'start', -1); } },
      { at: 104, act: w => { const a = he(w).a; a.move = ''; w.set(a, 'rises'); w.mood = 'cold'; } }, { at: 132, act: w => w.lad!.go(he(w).a.x + 268, 6, 'hide', 2.95) },
      { at: 226, act: w => { const a = he(w).a; w.cue('cwcrown', a.x); own(w, 'crown', a.x, a.z); } }, { at: 250, act: w => w.closer(he(w).a, 84, 30) }, { at: 312, act: w => { w.whole(); w.lead = null; stands(w, 1); } },
      { at: 324, act: w => { const a = he(w).a; a.move = ''; w.set(a, 'draws'); } }, { at: 334, act: w => { const a = he(w).a; own(w, 'drawn', a.x - FOOT, a.z, -1); w.shake(4); } }, { at: 372, act: w => { w.braces = true; w.cue('cloth', w.hero.x); } },
    ], done: w => { w.lad!.free(); w.mood = 'rage'; he(w).begins(w, 34); },
  };
}
/** Half of him is gone, and he has seen enough of this. He does as he has always done: the shaft on the ground, once. Far out the sea gets up. */
export function seaStands(): Script {
  return {
    len: 356, brief: [[58, 196], [270, 330]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); const h = w.hero; h.y = 0; h.vy = 0; } }, { at: 34, act: w => { stands(w, w.hero.x < he(w).a.x ? 1 : -1); w.lead = Math.max(w.cam + 130, Math.min(w.cam + 400, w.hero.x)); } }, { at: 58, act: w => { const a = he(w).a; a.move = ''; w.set(a, 'fade'); } },
      { at: 92, act: w => { const c = he(w), a = c.a; w.lead = null; a.x = Math.min(w.cam + 590, w.hero.x + 134); a.z = w.hero.z; a.face = -1; a.move = ''; w.set(a, 'forms'); stands(w, 1); } }, { at: 116, act: w => { const a = he(w).a; a.move = ''; w.set(a, 'toll'); } },
      { at: 146, act: w => { const c = he(w); own(w, 'told', c.a.x - 16, c.a.z); w.shake(13); c.rises(w); w.cue('under', w.cam + 60, 1.1); } }, { at: 158, act: w => { stands(w, -1); w.lad!.does(w, 'point', -1); } }, { at: 176, act: w => { w.cue('seasurge', w.cam, .7); w.shake(5); } }, { at: 214, act: w => w.lad!.does(w, 'whistle', -1) },
      { at: 236, act: w => { w.cue('rfall', w.cam + 20, .6); w.shake(7); } }, { at: 278, act: w => { stands(w, 1); w.lad!.free(); const a = he(w).a; a.move = ''; w.set(a, 'draws'); w.cue('cloth', w.hero.x); } },
    ], done: w => { w.lad!.free(); w.set(w.hero, 'idle'); he(w).second(w); },
  };
}
/** Somebody has driven him before himself across the bottom of the sea. He goes down on his knee, takes the crown from his head and lays it down before him. He has found whom he was looking for. The father goes past him and doesn't look at it. Behind his back it is only sand, and then nobody holds the sea any more. */
export function heChooses(): Script {
  return {
    len: 506, brief: [[96, 166], [222, 480]], beats: [
      { at: 0, act: w => { w.say({ k: 'quiet' }); const h = w.hero; h.y = 0; h.vy = 0; } }, { at: 60, act: w => { const h = w.hero, a = he(w).a; if (Math.abs(a.x - h.x) < BEFORE - 12) w.lead = a.x + (h.x > a.x ? 1 : -1) * BEFORE; } },
      { at: 96, act: w => { const h = w.hero, c = he(w); w.lead = null; stands(w, h.x < c.a.x ? 1 : -1); w.set(h, 'lower'); w.mood = 'cold'; w.closer(c.a, 50, (h.x - c.a.x) / 2); } }, { at: 132, act: w => { const a = he(w).a; a.move = ''; w.set(a, 'bares'); } },
      { at: 228, act: w => { const c = he(w), a = c.a; w.whole(); c.laid = { x: a.x + a.face * 30, z: Math.min(70, a.z + 3) }; own(w, 'laid', c.laid.x, c.laid.z); w.cue('uclank', c.laid.x, 1.5, .5); a.move = ''; w.set(a, 'bared'); } },
      { at: 246, act: w => { const c = he(w); w.set(w.hero, 'idle'); w.lead = Math.min(w.wide, Math.max(w.hero.x + 36, c.a.x + 84)); } }, { at: 398, act: w => { const a = he(w).a; a.move = ''; w.set(a, 'crumble'); } }, { at: 424, act: w => { w.cue('under', w.cam + 60, 1.1); w.shake(4); w.lad!.does(w, 'start', -1); } },
      { at: 458, act: w => { w.lead = null; stands(w, -1); w.cue('rfall', w.cam, .6); w.shake(8); } }, { at: 474, act: w => w.lad!.does(w, 'wave', -1) },
    ], done: w => { const h = w.hero; stands(w, 1); w.set(h, 'idle'); w.lad!.free(); he(w).ends(w); },
  };
}
