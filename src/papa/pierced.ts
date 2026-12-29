// His sword goes from above into something as large as a house (mount.ts). Nothing of it lies on top: the blade goes into the skin and he sinks in behind it, what stands in front of him hides his boots,
// the hole is a hole, and what comes out of it runs down over the body, goes along with every move of it, drips from its edges and dries when it stands again. The rules know nothing of all this.
import { stands } from './flow';
import { INSIDE, type Inside } from './gore';
import { FINE, grain } from './ink';
import { rattles } from './kick';
import type { Who } from './moves';
import type { Ride } from './mount';
import { type Dot, edge, lum, type Skin, solid, Spot } from './skins';
import type { View } from './view';
import type { Actor, World } from './world';

/** One thread that runs down over it: all the dots it will ever pass, how fast it goes, and after how many ticks it began. */
interface Thread { readonly path: readonly Dot[]; readonly fast: number; readonly born: number; drips: number }
interface Hole {
  readonly b: Actor; readonly of: Inside; /** Where it went in: the top of its skin there. */ readonly spot: Spot; readonly seed: number;
  /** How often it has gone in, how long ago that was, how old all of it is, and whether the blade is out again. */ deep: number; since: number; age: number; out: boolean; threads: Thread[];
  /** How far it is bent down under him, 0 (as it stands) to 1. */ bent: number;
}

/** In these drawings his blade stands in something: the first of its four columns, seen from his feet. */
const BLADE: Readonly<Record<string, number>> = { A78: -1, A79: -1, A80: -2, A81: -2, A83: -5, A85: -5 };
/** Filmed there: he crouches with his boots so far above the foot of the drawing, and the blade is so far ahead. Each time he drives it deeper all of him goes along by so much. */
const CROUCHED = /^Y[cd]/, FILMED = { boots: 14, blade: 5, sinks: [1, 3, 5, 7], draws: 8 } as const;
/** So far under the edge of its skin the hole is, so far under that his boots are, and so much deeper than they the blade goes, each time he drives it. */
const LIP = 4, BOOTS = 3, DEEPER = [3, 5, 7, 9] as const;
/** For the next thrust he draws it so far out again. Tearing it out, he has it so far. */
const DRAWS = 5, TEARS = 3;
/** Above this row of the drawing he goes down with the blade, under it are his legs. */
const KNEES = -9;
/** How long it lies there after a thrust, how long it takes to come up again, and how far it comes: with the blade in it, and while he tears. */
const LIES = 9, HEAVES = 20, HALF = .58, PULLED = .4;
/** So wide is the hole after each thrust, and at the end. */
const WIDE = [9, 11, 13, 15] as const, TORN = 19;
/** Darker than this its skin lies in the shade. */
const DIM = 44;
/** So many dots ahead a thread feels for the darker way down: along a fold, a seam, the edge of a muscle. */
const FOLD = 4;
/** A thread grows for a while and then dries from above. After that nothing is left of it. */
const DRIES = 96, GONE = 190;
const half = (v: number) => Math.round(v * FINE) / FINE;

export class Pierced {
  hole: Hole | null = null;
  constructor(private v: View) {}
  fresh() { this.hole = null; }

  /** Whether he stands on it with his blade in it. */
  rides(w: World): Ride | null { const m = w.mount.on; return m && this.hole?.b === m.b && (m.part === 'in' || m.part === 'out' || m.part === 'off' && m.t < 0) ? m : null; }
  /** In which drawing it is to be seen while he does. Under every thrust it goes down, and then it tries to get up. */
  shows(a: Actor, w: World): string | null {
    const o = this.hole; if (!o || o.b !== a || o.out || a.who === 'twin' || !this.rides(w)) return null; const film = this.v.flow.writhes(a.who, o.spot.pic, o.since); if (film) return o.spot.in(film) ? film : o.spot.last;
    if (a.who === 'angler') return null; // it lies in the water and has nothing to stand up on
    const pic = o.bent < 1 ? this.v.flow.spot(a.who, stands(a.who), o.spot.pic, o.bent) : o.spot.pic; return pic !== stands(a.who) && o.spot.in(pic) ? pic : o.spot.last;
  }

