// The game has two songs, and this is how it goes through them. music.ts says what is wanted, sound.ts lends the sound card.
// Both are in D minor and almost equally fast, three notes to a beat. So one can take over from the other wherever a beat begins, and nobody hears where it was cut.
// The harpsichord is him, alone. The drums are the fight. They never fade away: they stop with the blow that fells the last one, they ring on in the dark, and then he is alone again.

export type Song = 'fog' | 'waltz';
/** Where the phrases begin, in seconds, a breath before the note is struck: four bars each, two beats to a bar. The first song keeps time like a clock. The second one breathes, so it was measured phrase by phrase. */
const FOG = (k: number) => .934 + k * 8.571429, WALTZ = [.143, 8.6, 17.084, 25.55, 34.018, 42.478, 50.918, 59.37] as const, BEATS = 8;
const line = (of: Song, k: number): number => of === 'fog' ? FOG(k) : WALTZ[k] ?? Infinity;
/** The next line of a song from this second on. `every`: so many beats lie between them. */
export function next(of: Song, at: number, every = 1) {
  let k = 0; while (line(of, k + 1) <= at + 1e-4) k++;
  const a = line(of, k), b = line(of, k + 1), step = (b === Infinity ? 1.06 : (b - a) / BEATS) * every; return at <= a ? a : a + Math.ceil((at - a) / step - 1e-4) * step;
}
/** From one phrase to another. A quarter of a phrase is one bar. */
const fog = (from: number, to: number) => [FOG(from), FOG(to)] as const;
const waltz = (from: number, to: number) => { const at = (k: number) => { const n = Math.floor(k), a = line('waltz', n); return k === n ? a : a + (line('waltz', n + 1) - a) * (k - n); }; return [at(from), at(to)] as const; };

export interface Part {
  of: Song;
  /** From which second to which, one stretch after the other. */
  way: readonly (readonly [from: number, to: number])[];
  /** After the last stretch it goes on with this one. Without it it plays to its end, and then it is quiet. */
  back?: number;
  /** How loud it is at its strongest. */
  loud: number;
  /** Below 1 it is slower and lower, like a tape that runs too slowly. */
  rate?: number;
  /** It strikes at once, and stops at once. Everything else rises and fades. */
  drums?: boolean;
  /** It may begin with any of these stretches and takes the next one every time, so that no two fights begin alike. */
  starts?: readonly number[];
  /** Whoever has heard how it begins hears it from this stretch on when it comes back. */
  again?: number;
  /** After its first phrase it draws back to this share of its loudness: now it is the blades one should hear. */
  rests?: number;
  /** It plays only the stretch it has begun with. */
  short?: boolean;
  /** When something has come in between it goes on where it had stopped, or he would hear the same few notes all evening. */
  walk?: boolean;
  /** Up to which pitch one hears it, in Hertz: as if through a wall. */
  veil?: number;
}
/** The very first note. The blow that the whole first song leads up to. And where the great drum of the second one begins to swell. */
const FIRST = 2.36, BLOW = 174.487, SWELLS = 8.26, END = 229.6;

