// Where a blow ends besides in somebody: in a wall, and over a depth. Only where the ground has heights (land.ts).
// A blade that meets stone rings, throws sparks and pushes him off; its light doesn't go into the wall; and nothing that comes up out of the ground is there where no ground is.
import { CELL, HALF, type Land } from './land';
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** Blows that end in the stones before him: how far away, and what he does instead where there are none: he goes on into the turn, or thrusts over the edge. */
export const ENDS: Readonly<Record<string, readonly [at: number, instead: string]>> = { cut2: [50, 'cut3'], cut4: [54, 'cut5'], cut9: [54, 'cut5'], slam: [58, 'cut5'], haul3: [56, 'haul1'], haul4: [56, 'haul1'] };
/** How high over the ground a blade is when it meets a wall. Whatever isn't named here has nothing to do with walls. */
const MEETS: readonly (readonly [RegExp, number])[] = [[/^cut1$/, 24], [/^cut2$/, 40], [/^cut[378]$/, 26], [/^(cut[49]|slam|dash)$/, 44], [/^cut[05]$/, 33], [/^cut6$/, 24], [/^(quick\d|stab|skim)$/, 28], [/^air/, 42], [/^(haul\d|yank|heave)$/, 30]];
/** What stands for the wall among those he has already struck with this blow. */
const STONE = -1;
/** So much ground he needs before him to go on running with his sword behind him, and so much for the great arc and the way it carries him. */
const RUNS = [66, 164] as const;
/** How far a blade reaches at most in a drawing, how hard a light blow and a heavy one push him off the wall, and how close to it he may stand for that. */
const LONG = 58, OFF = [2.5, 3.6] as const;
/** So far the light of a blow goes out of the drawing, to the side, up and down; and so deep into the ground its foot is still seen. */
const WIDE = 104, HIGH = 118, SINKS = 7;
/** Whoever is large reaches so far with what he holds, and a man so far. */
export const ARMS = { large: [270, 250], small: [150, 124] } as const;
/** Light that comes up out of the ground: the first letters of its drawings, and how high it does. The rest of such a drawing is only in the air. */
const ROOTS: readonly (readonly [RegExp, number])[] = [[/^(A(3[5-7]|[4-8]\d)|Ab)\d*$/, 80], [/^(G\d|Yb[89]|Xv|Xk|Yl|Rc|Rl|Aa[6-9]|Ag)/, 20], [/^(C3[2-9]|C4|L|D[789])/, 14]];

/** What becomes of a blow he begins there. */
export function begins(l: Land, a: Actor, move: string): string {
  const e = ENDS[move]; if (!e || a.y > 0) return move; const x = a.x + a.face * e[0]; return l.under(x, a.at! + 1, 5) === a.at || l.stone(x, a.at! + 4) ? move : e[1];
}
/** At the end of his run he strikes from behind him into the ground before him. Whether there is too little of it left: so little that he has to stop at once, or, once he begins with it, for all of that arc. */
export function short(l: Land, a: Actor, runs: boolean): boolean {
  const far = runs ? RUNS[0] : RUNS[1], [from, to] = l.ends(a.x, a.at!, far); return a.y <= 0 && (a.face > 0 ? to - a.x : a.x - from) < far - 4 && !l.stone(a.face > 0 ? to + 4 : from - 4, a.at! + 4);
}
/** The first stone before him at that height, up to that far away. */
function wall(l: Land, a: Actor, up: number, far: number): number | null {
  const y = a.at! + a.y + up; for (let d = HALF; d <= far; d += 2) if (l.stone(a.x + a.face * d, y)) { let q = d; while (q > HALF && l.stone(a.x + a.face * (q - .5), y)) q -= .5; return a.x + a.face * q; } return null;
}
/** The blade is where it hits. If stone is there it rings, once in every blow. */
export function strikes(w: World, l: Land, a: Actor, hit: Hit) {
  if (a.struck.includes(STONE)) return; let up = MEETS.find(([r]) => r.test(a.move))?.[1] ?? 0, x: number | null = null; for (; up > 6 && x === null; up -= 6) x = wall(l, a, up, Math.min(LONG, hit.to)); if (x === null) return; up += 6; // over a low one it comes down on its edge
  a.struck.push(STONE); const heavy = !!hit.breaks; a.vx = -a.face * OFF[heavy ? 1 : 0]; w.cue('block', x, heavy ? 1.05 : 1.3, heavy ? .7 : .45); w.cue('pebble', x); a.freeze = Math.max(a.freeze, heavy ? 5 : 3); w.kick(-a.face, heavy ? 2.6 : 1.3); w.say({ k: 'own', what: 'chips', x, z: -a.at!, y: a.y + up, n: heavy ? 2 : 1 });
}

/** Lets the painter paint only where there is air. `line`: where the ground of height 0 lies in the picture. `pic`: the light, or nothing for somebody's own drawing, which only walls hold back. `wide`, `high`: how far that reaches. Says whether there was anything to hold back; then the painter has to put the old bounds in place again. */
export function air(c: CanvasRenderingContext2D, l: Land, cam: number, line: number, x: number, feet: number, at: number, pic: string, wide = WIDE, high = HIGH): boolean {
  const roots = pic ? ROOTS.find(([r]) => r.test(pic))?.[1] ?? 0 : 0, x0 = Math.floor((x - wide) / CELL), x1 = Math.floor((x + wide) / CELL), low = Math.floor((at + 1) / CELL), top = Math.floor((feet + high) / CELL);
  const side = (s: 1 | -1) => { let q = x; while (Math.abs(q - x) < wide && !l.stone(q + s * 2, at + 4)) q += s * 2; return q; };
  let stone = false; for (let cy = low; cy <= top && !stone; cy++) for (let cx = x0; cx <= x1; cx++) if (l.cell(cx, cy) === '#') { stone = true; break; }
  const [a, b] = roots && feet - at < 6 ? l.ends(x, at, wide) : [x - wide, x + wide], ends = roots > 0 && (a > x - wide + 4 || b < x + wide - 4); if (!stone && !ends) return false;
  c.save(); c.beginPath(); const put = (u: number, v: number, y0: number, y1: number) => { if (v > u && y1 > y0) c.rect(Math.round(u - cam), line - y1, Math.round(v - cam) - Math.round(u - cam), y1 - y0); };
  for (let cy = low; cy <= top; cy++) for (let cx = x0, from = x0; cx <= x1 + 1; cx++) { // `from`: where the air begins that he is in now
    if (cx <= x1 && l.cell(cx, cy) !== '#') continue; const u = from * CELL, v = cx * CELL, y0 = Math.max(cy * CELL, at), y1 = (cy + 1) * CELL, foot = at + roots; from = cx + 1; if (v <= u) continue;
    if (!ends || y0 >= foot) put(u, v, y0, y1); else { put(Math.max(u, a - 2), Math.min(v, b + 2), y0, Math.min(y1, foot)); put(u, v, Math.max(y0, foot), y1); }
  }
  if (pic) { const l = side(-1), r = side(1); put(Math.max(l, ends ? a - 2 : l), Math.min(r, ends ? b + 2 : r), at - (roots ? SINKS : 60), at); } else put(x - wide, x + wide, at - 60, at); c.clip(); return true;
}
