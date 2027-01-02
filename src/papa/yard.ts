// What a place still holds once nobody fights there any more: things that hang, lie and stand around, doors, and ways out.
// He takes them, strikes them, pushes them open and walks through them himself. No picture does it for him.
// What stands where is in ends.ts, how it looks in props.ts.
import type { Hit } from './moves';
import type { Actor, Pad, World } from './world';

/** One press, a key that stays down, several presses, a raised guard, a blow of the blade, or simply walking in. */
export type How = 'press' | 'hold' | 'mash' | 'guard' | 'strike' | 'go';
export interface Thing {
  name: string;
  /** Its drawing in props.webp, or nothing if it can be seen anyway. */
  pic: string;
  x: number; z: number;
  /** How high above the ground. */
  y: number;
  /** Part of the wall behind the street, or even of the picture behind that wall: then `far` says where in that picture. */
  back: boolean; far: number;
  /** Seen from its other side. */
  turned?: boolean;
  how: How;
  /** How many ticks or times it takes, and how near he has to be. */
  need: number; near: number;
  /** It stays when he is done with it, and may look different then. `still`: it only stands there, and he can do nothing with it. */
  stays: boolean; then: string; still: boolean; /** The part of it that he takes with him; the rest stays there. */ held?: string;
  /** How he holds himself while a key is down, and what he does it with. */
  pose: string; with?: string;
  /** What he turns to meanwhile, if it isn't the thing itself. */
  looks?: number;
  /** Not yet. With `needs` he is shown what is missing. */
  waits?: (w: World) => boolean; needs?: (w: World) => string;
  /** Every blow or press, and every tenth tick while a key is down. */
  each?: (w: World, t: Thing, n: number) => void;
  done?: (w: World, t: Thing) => void;
  /** 0 to 1, ticks since it was put there, ticks since he was done, and since it was last touched. */
  part: number; age: number; gone: number; hit: number;
}
const PLAIN: Thing = { name: '', pic: '', x: 0, z: 0, y: 0, back: false, far: 0, how: 'press', need: 1, near: 26, stays: false, then: '', still: false, pose: 'drag', part: 0, age: 0, gone: 0, hit: 99 };
/** When his hand closes on what he takes up, in ticks after he has bent down for it. Until then it lies there. */
export const GRIPS = 15;
/** How long he walks into the dark of a door before the next place begins. */
export const THRESHOLD = 44;
/** How far from the wall he can still reach it. */
export const WALL = 24;
/** Where a piece of the picture behind the wall stands in the street, for how far the street has moved. */
export const stands = (far: number, cam: number, wide: number) => far - cam * 440 / (wide - 640) + cam;

export class Yard {
  things: Thing[] = []; /** Whoever stands as high as this hasn't gone out yet. */ over = Infinity;
  /** What he has on him from here: a key, a plate. */
  readonly bag = new Set<string>();
  /** He is on his way through this one. */
  through: { t: number; at: Thing } | null = null;
  /** Here the way out is simply the end of the street. `west`: he is on his way back, and this is far enough. */
  edge = false; west = 0;
  private soon: { in: number; act: (w: World) => void }[] = [];
  private turn = 0;

