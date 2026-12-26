// The iron feathers of the drowned birds, thrown by whoever has them: the birds at him, and he at everybody else once he has picked them up.
// They stay where they stick, and he can call his back to him, straight through whoever stands in between. His moves with them are here too.
import { beats, cels, safe, swings } from './cels';
import { isSmall, type Hit, type Move } from './moves';
import type { Actor, World } from './world';

/** The hand goes back, lets go, and stays out there for a moment. */
const out = (cue: string, ...[back, lets, after, rests]: readonly [ticks: number, pics: string][]): Move => ({ steps: beats([...back, { cue: [cue] }], [...lets, { move: 3, act: 'looses' }], [...after], [...rests, { free: true }]) });
/** What he does with them. The sword stays in his right hand, so everything else is the same. */
export const quills: Record<string, Move> = {
  /** One out of the arm, one from over his head, and then three at once out of a full turn. */
  throw1: out('xthrow', [3, 'Qu10 Qu14-15'], [3, 'Qu16-17'], [3, 'Qu17'], [10, 'Qu17 Qu84-85']), throw2: out('xthrow', [3, 'Qu21-27/3'], [4, 'Qu28-30'], [3, 'Qu31-32'], [10, 'Qu33-38']), throw3: out('xfan', [6, 'Qu43-53/2'], [4, 'Qu56-57'], [4, 'Qu58-60'], [10, 'Qu61-70/2']),
  /** Out of a roll, flat over the ground. */
  graze: { steps: beats([3, 'Qu51 Qu53 Qu55', { move: 8, cue: ['xthrow'] }], [5, 'Qu56-58', { move: 10, act: 'looses' }], [11, 'Qu59-70/2', { free: true, cue: ['cloth'] }]) },
  /** Out of the air, down at their feet. */
  hail: { steps: beats([11, 'Qu55-62', { cue: ['xthrow'], act: 'looses' }]) },
  /** For as long as he holds his hand out they all come back, and then he closes it. */
  recall: { steps: beats([20, 'Qu62-84/2', { cue: ['xcall'] }], [14, 'Qu85-97/2', { cue: ['xcatch'], free: true }]) },
};
/** What he does with the storm he took from her: gone, and behind somebody before the thunder is over. */
export const flit: Record<string, Move> = {
  flit: { steps: [...safe(beats([3, 'D29-31', { cue: ['flit'] }], [4, 'D31-34'], [4, 'D72', { act: 'appears' }], [6, 'D73-75', { move: 7, cue: ['fcut', 'effort'], hit: { dmg: 15, from: -14, to: 60, depth: 22, up: 110, push: 2.6, stop: 7, shake: 4 } }])), ...beats([5, 'D77-81/2'], [12, 'D83-88', { free: true, cue: ['cloth'] }]).map(s => ({ ...s, beat: s.beat! + 4 }))] },
};
/** Against the wind that is her. */
export const windward: Record<string, Move> = {
  /** Step by step, bent low. */
  breast: { loop: true, steps: cels('W18-49').map((pic, i) => ({ pic, ticks: i % 8 < 5 ? 2 : 1, ...(i % 16 === 15 ? { cue: ['step'] } : {}) })) },
  blown: swings('T10-16', 2, 'skid'),
  /** The sword before him, and he behind it. */
  brace: swings('U47-54', 3, 'guard', {}, { light: 'none' }),
  bowed: swings('Y15-23/2', 9, 'cloth'),
};

/** `state`: on its way, in the stones, in somebody, or on its way back to his hand. */
export interface Quill { id: number; x: number; z: number; y: number; vx: number; vy: number; vz: number; his: boolean; t: number; way: number; state: 'fly' | 'stone' | 'flesh' | 'home'; foe: Actor | null; ox: number; oy: number; struck: number[]; /** It came out of a scar and goes deeper. */ deep?: boolean }
/** How fast they fly, how far, what one of them does going out and coming back, how many can lie about, and how long. */
export const QUILL = { speed: 11, reach: 330, out: 2, back: 3, most: 12, stays: 900 } as const;
const PRICK: Hit = { dmg: QUILL.out, from: 0, to: 0, depth: 0, push: .8, stop: 2, soft: true }, FAN: Hit = { ...PRICK, soft: false, push: 1.8, stop: 3 }, HOME: Hit = { dmg: QUILL.back, from: 0, to: 0, depth: 0, push: 1.4, stop: 2, shake: 1 }, CLAWS: Hit = { dmg: 6, from: 0, to: 0, depth: 0, push: 1.6, stop: 4, shake: 2 };