const parts = <K extends string>(all: Record<K, Part>) => all;
export const PARTS = parts({
  /* He walks, he waits, he is alone. */
  title: { of: 'waltz', way: [waltz(0, 1), waltz(1, 7)], back: 1, loud: 1.26 },
  whole: { of: 'fog', way: [[.05, END]], back: 0, loud: 1.1 }, // from the beginning to the end one hears it only when everything is over
  theme: { of: 'fog', way: [[.05, FOG(6)], fog(1, 6)], back: 1, loud: .92, walk: true },
  hope: { of: 'fog', way: [fog(6, 10)], back: 0, loud: .54, walk: true },
  drift: { of: 'fog', way: [fog(2, 6)], back: 0, loud: .75 },
  years: { of: 'fog', way: [[FIRST, FOG(6)]], loud: 1.05 },
  alone: { of: 'fog', way: [[FIRST, FOG(2)], fog(18.75, 20)], loud: 1.24, starts: [0, 1], short: true },
  once: { of: 'waltz', way: [waltz(0, 1)], loud: 1.29 },
  grown: { of: 'waltz', way: [waltz(0, 2)], loud: 1.26 }, // the song of the title: now one knows which morning that was
  shore: { of: 'fog', way: [[FOG(24), END]], loud: .79 },
  morn: { of: 'waltz', way: [[WALTZ[5], 59.95]], loud: 1.26, drums: true }, // the drum that wasn't there when his hand was at the last mark: with it the sun comes up, and from there the song goes on to its end
  looms: { of: 'waltz', way: [[SWELLS, WALTZ[2]]], loud: 1.43 },
  wall: { of: 'fog', way: [fog(.125, 2), fog(18.75, 20)], back: 0, loud: .68, veil: 900 },
  ways: { of: 'fog', way: [fog(18.75, 20), fog(.125, 2)], back: 0, loud: .93 },
  /* He fights. */
  free: { of: 'fog', way: [[BLOW, FOG(24)]], loud: 1.07, drums: true, rests: .7 },
  climax: { of: 'fog', way: [fog(21, 24)], back: 0, loud: 1.05, drums: true },
  fight: { of: 'fog', way: [fog(11, 13), fog(13, 15), fog(15, 18), fog(21, 24)], back: 1, loud: .9, drums: true, starts: [0, 1, 2] },
  lift: { of: 'fog', way: [fog(10, 18), fog(21, 24)], back: 0, loud: .9, drums: true },
  chase: { of: 'fog', way: [[BLOW, FOG(24)], fog(21, 24)], back: 1, loud: .87, rate: 1.122, drums: true },
  /* Each of the great ones has a stretch and a pace of its own, and another one for the half of it that is left. */
  mourn: { of: 'fog', way: [fog(6, 10)], back: 0, loud: .87, rate: .891, drums: true },
  mourn2: { of: 'fog', way: [fog(12, 17)], back: 0, loud: .88, rate: .891, drums: true },
  boss: { of: 'waltz', way: [[SWELLS, WALTZ[5]], waltz(1, 5)], back: 1, loud: 1.27, rate: .891, drums: true },
  boss2: { of: 'waltz', way: [waltz(5.5, 7), waltz(2, 7)], back: 1, loud: 1.3, drums: true },
  cage: { of: 'fog', way: [fog(12, 18)], back: 0, loud: .83, rate: .944, drums: true },
  cage2: { of: 'fog', way: [[BLOW, FOG(24)], fog(12, 18)], back: 0, loud: .97, drums: true },
  brothers: { of: 'fog', way: [fog(10, 16)], back: 0, loud: .84, rate: .891, drums: true },
  brothers2: { of: 'fog', way: [[BLOW, FOG(24)], fog(15, 18), fog(21, 24)], back: 1, loud: .97, rate: .944, drums: true },
  maw: { of: 'waltz', way: [waltz(2, 7)], back: 0, loud: 1.27, rate: .944, drums: true },
  stove: { of: 'fog', way: [fog(13, 18)], back: 0, loud: .81, rate: 1.059, drums: true },
  stove2: { of: 'fog', way: [[BLOW, FOG(24)], fog(12, 14), fog(21, 24)], back: 1, loud: .94, rate: 1.059, drums: true },
  march: { of: 'fog', way: [fog(10, 18)], back: 0, loud: .87, rate: .891, drums: true },
  ember: { of: 'fog', way: [[BLOW, FOG(24)], fog(12, 17), fog(21, 24)], back: 1, loud: 1.01, drums: true },
  market: { of: 'waltz', way: [[SWELLS, WALTZ[7]], waltz(2, 7)], back: 1, loud: 1.24, rate: 1.059, drums: true },
  lament: { of: 'fog', way: [fog(6, 18)], back: 0, loud: .93, drums: true },
  blind: { of: 'fog', way: [fog(24, 26)], back: 0, loud: .56, rate: .891, drums: true },
  gale: { of: 'fog', way: [fog(12, 18), fog(21, 24)], back: 0, loud: .95, rate: 1.059, drums: true },
  mirror: { of: 'waltz', way: [waltz(0, 7), waltz(1, 7)], back: 1, loud: 1.32, rate: .944, drums: true, again: 1 },
  /* The last fight goes through the song backwards. The more he strikes away from her, the less of it is left, until nobody plays any more but the harpsichord. */
  giant: { of: 'fog', way: [fog(12, 18)], back: 0, loud: 1.02, rate: .841, drums: true },
  giant2: { of: 'fog', way: [fog(6, 10)], back: 0, loud: .92, rate: .841, drums: true },
  giant3: { of: 'fog', way: [fog(4, 6)], back: 0, loud: .97, rate: .841, drums: true },
  known: { of: 'fog', way: [fog(18.75, 20), fog(.125, 2)], back: 0, loud: 1, rate: .841 },
});
export type PartName = keyof typeof PARTS;
const PART: Readonly<Record<string, Part | undefined>> = PARTS;

