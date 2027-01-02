// How the test player gets through: src/papa/frost.ts. Null: he plays on as he does everywhere else.
import { HIDDEN, LAST, TRAIL, type Frost } from '../../src/papa/frost';
import type { Pad, World } from '../../src/papa/world';

/** He lights what he comes past, keeps moving, steps off what is about to break, follows the boy's feet, and pulls himself loose at the end. */
export const play = (rnd: () => number, skill: number) => {
  let beat = 0, late = 0; const none: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };
  return (w: World): Pad | null => {
    const r = w.stretch as Frost, h = w.hero; beat++; if (r.dip) return none; if (r.rime) return { ...none, attack: beat % 14 === 0 };
    const i = r.index(h.x, h.z), f = r.fields[i]; if (f?.s === 3) { late++; if (late > 22 - skill * 14 || h.y > 0) return { ...none, x: r.fields[i + 1]?.s < 3 ? 1 : -1, z: h.z > 37 ? -.4 : .4 }; } else late = 0;
    if (w.locked || w.foes().some(a => Math.abs(a.x - h.x) < 90 && !r.late)) return null;
    const cold = r.fires.find(q => q.t < 0 && h.x > q.x - 50 && h.x < q.x + 40); if (cold) return h.z > 24 ? { ...none, z: -1 } : { ...none, attack: beat % 16 === 0 };
    if (r.gust > 0 && r.gust < 240) { if (r.lee(h.x, h.z)) return { ...none, x: r.stood > 8 && r.blast < .1 ? 1 : 0 }; const s = r.still.find(q => !q.gone && !q.low && q.t < 0 && q.x > h.x + 4 && q.x < h.x + 150); if (s && skill > .3) return { ...none, x: s.x - h.x > 22 ? 1 : 0, z: Math.abs(s.z - h.z) > 10 && s.x - h.x < 60 ? Math.sign(s.z - h.z) : 0 }; }
    if (h.x < LAST.lead) return { ...none, x: 1 }; if (h.x > LAST.stops - 16 && !r.free) return { ...none, x: h.x < LAST.stops - 6 ? 1 : 0 };
    const hidden = HIDDEN.find(([a, b]) => h.x < (b + 1) * 48 + 6 && h.x > a * 48 - 100), way = TRAIL.find(([x]) => x > h.x + 6) ?? TRAIL[TRAIL.length - 1], z = hidden ? hidden[2] ? 11 : 63 : way[1], off = z - h.z; if (Math.abs(off) > 9 && hidden && h.x > hidden[0] * 48 - 26) return { ...none, z: Math.sign(off) }; void rnd;
    return { ...none, x: 1, z: Math.abs(off) > 4 ? Math.sign(off) : 0 };
  };
};
