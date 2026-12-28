// How the net-mender thinks: the needle, the net, the way down from the rigging, and the three lanterns in the dark. Her pictures and timing are in mender.ts.
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** A net in the air, on the planks, or gone. */
export interface Net { x: number; z: number; y: number; vx: number; vz: number; vy: number; t: number; state: 'air' | 'floor' | 'back' }
const DROP = .22, HANDS = 58;
/** Presses it takes to tear himself out of a net, and ticks after which it gives way by itself. */
export const TUGS = 6, HELD = 190;
/** How high the tip of her needle hangs over the planks. */
const ROPES = 122;
const OFF_GROUND = new Set(['climb', 'hang', 'aim']);
/** Up there the ground does not pull at her. */
export const hangs = (a: Actor) => a.who === 'mender' && OFF_GROUND.has(a.move) && a.y > 0;
/** Sits there as a child, or as nothing at all. */
export const hidden = (a: Actor) => a.move === 'huddle' || a.move === 'doll';
const near = (v: number, m: number) => Math.max(-m, Math.min(m, v));
type Want = 'thrust' | 'sweep' | 'cast' | 'climb';
/** Whom she meets on her way down before she is down. And how far over her he has to stand so that her needle doesn't get there. */
const FALLS: Hit = { dmg: 17, from: -24, to: 24, depth: 15, push: 5, lift: 3.4, stop: 9, shake: 9, breaks: true }, OVER = 50;

export class Snare {
  nets: Net[] = [];
  /** Tears left until he is out, and how long he has been in it. */
  tugs = 0; private held = 0;
  /** Where the ground has heights: from where to where she goes, and how high the planks there lie. */ hall: { from: number; to: number; at: number } | null = null; private met = false;
  /** 0 to 1: how dark she has made it. */
  dark = 0;
  private want: Want | null = null; private last: Want | null = null; drops = 0; private since = 0; private lamps = 0; private side = 1;

