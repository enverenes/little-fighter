// How the test player gets through: src/papa/gate.ts. Null: he plays on as he does everywhere else.
import { YARD, type Gate } from '../../src/papa/gate';
import { STREET, type Pad, type World } from '../../src/papa/world';

const NONE: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };
/** Whoever goes for the boy goes first, then the bolt. In between he stays near the wheel. */
export const play = (rnd: () => number, skill: number) => {
  let tick = 0, sees = 0;
  return (w: World): Pad | null => {
    const g = w.stretch as Gate, h = w.hero; tick++; const to = (x: number, z: number, near = 6): Pad => ({ ...NONE, x: Math.abs(x - h.x) > near ? Math.sign(x - h.x) : 0, z: Math.abs(z - h.z) > 4 ? Math.sign(z - h.z) : 0 });
    if (w.scene || h.hp <= 0) return NONE; if (g.part === 'comes') return to(YARD.wide, 30);
    if (g.part === 'open') { const p = to(YARD.gate, 0, 4); return Math.abs(YARD.gate - h.x) < 8 ? { ...p, x: 0, z: h.z < 2 ? tick % 20 < 10 ? -1 : 0 : -1 } : { ...p, z: h.z > 24 ? -1 : 0 }; }
    if (g.part === 'both') return to(YARD.gate + 40, 40); if (g.part !== 'turns') return w.foes().length ? null : to(YARD.wheel - 60, 34);
    const after = w.foes().filter(f => g.hunts.has(f.id) && f.move !== 'rise').sort((a, b) => Math.abs(a.x - YARD.wheel) - Math.abs(b.x - YARD.wheel))[0]; if (!after) sees = 0; else sees++;
    const close = w.foes().some(f => !g.hunts.has(f.id) && Math.abs(f.x - h.x) < 70 && Math.abs(f.z - h.z) < 18);
    if (after && sees > 26 - skill * 20 && !(close && rnd() < .4)) {
      const side = after.x > h.x ? 1 : -1, gap = Math.abs(after.x - h.x), dz = after.z - h.z; if (gap < 46 && Math.abs(dz) < 9) return { ...NONE, x: h.face === side ? 0 : side, attack: tick % 14 < 5 };
      return { ...NONE, x: gap > 34 ? side : 0, z: Math.abs(dz) > 6 ? Math.sign(dz) : 0 };
    }
    if (g.jam === 'stuck' && !close) { const at = w.yard!.get('bolt')!; if (Math.abs(at.x - 34 - h.x) < 8 && Math.abs(at.z - h.z) < 12) return { ...NONE, x: h.face > 0 ? 0 : 1, attack: tick % 16 < 5 }; return to(at.x - 34, at.z + 6); }
    return w.foes().length ? null : to(YARD.wheel - 70, Math.min(STREET.depth, 34));
  };
};
