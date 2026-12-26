// How Veyra thinks. She never strikes first. She blows him back, and calls to him, and only when he has struck her three times does she fight.
// Half way she asks him once more to go home. Whoever goes on against her wind she takes into the dark: from then on he has to listen for her.
// Her pictures and timing are in veyra.ts, the lightning in storm.ts.
import { within } from './pace';
import { foundMine, forgiveMe, leavesIt, putItDown, roused } from './scenes';
import type { Actor, Pad, World } from './world';

type Want = 'cut' | 'glide' | 'gust' | 'call' | 'mount';
/** How often he may strike her before she defends herself. */
export const MERCY = 3;
/** One beat of her wings: how far it reaches, how many ticks it lasts, how hard it pushes. */
const BEAT = { reach: 260, long: 15, push: 6.2 } as const;
/** So much she takes before she gets him away from her, in the light and in the dark. */
const ENOUGH = [0, 58, 44] as const;
/** How high she flies, how fast she comes down. */
const HIGH = 104, DIVE = 8.4;
/** The way to her against the wind: where he begins, how fast he gets on, how long the wind holds its breath, how long it warns, how long it blows and how hard. */
export const PLEA = { from: 250, at: 800, near: 66, step: .96, calm: 92, warn: 34, blow: 44, push: 2.2, home: 44 } as const;
/** The dark: for how many ticks she hums before she comes, how long lightning shows her, and how often it does by itself. */
export const DARK = { hum: 52, flash: 44, every: 300 } as const;