  private ends(w: World): [number, number] { return this.hall ? [this.hall.from + 34, this.hall.to - 34] : [w.cam + 34, w.cam + 606]; }
  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero, dx = h.x - a.x, gap = Math.abs(dx), hall = this.hall, dz = hall ? 0 : h.z - a.z, over = hall ? h.at! + h.y - hall.at : 0, second = w.phase === 2, [lo, hi] = this.ends(w); if (hall) this.high(w, a); a.x = Math.max(lo, Math.min(hi, a.x));
    if (this.lamps > 0) { if (--this.lamps === 0) this.gone(w, a); return; } // he found nobody in time
    if (a.move === 'climb') { if (a.step === 1) a.y += 5.2; return; }
    if (a.move === 'hang') { a.y += (ROPES - this.up(a)) * .1; a.x += near(dx * .08, 3.3); a.z += near(dz * .08, 1.6); if (--a.wait <= 0) w.set(a, 'aim'); return; }
    if (a.move === 'aim') { a.y += (ROPES + 16 - this.up(a)) * .16; return; }
    if ((a.move === 'thrust' || a.move === 'sweep' || a.move === 'cast') && !w.beat(a)) { if (w.into(a) < 18) { a.face = dx > 0 ? 1 : -1; a.z += near(dz, .8); } return; }
    if (a.move !== 'idle' && a.move !== 'walk') return;
    if (h.hp <= 0) { w.set(a, 'idle'); return; } a.face = dx > 0 ? 1 : -1;
    const go = (x: number, z: number, v: number) => { const ax = x - a.x, az = hall ? 0 : Math.max(6, Math.min(68, z)) - a.z; if (Math.abs(ax) > 3) a.x += near(ax, v); if (Math.abs(az) > 2) a.z += near(az, v * .65); const way = Math.abs(ax) > 3 || Math.abs(az) > 2; w.set(a, way ? 'walk' : 'idle'); return way; };
    if (h.move === 'caught') { if (over > OVER) { a.wait = 0; this.drops = 1; this.start(w, a, 'climb'); } else if (gap < 78 && Math.abs(dz) < 9) { a.wait = 0; this.start(w, a, 'thrust'); } else go(h.x - a.face * 62, h.z, 1.9); return; } // she comes for her catch
    if (a.wait > 0) { a.wait--; const room = a.x < lo + 20 || a.x > hi - 20; go(room ? a.x : h.x - a.face * 126, h.z + this.side * 20, second ? 1.25 : 1); return; }
    if (second && this.since >= 5) { this.since = 0; this.drops = -1; this.start(w, a, 'climb'); return; } // time for the lanterns again
    if (!this.want) { const list: Want[] = gap > 150 ? ['cast', 'climb', 'cast', 'thrust'] : gap > 84 ? ['thrust', 'cast', 'climb', 'sweep'] : ['sweep', 'thrust', 'cast', 'climb', 'sweep']; this.want = list[Math.floor(w.rand() * list.length)]; if (this.want === this.last) this.want = list[Math.floor(w.rand() * list.length)]; }
    if (over > OVER && this.want !== 'cast' && this.want !== 'climb') this.want = this.last === 'cast' ? 'climb' : 'cast'; // he stands where her needle doesn't get to
    const q = this.want;
    if (q === 'climb') { this.drops = second ? 1 + Math.floor(w.rand() * 3) : 1; this.start(w, a, q); }
    else if (q === 'cast') { if (gap < 230) this.start(w, a, q); else go(h.x - a.face * 170, h.z, 1.7); }
    else { const reach = q === 'thrust' ? 74 : 52; if (gap < reach && Math.abs(dz) < (q === 'thrust' ? 8 : 16)) this.start(w, a, q); else go(h.x - a.face * (reach - 12), h.z, second ? 2 : 1.6); }
  }
  /** How high she is over the planks, whatever hangs between. */
  private up(a: Actor) { return this.hall ? a.at! + a.y - this.hall.at : a.y; }
  /** Nothing holds her up on her way down, and nothing keeps whoever is in that way from it. */
  private high(w: World, a: Actor) {
    if (a.move === 'aim') this.met = false; if (!/^(fall|hurt|dying)$/.test(a.move) || this.up(a) < 1) return; a.falls = 3; const h = w.hero, d = h.at! + h.y - a.at! - a.y;
    if (a.move === 'fall' && !this.met && h.hp > 0 && Math.abs(h.x - a.x) < 24 && d > -34 && d < 30) this.met = w.hurt(h, FALLS, a, h.x > a.x ? 1 : -1);
  }
  /** She has seen him. The first thing she does is to be gone, up into the ropes. */
  begins(w: World) { this.drops = 1; this.last = 'climb'; this.since = 1; w.set(w.mender!, 'climb'); }
  private start(w: World, a: Actor, m: Want) { this.last = m; this.want = null; this.since++; this.side = w.rand() < .5 ? -1 : 1; w.set(a, m); }

  /** What follows when a move of hers has run its course. */
  after(w: World, a: Actor) {
    const r = w.rand(), second = w.phase === 2;
    if (a.move === 'climb') { if (this.drops < 0) { this.lanterns(w, a); return; } a.wait = (second ? 34 : 62) + r * 34; w.set(a, 'hang'); return; }
    if (a.move === 'aim') { a.vy = -5; w.set(a, 'fall'); return; }
    if (a.move === 'pluck') { this.drops--; w.set(a, 'climb'); return; }
    if (a.move === 'thrust' && second && r < .45 && this.last !== null) { this.last = null; a.face = w.hero.x > a.x ? 1 : -1; w.set(a, 'thrust'); return; }
    if (a.move === 'wail') { this.drops = -1; w.set(a, 'climb'); return; }
    if (a.move === 'hurt') { this.want = r < .5 ? 'cast' : 'climb'; a.wait = 0; w.set(a, 'idle'); return; } // out of his reach first
    a.wait = a.move === 'cast' ? 6 : a.move === 'stuck' ? 26 : a.move === 'rise' ? 34 : second ? 14 + r * 22 : 28 + r * 28; w.set(a, 'idle');
  }
  /** Down on the planks: only the last of several drops leaves the needle stuck. */
  landed(w: World, a: Actor) { w.set(a, this.drops > 1 ? 'pluck' : 'stuck'); }

  /* ---------- the three lanterns ---------- */
  /** It goes dark. Three children sit there with a light, and one of them hums. */
  private lanterns(w: World, a: Actor) {
    this.dark = 1; this.drops = 1; const h = w.hero, [lo, hi] = this.ends(w), mid = (lo + hi) / 2, hall = this.hall, spots = [lo + 62, mid, hi - 62].map(x => Math.abs(x - h.x) < 78 ? h.x + (x < mid || x === mid && h.x < x ? 1 : -1) * 92 : x), her = Math.floor(w.rand() * 3);
    spots.forEach((x, i) => {
      const z = hall ? -hall.at : 14 + w.rand() * 46, face = x > h.x ? -1 : 1; if (i === her) { a.x = x; a.z = z; a.y = 0; a.vy = 0; a.face = face; a.poise = 0; if (hall) w.land!.stands(a, x, hall.at); w.set(a, 'huddle'); return; }
      const d = w.spawn('mender', x, z, face, 1); d.max = 0; if (hall) w.land!.stands(d, x, hall.at); w.set(d, 'doll'); d.t = Math.floor(w.rand() * 100);
    });
    this.lamps = 560;
  }
  private sweepUp(w: World) { for (const d of w.actors) if (d.move === 'doll') { d.gone = true; for (let i = 0; i < 2; i++) w.wet(d.x, d.z, 8 + i * 10); } }
  /** She is up in the ropes again, right over him. */
  private gone(w: World, a: Actor) { this.lamps = 0; this.dark = .35; this.sweepUp(w); this.drops = 1; const [lo, hi] = this.ends(w); a.x = Math.max(lo, Math.min(hi, w.hero.x)); if (this.hall) { a.lx = a.x; a.at = this.hall.at; a.z = -a.at; } else a.z = w.hero.z; a.y = 210; a.vy = 0; a.wait = 46; w.wet(a.x, a.z, 20); w.set(a, 'hang'); }
  /** He struck an empty shawl: it was a net all along. */
  burst(w: World, d: Actor) { const her = w.mender; d.gone = true; w.cue('mrip', d.x); w.wet(d.x, d.z, 14); if (!w.great) this.catch(w); if (her) this.gone(w, her); }
  /** He struck her while she was still pretending. */
  found(w: World, a: Actor) { this.lamps = 0; this.dark = .35; this.sweepUp(w); a.poise = 0; a.move = ''; w.set(a, 'hurt'); w.slow = 14; }
  /** Everything of hers is over at once. */
  still(w: World) { this.lamps = 0; this.dark = 0; this.nets = []; this.sweepUp(w); if (w.hero.move === 'caught') w.set(w.hero, 'idle'); }

  /* ---------- the net ---------- */
  throw(w: World, a: Actor) {
    const h = w.hero, x = a.x + a.face * 34, far = near(h.x - x, 210), T = Math.max(20, Math.min(36, Math.abs(far) / 6)), over = this.hall ? Math.max(0, h.at! + h.y - a.at!) : 0; this.nets.push({ x, z: a.z, y: HANDS, vx: far / T, vz: this.hall ? 0 : near((h.z - a.z) / T, 1.2), vy: DROP * T / 2 - (HANDS - 20 - over) / T, t: 0, state: 'air' });
  }
  /** It closes around him. */
  /** It hangs from a beam with him in it (webs.ts). */ hung = false;
  catch(w: World) { const h = w.hero; this.hung = false; this.tugs = TUGS; this.held = 0; h.vx = 0; h.vy = 0; if (!w.land) h.y = 0; w.cue('mcatch', h.x); w.shake(5); w.set(h, 'caught'); }
  /** He tears at it. Says whether he is out. */
  struggle(w: World, pull: boolean) {
    const h = w.hero; if (pull) { this.tugs--; w.cue('mtug', h.x, 1 + (TUGS - this.tugs) * .05); w.shake(2); h.x += (this.tugs % 2 ? 1 : -1) * 2; }
    if (this.tugs > 0 && ++this.held < HELD) return false; w.cue('mrip', h.x); w.say({ k: 'torn', x: h.x, z: h.z }); return true;
  }
  /** One tick of every net. */
  fly(w: World) {
    const h = w.hero, a = w.mender, land = w.land;
    this.nets = this.nets.filter(n => {
      n.t++; if (n.state === 'floor') return n.t < 80;
      n.x += n.vx; n.z += n.vz; n.y += n.vy; n.vy -= DROP;
      if (n.state === 'back') { if (a && Math.abs(n.x - a.x) < 20) { w.cue('mcatch', a.x); a.poise = 0; a.move = ''; w.set(a, 'hurt'); return false; } return n.t < 60; }
      const dx = n.x - h.x, dir = n.vx >= 0 ? 1 : -1, blade = w.now(h).hit, feet = land ? h.at! + h.y + n.z : h.y; // how high his feet are over the planks from which it was thrown
      if (blade && dx * h.face > -10 && dx * h.face < blade.to + 12 && (land ? Math.abs(n.y - feet - 28) < 48 : Math.abs(n.z - h.z) < 24)) { w.cue('mrip', n.x); w.say({ k: 'torn', x: n.x, z: n.z, y: n.y }); return false; } // cut out of the air
      if ((land ? n.y > feet - 8 && n.y < feet + 50 : n.y < 46 && Math.abs(n.z - h.z) < 13 && h.y < 30) && Math.abs(dx) < 17 && h.hp > 0 && h.move !== 'caught' && !w.now(h).safe && !w.great) {
        if (a && w.parries(n.x - dir * 20)) { w.set(h, 'block'); w.cue('chainbreak', h.x); w.shake(5); n.state = 'back'; n.t = 0; n.vx = -dir * 8; n.vy = 1.6; n.vz = land ? 0 : (a.z - n.z) / 20; return true; }
        this.catch(w); return false;
      }
      const low = land && n.vy < 0 ? land.under(n.x, n.y - n.vy - n.z, 1) + n.z : 0; if (n.y <= low) { n.y = low; n.t = 0; n.state = 'floor'; w.cue('mdrift', n.x); }
      return true;
    });
  }
}
