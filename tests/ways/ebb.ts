// How the test player gets through: src/papa/ebb.ts. Null: he plays on as he does everywhere else.
import { CHAIN, HAND, MAST, SHORE, WAY, type Ebb } from '../../src/papa/ebb';
import { REST, type Pad, type World } from '../../src/papa/world';

export const play = (rnd: () => number, skill: number) => {
  const seen = new Map<number, boolean>(), minds = (id: number) => { if (!seen.has(id)) seen.set(id, rnd() < .55 + skill * .5); return seen.get(id)!; }; let lane = 37, late = 0;
  return (w: World): Pad | null => {
    const e = w.stretch as Ebb, h = w.hero, p: Pad = { ...REST }; if (h.hp <= 0) return p;
    if (e.part === 'calm') { // he takes his time, and most of them back to the water
      const q = e.lies(h) ?? e.left.find(o => !o.home && o.x > h.x - 40 && o.x - h.x < 90), t = w.yard!.at(w); if (q && minds(q.pool)) { if (e.lies(h)) { p.attack = true; return p; } p.x = Math.abs(q.x - h.x) > 14 ? Math.sign(q.x - h.x) : 0; p.z = Math.abs(q.z - h.z) > 6 ? Math.sign(q.z - h.z) : 0; return p; }
      if (t && minds(t.x)) { p.attack = w.tick % 11 === 0; return p; } const near = w.yard!.things.find(o => !o.gone && o.x > h.x - 20 && o.x - h.x < 160 && minds(o.x)); if (near && h.z > 14) p.z = -1; p.x = 1; return p;
    }
    if (e.part === 'boat' || e.part === 'under') { p.guard = minds(1); return p; } if (e.part === 'after') { p.x = e.t > 90 ? 1 : 0; return p; }
    const l = w.lad!.a; if (e.fallen >= 0 && !e.led) { if (Math.abs(h.x - l.x) < HAND.near - 8 && Math.abs(h.z - l.z) < 20) { p.attack = true; return p; } p.x = Math.abs(l.x - h.x) > 24 ? Math.sign(l.x - h.x) : 0; p.z = Math.abs(l.z - h.z) > 8 ? Math.sign(l.z - h.z) : 0; const c = WAY.find(q => q.k === 'chain' && q.x > h.x && q.x - h.x < 40); p.jump = !!c && h.y <= 0; return p; }
    p.x = 1; const c = WAY.find(q => q.k === 'chain' && q.x > h.x - 4 && q.x - h.x < 40); if (c && h.y <= 0 && c.x - h.x < 34 && c.x - h.x > 8 && late <= 0) { if (minds(c.x)) { p.jump = true; late = 8; } } late--; void CHAIN;
    const bad = (z: number) => e.masts.some(m => m.t < MAST.wait && m.x > h.x - MAST.half - 10 && Math.abs(m.z - z) < MAST.deep + 5 && minds(m.x)) || WAY.some(q => q.x > h.x - 10 && q.x - h.x < 180 && (q.k === 'block' && Math.abs(q.z - z) < 20 || q.k === 'pool' && q.x - h.x < 130 && z > q.z0 - 4 && z < q.z1 + 4 && minds(q.x))) || WAY.some(q => q.k === 'pool' && h.x > q.x && h.x < q.x + q.w && z > q.z0 && z < q.z1);
    if (bad(lane)) lane = [37, 14, 60, 4, 70, 26, 48].filter(z => !bad(z)).sort((a, b) => Math.abs(a - h.z) - Math.abs(b - h.z))[0] ?? lane; p.z = Math.abs(lane - h.z) > 4 ? Math.sign(lane - h.z) : 0; void SHORE; return p;
  };
};
