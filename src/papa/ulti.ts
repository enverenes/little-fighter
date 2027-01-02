// What a full bar lets loose. The hand is his from the beginning, the other two are won from later enemies (save.ts keeps which).
// Only the rules: what it looks like is in feats.ts. What the enemies suffer adds up to about the same each time.
import { isSmall } from './moves';
import type { Actor, World } from './world';

export const ULTIS = ['hand', 'line', 'shade'] as const;
export type Ulti = typeof ULTIS[number];
/** `x` is the point of the street where the enemies are gathered, `up` who still hangs in the air when the palm has closed. */
export interface Feat { kind: Ulti; t: number; x: number; up?: number[]; /** Where he stood when it began. */ x0?: number; /** Where the ground has heights: whom it takes. Nobody behind a wall, and nobody on another floor. */ of?: number[] }

/** All in ticks from the start of the move. Until `free` nobody else on the street can move; at `over` it is done. */
export const TIMES = {
  hand: { plant: 34, call: 44, up: 78, shut: 118, squeeze: [130, 142], sink: 152, free: 172, over: 194 },
  line: { cut: 70, back: 74, fall: 120, free: 166, over: 180 },
  shade: { blows: [40, 63, 114], free: 40, over: 180 },
} as const;
/** While the great hand is there and the place is gone, the picture stands with him and the hand both in it, whichever way he looks: so far beside where the rules see him. */
export const swerve = (f: Feat, x: number, cam: number) => { if (f.kind !== 'hand') return 0; const T = TIMES.hand, soft = (a: number, b: number) => { const k = Math.max(0, Math.min(1, (f.t - a) / (b - a))); return k * k * (3 - 2 * k); }; return Math.round(((f.x + x) / 2 - 320 - cam) * soft(T.call, T.up + 4) * (1 - soft(T.sink - 8, T.free))); };
const VIEW = 640, BLOW = { from: 0, to: 0, depth: 0, push: 0, stop: 0 };
const REELS = /^(hurt|flinch)$/;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const small = (a: Actor) => isSmall(a.who), high = (a: Actor) => (a.at ?? 0) + a.y;
/** Whoever hangs in the air or is out of reach doesn't fall on his knees. */
const met = (w: World, a: Actor) => a.y <= 0 && !w.now(a).safe;
/** Whoever is too heavy to be thrown goes down under it, whatever they were about to do. */
const down = (w: World, a: Actor) => { if (a.hp <= 0 || a.move === 'dying') return; if (a.move === 'huddle') { w.snare.found(w, a); return; } a.move = ''; w.set(a, a.who === 'angler' ? w.raft!.maw.reels : 'hurt'); };

/** Nets with a shawl over them, and she herself while nobody has met her yet: nothing to take hold of. A blow still tears them open or drives her up. */
const rag = (w: World, a: Actor) => a.who === 'mender' && a !== w.mender;

