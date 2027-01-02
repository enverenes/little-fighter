// How the test player gets through: src/papa/causeway.ts. Null: he plays on as he does everywhere else.
import { CAUSE, TIDE, type Causeway } from '../../src/papa/causeway';
import { REST, type Pad, type World } from '../../src/papa/world';

/** He carries the light from post to post, puts it down when they come too near, fetches it again, and holds on to a post when the sea draws its breath, if he notices in time. */
export const play = (rnd: () => number, skill: number) => {
  let i = 0, misses = false, was: number | null = null;
  return (w: World): Pad | null => {
    const c = w.stretch as Causeway, h = w.hero, p: Pad = { ...REST }; i++; if (h.hp <= 0) return p; if (c.done) { p.x = 1; return p; }
    const go = (x: number, near = 12) => { const d = x - h.x; if (Math.abs(d) <= near) return true; p.x = Math.sign(d); return false; }, deep = (z: number, near = 8) => { if (Math.abs(z - h.z) > near) p.z = Math.sign(z - h.z); }, press = () => { p.attack = i % 13 === 0; };
    if (c.tide !== null && was === null) misses = rnd() > skill + .15; was = c.tide; const foes = w.foes().filter(f => Math.abs(f.x - h.x) < 230);
    if (c.tide !== null && c.tide < TIDE.runs && !misses) {
      const x = CAUSE.posts.reduce((b, q) => Math.abs(q - h.x) < Math.abs(b - h.x) ? q : b, 9e9), far = Math.abs(x - h.x), pace = c.hand ? 1.6 : 2.5; if (c.tide > -far / pace - 26) { deep(24, 12); if (go(x, 20) && !p.z) p.guard = c.tide > -16; return p; }
    }
    if (c.hand) { const next = CAUSE.posts[c.lit + 1]; if (next === undefined) return p; if (c.dark(w)) { press(); return p; } if (foes.length && (c.glow < .7 || foes.some(f => !/^(fisher|hound|whaler)$/.test(f.who) && Math.abs(f.x - h.x) < 120))) { press(); return p; } deep(26, 14); go(next, 10); return p; }
    if (foes.length) return null; const from = c.takes(w); if (from) { press(); return p; } if (c.down) { deep(c.down.z); go(c.down.x, 14); return p; } deep(26, 14); go(CAUSE.posts[c.lit], 14); return p;
  };
};