  /** The blade goes in, for the `n`th time after the first, or out again (9). */
  stab(w: World, n: number, who: Who) {
    const m = w.mount.on; if (!m) return; const b = m.b, h = w.hero, v = this.v, of: Inside = who === 'stoker' ? 'fire' : 'sea', floor = 262 + b.z;
    if (!n || this.hole?.b !== b) {
      const pic = w.now(b).pic, s = v.skins.get(b.who, pic); if (!s) return; const dx = Math.round(b.face * m.at[0] + h.face * 2), c = v.flipped(b.who, b.face) ? s.ax - 1 - dx : s.ax + dx, r = edge(s, c, s.ay - m.at[1], 16) ?? s.ay - m.at[1];
      this.hole = { b, of, spot: new Spot(v.skins, b.who, pic, [c, r]), seed: v.time % 97, deep: 0, since: 0, age: 0, out: false, threads: [], bent: 1 };
    }
    const o = this.hole!, out = n === 9; o.since = 0; o.bent = 1; v.welts.pricks(b, o.spot.pic, o.spot.at, h.face); if (out) o.out = true; else o.deep = n; this.runs(o, out ? 3 : n ? 1 : 3);
    const [x, y] = this.where(o, w) ?? [h.x, 262 + b.z - h.y]; if (out) v.gore.burst(of, x + h.face * 3, y - 2, floor, h.face, 4); v.gore.jet(of, x, y - 1, floor, out ? 3 : n ? 1 : 2, out ? h.face * .35 : 0);
  }
  /** Where the hole is in the world just now. */
  private where(o: Hole, w: World): [x: number, y: number] | null {
    const pic = this.v.shows(o.b, w), s = this.v.skins.get(o.b.who, pic), at = s && o.spot.in(pic); return at ? [o.b.x + this.across(o.b, s, at[0]) + .5, 262 + o.b.z - o.b.y - s.ay + at[1] + LIP] : null;
  }
  /** From a column of its drawing to how far beside its feet that is. */
  across(b: Actor, s: Skin, c: number) { return this.v.flipped(b.who, b.face) ? s.ax - 1 - c : c - s.ax; }
  /** So many new threads begin to run, each down its own way, as long as there is skin under it. */
  private runs(o: Hole, n: number) {
    const s = this.v.skins.get(o.b.who, o.spot.pic), at = o.spot.at; if (!s) return; const wide = WIDE[o.deep];
    const taken = o.threads.map(t => t.path[0][0]), free = (c: number) => Math.min(99, ...taken.map(q => Math.abs(q - c)));
    for (let i = 0; i < n; i++) {
      let c = 0; for (let k = 0, most = -1; k < 6; k++) { const q = at[0] + Math.round((Math.random() - .5) * wide), f = free(q); if (f > most) { most = f; c = q; } } if (free(c) < 3) return; taken.push(c); let r = (edge(s, c, at[1]) ?? at[1]) + LIP + 1; const path: Dot[] = [], side = Math.sign(c - at[0]) || 1, long = 12 + Math.random() ** .7 * 62; let last = 0;
      const folds = (q: number, y: number) => { let sum = 0; for (let k = 0; k < FOLD; k++) sum += solid(s, q, y + k) ? lum(s.px[(y + k) * s.w + q]) : 90; return sum / FOLD; }; // it finds the folds, as water would
      while (path.length < long) {
        path.push([c, r]); const ways = [c, c + 1, c - 1, c + side * 2].filter((q, k) => solid(s, q, r + 1) && (k < 3 || !solid(s, c, r + 1))); if (!ways.length) break;
        let best = ways[0], least = Infinity; for (const q of ways) { const k = folds(q, r + 1) + (q === c ? 0 : last && Math.sign(q - c) !== last ? 26 : 7) + Math.random() * 11; if (k < least) { least = k; best = q; } } last = Math.sign(best - c) || (Math.random() < .3 ? 0 : last); c = best; r++;
      }
      if (path.length > 3) o.threads.push({ path, fast: .55 + Math.random() * .9, born: o.age + Math.floor(Math.random() * 7), drips: 0 });
    }
  }