/** One tick of it: what happens to everybody on the screen. */
export function strike(w: World, f: Feat) {
  const h = w.hero, l = w.land; if (l) f.of ??= w.foes().filter(a => Math.abs(high(a) - high(h)) < 130 && l.meets(w, h, a)).map(a => a.id);
  const seen = w.foes().filter(a => Math.abs(a.x - w.cam - VIEW / 2) < VIEW / 2 + 40 && (!f.of || f.of.includes(a.id))), foes = seen.filter(a => !rag(w, a)), middle = foes.length ? mean(foes.map(a => a.x)) : h.x + h.face * 170;
  const all = (dmg: number, lift = 0) => { for (const a of seen) if (!a.gone) w.hurt(a, { ...BLOW, dmg, ...(lift && small(a) ? { lift, push: 1.6 } : {}), shake: 4 }, h, a.x < h.x ? -1 : 1); };
  ({ hand, line, shade })[f.kind](); l?.sees(w);

  /** He drives the sword into the street, the street turns into black water, and what he made his deal with reaches up through it. */
  function hand() {
    const T = TIMES.hand;
    if (f.t === 0) { const seen = (x: number) => { x = Math.max(w.cam + 120, Math.min(w.cam + VIEW - 120, x)); if (l) { const s = x < h.x ? -1 : 1; let q = h.x; while ((x - q) * s > 0 && !l.stone(q + s * 70, high(h) + 40)) q += s * 10; x = s > 0 ? Math.min(q, x) : Math.max(q, x); } return x; }; f.x = seen(middle); if (Math.abs(f.x - h.x) < 165) { f.x = seen(h.x + h.face * 165); if (Math.abs(f.x - h.x) < 110) { f.x = seen(h.x - h.face * 165); h.face = h.face > 0 ? -1 : 1; } } } // never over himself, and he only turns around for it if there is no room before him
    if (f.t === T.call) { w.cue('lure', h.x); if (l) for (const a of foes) if (a.y > 0 && small(a)) { a.move = ''; w.set(a, 'thrown'); } }
    if (f.t > T.call && f.t < T.shut) for (const a of foes) { a.x += (f.x - a.x) * .045; if (!l) a.z += (36 - a.z) * .045; } // the water carries them together
    if (f.t === T.up) { w.cue('emerge', f.x); w.cue('burst', f.x); w.shake(10); for (const a of foes) if (small(a)) w.set(a, 'thrown'); else down(w, a); }
    if (f.t > T.up && f.t < T.shut) for (const a of foes) a.y += (Math.max(0, (small(a) ? 92 + a.id % 3 * 14 : 58) + (l ? h.at! - a.at! : 0)) - a.y) * .16; // the palm lifts them
    if (f.t === T.shut) { w.cue('bslam', f.x); w.cue('snap', f.x); w.shake(15); all(26); for (const a of foes) if (small(a)) { a.hp = 0; a.gone = true; } f.up = foes.filter(a => !small(a)).map(a => a.id); }
    if ((T.squeeze as readonly number[]).includes(f.t)) { w.cue('snap', f.x); w.shake(8); all(21); }
    if (f.t === T.sink) { w.cue('under', f.x); w.cue('burst', f.x); w.shake(9); }
    if (f.t > T.sink) for (const a of foes) if (a.y > 0 && f.up?.includes(a.id)) { a.y = Math.max(0, a.y - (f.t - T.sink) * .9); if (!a.y) { w.cue('bknees', a.x); w.shake(6); f.up = f.up.filter(n => n !== a.id); } } // each of them falls once
  }
  /** One cut. For a long moment nothing happens. */
  function line() {
    const T = TIMES.line;
    if (f.t === 0) { f.x = middle; f.x0 = h.x; }
    if (f.t === T.cut) {
      const xs = foes.map(a => a.x - w.cam), room = foes.some(a => !small(a)) ? 150 : 90, past = !xs.length ? h.x - w.cam + h.face * 240 : h.face > 0 ? Math.max(...xs) + room : Math.min(...xs) - room;
      const seen = Math.max(104, Math.min(VIEW - 104, past)); if (!l) for (const a of foes) a.x += seen - past; h.x = w.cam + seen; if (l) { const [p, q] = l.reach(f.x0 ?? h.x, h.at!); h.x = Math.max(p, Math.min(q, h.x)); h.lx = h.x; } // the picture is black just now: whoever stands too close to its edge is moved in
      w.cue('rip', h.x); w.shake(5);
    }
    if (f.t === T.fall) { w.cue('flesh', f.x); w.cue('burst', f.x); all(47); for (const a of foes) if (small(a)) { if (!l) a.y = 0; a.vy = 0; a.hp = 0; a.move = 'idle'; w.set(a, 'hurt'); } else if (met(w, a)) down(w, a); }
    if (l && f.t > T.fall) for (const a of w.actors) if (a.hp <= 0 && a.y > 0 && small(a)) a.y = Math.max(0, a.y - (f.t - T.fall) * .5); // what flew comes down in two
    if (f.t === T.fall + 14) all(21);
    if (f.t === T.free - 2) for (const a of w.actors) if (small(a) && a.hp <= 0) a.gone = true;
  }
  /** A shadow many times his size gets up behind him and does what he does, a moment later. */
  function shade() {
    const [a, b, c] = TIMES.shade.blows;
    if (f.t === 0) f.x = middle;
    if (f.t === a) { w.cue('bswing', h.x); w.shake(8); all(16, 6.6); }
    if (f.t === b) { w.cue('bswing', h.x, .85); w.shake(9); all(16, 2.2); }
    if (f.t === c) { w.cue('bslam', f.x); w.cue('ground', f.x); w.shake(16); for (const o of foes) if (small(o)) { o.freeze = 0; o.y = Math.min(o.y, 20 + (l ? Math.max(0, high(h) - o.at!) : 0)); o.vy = -4; } all(36, 4); for (const o of foes) if (!small(o) && met(w, o)) { o.freeze = 0; down(w, o); } }
    // the blow holds them where it met them, in the air, until the last one comes down; whoever is too heavy for that goes on reeling, three times as slowly
    if (f.t > a && f.t < c) for (const o of foes) if (!small(o) || f.t > b + 5) { if (small(o) || !REELS.test(o.move)) o.freeze = Math.max(o.freeze, 2); else if (f.t % 3) o.freeze = Math.max(o.freeze, 1); }
  }
}
