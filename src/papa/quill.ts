// The iron feathers of the drowned birds, thrown by whoever has them: the birds at him, and he at everybody else once he has picked them up.
// They stay where they stick, and he can call his back to him, straight through whoever stands in between. His moves with them are here too.
import { isSmall, type Hit, type Move, type Step } from './moves';
import type { Actor, World } from './world';

const out = (from: number, ticks: readonly [number, number, number], cue: string): Move => ({ steps: [{ pic: 'x' + from, ticks: ticks[0], cue: [cue] }, { pic: 'x' + (from + 1), ticks: ticks[1], move: 3 }, { pic: 'x' + (from + 2), ticks: ticks[2] }, { pic: 'x' + (from + 2), ticks: 10, free: true }] });
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));
/** What he does with them. The sword stays in his right hand, so everything else is the same. */
export const quills: Record<string, Move> = {
  /** One, one backhand, and then three at once out of a full turn. */
  throw1: out(0, [3, 3, 3], 'xthrow'), throw2: out(3, [3, 4, 3], 'xthrow'), throw3: out(6, [6, 4, 4], 'xfan'),
  /** Out of a roll, flat over the ground. */
  graze: { steps: [{ pic: 'x7', ticks: 3, move: 8, cue: ['xthrow'] }, { pic: 'x8', ticks: 5, move: 10 }, { pic: 'x8', ticks: 11, free: true, cue: ['cloth'] }] },
  /** Out of the air, down at their feet. */
  hail: { steps: [{ pic: 'x9', ticks: 11, cue: ['xthrow'] }] },
  /** For as long as he calls (`x10`) they all come back. */
  recall: { steps: [{ pic: 'x10', ticks: 20, cue: ['xcall'] }, { pic: 'x11', ticks: 14, cue: ['xcatch'], free: true }] },
};
/** What he does with the storm he took from her: gone, and behind somebody before the thunder is over. On `m2` he is there. */
export const flit: Record<string, Move> = {
  flit: { steps: [...safe([{ pic: 'm0', ticks: 3, cue: ['flit'] }, { pic: 'm1', ticks: 4 }, { pic: 'm2', ticks: 4 }]), { pic: 'm3', ticks: 6, move: 7, cue: ['fcut', 'effort'], safe: true, hit: { dmg: 15, from: -14, to: 60, depth: 22, up: 110, push: 2.6, stop: 7, shake: 4 } }, { pic: 'm4', ticks: 5 }, { pic: 'm4', ticks: 12, free: true, cue: ['cloth'] }] },
};
/** Against the wind that is her. */
export const windward: Record<string, Move> = {
  /** Step by step, his arm before his eyes. */
  breast: { loop: true, steps: [5, 6, 7, 8].map(i => ({ pic: 'm' + i, ticks: 13, ...(i % 2 ? { cue: ['step'] } : {}) })) },
  blown: { loop: true, steps: [{ pic: 'm9', ticks: 16, cue: ['skid'] }] },
  /** The sword in the ground, and he behind it. */
  brace: { loop: true, steps: [{ pic: 'm10', ticks: 60, cue: ['guard'] }] },
  bowed: { loop: true, steps: [{ pic: 'm11', ticks: 90, cue: ['cloth'] }] },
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
  /** What leaves his hand on certain pictures. */
  act(w: World, a: Actor, pic: string) {
    if (a.move === 'throw1' && pic === 'x1' || a.move === 'throw2' && pic === 'x5' && a.step === 2) { const [vz, vy] = this.lean(w, a); this.put(w, a, 38, QUILL.speed, vy, vz, true); }
    if (a.move === 'throw3' && pic === 'x7') { const [vz, vy] = this.lean(w, a); for (const k of [-1, 0, 1]) this.put(w, a, 34 + k * 3, QUILL.speed, vy, vz + k * .85, true); }
    if (a.move === 'graze' && pic === 'x8' && a.step === 1) { const [vz] = this.lean(w, a); for (const k of [-.5, .5]) this.put(w, a, 14, QUILL.speed * 1.1, 0, vz + k, true); }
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
    const h = w.hero; if (h.move === 'recall' && h.step === 0) this.call(w); // whatever is still on its way out comes as soon as it has found something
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
