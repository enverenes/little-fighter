// How the test player gets through: src/papa/sluice.ts. He whistles where they are wanted, makes himself small when somebody comes, and runs when the way is free.
import { across, DROP, flat, PULLS, NEEDS, REACH, WAY, type Big, type Sluice } from '../../src/papa/sluice';
import type { Pad, World } from '../../src/papa/world';

const REST: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };
export const play = (rnd: () => number, skill: number) => {
  let sees = 0, last = -999, calls = -999, small = 0;
  return (w: World): Pad | null => {
    const s = w.stretch as Sluice, h = w.hero, p = { ...REST }; if (s.end >= 0 || s.lost >= 0) return p;
    const go = (x: number, z: number) => { const dx = x - h.x, dz = z - h.z; p.x = Math.abs(dx) > 5 ? Math.sign(dx) : 0; p.z = Math.abs(dz) > 4 ? Math.sign(dz) * .9 : 0; return !p.x && !p.z; };
    const call = () => { if (w.tick - calls < 90) return; calls = w.tick; p.x = p.z = 0; p.attack = w.tick - last > 1; last = w.tick; };
    // whoever comes close: small, until he has gone by
    const comes = (b: Big) => /^(goes|charges|back|lines)$/.test(b.s) && Math.abs(b.a.x - h.x) < (b.s === 'charges' ? 90 : 34) && Math.abs(b.a.z - h.z) < 15 && (h.x - b.a.x) * b.a.face > -14;
    if (s.bigs.some(comes)) { if (sees === 0) small = rnd() < .25 + skill * .8 ? 1 : 0; sees = 12; } else if (sees > 0) sees--; if (sees > 0 && small) { p.guard = true; return p; }
    const drop = s.drops.find(d => d.t < DROP.warns + DROP.falls + DROP.burns && Math.abs(d.x - h.x) < 30 && Math.abs(d.z - h.z) < 15); if (drop && (rnd() < skill || sees < 0)) { p.z = h.z > drop.z ? 1 : -1; if (h.z > 66 || h.z < 6) p.x = h.x > drop.x ? 1 : -1; else p.x = drop.x > h.x ? -.4 : .4; return p; }
    if (h.x < WAY.bars + 50) { go(WAY.bars + 90, 40); return p; }
    if (s.broke < 0) { if (go(across(WAY.door, h.z) - 26, h.z)) call(); return p; }
    if (h.x < across(WAY.run[1], h.z) + 6) { go(WAY.run[1] + 110, 40); if (h.x > across(WAY.run[0], h.z) - 16 && h.y <= 0) p.jump = w.tick % 3 === 0; return p; }
    if (h.x < across(WAY.shutter, h.z) + 12) {
      if (s.shut > .55 || s.bigs.some(b => b.s === 'listens' && flat(b.a) > WAY.plate[0] && flat(b.a) < WAY.plate[1])) { go(WAY.shutter + 120, h.z < 50 ? 60 : h.z); return p; }
      if (s.bigs.some(b => b.s === 'goes' || b.s === 'hears')) { go(WAY.plate[1] + 96, 66); return p; } if (go(across(WAY.plate[0] + 38, 28), 28)) call(); return p;
    }
    if (h.x < across(WAY.grate, h.z) + 12) { if (s.pulls < PULLS) { if (go(WAY.ring - 8, 12) || s.rings(h)) { p.x = p.z = 0; p.attack = h.move !== 'pull' && w.tick % 9 === 0; } return p; } go(WAY.grate + 120, h.z < 40 ? 50 : h.z); return p; }
    // the scale needs all of them at the same time: first whoever is far away, then from the scale itself
    const mid = (WAY.scale[0] + WAY.scale[1]) / 2, free = s.bigs.filter(b => b.s !== 'lies' && b.a.x > WAY.shutter), deaf = free.filter(b => Math.abs((b.s === 'goes' || b.s === 'hears' ? b.to.x : b.a.x) - mid) > REACH - 12), going = free.some(b => b.s === 'goes' || b.s === 'hears');
    if (deaf.length) { const b = deaf[0], at = b.a.x > mid ? mid + REACH - 40 : mid - REACH + 60; if (go(at, 58) && !going) call(); return p; }
    if (s.load < NEEDS && !free.every(b => Math.abs(b.to.x - mid) < 60 && b.s !== 'back' && b.s !== 'stands')) { if (go(mid, 40)) call(); return p; }
    go(mid + 100, 66); return p;
  };
};
