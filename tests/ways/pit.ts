// How the test player gets out of the cell: src/papa/pit.ts.
import { CELL } from '../../src/papa/land';
import type { Pit } from '../../src/papa/pit';
import { REST, type Pad, type World } from '../../src/papa/world';
import { climber, type Goal } from './heights';

const WAY: readonly Goal<Pit>[] = [{ x: 104, y: 46 }, { x: 109, y: 49, from: 105.6 }, { x: 103.4, y: 53, from: 107.6 }, { x: 110, y: 56, from: 104.4 }, { x: 119.6, y: 56, from: 114.2 }, { x: 129.4, y: 56 }];
type Spot = readonly [x: number, y: number];
export const SWIMS: readonly Spot[] = [[13, 40], [13, 24.4], [19, 22.6], [23, 22.2], [28, 24.6], [32, 24.8], [36, 23.6], [40, 27.9], [43, 23.4], [49, 23.4], [53, 20.6], [53, 16.6], [49.6, 15], [50.6, 10.4], [56, 10.6], [64, 12.6], [67, 17], [74, 27.6], [80, 20], [87.6, 14.6], [92, 16], [96.4, 24], [96.4, 43]];
export const play = (rnd: () => number, skill: number) => {
  const climbs = climber<Pit>(rnd, skill, WAY, []); let k = 0, press = 0, slow = 0;
  return (w: World): Pad | null => {
    const r = w.stretch as unknown as Pit, s = r.swim, h = w.hero, p: Pad = { ...REST }, x = h.x / CELL, y = (h.at! + h.y) / CELL; if (press > 0) press--; if (w.scene || h.hp <= 0) return p; if (r.broke < 0) { p.attack = true; return p; }
    if (!s.on) { if (h.grip) { p.z = -1; return p; } if (x < 40) { p.x = x < 12 ? 1 : 0; k = 0; return p; } if (x > 128) { p.x = 1; return p; } if (y < 46 || x < 100.6) { p.x = 1; return p; } return climbs(w); }
    if (s.held) { if (!press) { p.attack = true; press = 8; } return p; } if (rnd() < (1 - skill) * .01) slow = 10 + rnd() * 24; if (slow > 0) { slow--; return p; } if (x > 130) { p.x = 1; return p; }
    while (k < SWIMS.length - 1 && Math.hypot(SWIMS[k][0] - x, SWIMS[k][1] - y) < 1.2 && (!/^(40|74)$/.test(String(SWIMS[k][0])) || s.air > 96)) k++; const [u, v] = SWIMS[k], dx = (u - x) * CELL, dy = (v - y) * CELL; if (k === SWIMS.length - 1 && y > 42.4) { p.x = 1; p.z = -1; return p; } p.x = Math.abs(dx) < 4 ? 0 : Math.max(-1, Math.min(1, dx / 14)); p.z = Math.abs(dy) < 4 ? 0 : -Math.max(-1, Math.min(1, dy / 14)); return p;
  };
};