export class Nest {
  /** How many of his blows she still takes without an answer. */
  mercy = MERCY;
  /** It is dark, and her light is out. */
  dark = false;
  /** Ticks for which she can be seen in the dark: lightning, or the ring of his bell. */
  seen = 0;
  /** Ticks she has been humming, right before she comes. Zero while she only moves about. */
  hum = 0;
  /** He walks to her against the wind. `t` counts from the last time it held its breath. */
  plea: { t: number; blows: boolean; braced: boolean } | null = null;
  /** Her wings have just beaten. */
  wind: { x: number; dir: 1 | -1; t: number } | null = null;
  private want: Want | null = null; private last: Want | null = null; private air = 0; private spot: number | null = null; private spotZ = 36; private asked = 0; private since = 0; private called = 0; private had = Infinity;

  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = h.z - a.z, second = w.phase === 2, face = () => { if (Math.abs(h.x - a.x) > 6) a.face = h.x > a.x ? 1 : -1; };
    if (this.plea) { a.x = PLEA.at; a.z += within(36 - a.z, .5); a.face = -1; if (a.move !== 'bar' && a.move !== 'beg' && a.move !== 'gust') w.set(a, 'bar'); return; }
    if (a.move === 'gust' && a.step === 0) { face(); return; }
    if ((a.move === 'cut' || a.move === 'glide') && a.step === 0) { face(); a.z += within(dz, second ? .9 : .75); return; }
    if (a.move === 'call' && a.step === 0) { face(); return; }
    if (a.move === 'mount') { a.y = a.step ? Math.min(HIGH, a.y + HIGH / 20) : 0; face(); return; }
    if (a.move === 'soar') { // over him, and always a little late
      this.air++; face(); a.x += within(dx * .055, 3.4); a.z += within(dz * .07, 1.4); a.y = HIGH + Math.sin(this.air / 9) * 5;
      if (this.air > (second ? 74 : 100) && gap < 60) { this.air = 0; a.aim = h.z; w.set(a, 'stoop'); } return;
    }
    if (a.move === 'stoop') { a.y -= DIVE; a.x += within(h.x - a.x, 1.2); a.z += within(a.aim - a.z, 1.2); if (a.y <= 0) { a.y = 0; w.set(a, 'strike'); if (second || w.rand() < .5) for (const s of [-1, 1]) w.storm.at(a.x + s * 74, a.z, a, 26, 10); } return; }
    if (a.move !== 'idle' && a.move !== 'walk') return;
    if (h.hp <= 0) { w.set(a, 'idle'); return; }
    if (this.mercy > 0) { this.ask(w, a, gap); return; }
    const go = (x: number, z: number, v: number) => { const ax = x - a.x, az = Math.max(6, Math.min(68, z)) - a.z; if (Math.abs(ax) > 4) a.x += within(ax, v); if (Math.abs(az) > 2) a.z += within(az, v * .7); const on = Math.abs(ax) > 4 || Math.abs(az) > 2; w.set(a, on ? 'walk' : 'idle'); return on; };
    if (this.dark) { this.stalk(w, a, go, face, gap); return; }
    if (a.wait > 0) { a.wait--; if (a.wait < 24) face(); if (gap > 170 && a.wait < 40) go(h.x - a.face * 150, h.z, 1); else w.set(a, 'idle'); return; }
    face(); this.want ??= this.pick(w, gap, false);
    const q = this.want; if (q === 'cut' && (gap > 58 || Math.abs(dz) > 14)) { if (++this.since > 150) { this.since = 0; this.want = null; return; } go(h.x - a.face * 48, h.z, 1.5); return; } if (q === 'glide' && Math.abs(dz) > 22) { go(a.x, h.z, 1.4); return; }
    this.start(w, a, q);
  }
  private pick(w: World, gap: number, dark: boolean): Want {
    const list: Want[] = dark ? gap > 120 ? ['glide', 'glide', 'mount', 'call'] : ['cut', 'glide', 'cut', 'gust'] : gap > 190 ? ['call', 'glide', 'mount', 'call'] : gap > 84 ? ['glide', 'gust', 'call', 'mount'] : ['cut', 'gust', 'cut', 'mount'], ok = list.filter(m => m !== this.last);
    return ok[Math.floor(w.rand() * ok.length)] ?? 'cut';
  }
  private start(w: World, a: Actor, m: Want) { this.last = m; this.want = null; this.since = 0; this.air = 0; this.hum = 0; w.set(a, m); }
  /** As long as she can, she only keeps him away. */
  private ask(w: World, a: Actor, gap: number) {
    const h = w.hero; a.face = h.x > a.x ? 1 : -1; if (a.wait > 0) a.wait--;
    if (gap < 142 && a.wait <= 0) { a.wait = 74; w.set(a, 'gust'); return; }
    if (gap < 74 && a.x > 60 && a.x < 940) { a.x -= a.face * .7; w.set(a, 'walk'); return; }
    if (gap < 250 && --this.asked <= 0) { this.asked = 420; w.set(a, 'plead'); return; }
    w.set(a, 'idle');
  }
  /** In the dark she goes around him, stands still, hums, and comes. */
  private stalk(w: World, a: Actor, go: (x: number, z: number, v: number) => boolean, face: () => void, gap: number) {
    const h = w.hero;
    if (this.hum > 0) { face(); w.set(a, 'idle'); if (this.hum++ > DARK.hum) this.start(w, a, this.want ?? 'cut'); return; }
    if (a.wait > 0) { a.wait--; if (this.spot === null) { const side = w.rand() < .6 ? (a.x > h.x ? -1 : 1) : (a.x > h.x ? 1 : -1), far = 74 + w.rand() * 110; this.spot = Math.max(50, Math.min(950, h.x + side * far)); this.spotZ = 10 + w.rand() * 54; } if (!go(this.spot, this.spotZ, 2.1)) face(); return; }
    this.spot = null; face(); this.want = this.pick(w, gap, true); if (this.want === 'cut' && gap > 90) this.want = 'glide'; this.hum = 1; w.cue('yhum', a.x);
  }
  /** What follows when a move of hers has run its course. */
  after(w: World, a: Actor) {
    const r = w.rand(), second = w.phase === 2, h = w.hero, gap = Math.abs(h.x - a.x);
    if (this.plea) { w.set(a, 'bar'); return; }
    if (a.move === 'mount') { a.y = HIGH; w.set(a, 'soar'); return; }
    if (a.move === 'gust' && this.mercy <= 0 && r < .6) { this.last = null; a.face = h.x > a.x ? 1 : -1; w.set(a, gap > 110 ? 'call' : 'glide'); return; }
    if (a.move === 'cut' && second && r < .35 && gap < 90) { a.face = h.x > a.x ? 1 : -1; w.set(a, 'gust'); return; }
    if (this.mercy > 0) { a.wait = Math.max(a.wait, a.move === 'flinch' ? 40 : 0); w.set(a, 'idle'); return; }
    a.wait = a.move === 'hurt' ? 12 : a.move === 'cry' ? 20 : second ? 44 + r * 34 : 14 + r * 22; w.set(a, 'idle');
  }
  /** What her pictures set loose. */
  act(w: World, a: Actor, pic: string) {
    if (w.scene || this.plea) return;
    if (pic === 'ya7') this.wind = { x: a.x, dir: a.face, t: 0 };
    if (pic === 'ya10') { this.seen = Math.max(this.seen, 60); for (let i = 0; i < 3; i++) w.storm.call(w, i * 24, a); }
    if (pic === 'ya9' && this.dark) this.seen = Math.max(this.seen, 40);
  }

  /** Everything of hers that is in the air: the wind, the light and the voice. */
  fly(w: World) {
    const h = w.hero, a = w.veyra; if (!a) return; if (this.seen > 0) this.seen--;
    if (this.dark && !w.scene) {
      if (++this.called > DARK.every) { this.called = 0; this.seen = Math.max(this.seen, DARK.flash); w.storm.lit = 26; w.cue('thunder', a.x, 1.1); }
      if (w.storm.lit > 20) this.seen = Math.max(this.seen, DARK.flash); for (const p of w.peals) if (p.struck.includes(a.id)) this.seen = Math.max(this.seen, 150);
    }
    const g = this.wind; if (!g) return; if (++g.t > BEAT.long) { this.wind = null; if (h.move === 'blown') w.set(h, 'idle'); return; }
    const ahead = (h.x - g.x) * g.dir; if (ahead < -14 || ahead > BEAT.reach || h.hp <= 0 || w.great || w.now(h).safe) return;
    const held = h.move === 'guard' || h.move === 'hold' || h.move === 'block', k = (1 - ahead / BEAT.reach * .6) * (held ? .16 : h.y > 4 ? 1.25 : 1); h.x += g.dir * BEAT.push * k;
    if (!held && h.y <= 0 && h.move !== 'hurt' && h.move !== 'thrown' && h.move !== 'floor') { h.face = g.dir > 0 ? -1 : 1; h.vx = 0; w.set(h, 'blown'); }
  }
  /** His hands while he walks to her: he can only go on, hold on, or go home. */
  lead(w: World, h: Actor, p: Pad) {
    const g = this.plea!; g.t++; const all = PLEA.calm + PLEA.warn + PLEA.blow, at = g.t % all, was = g.blows; g.blows = at >= PLEA.calm + PLEA.warn; if (at === PLEA.calm + PLEA.warn - 27) w.set(w.veyra!, 'gust'); if (g.blows && !was) w.shake(5);
    if (g.t === 190) w.voice('veyra_home'); if (this.asked < 1 && h.x > 520) { this.asked = 1; w.voice('veyra_home2'); w.set(w.veyra!, 'beg'); } h.z += within(36 - h.z, .4) + (Math.abs(p.z) > .3 ? Math.sign(p.z) * .5 : 0);
    g.braced = p.guard; const right = p.x > .2, left = p.x < -.2 && !p.guard;
    if (p.guard) { h.face = 1; w.set(h, 'brace'); if (g.blows) h.x -= .12; }
    else if (g.blows) { h.face = 1; w.set(h, 'blown'); h.x -= PLEA.push; }
    else if (left) { h.face = -1; w.set(h, 'walk'); h.x -= 1.9; } else if (right) { h.face = 1; w.set(h, 'breast'); h.x += PLEA.step; } else { h.face = 1; w.set(h, 'bowed'); h.x -= .1; }
    if (h.x < PLEA.home) { this.plea = null; w.over = true; w.say({ k: 'home' }); return; }
    if (h.x > PLEA.at - PLEA.near) { this.plea = null; w.set(h, 'bowed'); w.play(forgiveMe()); }
  }

  /** A blow of his has reached her. */
  wear(w: World, a: Actor) {
    if (this.mercy > 0) {
      this.mercy--; a.hp = Math.max(a.hp, a.max * .96); a.poise = 0; a.y = 0; this.wind = null; this.want = null; a.move = '';
      if (this.mercy) { w.set(a, 'flinch'); return; } w.slow = 26; w.set(a, 'cry'); w.shove(); w.storm.lit = 60; for (const s of [-150, -80, 90, 170]) w.storm.at(w.hero.x + s, 20 + (s + 200) % 40, a, 30); return;
    }
    if (w.run && w.phase === 1 && a.hp <= a.max / 2) { a.y = 0; a.poise = 0; this.quiet(w); w.phase = 2; w.slow = 26; a.move = ''; w.set(a, 'look'); w.play(roused()); return; }
    if (w.phase === 1 && a.hp <= a.max / 2) { a.hp = a.max / 2; a.poise = 0; this.quiet(w); w.slow = 40; w.flash(.7); w.play(foundMine()); return; }
    if (a.hp <= 0) { a.hp = 0; a.y = 0; this.quiet(w); this.dark = false; w.slow = 70; w.flash(1); w.set(a, 'dying'); w.play(w.run ? leavesIt() : putItDown()); return; }
    this.had = Math.min(this.had, a.hp + ENOUGH[w.phase]); // a few cuts, then her wings or the sky
    if (this.had - a.hp >= ENOUGH[w.phase] && (a.move === 'idle' || a.move === 'walk') && !this.hum) { this.had = a.hp; this.start(w, a, this.last === 'gust' ? w.rand() < .5 ? 'mount' : 'cut' : 'gust'); return; }
    if (a.poise >= (w.phase === 2 ? 170 : 190) && a.move !== 'hurt') this.stagger(w, a);
  }
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || a.move === 'hurt' || this.plea || this.mercy > 0) return; this.want = null; this.hum = 0; this.air = 0; a.poise = 0; a.y = 0; a.move = ''; w.set(a, 'hurt'); w.storm.falls = w.storm.falls.filter(f => f.t > 0 || f.by !== a); }
  private quiet(w: World) { this.want = null; this.wind = null; this.hum = 0; this.air = 0; w.storm.still(); }
}