  tick(w: World) {
    const o = this.hole; if (!o) return; const m = this.rides(w), h = w.hero; if (++o.age > 900 || o.b.gone || o.out && o.since > GONE) { this.hole = null; return; } if (!m && w.mount.on?.b !== o.b && !o.out) { o.out = true; o.since = 0; }
    if (!m || h.freeze <= 0) o.since++; if (m) { const up = Math.max(0, Math.min(1, (o.since - LIES) / HEAVES)); o.bent = 1 - (1 - (m.part === 'out' ? PULLED : HALF)) * up * up * (3 - 2 * up); if (o.out) o.bent = 1; }
    if (m && !o.out && !h.freeze && o.since % 5 === 2) { const at = this.where(o, w); if (at) this.v.gore.drip(o.of, at[0] + (Math.random() - .5) * WIDE[o.deep], at[1], 262 + o.b.z + Math.random() * 6); } // it wells up around the blade
  }

  /** The place itself on its body, and below it everything that runs. `back`: only what lies behind the blade. */
  private skinned(o: Hole, w: World, cam: number, back: boolean) {
    const v = this.v, b = o.b, pic = v.shows(b, w), s = v.skins.get(b.who, pic), at = s && o.spot.in(pic); if (!s || !at) return; const i = v.ink, [X, Y] = this.feet(b, w, cam), x = (c: number) => X + this.across(b, s, c), y = (r: number) => Y - s.ay + r, tone = (t: number) => o.of === 'sea' ? i.seen(INSIDE.sea[t]) : i.color(INSIDE[o.of][Math.max(0, t - 1)]);
    const wide = o.out ? TORN : WIDE[o.deep], shut = o.out ? Math.max(0, 1 - o.since / DRIES) : 1, far = wide / 2 * (.35 + .65 * shut), dark = o.of === 'fire' ? i.color('#ffe9a0') : i.color('#0b1218'), wet = o.out ? shut : Math.min(1, o.age / 26), put = (c: number, r: number, t: number) => { if (solid(s, c, r)) i.dot(x(c), y(r), tone(t)); };
    for (const side of [-1, 1]) {
      let near = at[1]; for (let u = side < 0 ? 0 : 1; u <= far; u++) {
        const c = at[0] + u * side, e = edge(s, c, near); if (e === null) break; near = e; const round = Math.max(0, 1 - (u / far) ** 2), deep = Math.max(1, Math.round(2.4 * Math.sqrt(round) * (.7 + .6 * grain(c * .6, o.seed)))), r = e + LIP; if (back) { for (let k = -deep; k < 0; k++) i.dot(x(c), y(r + k), dark); continue; }
        for (let k = 0; k < deep; k++) i.dot(x(c), y(r + k), dark); const hangs = 1 + Math.round((3 + 8 * grain(c * .31, o.seed + 3)) * (.35 + .65 * round) * wet); for (let k = 0; k < hangs; k++) put(c, r + deep + k, !k ? grain(c * .8, o.age * .1) > .56 ? 0 : 1 : k < hangs * .55 ? 2 : 3); // it wells up over the edge and hangs there before it runs
      }
    }
    if (back) return; const from = o.spot.at, [dc, dr] = [at[0] - from[0], at[1] - from[1]], foot = Math.max(20, s.ay - from[1]);
    for (const t of o.threads) {
      const gone = o.out ? Math.max(0, o.since - DRIES * .4) * .9 : 0, long = t.path.length, head = Math.min(long, Math.floor((o.age - t.born) * t.fast)), end = head >= long; if (head < 1) continue;
      for (let n = Math.floor(gone); n < head; n++) {
        const [c0, r0] = t.path[n], k = 1 - Math.min(1, (r0 - from[1]) / foot), c = Math.round(c0 + dc * k), r = Math.round(r0 + dr * k); if (end && o.out && grain(n * .7, t.born) < (o.since - 30) / DRIES) continue; const drop = !end && head - n < 3, runs = ((n - o.age * t.fast * .7) % 23 + 23) % 23 < 3, bead = grain(Math.floor(n / 3) * .83, t.born + 2) > .8, old = head - n > 12 && n > 5; if (old && !runs && !bead && grain(Math.floor(n / 2) * .47, t.born) > .7) continue; // it doesn't hold together for long: beads are left, and gaps between them
        const shade = solid(s, c, r) && lum(s.px[r * s.w + c]) < DIM ? 1 : 0; put(c, r, drop ? 1 : runs ? 1 + shade : Math.min(3, 2 + shade)); if (drop || bead || n < 5) put(c + 1, r, drop ? 2 : 3); // a drop ahead, and in the shade of its body it is dark as well
      }
      if (end && gone < head && ++t.drips % 17 === 0 && t.drips < 200) { const [c, r] = t.path[head - 1]; v.gore.drip(o.of, x(c) + cam, y(r) + 1, 262 + b.z + Math.random() * 6 - 2); }
    }
  }
  /** Where its feet are painted: it trembles under the blow. */
  private feet(b: Actor, w: World, cam: number): [number, number] { const [rx, ry] = rattles(b); return [half(b.x - cam + this.v.jolts.x(b) + rx), half(262 + b.z - b.y + ry)]; }
  /** What is left of it on somebody who has him no longer on his back. */
  over(b: Actor, w: World, cam: number) { const o = this.hole; if (!o || o.b !== b || this.rides(w) || w.now(b).gone) return; this.skinned(o, w, cam, true); this.skinned(o, w, cam, false); this.v.ink.flush(this.v.g); }