  put(t: Partial<Thing>) { const n = { ...PLAIN, ...t }; this.things.push(n); return n; }
  get(name: string) { return this.things.find(t => t.name === name && !t.gone); }
  drop(name: string) { this.things = this.things.filter(t => t.name !== name); }
  /** Something that happens in a while, whatever he does until then. */
  later(ticks: number, act: (w: World) => void) { this.soon.push({ in: ticks, act }); }
  /** What he could lay his hand on right now. */
  at(w: World): Thing | null {
    const h = w.hero; if (w.scene || this.through || h.y > 0 || h.hp <= 0 || w.locked) return null; let best: Thing | null = null, d = 1e9;
    for (const t of this.things) { if (t.gone || t.still || t.waits?.(w)) continue; const x = Math.abs(t.x - h.x); if (x < t.near && (t.back ? h.z < WALL : Math.abs(t.z - h.z) < 26) && x < d) { best = t; d = x; } }
    return best;
  }
  /** What he still has to do before he can go on, nearest first. For whoever plays without eyes. */
  next(w: World, leave: readonly string[] = []): Thing | null { if (w.locked) return null; const h = w.hero, open = this.things.filter(t => !t.gone && !t.still && !leave.includes(t.name) && !t.waits?.(w) && !t.needs?.(w)); return open.filter(t => t.how !== 'go').sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0] ?? open[0] ?? null; }

  /** One tick, whether he does anything or not. */
  tick(w: World) {
    for (const t of this.things) {
      t.age++; t.hit++; if (t.gone) t.gone++; if (t.far) t.x = stands(t.far, w.pane, w.wide);
    }
    this.things = this.things.filter(t => !t.gone || t.stays || t.gone < 30);
    if (!w.scene) { const now = this.soon.filter(s => --s.in <= 0); this.soon = this.soon.filter(s => s.in > 0); for (const s of now) s.act(w); }
    if (!this.through && !w.scene && !w.locked && !w.over && (this.edge && w.hero.x > w.wide - 60 && (w.hero.at ?? 0) < this.over || !!this.west && w.hero.x < this.west)) { w.over = true; w.say({ k: 'cleared' }); }
  }

  /** What his keys mean here. Says whether they meant anything. */
  handle(w: World, a: Actor, p: Pad, free: boolean): boolean {
    if (w.scene) return false;
    const t = this.at(w), busy = /^(drag|dig|hark)$/.test(a.move) || a.move === 'lower' && !w.waif.known; if (!t || t.needs?.(w) || !(free || busy)) { if (busy && !w.stretch?.busy?.()) w.set(a, 'idle'); return false; }
    const face = () => { const x = t.looks ?? t.x; if (Math.abs(x - a.x) > 3) a.face = x > a.x ? 1 : -1; };
    if (t.how === 'go') { if (p.z < -.3 && a.z <= 1.5) { this.through = { t: 0, at: t }; a.vx = 0; t.done?.(w, t); w.set(a, 'walk'); return true; } return false; }
    if (t.how === 'press' || t.how === 'mash') { if (!w.take('attack')) return false; face(); a.vx = 0; const pose = t.pose !== 'drag' ? t.pose : t.y > 20 ? 'grasp' : 'pick'; if (a.move === pose) a.move = ''; w.set(a, pose); t.hit = 0; t.part = Math.min(1, t.part + 1 / t.need); t.each?.(w, t, Math.round(t.part * t.need)); if (t.part > .999) this.finish(w, t); return true; }
    if (t.how === 'strike') return false; // his blade does that: struck()
    const on = t.how === 'guard' ? p.guard : p.attack;
    if (!on) { t.part = Math.max(0, t.part - .012); if (busy) w.set(a, 'idle'); return false; }
    if (t.how === 'guard' && (Math.abs(p.x) > .3 || Math.abs(p.z) > .3) && a.move !== 'lower') return false;
    face(); a.vx = 0; w.take(t.how === 'guard' ? 'guard' : 'attack'); if (!busy) { w.set(a, t.how === 'guard' ? 'lower' : t.pose); this.turn = 0; } t.hit = 0; if (this.turn++ % 10 === 0) t.each?.(w, t, this.turn / 10 | 0); if (t.back) a.z += (3 - a.z) * .12; t.part = Math.min(1, t.part + 1 / t.need); if (t.part >= 1) { w.set(a, 'idle'); this.finish(w, t); } return true;
  }
  /** He stays in front of what he strikes at, however often. */
  stops(w: World, a: Actor) { return this.things.some(q => q.how === 'strike' && !q.gone && !q.waits?.(w) && (q.x - a.x) * a.face > 0 && (q.x - a.x) * a.face < 34 && Math.abs(q.z - a.z) < 30); }
  /** His blade comes down on something that isn't alive. */
  struck(w: World, a: Actor, hit: Hit) {
    if (a.struck.includes(-1) || w.scene) return; const t = this.things.find(q => q.how === 'strike' && !q.gone && !q.waits?.(w) && (q.x - a.x) * a.face > hit.from - q.near && (q.x - a.x) * a.face < hit.to + q.near && Math.abs(q.z - a.z) < 30); if (!t) return;
    a.struck.push(-1); a.freeze = Math.max(a.freeze, 7); w.kick(a.face, 2.2); t.hit = 0; t.part = Math.min(1, t.part + 1 / t.need); t.each?.(w, t, Math.round(t.part * t.need)); if (t.part > .999) this.finish(w, t);
  }
  private finish(w: World, t: Thing) { t.gone = 1; t.part = 1; const pic = t.held ?? t.pic; if (t.then && !t.held) t.pic = t.then; if ((!t.stays || t.held) && pic) { const held = t.how === 'press' && /^(pick|grasp)$/.test(w.hero.move), says = (q: World) => { if (held) q.cue('takesup', t.x); if (t.held) t.pic = t.then; q.say({ k: 'taken', pic, x: t.x, z: t.z, y: t.y, held }); }; if (held) this.later(GRIPS, says); else says(w); } t.done?.(w, t); }
  /** He walks into the opening, and the dark closes over him. */
  going(w: World, a: Actor) {
    const g = this.through!; g.t++; a.z = 0; a.x += (g.at.x - a.x) * .12; if (Math.abs(g.at.x - a.x) > 4) a.face = g.at.x > a.x ? 1 : -1; if (g.t === THRESHOLD) { w.over = true; w.say({ k: 'cleared' }); }
  }
}
