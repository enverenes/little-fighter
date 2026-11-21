// Fighting-game impact language in pixel art: outlined starbursts, slash crescents, shockwave
// rings and speed lines, rasterised onto the sprite pixel grid (see pixel-fx.ts). Fades are
// ordered-dither dissolves, never alpha. Pure drawing helpers; game.ts decides when they fire.
import { INK, TEXEL, type PixelLayer } from './pixel-fx';

/** Deterministic 0..1 noise so a burst looks the same on host and guest. */
const rand = (seed: number, i: number) => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dissolve: solid until `hold` of the way through, then dithered away. */
const dissolve = (k: number, hold: number) => (k < hold ? 1 : Math.max(0, 1 - (k - hold) / (1 - hold)));

/**
 * Hit burst: n outlined spikes fanning out along the blow (dir = ±1) around a diamond core, plus
 * loose pixel debris. Spikes shoot out over the first frames, then thin and dissolve.
 */
export function drawShards(L: PixelLayer, sx: number, sy: number, k: number, dir: number, size: number, n: number, seed: number, accent: string) {
  const reach = size * (0.5 + 0.5 * Math.min(1, k * 3.5));
  const width = Math.max(TEXEL * 0.8, size * 0.085 * (1 - k) ** 1.1);
  const a = dissolve(k, 0.55);
  if (a <= 0) return;
  const spikes: number[][] = [];
  for (let i = 0; i < n; i++) {
    // Most spikes fly with the blow, every fourth kicks back
    const back = i % 4 === 3;
    const ang = (back ? Math.PI : 0) + (rand(seed, i) - 0.5) * (back ? 1.5 : 2.4);
    const len = reach * (0.55 + 0.6 * rand(seed, i + 9)) * (back ? 0.5 : 1);
    spikes.push([Math.cos(ang) * dir, Math.sin(ang), len]);
  }
  const r0 = size * 0.06;
  const spike = (ux: number, uy: number, len: number, w: number, extra: number, css: string) => {
    const px = -uy * w, py = ux * w;
    L.poly([sx + ux * r0 + px, sy + uy * r0 + py, sx + ux * (len + extra), sy + uy * (len + extra), sx + ux * r0 - px, sy + uy * r0 - py], css, a);
  };
  // A small hard diamond at the contact point for the first frames
  const core = k < 0.25 ? size * 0.11 * (1 - k / 0.25) + TEXEL : 0;
  const diamond = (c: number, css: string) => L.poly([sx, sy - c, sx + c, sy, sx, sy + c, sx - c, sy], css);
  // Ink pass first so every white shape reads above every outline
  for (const [ux, uy, len] of spikes) spike(ux, uy, len, width + TEXEL * 1.5, TEXEL * 2, INK);
  if (core) diamond(core + TEXEL * 1.5, INK);
  const body = k < 0.3 ? '#ffffff' : accent;
  for (const [ux, uy, len] of spikes) spike(ux, uy, len, width, 0, body);
  if (core) diamond(core, '#ffffff');
  // Debris: single pixels thrown further than the spikes
  for (let i = 0; i < n + 3; i++) {
    const ang = (rand(seed, i + 30) - 0.5) * 3.4;
    const d = size * (0.3 + 1.1 * rand(seed, i + 60)) * Math.min(1, k * 2.2 + 0.2);
    const x = sx + Math.cos(ang) * d * dir, y = sy + Math.sin(ang) * d + k * k * 18;
    L.dot(x, y, 3, INK, a); L.dot(x, y, 1, i % 3 ? body : '#ffffff', a);
  }
}

/** A ring that snaps outward from the point of contact. */
export function drawShock(L: PixelLayer, sx: number, sy: number, k: number, r: number) {
  const radius = r * (0.4 + 0.6 * Math.sqrt(k));
  const th = 2.5 * (1 - k) + TEXEL;
  const a = dissolve(k, 0.4);
  L.ellipse(sx, sy, radius + TEXEL * 1.5, radius + TEXEL * 1.5, INK, a, (radius - th - TEXEL * 1.5) / (radius + TEXEL * 1.5));
  L.ellipse(sx, sy, radius, radius, '#ffffff', a, (radius - th) / radius);
}

/**
 * Focus lines: thin wedges pointing at (cx, cy) from beyond the frame, for supers and KOs.
 * k is 0 -> 1 over the effect; the inner edge creeps in, then the lines dissolve.
 */
export function drawFocusLines(L: PixelLayer, cx: number, cy: number, w: number, h: number, k: number, seed: number, color = '#ffffff') {
  const outer = Math.hypot(w, h);
  const inner = outer * (0.5 - 0.22 * Math.min(1, k * 4));
  const a = 0.9 * dissolve(k, 0.7);
  const jitter = Math.floor(k * 30) >> 1; // lines step every couple of frames, like hand-drawn cels
  const n = 36;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + (rand(seed + jitter, i) - 0.5) * 0.14;
    const half = 0.008 + 0.016 * rand(seed + jitter, i + 50);
    const r0 = inner * (0.85 + 0.35 * rand(seed + jitter, i + 100));
    L.poly([cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0, cx + Math.cos(ang - half) * outer, cy + Math.sin(ang - half) * outer, cx + Math.cos(ang + half) * outer, cy + Math.sin(ang + half) * outer], color, a);
  }
}

