// How the test player gets through: src/papa/ebb.ts. Null: he plays on as he does everywhere else.
import { ROUND } from '../../src/papa/crown';
import { CHAIN, HAND, MAST, SHORE, WAY, type Ebb } from '../../src/papa/ebb';
import { REST, type Pad, type World } from '../../src/papa/world';

export const play = (rnd: () => number, skill: number) => {
  const seen = new Map<number, boolean>(), minds = (id: number) => { if (!seen.has(id)) seen.set(id, rnd() < .55 + skill * .5); return seen.get(id)!; }; let lane = 37, late = 0; const stands = tried(rnd, skill);
  return (w: World): Pad | null => {
    const e = w.stretch as Ebb, h = w.hero, p: Pad = { ...REST }; if (h.hp <= 0) return p;
    if (e.part === 'calm') { // he takes his time, and most of them back to the water
      const q = e.lies(h) ?? e.left.find(o => !o.home && o.x > h.x - 40 && o.x - h.x < 90), t = w.yard!.at(w); if (q && minds(q.pool)) { if (e.lies(h)) { p.attack = true; return p; } p.x = Math.abs(q.x - h.x) > 14 ? Math.sign(q.x - h.x) : 0; p.z = Math.abs(q.z - h.z) > 6 ? Math.sign(q.z - h.z) : 0; return p; }
      if (t && minds(t.x)) { p.attack = w.tick % 11 === 0; return p; } const near = w.yard!.things.find(o => !o.gone && o.x > h.x - 20 && o.x - h.x < 160 && minds(o.x)); if (near && h.z > 14) p.z = -1; p.x = 1; return p;
    }
    if (e.part === 'crown') return stands(w, e, p);
    if (e.part === 'boat' || e.part === 'under') { p.guard = minds(1); return p; } if (e.part === 'after') { p.x = e.t > 90 ? 1 : 0; return p; }
    const l = w.lad!.a; if (e.fallen >= 0 && !e.led) { if (Math.abs(h.x - l.x) < HAND.near - 8 && Math.abs(h.z - l.z) < 20) { p.attack = true; return p; } p.x = Math.abs(l.x - h.x) > 24 ? Math.sign(l.x - h.x) : 0; p.z = Math.abs(l.z - h.z) > 8 ? Math.sign(l.z - h.z) : 0; const c = WAY.find(q => q.k === 'chain' && q.x > h.x && q.x - h.x < 40); p.jump = !!c && h.y <= 0; return p; }
    p.x = 1; const c = WAY.find(q => q.k === 'chain' && q.x > h.x - 4 && q.x - h.x < 40); if (c && h.y <= 0 && c.x - h.x < 34 && c.x - h.x > 8 && late <= 0) { if (minds(c.x)) { p.jump = true; late = 8; } } late--; void CHAIN;
    const bad = (z: number) => e.masts.some(m => m.t < MAST.wait && m.x > h.x - MAST.half - 10 && Math.abs(m.z - z) < MAST.deep + 5 && minds(m.x)) || WAY.some(q => q.x > h.x - 10 && q.x - h.x < 180 && (q.k === 'block' && Math.abs(q.z - z) < 20 || q.k === 'pool' && q.x - h.x < 130 && z > q.z0 - 4 && z < q.z1 + 4 && minds(q.x))) || WAY.some(q => q.k === 'pool' && h.x > q.x && h.x < q.x + q.w && z > q.z0 && z < q.z1);
    if (bad(lane)) lane = [37, 14, 60, 4, 70, 26, 48].filter(z => !bad(z)).sort((a, b) => Math.abs(a - h.z) - Math.abs(b - h.z))[0] ?? lane; p.z = Math.abs(lane - h.z) > 4 ? Math.sign(lane - h.z) : 0; void SHORE; return p;
  };
};
/** The Crowned One: whoever has understood him goes towards him, whatever he does. Whoever hasn't steps back, as he does everywhere else. */
function tried(rnd: () => number, skill: number) {
  let was = '', misses = false, cool = 0, dodge = 0, late = 0;
  return (w: World, e: Ebb, p: Pad): Pad => {
    const c = e.crown!, a = c.a, h = w.hero, m = a.move, r = c.ring, dx = a.x - h.x, gap = Math.abs(dx), to = Math.sign(dx) || 1, beat = w.beat(a), t = w.into(a); if (m !== was) { if (!(was === 'gone' && r) && !(was === 'lean' && m === 'glide')) { misses = rnd() > skill; late = Math.floor(rnd() * 7); } was = m; } dodge--; cool--;
    const lanes = () => { if (Math.abs(a.z - h.z) > 9) p.z = Math.sign(a.z - h.z); }, hit = () => { if (h.face !== to) p.x = to; else if (cool <= 0) { p.attack = true; cool = 9 + rnd() * 8; } }, near = (far = 60) => { if (gap > far) p.x = to; lanes(); if (!p.x && !p.z) hit(); }, leap = () => { if (dodge <= 0 && h.y <= 0) { dodge = 34; p.jump = true; } }, away = (x: number) => { if (dodge <= 0) { dodge = 34; p.guard = true; p.x = x; } };
    if (w.rage >= 100 && /^(stuck|gasp|hurt|toll)$/.test(m) && gap < 120) { p.rage = true; return p; }
    if (r) { if (misses) { p.x = -r.side; return p; } const out = r.x + r.side * (ROUND.x + 12) - h.x; if (r.t > 10 + late) { if (out * r.side > 0) { p.x = r.side; if (Math.abs(h.z - r.z) > 7) p.z = Math.sign(r.z - h.z); } else if (h.face !== to) p.x = to * .5; } return p; }
    if (m === 'forms' || m === 'gone') return p;
    if (m === 'glide') { if (!misses && c.tip !== null && (h.x - c.tip) * a.face > 0 && (h.x - c.tip) * a.face < 62) leap(); return p; } if (m === 'lean') { if (gap < 60 && t < 12) hit(); return p; }
    if (m === 'hook') {
      if (misses) { if (beat < 3) { if (t > 6 + late && beat === 1) away(-to); else p.x = beat ? -to : 0; } return p; }
      if (beat < 4) { if (beat || t > late) { if (gap > 24) p.x = to; lanes(); if (gap < 46 && !p.z) { p.x = 0; hit(); } } return p; } if (beat === 6 && c.tip !== null && (c.tip - h.x) * a.face > 0 && Math.abs(c.tip - h.x) < 40) { leap(); return p; } if (gap < 60) hit(); return p;
    }
    if (m === 'sweep') { if (beat === 1 && t > 8 + (misses ? 14 : 0)) leap(); else if (!beat) near(); return p; }
    if (m === 'butt') { if (!misses && t > 3) away(to); return p; }
    if (/^(stuck|gasp|hurt|toll|back)$/.test(m)) { near(56); return p; }
    near(60); return p;
  };
}
