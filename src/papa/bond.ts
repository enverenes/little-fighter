// How the one with the iron ball thinks. As long as he carries his brother, whoever strikes from behind strikes the brother, and he turns around at once.
// Later the brother sits against the wall: he always goes back there, near him he holds the iron back, and if a blade touches him nothing holds him back any more.
// His pictures and timing are in yoke.ts.
import { within } from './pace';
import { bothOfThem, laysHimDown } from './scenes';
import type { Actor, World } from './world';

/** So near to the sleeping one he doesn't swing the iron: along the street, and across it. */
export const GENTLE = { x: 92, z: 34 } as const;
/** How long he rages after somebody has touched his brother, and how long nobody can touch him again. */
const MAD = 430, SORE = 50;
/** Ticks before he turns around for his brother a second time. */
const AGAIN = 105;
/** Where the one stands who holds him, seen from where he sat. */
const LAP = 24;
const FREE = new Set(['idle', 'walk', 'pant', 'dash', 'ward']);
type Want = 'lurch' | 'swing' | 'slam' | 'whip' | 'coil' | 'spin' | 'shove' | 'home';

export class Bond {
  /** The one who sleeps, once he has been laid down. */
  kin: Actor | null = null;
  /** Ticks left in which nothing holds him back. */
  mad = 0;
  private want: Want | null = null; private last: Want | null = null; private stung = 0; private sore = 0; private chain = 0; private guard = 0;
  /** The story walks him somewhere, and there he does this. */
  private way: { x: number; z: number; v: number; then: string } | null = null;

  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero, dx = h.x - a.x, dz = w.land ? 0 : h.z - a.z; a.x = Math.max(w.cam + 34, Math.min(w.cam + 606, a.x)); if (this.stung > 0) this.stung--; if (this.mad > 0) this.mad--;
    const face = () => { if (Math.abs(h.x - a.x) > 6) a.face = h.x > a.x ? 1 : -1; };
    if (/^(swing|slam|whip|more|coil|spin|shove)$/.test(a.move)) { if (!w.beat(a) && w.into(a) < (a.move === 'slam' ? 21 : a.move === 'more' ? 7 : 15)) { face(); a.z += within(dz, w.phase === 2 ? 1.1 : .8); } return; }
    if (a.move === 'lurch') { a.z += within(dz, .8); if (Math.abs(dx) < 56) this.start(w, a, 'swing'); return; }
    if (a.move === 'back') { if (a.step === 1 && !a.t) face(); return; }
    if (a.move === 'bound') { a.z += within(dz, .7); return; }
    if (!FREE.has(a.move)) return; if (h.hp <= 0) { w.set(a, w.phase === 2 ? 'pant' : 'idle'); return; }
    if (w.phase === 2) this.alone(w, a, dx, dz, face); else this.laden(w, a, dx, dz, face);
  }
  private go(w: World, a: Actor, x: number, z: number, v: number, on: string, off: string) {
    const ax = Math.max(w.cam + 34, Math.min(w.cam + 606, x)) - a.x, az = w.land ? 0 : Math.max(4, Math.min(68, z)) - a.z, slack = on === 'dash' && a.move !== on ? 6 : 0, far = Math.abs(ax) > 4 + slack || Math.abs(az) > 2 + slack * .6; /* whoever stands there already doesn't set off again for a hand's breadth, but he still has to come within reach (12) */ if (!far) { w.set(a, off); return false; } if (Math.abs(ax) > 4) a.x += within(ax, v); if (Math.abs(az) > 2) a.z += within(az, v * .7); w.set(a, on); return true;
  }
  /** With two on his feet. */
  private laden(w: World, a: Actor, dx: number, dz: number, face: () => void) {
    const h = w.hero, gap = Math.abs(dx); if (a.wait > 0) { a.wait--; if (a.wait < 26) face(); if (gap > 130 && a.wait < 34) this.go(w, a, h.x - a.face * 110, h.z, .6, 'walk', 'idle'); else w.set(a, 'idle'); return; }
    face(); if (!this.want) this.pick(w, gap > 104 ? ['lurch', 'lurch', 'swing'] : gap > 58 ? ['swing', 'slam', 'swing'] : ['slam', 'swing', 'slam']);
    const q = this.want!, reach = q === 'lurch' ? 210 : q === 'swing' ? 72 : 50; if (gap < reach && Math.abs(dz) < (q === 'lurch' ? 22 : 13)) this.start(w, a, q); else this.go(w, a, h.x - a.face * (reach - 12), h.z, .95, 'walk', 'idle');
  }
  /** Without that weight he is everywhere, and never for long. */
  private alone(w: World, a: Actor, dx: number, dz: number, face: () => void) {
    const h = w.hero, k = this.kin, gap = Math.abs(dx), mad = this.mad > 0 || !k, near = !mad && this.close(w);
    if (near) { // here he only pushes
      face(); this.want = null; if (a.wait > 0) a.wait--; if (gap < 50 && Math.abs(dz) < 14 && a.wait <= 0) { this.start(w, a, 'shove'); return; }
      if (a.wait > 14) w.set(a, 'ward'); else this.go(w, a, h.x - a.face * 38, h.z, 1.7, 'dash', 'ward'); return;
    }
    if (this.want === 'home' && k) {
      const side = h.x > k.x ? 1 : -1, there = !this.go(w, a, k.x + side * 58, k.z + (h.z - k.z) * .5, 2.5, 'dash', 'ward'); if (there || this.guard < 30) { face(); if (--this.guard <= 0) { this.want = null; a.wait = 4; } } else a.face = k.x + side * 58 > a.x ? 1 : -1; if (gap < 46 && Math.abs(dz) < 13) this.start(w, a, 'shove'); return;
    }
    if (a.wait > 0) { a.wait--; face(); if (gap < 80 && Math.abs(dz) < 20) { a.x -= a.face * .7; w.set(a, 'pant'); } else w.set(a, 'pant'); return; }
    face(); if (!this.want) this.pick(w, gap > 150 ? ['coil', 'coil', 'whip'] : gap > 76 ? ['whip', 'coil', 'whip', 'spin'] : ['spin', 'whip', 'spin', 'coil']);
    const q = this.want!, reach = q === 'coil' ? 210 : q === 'whip' ? 80 : 54; if (gap < reach && Math.abs(dz) < (q === 'coil' ? 30 : 12)) this.start(w, a, q); else this.go(w, a, h.x - a.face * (reach - 12), h.z, mad && k ? 2.9 : 2.3, 'dash', 'pant');
  }
  /** Is the father standing beside the sleeping one? */
  close(w: World) { const h = w.hero, k = this.kin; return !!k && Math.abs(h.x - k.x) < GENTLE.x && Math.abs(h.z - k.z) < GENTLE.z; }
  private pick(w: World, list: readonly Want[]) { this.want = list[Math.floor(w.rand() * list.length)]; if (this.want === this.last) this.want = list[Math.floor(w.rand() * list.length)]; }
  private start(w: World, a: Actor, m: Want) { this.last = m; this.want = null; if (m === 'whip') this.chain = this.mad > 0 ? 2 : w.rand() < .5 ? 1 : 0; a.move = ''; w.set(a, m); }

  /** What follows when a move of his has run its course. */
  after(w: World, a: Actor) {
    const r = w.rand(), h = w.hero, mad = this.mad > 0;
    if (a.move === 'lurch') { this.start(w, a, 'swing'); return; }
    if (a.move === 'slam') { w.set(a, 'stuck'); return; }
    if (a.move === 'coil') { const far = within(h.x + h.vx * 8 - a.x, 220); a.vx = far / 34; a.vy = 5.6; a.y = .1; w.set(a, 'bound'); return; }
    if ((a.move === 'whip' || a.move === 'more') && this.chain > 0 && !(!mad && this.close(w))) { this.chain--; a.face = h.x > a.x ? 1 : -1; a.move = ''; w.set(a, 'more'); return; }
    if (a.move === 'lay') { this.laid(w, a); return; }
    if (w.phase === 2) { a.wait = a.move === 'shove' ? 20 + r * 16 : a.move === 'gasp' ? 6 : mad ? 4 + r * 8 : 10 + r * 16; if (!mad && this.kin && a.move !== 'shove' && r < .62) { this.want = 'home'; this.guard = 34 + r * 60; a.wait = 0; } w.set(a, 'pant'); return; }
    a.wait = a.move === 'hurt' ? 8 : a.move === 'back' ? 26 : 34 + r * 34; w.set(a, 'idle');
  }

  /* ---------- the brother ---------- */
  /** A blade has reached him. While he is on that back, whoever strikes it from behind strikes him. */
  touched(w: World, a: Actor, by: Actor) {
    if (w.phase === 2 || this.stung > 0 || a.hp <= a.max / 2 || by.who !== 'hero' || w.great || (by.x - a.x) * a.face >= 0 || w.now(a).safe) return;
    this.stung = AGAIN; this.want = null; a.poise = 0; a.face = by.x > a.x ? 1 : -1; a.move = ''; w.set(a, 'back');
  }
  /** He sits against the wall now. */
  private laid(w: World, a: Actor) {
    const k = this.kin = w.spawn('yoke', a.x + a.face * 31, Math.max(2, a.z - 1), a.face, 1); k.hp = 0; k.max = 0; if (w.land) w.land.stands(k, k.x, a.at!); w.set(k, 'kin'); a.move = ''; w.set(a, 'scream'); w.whole(); // he stands up without that weight, and he is small
  }
  /** His father's enemy, or whoever this is to him, has struck the one who can't defend himself. */
  private harm(w: World, k: Actor) {
    const a = w.yoke!; this.sore = SORE; k.flash = 6; w.hero.freeze = Math.max(w.hero.freeze, 7); k.freeze = 7; w.cue('flesh', k.x); w.shake(5); w.kick(k.x > w.hero.x ? 1 : -1, 2.6); w.say({ k: 'spark', x: k.x, z: k.z, y: 20, dir: k.x > w.hero.x ? 1 : -1, kind: 'water', big: true }); w.set(k, 'felled');
    const first = this.mad <= 0; this.mad = MAD; this.want = null; if (first && a.y <= 0 && !w.now(a).safe) { a.poise = 0; a.move = ''; w.set(a, 'scream'); w.mood = 'rage'; }
  }
  /** One tick of what happens beside the fight: the way the story leads him, and the blade that goes astray. */
  fly(w: World) {
    const a = w.yoke; if (!a) return; if (this.sore > 0) this.sore--; const g = this.way;
    if (g) { const dx = g.x - a.x, dz = w.land ? 0 : g.z - a.z; a.x += within(dx, g.v); a.z += within(dz, g.v * .8); if (Math.abs(dx) > 3) a.face = dx > 0 ? 1 : -1; if (Math.abs(dx) < 2 && Math.abs(dz) < 2) { this.way = null; if (g.then === 'dying') this.held(w, a); else w.set(a, g.then); if (w.scene) w.closer(a, 32, a.face * 14); } return; }
    const k = this.kin, h = w.hero, hit = w.now(h).hit; if (!k || !hit || this.sore > 0 || w.scene || w.great || a.hp <= 0 || h.y > 40) return;
    const ahead = (k.x - h.x) * h.face; if (ahead > hit.from - 14 && ahead < hit.to + 14 && Math.abs(k.z - h.z) < hit.depth) this.harm(w, k);
  }
  /** The story takes him to a point of the street. */
  lead(w: World, x: number, z: number, v: number, on: string, then: string) { this.way = { x: Math.max(w.cam + 60, Math.min(w.cam + 580, x)), z, v, then }; w.yoke!.move = ''; w.set(w.yoke!, on); }

  /* ---------- half of him, and the end ---------- */
  wear(w: World, a: Actor) {
    const hurt = w.phase === 2 ? 'gasp' : 'hurt';
    if (w.phase === 1 && a.hp <= a.max / 2) { a.hp = Math.max(a.hp, a.max * .4); a.poise = 0; this.want = null; w.phase = 2; w.slow = 24; a.move = ''; w.set(a, 'hurt'); w.play(laysHimDown()); return; }
    if (a.hp <= 0) { a.hp = 0; a.y = 0; a.vx = a.vy = 0; this.mad = 0; this.want = null; w.slow = 60; w.flash(.8); w.set(a, 'fallen'); w.play(bothOfThem(!!w.run)); return; }
    if (a.poise >= (w.phase === 2 ? 118 : 112) && a.y <= 0 && a.move !== hurt) { a.poise = 0; a.move = ''; w.set(a, hurt); }
  }
  /** Whatever he was about to do when the great blow came is gone. */
  stagger(w: World, a: Actor) { const hurt = w.phase === 2 ? 'gasp' : 'hurt'; if (w.scene || a.hp <= 0 || a.move === hurt) return; this.want = null; a.y = 0; a.vx = a.vy = 0; a.poise = 0; w.set(a, hurt); }
  /** He lies where he has to lie, whether anybody watched it or not. */
  settle(w: World) { this.way = null; const a = w.yoke!; if (!this.kin) { if (!w.land) a.z = 8; a.y = 0; this.laid(w, a); } a.move = ''; a.wait = 16; a.poise = 0; w.set(a, 'pant'); }
  /** How fast he has to crawl to be there in time. */
  toHim(w: World) { const a = w.yoke!, k = this.kin!, x = k.x - k.face * LAP; this.lead(w, x, k.z + 2, Math.max(.8, Math.abs(x - a.x) / 190), 'crawl', 'dying'); }
  /** He has him again. */
  held(w: World, a: Actor) { const k = this.kin; this.way = null; if (k) { a.x = k.x - k.face * LAP; a.z = w.land ? k.z : k.z + 2; a.face = k.face; k.gone = true; this.kin = null; } if (a.move !== 'dying') w.set(a, 'dying'); }
}