/** Impact frame: invert everything already drawn (one or two frames on the biggest blows). */
export function invertFrame(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export type SlashKind = 'jab' | 'cross' | 'heavy' | 'launch' | 'air' | 'spike' | 'lunge';

// [start, end] angles (0 = straight ahead, negative = up), radius as a share of reach, thickness
const SLASH: Record<SlashKind, [number, number, number, number]> = {
  jab: [-0.5, 0.35, 0.6, 7], cross: [-0.8, 0.6, 0.72, 10], heavy: [-1.35, 1.0, 0.85, 15],
  launch: [1.2, -1.8, 0.8, 16], air: [-1.1, 1.1, 0.75, 12], spike: [-1.4, 1.6, 0.9, 17], lunge: [-0.35, 0.35, 0.9, 9],
};

/**
 * Slash crescent swept in front of the fighter while a strike is out: ink rim, white blade, the
 * fighter's colour on the inner edge and a dithered smear behind it. k is 0 -> 1 over the active
 * window plus a short tail; the blade sweeps in over the first part and then dissolves.
 */
export function drawSlash(L: PixelLayer, sx: number, sy: number, k: number, dir: number, reach: number, kind: SlashKind, accent: string) {
  const [a0, a1, rs, th] = SLASH[kind];
  const sweep = Math.min(1, 0.4 + k * 2.4); // already part-drawn on its first frame, so it reads through hitstop
  const fade = dissolve(k, 0.5);
  if (fade <= 0) return;
  const r = Math.max(24, Math.min(96, reach * rs));
  const cx = sx - dir * r * 0.35;
  const end = a0 + (a1 - a0) * sweep;
  const tail = a0 + (a1 - a0) * Math.max(0, sweep - 0.8);
  const span = end - tail;
  if (Math.abs(span) < 0.02) return;
  const thick = th * (0.55 + 0.45 * fade);
  const rim = TEXEL * 1.5;
  const smear = thick * 1.2;
  const reachOut = r + rim + 1;
  // Only the swept part of the circle can light up: bound the box by the arc's own extent
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i <= 12; i++) {
    const a = tail + span * (i / 12), ux = Math.cos(a) * dir, uy = Math.sin(a);
    for (const rr of [reachOut, r - thick - smear - rim]) {
      const x = cx + ux * rr, y = sy + uy * rr;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  }
  const outer2 = (r + rim) ** 2, inner2 = Math.max(0, r - thick - smear - rim) ** 2;
  L.shape(bx0 - rim, by0 - rim, bx1 + rim, by1 + rim, (x, y) => {
    const dx = (x - cx) * dir, dy = y - sy;
    const d2 = dx * dx + dy * dy;
    if (d2 > outer2 || d2 < inner2) return -1;
    const d = Math.sqrt(d2);
    let q = (Math.atan2(dy, dx) - tail) / span;
    const pad = rim / (r * Math.abs(span));
    if (q < -pad || q > 1 + pad) return -1;
    const body = thick * Math.sin(Math.min(1, Math.max(0, q)) * Math.PI);
    const inner = r - body;
    if (q >= 0 && q <= 1 && d <= r && d >= inner) return d < inner + Math.max(TEXEL, body * 0.3) ? 2 : 1;
    if (d <= r + rim && d >= inner - rim && body > TEXEL * 0.3) return 0;
    // The smear: a dithered band of the fighter's colour trailing inside the blade
    if (q > 0.1 && q <= 1 && d < inner - rim && d > inner - rim - smear * Math.sin(q * Math.PI)) return 3;
    return -1;
  }, [INK, '#ffffff', accent, accent + '66'], fade, { x: cx, y: sy, r0: Math.sqrt(inner2), r1: Math.sqrt(outer2) });
}

/** A ring of force where a body hits the floor (flat) or the stage edge (upright). */
export function drawImpactRing(L: PixelLayer, sx: number, sy: number, k: number, r: number, upright: boolean) {
  const grow = 0.3 + 0.7 * Math.sqrt(k);
  const rx = (upright ? r * 0.32 : r) * grow, ry = (upright ? r : r * 0.3) * grow;
  const th = 6 * (1 - k) + TEXEL;
  const a = dissolve(k, 0.35);
  const ring = (ex: number, ey: number, t: number, css: string) => L.ellipse(sx, sy, ex, ey, css, a, Math.max(0, 1 - t / Math.min(ex, ey)));
  ring(rx + rim15, ry + rim15, th + rim15 * 2, INK);
  ring(rx, ry, th, '#ffffff');
}
const rim15 = TEXEL * 1.5;

/** Speed lines streaming behind a fast body (air dash, launch): short white dashes. */
export function drawSpeedLines(L: PixelLayer, sx: number, sy: number, k: number, dx: number, dy: number, seed: number) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const a = dissolve(k, 0.3);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 8; i++) {
    const off = (rand(seed, i) - 0.5) * 64;
    const back = 18 + rand(seed, i + 20) * 44 + k * 34;
    const l = 18 + rand(seed, i + 40) * 30;
    const px = sx - ux * back - uy * off, py = sy - uy * back + ux * off - 30;
    if (pass === 0) L.line(px + ux * TEXEL, py + uy * TEXEL, px - ux * (l + TEXEL), py - uy * (l + TEXEL), TEXEL * 3.2, INK, a);
    else L.line(px, py, px - ux * l, py - uy * l, i % 3 ? TEXEL : TEXEL * 1.6, '#ffffff', a);
  }
}