/** What is wanted. Without a name it is silence. `level`: how much of its loudness, 0 to 1. `fade`: how long it takes to rise. `out`: how long what was there takes to die away; next to nothing, and it breaks off and rings on. */
export interface Want { name: string; level: number; fade: number; out: number }

/** In seconds: how far ahead the next stretch is laid out, how long one goes over into the next, how quickly it breaks off, and from when to when his ears open again. */
const AHEAD = 3, SPLICE = .04, BREAKS = .08, NUMB = [2.2, 6] as const;
/** From the moment `t` on it plays the song from one second to another. */
interface Piece { s: AudioBufferSourceNode; t: number; from: number; to: number }
interface Run { name: string; part: Part; pace: number; gain: GainNode; level: number; begins: number; next: number; i: number; from: number; laid: Piece[] }
const ends = (r: Run, p: Piece) => p.t + (p.to - p.from) / r.pace;

export class Score {
  readonly songs: Partial<Record<Song, AudioBuffer>> = {};
  private c: BaseAudioContext | null = null; private out!: GainNode; private ears!: BiquadFilterNode; private ring!: GainNode;
  private wish: Want = { name: '', level: 0, fade: 1, out: 1 }; private now: Run | null = null;
  /** After a great blow nothing takes over for a while: nothing quiet until `least`, and no other drums until `most`. */
  private least = 0; private most = 0;
  private turns = new Map<string, number>(); private left = new Map<string, number>();

  opens(c: BaseAudioContext, to: AudioNode, echo: AudioNode) {
    this.c = c; this.out = c.createGain(); this.ears = c.createBiquadFilter(); this.ears.type = 'lowpass'; this.ears.frequency.value = 20000; this.ears.Q.value = .3; this.ring = c.createGain(); this.ring.gain.value = 0;
    this.out.connect(this.ears).connect(to); this.ears.connect(this.ring).connect(echo);
  }
  /** What plays just now. */
  get playing() { const r = this.now; return r && this.c && !this.over(r, this.c.currentTime) ? r.name : ''; }
  want(w: Want) { this.wish = w; }
  /** It strikes at this very moment. */
  strike(name: PartName, level: number, least: number, most: number) {
    const c = this.c; if (!c || !this.songs[PARTS[name].of]) return; const t = c.currentTime + .004;
    if (this.now) this.quit(this.now, t, .05); this.now = this.begin(name, PARTS[name], level, t, 0); this.least = t + least; this.most = t + most; this.lay(this.now);
  }
  /** Somebody will have to be heard soon, whatever has been struck. */
  yields() { const c = this.c; if (c && this.least > 0) this.least = this.most = Math.min(this.least, c.currentTime + .6); }
  /** Whatever he walked to begins from its beginning again. */
  anew() { this.left.clear(); }
  /** He falls, and the song runs down with him. */
  falls() {
    const r = this.now, c = this.c; this.wish = { ...this.wish, name: '' }; this.least = this.most = 0; this.now = null; if (!r || !c) return; const now = c.currentTime;
    for (const p of r.laid) { if (p.t > now) { p.s.stop(0); continue; } const v = p.s.playbackRate; v.setValueAtTime(r.pace, now); v.linearRampToValueAtTime(r.pace * .42, now + 1.7); p.s.stop(now + 2.6); }
    r.gain.gain.cancelScheduledValues(now); r.gain.gain.setTargetAtTime(0, now + .5, .5);
  }
  /** One blow too many. For a few seconds he hears everything from far away. */
  numbs() { if (!this.c) return; const now = this.c.currentTime, v = this.ears.frequency; v.cancelScheduledValues(now); v.setTargetAtTime(520, now, .08); v.setValueAtTime(520, now + NUMB[0]); v.exponentialRampToValueAtTime(20000, now + NUMB[1]); }

