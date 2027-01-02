// How the test player gets through: src/papa/rails.ts. Null: he plays on as he does everywhere else.
import { ends, GAP, IRON, WAGON, type Iron, type Rails } from '../../src/papa/rails';
import { REST, type Pad, type World } from '../../src/papa/world';

/** He rolls under what comes, jumps before the wagon lands, and walks against the slope. How often he thinks of it depends on how good he is. */
export const play = (rnd: () => number, skill: number) => {
  const seen = new WeakMap<Iron, boolean>(), sees = () => rnd() < .5 + .5 * skill; let gap: object | null = null, leaps = true;
  return (w: World): Pad | null => {
    const r = w.stretch as Rails, h = w.hero; if (w.scene || h.hp <= 0 || r.leg === 'stands' || r.leg === 'there' || r.leg === 'leaps') return null; const mid = h.x < 320 ? 1 : -1;
    for (const i of r.irons) { if (i.met.includes(h.id) || Math.abs(h.z - WAGON.lanes[i.lane]) > WAGON.half + 3) continue; const far = i.x - h.x; if (far < -16 || far > r.v * IRON.pace * 8 + 18) continue; if (!seen.has(i)) seen.set(i, sees()); if (seen.get(i) && h.y <= 0) return { ...REST, guard: h.move !== 'guard' && h.move !== 'roll', x: mid }; }
    if (r.gap && r.gap !== gap) { gap = r.gap; leaps = sees(); } if (r.air && leaps) { const left = GAP.air - r.air; if (left < 26 && left > 4) return { ...REST, jump: h.y <= 0 && left % 3 === 0 }; }
    if (r.fell > 6) return { ...REST, jump: r.fell % 6 === 0 };
    if (r.lean && Math.abs(r.lean) > .4) { const [lo, hi] = ends(h.z), near = r.lean > 0 ? hi - h.x : h.x - lo; if (near < 90) return { ...REST, x: -Math.sign(r.lean) }; }
    if (w.quiet) return { ...REST, x: Math.abs(h.x - 320) > 30 ? mid : 0 }; return null;
  };
};