export class Quills {
  all: Quill[] = []; private ids = 0;
  private put(w: World, a: Actor, y: number, vx: number, vy: number, vz: number, his: boolean) { this.all.push({ id: this.ids++, x: a.x + a.face * 24, z: a.z, y: a.y + y, vx: a.face * vx, vy, vz, his, t: 0, way: 0, state: 'fly', foe: null, ox: 0, oy: 0, struck: [] }); const l = this.all.filter(q => q.his); if (his && l.length > QUILL.most) this.all.splice(this.all.indexOf(l[0]), 1); }
  /** He leans a little toward whoever is in front of him, down the street and up into the air. */
  private lean(w: World, a: Actor) { const f = w.foes().filter(q => (q.x - a.x) * a.face > 0 && Math.abs(q.x - a.x) < QUILL.reach && Math.abs(q.z - a.z) < 34 && !w.now(q).safe).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; if (!f) return [0, 0]; const n = Math.max(3, (Math.abs(f.x - a.x) - 20) / QUILL.speed), high = f.y + (f.who === 'hound' || f.who === 'wretch' ? 12 : f.y > 20 ? 20 : 34); return [(f.z - a.z) / n, Math.max(-2, Math.min(7, (high - 38) / n))]; }
  /** What leaves his hand when it opens. */
  act(w: World, a: Actor) {
    if (a.move === 'throw1' || a.move === 'throw2') { const [vz, vy] = this.lean(w, a); this.put(w, a, 38, QUILL.speed, vy, vz, true); }
    if (a.move === 'throw3') { const [vz, vy] = this.lean(w, a); for (const k of [-1, 0, 1]) this.put(w, a, 34 + k * 3, QUILL.speed, vy, vz + k * .85, true); }
    if (a.move === 'graze') { const [vz] = this.lean(w, a); for (const k of [-.5, .5]) this.put(w, a, 14, QUILL.speed * 1.1, 0, vz + k, true); }
    if (a.move === 'hail') for (const k of [0, 1, 2]) this.put(w, a, 30, 6.5 + k * 1.6, -5.2 + k * .5, (k - 1) * .5, true);
  }
  /** Three out of the wings of a shrike, at the place where he stands. */
  shed(w: World, a: Actor) { const h = w.hero, n = Math.max(10, Math.hypot(h.x - a.x, a.y) / 7.4); for (const k of [-1, 0, 1]) this.all.push({ id: this.ids++, x: a.x + a.face * 16, z: a.z, y: a.y + 18, vx: (h.x - a.x - a.face * 16) / n, vy: -(a.y + 6) / n, vz: (h.z + k * 17 - a.z) / n, his: false, t: 0, way: 0, state: 'fly', foe: null, ox: 0, oy: 0, struck: [] }); }
  /** Out of his scars, flat to both sides, `n` each way. */
  scatter(w: World, a: Actor, n: number) { for (const face of [1, -1] as const) for (let i = 0; i < n; i++) { this.put(w, { ...a, face }, 30 + i * 3, QUILL.speed, 0, (i - (n - 1) / 2) * .8, true); this.all[this.all.length - 1].deep = true; } }
  /** Thrown at the father by somebody who has his hands. */
  against(w: World, a: Actor, y: number, spread: readonly number[]) { const h = w.hero, n = Math.max(6, Math.abs(h.x - a.x) / (QUILL.speed * .8)); for (const k of spread) this.all.push({ id: this.ids++, x: a.x + a.face * 24, z: a.z, y: a.y + y, vx: a.face * QUILL.speed * .8, vy: (30 - a.y - y) / n, vz: Math.max(-1.6, Math.min(1.6, (h.z - a.z) / n)) + k, his: false, t: 0, way: 0, state: 'fly', foe: null, ox: 0, oy: 0, struck: [] }); }
  /** How many would come if he called: his own, and those the birds have lost. */
  ready(w: World) { return this.all.filter(q => this.lies(q) && Math.abs(q.x - w.hero.x) < 520).length; }
  private lies(q: Quill) { return q.state === 'stone' || q.state === 'flesh'; }
  private call(w: World) { for (const q of this.all) if (this.lies(q)) { q.state = 'home'; q.t = -Math.floor(Math.abs(q.x - w.hero.x) / 90); q.struck = []; q.his = true; if (q.foe) { q.x = q.foe.x + q.ox; q.y = q.foe.y + q.oy; q.z = q.foe.z; } } }