  /** Once for every picture: lays out what comes next, and lets something else take over as soon as its moment has come. */
  tick() {
    const c = this.c; if (!c) return; const now = c.currentTime, w = this.wish, was = this.now, to = PART[w.name];
    if ((was?.name ?? '') !== w.name) { if (now >= (to?.drums ? this.most : this.least) && (!to || this.songs[to.of])) this.turn(was, w, to, now); }
    else if (was && now >= this.most) { const level = w.level * was.part.loud; if (Math.abs(level - was.level) > .02 * was.part.loud) { was.level = level; was.gain.gain.setTargetAtTime(level, Math.max(now, was.begins), .3); } }
    const r = this.now; if (r) { this.lay(r); if (r.laid.length > 3) r.laid = r.laid.filter(p => ends(r, p) > now - 1); }
  }
  private turn(was: Run | null, w: Want, to: Part | undefined, now: number) {
    const held = this.least > 0, soon = now + .03; let at = now + .004; this.least = this.most = 0;
    if (was && was.begins > now) { at = was.begins; for (const p of was.laid) p.s.stop(0); } // it never got to its first note
    else if (was && !this.over(was, now)) {
      if (to?.drums) { at = this.beat(was, soon, held ? 2 : 1); this.quit(was, at, .06); }
      else if (was.part.drums || w.out <= .15) { const stop = held ? this.beat(was, soon, 2) : at; this.quit(was, stop, BREAKS, true); at = this.beat(was, stop + .5, 1); } // and then he stands there for a moment and hears nothing
      else { if (to) at = this.beat(was, soon, 1); this.quit(was, at, w.out); }
    }
    this.now = to ? this.begin(w.name, to, w.level, at, to.drums ? 0 : w.fade) : null;
  }
  private over(r: Run, now: number) { return r.i < 0 && now >= r.next; }
  /** When a beat begins after this moment, or with `every` 2 a bar. */
  private beat(r: Run, t: number, every: number) { const p = r.laid.find(q => t < ends(r, q)) ?? r.laid[r.laid.length - 1]; return p.t + (Math.min(p.to, next(r.part.of, p.from + (t - p.t) * r.pace, every)) - p.from) / r.pace; }

  private begin(name: string, part: Part, level: number, at: number, fade: number): Run {
    const c = this.c!, gain = c.createGain(), n = this.turns.get(name) ?? 0, loud = level * part.loud, left = part.walk ? this.left.get(name) : undefined, on = left === undefined ? -1 : part.way.findIndex(([a, b]) => left >= a && left < b); this.turns.set(name, n + 1);
    const i = on >= 0 ? on : part.starts ? part.starts[n % part.starts.length] : n && part.again || 0, from = on >= 0 ? left! : part.way[i][0];
    if (fade) { gain.gain.value = 0; gain.gain.setTargetAtTime(loud, at, fade / 3); } else gain.gain.value = loud; if (part.rests) gain.gain.setTargetAtTime(loud * part.rests, at + 9, 2);
    if (part.veil) { const v = c.createBiquadFilter(); v.type = 'lowpass'; v.frequency.value = part.veil; gain.connect(v).connect(this.out); } else gain.connect(this.out);
    return { name, part, pace: part.rate ?? 1, gain, level: loud, begins: at, next: at, i, from, laid: [] };
  }
  private quit(r: Run, at: number, fade: number, rings = false) {
    const end = at + Math.max(.1, fade * 1.8), p = r.laid.find(q => at < ends(r, q));
    if (r.part.walk && p) { const bar = next(r.part.of, p.from + Math.max(0, at - p.t) * r.pace, 2); this.left.set(r.name, bar < p.to ? bar : p.from); }
    r.gain.gain.setTargetAtTime(0, at, fade / 3); for (const q of r.laid) q.s.stop(q.t > end ? 0 : end);
    if (rings) { const v = this.ring.gain; v.cancelScheduledValues(at - .05); v.setTargetAtTime(1, Math.max(0, at - .05), .012); v.setTargetAtTime(0, at + fade, .03); }
  }
  private lay(r: Run) {
    const c = this.c!, { way, of, back, short } = r.part, b = this.songs[of]!;
    while (r.i >= 0 && r.next < c.currentTime + AHEAD) {
      const { from, next: t } = r, lead = r.laid.length ? SPLICE : .004; let n = r.i, to = way[n++][1]; while (!short && way[n]?.[0] === to) to = way[n++][1]; // what follows in the song as well needs no cut
      const then = short || n >= way.length && back === undefined ? -1 : n < way.length ? n : back!, end = t + (to - from) / r.pace, s = c.createBufferSource(), g = c.createGain(), v = g.gain; s.buffer = b; s.playbackRate.value = r.pace; s.connect(g).connect(r.gain);
      v.setValueAtTime(0, Math.max(0, t - lead)); v.linearRampToValueAtTime(1, t); v.setValueAtTime(1, end - (then < 0 ? .35 : SPLICE)); v.linearRampToValueAtTime(0, end);
      s.start(Math.max(0, t - lead), Math.max(0, from - lead * r.pace)); s.stop(end + .01); r.laid.push({ s, t, from, to }); r.next = end; r.i = then; if (then >= 0) r.from = way[then][0];
    }
  }
}
