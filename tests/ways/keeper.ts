// How the test player gets through: src/papa/keeper.ts. What stands there does what he does, a little later and where he stood. So he strikes twice, gets away, and comes back when it has come down.
// In the end it looks where he is until its hand comes down: then he waits for it and gets away only in the last moment, and strikes once at a time.
import { MOVES } from '../../src/papa/moves';
import { REST, type Actor, type Pad, type World } from '../../src/papa/world';

const CUTS = 2, EDGE = [160, 1240] as const;
/** His blow is under way and hasn't landed yet: nobody gives that away. */
const strikes = (h: Actor) => !h.struck.length && !!MOVES.hero[h.move]?.steps.slice(h.step).some(s => s.hit);
export const play = (rnd: () => number, skill: number) => {
  let i = 0, cuts = 0, roll = 0, side = 1, slow = 0, seen = 0, nerve = 0, known = 0, leaps = false;
  return (w: World): Pad => {
    i++; const p: Pad = { ...REST }, h = w.hero, a = w.child!, k = w.keeper!; if (w.scene || h.hp <= 0) return p; const inside = (to: number) => h.x < EDGE[0] ? 1 : h.x > EDGE[1] ? -1 : to;
    if (k.free) { if (k.part === 'open' && Math.abs(w.waif.x - h.x) < 86) p.attack = i % 14 === 0; else p.x = Math.sign(k.part === 'open' ? w.waif.x - h.x : 1); return p; }
    if (roll > 0) { roll--; p.guard = roll % 6 < 3; p.x = side; if (h.move === 'roll') roll = 0; return p; } if (slow > 0) { slow--; return p; }
    if (w.arm === 'quill' && /^throw/.test(h.move) && cuts >= CUTS && w.quills.ready(w)) { p.attack = true; return p; } // and calls his feathers back
    // where the water is dark, and what comes down there
    const next = k.next, finds = k.finds(w); if (next && next.at !== seen) { seen = next.at; nerve = Math.round((rnd() - .5) * (1 - skill) * 44); }
    if (finds && next && Math.abs(next.x - h.x) < 74) { if (h.move === 'roll' || strikes(h)) return p; if (next.at - w.tick < next.falls + 4 + nerve) { side = inside(a.x > h.x ? -1 : 1); roll = 14; } return p; }
    if (next?.does === 'trails') { // the same way he has just run, from behind him: over it he goes, or it takes his legs away
      if (next.at !== known) { known = next.at; leaps = rnd() < .35 + skill * .65; } const along = (h.x - next.x) * next.face; if (leaps && along > -140 && along < 176 && Math.abs(h.z - next.z) < 32) { if (h.move === 'crouch' || h.y > 0) return p; if (next.at - w.tick < 14 && !strikes(h)) p.jump = i % 3 === 0; return p; }
    }
    const near = !!next && Math.abs(next.x - h.x) < 74, off = Math.abs(a.x - h.x), lies = MOVES.child[a.move].steps[a.step].pic === 'gh6', up = /^(slaps|strikes|hammers|trails|jumps)$/.test(a.move) && !lies;
    if (up && off < 78 && w.tick % 3 && !(cuts >= (finds ? 1 : CUTS) && near)) { if (off < 50 && h.move !== 'roll' && rnd() < skill * .3) { side = inside(h.x > a.x ? 1 : -1); roll = 20; } p.x = Math.sign(h.x - a.x) || 1; return p; }
    if (cuts >= (finds ? 1 : CUTS)) { if (strikes(h)) return p; if (near) { side = inside(a.x > h.x ? -1 : 1); if (rnd() > skill) slow = 16; roll = 24; } else if (!next) cuts = 0; return p; }
    if (next && !near && next.at - w.tick < 60) return p; // first it has to come down there
    const dx = a.x - h.x; if (Math.abs(a.z - h.z) > 9) p.z = Math.sign(a.z - h.z);
    if (Math.abs(dx) > 46) p.x = Math.sign(dx); else if (dx * h.face < 0) p.x = Math.sign(dx) * .5; else if (!up && i % 8 === 0) { p.attack = true; cuts++; } return p;
  };
};