  /** He himself, as long as his blade is in it: behind the edge of its skin. */
  rider(w: World, m: Ride, cam: number, dusk: number) {
    const o = this.hole!, v = this.v, c = v.g, h = w.hero, b = o.b, pic = v.shows(b, w), s = v.skins.get(b.who, pic), at = s && o.spot.near(pic); if (!s || !at) { v.body(h, w, cam, dusk, 0); return; }
    const [X, Y] = this.feet(b, w, cam), mine = v.shows(h, w), film = CROUCHED.test(mine), first = film ? FILMED.blade : BLADE[mine] ?? 0, n = o.deep, t = h.t, x = X + this.across(b, s, at[0]) - h.face * (o.out && !film ? 2 : first + 2), line = Y - s.ay + at[1] + LIP, foot = line + BOOTS, winds = h.move === 'deeper' && w.beat(h) === 0;
    const hauls = FILMED.boots + (o.out ? 0 : winds ? FILMED.sinks[n] - Math.round(FILMED.draws * Math.min(1, (h.step * 2 + t + 1) / 5)) : FILMED.sinks[n] - (h.move === 'wrest' ? Math.min(4, h.step * 2) + (v.time >> 1 & 1) : 0));
    const deep = o.out ? -1 : winds ? DEEPER[n] - Math.round(DRAWS * Math.min(1, (h.step * 3 + t + 1) / 5)) : h.move === 'wrest' ? DEEPER[n] - TEARS - (v.time >> 1 & 1) : DEEPER[n], was = { x: h.x, y: h.y, z: h.z };
    this.skinned(o, w, cam, true); v.ink.flush(c); h.x = x + cam; h.z = b.z;
    const put = (low: number) => { h.y = 262 + h.z - foot - low; v.body(h, w, cam, dusk, 0); };
    if (film) { c.save(); if (b.who === 'twin') { c.beginPath(); c.rect(x - 120, 262 + b.z - 240, 240, 243); c.clip(); } put(hauls); c.restore(); } else if (deep <= 0) put(deep); else { // his legs give way under him, and all the rest goes down with the blade
      const knee = foot + KNEES, left = x + (h.face > 0 ? first - 1 : -first - 5); c.save(); c.beginPath(); c.rect(x - 60, knee, 120, 40); c.clip(); put(0); c.restore(); c.save(); c.beginPath(); c.rect(x - 60, knee - 110, 120, 110 + deep); c.rect(left, knee + deep, 6, 40); c.clip(); put(deep); c.restore();
    }
    Object.assign(h, was);
    c.save(); c.beginPath(); for (const side of [-1, 1]) { let near = at[1]; for (let u = side < 0 ? 0 : 1; u <= 30; u++) { const q = at[0] + u * side, e = edge(s, q, near); if (e === null) break; near = e; const r = e + LIP + (u > WIDE[n] / 2 ? Math.round(grain(q * .5, o.seed) * 3 - 1.5) : 0); c.rect(X + this.across(b, s, q), Y - s.ay + r, 1, 44); } } c.clip();
    if (w.raft) v.standing(b, pic, X, Y, 'raft', 1 - Math.min(1, dusk)); else v.body(b, w, cam, dusk, 0); c.restore(); this.skinned(o, w, cam, false); v.ink.flush(c);
  }
}
