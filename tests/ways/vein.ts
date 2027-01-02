// How the test player gets through: src/papa/vein.ts. He goes while the hammer rings and stands while it doesn't. Null: he plays on as he does everywhere else.
import type { Pad, World } from '../../src/papa/world';
import { CHAINS, type Vein } from '../../src/papa/vein';

const NONE: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };
/** The other way: he hears nothing, runs on, and strikes at whatever is there. */
export const way = { deaf: false };
const deaf = () => { let lane = 40, hit = 0; return (w: World): Pad | null => {
  const s = w.stretch as Vein, h = w.hero; if (w.scene || s.fall) return NONE; const on = !w.locked && s.end < 0, q = s.pit(h.x, h.z, 22); if (!on) return s.end >= 0 ? s.end < 210 ? NONE : { ...NONE, x: s.pit(h.x + 30, h.z, 14) ? 0 : 1, z: h.x < 2170 ? 1 : Math.sign(40 - h.z) * (Math.abs(40 - h.z) > 6 ? 1 : 0) } : q && h.y <= 0 ? { ...NONE, x: h.x < q.x ? -1 : 1, z: h.z < (q.z0 + q.z1) / 2 ? -1 : 1 } : null;
  if (hit > 0) { hit--; return { ...NONE, attack: hit % 14 === 7 }; } if (w.actors.some(a => { const m = s.minds.get(a.id); return !!m && a.hp > 0 && m.s === 'hunts' && Math.abs(a.x - h.x) < 170; })) return null;
  const near = w.actors.find(a => { const m = s.minds.get(a.id); return !!m && a.hp > 0 && m.s !== 'hunts' && a.x > h.x && a.x - h.x < 44 && Math.abs(a.z - h.z) < 9; }); if (near) { hit = 20; return NONE; }
  const p = s.pit(h.x + 60, h.z, 12) ?? s.pit(h.x + 34, h.z, 12); if (p) lane = p.z0 > 14 ? Math.max(3, p.z0 - 14) : Math.min(70, p.z1 + 14); const dz = Math.abs(lane - h.z) > 5 ? Math.sign(lane - h.z) : 0, blocked = p && Math.abs(h.z - (p.z0 + p.z1) / 2) < (p.z1 - p.z0) / 2 + 8; return { ...NONE, x: blocked ? 0 : 1, z: dz };
}; };
export const play = (rnd: () => number, skill: number) => { if (way.deaf) return deaf(); let lane = 40, hit = 0, late = 0; return (w: World): Pad | null => {
  const s = w.stretch as Vein, h = w.hero; if (w.scene) return NONE; if (s.fall) return NONE;
  const hot = s.loud(h.x) < .14 && w.slag.pools.find(p => p.life - p.t > 10 && Math.abs(p.x - h.x) < 34 && Math.abs(p.z - h.z) < 16); if (hot && h.y <= 0) { const way = h.x < hot.x ? -1 : 1; return { ...NONE, x: s.pit(h.x + way * 40, h.z, 10) ? -way : way, z: h.z < hot.z ? -.3 : .3 }; }
  if (w.locked) { const q = s.pit(h.x, h.z, 22); if (q && h.y <= 0) return { ...NONE, x: h.x < q.x ? -1 : 1, z: h.z < (q.z0 + q.z1) / 2 ? -1 : 1 }; const near = w.actors.some(a => s.minds.has(a.id) && a.hp > 0 && Math.abs(a.x - h.x) < 74 && (s.minds.get(a.id)!.s === 'hunts' || /^(swing|smash|jab)$/.test(a.move))); return s.loud(h.x) > .1 || near || w.slag.blobs.length ? null : NONE; } if (s.end >= 0) return s.end < 210 ? NONE : { ...NONE, x: s.pit(h.x + 30, h.z, 14) ? 0 : 1, z: h.x < 2170 ? 1 : Math.sign(40 - h.z) * (Math.abs(40 - h.z) > 6 ? 1 : 0) };
  if (hit > 0) { hit--; return { ...NONE, attack: hit % 14 === 7 }; }
  const loud = s.loud(h.x); if (s.alarm > 0 && loud < .1 && !w.actors.some(a => s.minds.has(a.id) && a.hp > 0 && Math.abs(a.x - h.x) < 80)) return NONE; const awake = w.actors.find(a => { const m = s.minds.get(a.id); return !!m && a.hp > 0 && m.s === 'hunts' && Math.abs(a.x - h.x) < 170; }); if (awake && awake.hp > 0) return null;
  // somebody who sleeps within reach: one good blow
  const near = w.actors.find(a => { const m = s.minds.get(a.id); return !!m && a.hp > 0 && m.s !== 'hunts' && a.x > h.x && a.x - h.x < 60 && Math.abs(a.z - h.z) < 9; }); if (near && loud > .35) { if (near.x - h.x > 40) return { ...NONE, x: 1 }; hit = 20; return NONE; } if (near && near.x - h.x < 52) return NONE;
  const p = s.pit(h.x + 60, h.z, 12) ?? s.pit(h.x + 34, h.z, 12); if (p) lane = p.z0 > 14 ? Math.max(3, p.z0 - 14) : Math.min(70, p.z1 + 14); else if (rnd() < .01) { const c = CHAINS.find(([x]) => x > h.x && x < h.x + 90); if (c && skill > .5) lane = c[1] > 34 ? 18 : 58; }
  const dz = Math.abs(lane - h.z) > 5 ? Math.sign(lane - h.z) : 0, blocked = p && Math.abs(h.z - (p.z0 + p.z1) / 2) < (p.z1 - p.z0) / 2 + 8;
  if (loud < .14 && skill > .3) { if (++late < 9 - skill * 9) return { ...NONE, x: blocked ? 0 : 1, z: dz }; return NONE; } late = 0; return { ...NONE, x: blocked ? 0 : 1, z: dz };
}; };