  fly(w: World) {
    const h = w.hero; if (h.move === 'recall' && !w.beat(h)) this.call(w); // whatever is still on its way out comes as soon as it has found something
    this.all = this.all.filter(q => {
      q.t++;
      if (q.state === 'stone') return q.t < (q.his ? QUILL.stays : 420);
      if (q.state === 'flesh') { const f = q.foe!; if (f.gone || f.move === 'dying') { q.state = 'stone'; q.foe = null; q.y = 0; q.t = 0; return true; } q.x = f.x + q.ox; q.y = f.y + q.oy; q.z = f.z + .5; return true; }
      if (q.state === 'home') {
        if (q.t < 0) return true; const dx = h.x + h.face * 20 - q.x, dz = h.z - q.z, dy = h.y + 34 - q.y, d = Math.hypot(dx, dz), v = Math.min(15, 5 + q.t * .8); if (d <= v) { w.cue('xcatch', h.x, .9 + w.rand() * .3); return false; }
        const dir = Math.sign(dx) || 1; q.vx = dx / d * v; q.x += q.vx; q.z += dz / d * v; q.y += dy * .12;
        for (const f of w.foes()) if (!q.struck.includes(f.id) && Math.abs(f.x - q.x) < 15 && Math.abs(f.z - q.z) < 13 && f.y < 90) { q.struck.push(f.id); if (q.foe === f && f.who === 'bearer' && q.ox * f.face > 0) continue; w.hurt(f, HOME, { ...h, x: q.x - dir * 20 }, dir); }
        return q.t < 160;
      }
      const g = w.mother.wind; if (g && q.his && (q.x - g.x) * g.dir > 0 && Math.abs(q.x - g.x) < 150 && q.vx * g.dir < 0) { q.vx *= -.4; q.vy = -1.5; } // her wings throw them back
      q.x += q.vx; q.z += q.vz; q.y += q.vy; q.way += Math.abs(q.vx);
      if (q.his) {
        const f = w.foes().find(a => Math.abs(a.x - q.x) < 13 && Math.abs(a.z - q.z) < 12 && q.y > a.y - 4 && q.y < a.y + (isSmall(a.who) ? 62 : 104));
        if (f && w.hurt(f, q.deep ? { ...FAN, dmg: 8 } : h.move === 'throw3' || h.move === 'graze' || h.move === 'hail' ? FAN : PRICK, { ...h, x: q.x - Math.sign(q.vx) * 20 }, Math.sign(q.vx))) { w.cue('xstick', q.x); q.state = 'flesh'; q.foe = f; q.t = 0; q.ox = Math.max(-9, Math.min(9, q.x - f.x)); q.oy = q.y - f.y; return true; }
      } else if (h.hp > 0 && !w.great && Math.abs(h.x - q.x) < 12 && Math.abs(h.z - q.z) < 9 && q.y > h.y && q.y < h.y + 50) {
        const from = q.x - Math.sign(q.vx) * 20, turned = w.parries(from); if (w.hurt(h, CLAWS, { ...h, x: from }, Math.sign(q.vx))) { if (!turned) return false; q.his = true; q.vx *= -1.5; q.vy = 1; q.vz = 0; q.way = 0; return true; }
      }
      if (q.y <= 2 || q.way > QUILL.reach) { q.state = 'stone'; q.y = 0; q.t = 0; w.cue('xstick', q.x, 1.1); if (q.y <= 0) w.chip(q.x, q.z); }
      return true;
    });
  }
}

/** What passing behind somebody costs, what it costs to do it again right away, how often, and from how far away. */
export const FLIT = { price: 20, again: 9, most: 3, reach: 300 } as const;
