// Somebody who plays the story mode fairly: walks up, cuts, answers a wind-up most of the time, and gets it wrong now and then.
// The tests ask whether he gets through; tools/papa-odds.ts asks how often.
import { FINDS } from '../src/papa/ends';
import { PLEA } from '../src/papa/nest';
import { coming } from '../src/papa/warn';
import { isSmall } from '../src/papa/moves';
import { sunken } from '../src/papa/mirror';
import { DROP, RAM, type Hammer } from '../src/papa/hammer';
import { BELT } from '../src/papa/mill';
import { BARS, DEPTH, POCKETS, STUMPS, SUNK } from '../src/papa/breath';
import { across, COVERS, LIGHT } from '../src/papa/night';
import { CLAW, REACH, RISE, SLAG } from '../src/papa/rise';
import type { Name } from '../src/papa/stretch';
import { play as belfry } from './ways/belfry';
import { play as causeway } from './ways/causeway';
import { play as cistern } from './ways/cistern';
import { play as pit } from './ways/pit';
import { play as tideway } from './ways/tideway';
import { play as works } from './ways/works';
import { play as delve } from './ways/delve';
import { play as tread } from './ways/tread';
import { DRUM, type Drum } from '../src/papa/drum';
import { play as ebb } from './ways/ebb';
import { play as frost } from './ways/frost';
import { play as gate } from './ways/gate';
import { floor } from './ways/heights';
import { play as keeper } from './ways/keeper';
import { play as hulk } from './ways/hulk';
import { play as mole } from './ways/mole';
import { play as ward } from './ways/ward';
import { play as marsh } from './ways/marsh';
import { play as rails } from './ways/rails';
import { play as roofs } from './ways/roofs';
import { play as sluice } from './ways/sluice';
import { play as vein } from './ways/vein';
import { LANDS, LAYERS, onward, setOut, ways, type Prize, type Run } from '../src/papa/run';
import type { Hard } from '../src/papa/hard';
import { REST, World, type Actor, type Arm, type Beat, type Pad, type Place } from '../src/papa/world';

export interface Fight { flood?: boolean; out?: boolean; gifts?: string[]; arm?: Arm; stubborn?: boolean; half?: 'plea' | 'dark' | 'song' | 'keeper'; fall?: boolean; wave?: number; hard?: Hard }
export interface Result { how: string; sec: number; hp: number; lost: number; by: Record<string, number> }
/** The pictures of a blow that is on its way, and those of them he jumps over instead of rolling away. */
const WARNING = new Set(['bu3', 'b37', 'fish7', 'hha7', 'br0', 'br1', 'br4', 'br5', 'ba10', 'wb3', 'na6', 'na10', 'ja7', 'ob1', 'ob7', 'la11', 'ua6', 'ua8', 'sa7', 'sb0', 'ka7', 'za9', 'yb6', 'yb3', 'c11', 's28', 'd25', 'ia1', 'gh2', 'gh9', 'q0', 'q9', 'm2', 'x0', 'x6', 'v0', 'v1', 'v2', 'qa6', 'qa9', 'qc4', 'qc6', 'qd3', 'fa6', 'fc0']), OVER = new Set(['b37', 'ob1', 'fa6']);
/** Slow blows: he waits this many ticks before he moves out of the way, or until so many are left of that drawing. */
const PATIENT: Record<string, number> = { bu3: -4, fish7: 2, ua6: 15, ua8: 18, sa7: 10, sb0: 12, la11: 8, ka7: 5, za9: 14, yb6: 13, c11: 10, s28: 9, d25: 9, ia1: 14, gh2: 9, gh9: 12, q0: 9, q9: 7, m2: 13, x0: 14, x6: 20, v0: 13, v1: 14, v2: 15, qa6: 10, qa9: 12, qc4: 5, qc6: 9, qd3: 5, fa6: 14, fc0: 12 };

/** Nobody is left to fight here: he takes what there is to take, opens what is shut, and goes where it leads. What lies on the way he takes along. */
export function hands(w: World, i: number): Pad | null {
  const y = w.yard, h = w.hero, p: Pad = { ...REST }; if (!y || w.scene || w.locked || w.over || y.through) return null; const aside = [...FINDS, 'cell', ...(w.land ? ['anchor', 'shard', 'cord'] : [])] as string[], calm = w.quiet || !w.foes().length, boat = y.things.some(q => q.name === 'boat' && !q.gone && !q.waits?.(w));
  const t = (calm ? y.things.find(q => !q.gone && aside.includes(q.name) && Math.abs(q.x - h.x) < 240 && !q.waits?.(w)) : undefined) ?? (w.quiet || boat ? y.next(w, aside) : null); if (!t) { if (w.quiet && (y.edge || w.market && !/^(taken|burst)$/.test(w.market.part))) p.x = 1; else if (w.quiet && y.west) p.x = -1; return w.quiet ? p : null; }
  const dx = t.x - h.x, dz = t.back ? Math.min(0, 12 - h.z) : t.z - h.z, reach = t.how === 'strike' ? 34 : t.pose === 'takes' ? t.near - 6 : t.near * .5; p.x = Math.abs(dx) > reach ? Math.sign(dx) : 0; p.z = Math.abs(dz) > (t.back ? 0 : 10) ? Math.sign(dz) : 0; if (p.x || p.z) return p;
  if (t.how === 'go') p.z = -1; else if (t.how === 'guard') p.guard = true; else if (t.how === 'hold') p.attack = true; else if (t.how === 'strike' && h.face !== Math.sign(dx)) p.x = Math.abs(dx) < 12 ? -Math.sign(dx) || 1 : Math.sign(dx); else p.attack = i % 14 === 0; return p;
}
/** The place is his: everything he does until it is over, or nothing after `ticks`. */
export function walksOut(w: World, ticks = 1500): Beat[] { const out: Beat[] = []; for (let i = 0; i < ticks; i++) { w.step(cuts(w, hands(w, i) ?? REST, i)); out.push(...w.beats); w.beats = []; if (out.some(b => b.k === 'cleared' || b.k === 'end')) return out; } return out; }
/** Where reeds stand in his way he strikes, until nothing stands there any more. */
function cuts(w: World, p: Pad, i: number): Pad {
  const h = w.hero, dir = Math.sign(p.x); if (!w.stand || !dir || w.scene || h.y > 0 || p.guard) return p; const on = w.stand.clumps.some(c => !c.cut && (c.x - h.x) * dir > 0 && (c.x - h.x) * dir < 44 && Math.abs(c.z - h.z) < 17); return !on ? p : { ...REST, x: h.face === dir ? 0 : dir, attack: h.face === dir && i % 12 === 0 };
}
/** The last evening: he goes home with her, does what she wants to see, and lays his stick down. */
export function evening(w: World, i: number): Pad {
  const e = w.eve!, h = w.hero, p: Pad = { ...REST }; if (w.scene || w.yard!.through) return p;
  if (e.part === 'hand') p.x = 1; else if (e.part === 'stick') p.attack = e.t > 40 && i % 14 === 0; else if (e.part === 'cut') p.attack = i % 34 === 0; else if (e.part === 'leap') p.jump = e.t > 40 && i % 20 === 0;
  else if (e.part === 'guard') p.guard = e.aims > 0 && e.aims < 20 || h.move === 'guard' && !!e.aims; else if (e.part === 'called') p.guard = e.t > 150;
  else if (e.part === 'post') p.attack = i % 14 === 0;
  else if (e.part === 'arms') { const d = w.yard!.get('in')!.x - h.x; if (Math.abs(d) > 8) p.x = Math.sign(d); else p.z = -1; } return p;
}
/** In what he remembers (past.ts). In the golden reeds he shuts his eyes for as long as he is shown to, and then goes where the tips move. */
export function dreamer() {
  let to = { x: 2790, z: 10 };
  return (w: World, i: number): Pad => {
    const p: Pad = { ...REST }, h = w.hero, m = w.hide, q = w.cove; if (q) { const s = q.stone; p.attack = s?.whose === 'his' ? s.hit === null && s.t >= s.long - 2 : !!q.shows(w) && i % 12 === 0; return p; }
    const home = w.carry; if (home) { if (home.shows(w)?.keys[0] === 'up') p.z = -1; else if (/^(way|on)$/.test(home.part)) p.x = 1; return p; } if (!m) return p; const g = m.girl, c = m.clumps.filter(q => q.stirs > 14 && Math.abs(q.x - h.x) > 30).sort((a, b) => b.stirs - a.stirs)[0];
    if (m.part === 'asks' || m.part === 'counts') { p.guard = !!m.shows(w); return p; } if (g.move !== 'hid') to = { x: g.x, z: g.z }; else if (c) to = { x: c.x, z: c.z };
    if (m.part === 'behind') { p.x = i % 180 < 70 ? 1 : i % 180 > 110 ? -1 : 0; p.attack = i % 180 === 90; return p; } if (m.part !== 'seeks') return p;
    const dx = to.x - h.x, dz = to.z - h.z; if (Math.abs(dx) > 46) p.x = Math.sign(dx); else if (dx * h.face < 0) p.x = Math.sign(dx) * .5; if (Math.abs(dz) > 12) p.z = Math.sign(dz); if (!p.x && !p.z) p.attack = i % 20 === 0; return p;
  };
}
/** In the wheel the floor brings cross beams to him, and he leaps over them; now and then he sees one too late. */
let held = false; const steps = (w: World, d: Drum, p: Pad, skill: number) => {
  const h = w.hero; if (h.y > 0) { p.jump = held && h.vy > 0; held = p.jump; return; } if (p.jump) { held = true; return; } held = false; if (h.taken || w.mount.on || !/^(idle|run|walk|cut\d|guard|land)$/.test(h.move)) return; const v = p.x * 2.5 - d.run, side = Math.sign(v); if (Math.abs(v) < .9) return;
  const comes = [...d.boards()].some(b => (b.x - h.x) * side > 6 && (b.x - h.x) * side < DRUM.thick / 2 + 12 + Math.abs(v) * 8); if (comes && Math.sin(w.tick * 1.7 + h.id) < skill * 1.2 && !p.guard) { p.jump = held = true; p.attack = false; }
};
/** What he presses on every tick. He only looks at what a player can see. */
export function player(seed: number, opts: { stubborn?: boolean; cruel?: boolean; skill?: number } = {}) {
  const skill = opts.skill ?? .7; let meets: Actor | null = null, early = 0, i = -1, s = seed * 77 + 5, cool = 0, dodge = 0, plan = '', since = 0, thought = -1, sees = true; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const flee = runner(rnd, skill), lurk = lurker(rnd, skill), count = counter(rnd), swim = swimmer(rnd, skill), climb = climber(rnd, skill), own: Record<Name, (w: World) => Pad | null> = { pit: pit(rnd, skill), belfry: belfry(rnd, skill), causeway: causeway(rnd, skill), ebb: ebb(rnd, skill), frost: frost(rnd, skill), gate: gate(rnd, skill), rails: rails(rnd, skill), marsh: marsh(rnd, skill), hulk: hulk(rnd, skill), mole: mole(rnd, skill), ward: ward(rnd, skill), cistern: cistern(rnd, skill), tread: tread(rnd, skill), tideway: tideway(rnd, skill), works: works(rnd, skill), delve: delve(rnd, skill), roofs: roofs(rnd, skill), sluice: sluice(rnd, skill), vein: vein(rnd, skill) }, fish = fisher(rnd, skill), buys = buyer(rnd, skill), goes = gardener(rnd, skill), mirrors = keeper(rnd, skill), dreams = dreamer();
  /** Where the street has no depth he gets out of the way by rolling, past whoever strikes at him if there is no ground behind. */
  const level = (w: World): Pad => { const l = w.land!, h = w.hero, drum = w.stretch?.drum, p = plays(w.giant || drum ? w : floor(w), true); if (p.guard && p.z) { const f = w.foes().filter(q => Math.abs(q.at! - h.at!) < 4).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], [a, b] = l.reach(h.x, h.at!), away = f && f.x > h.x ? -1 : 1; p.x = (away < 0 ? h.x - a : b - h.x) > 120 ? away : -away; } p.z = 0; if (drum) steps(w, drum, p, skill); return p; };
  const plays = (w: World, all = false): Pad => {
    if (w.eve) return evening(w, ++i); if (w.past) return dreams(w, ++i); if (w.ruin && !w.gale) return flee(w); if (w.night) return lurk(w); if (w.sunk) return swim(w); if (w.rise) return climb(w); if (w.keeper) return mirrors(w); if (w.stretch && !w.scene && !all) { const q = own[w.place as Name](w); if (q) { i++; return q; } if (w.land) return level(w); } if (w.mill && !w.scene) { const q = count(w); if (q) return q; } i++; const beast = fish(w) ?? buys(w) ?? goes(w); if (beast) return beast; const by = !w.scene && hands(w, i); if (by) return by; const h = w.hero, p: Pad = { ...REST }, child = w.mender?.move === 'huddle' && w.met, f = child ? w.mender! : w.foes().filter(q => q.y < 46 && !w.now(q).gone && !(w.mother.dark && !heard(w, q))).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], over = w.mender && w.mender.y > 60 ? w.mender : null, net = w.snare.nets.some(n => n.state === 'air' && Math.abs(n.x - h.x) < 70), hook = w.gaol.hook?.state === 'out' && Math.abs(w.gaol.hook.x - h.x) < 80,
      race = w.gaol.runners.some(r => r.wait <= 0 && (h.x - r.x) * r.dir > 0 && Math.abs(r.x - h.x) < 130 && Math.abs(r.z - h.z) < 14), aside = () => { p.guard = true; p.z = h.z > 36 ? -1 : 1; },
      ring = !!(w.sevrin || w.child || w.twin || w.stoker || w.mill) && w.rings.some(r => !r.spent && Math.abs(Math.hypot(h.x - r.x, (h.z - r.z) * (w.child ? 3.3 : 2)) - r.r) < 34), iron = w.slag.blobs.find(b => b.t > b.long - 26 && !b.home && Math.abs(b.to[0] - h.x) < 26 && Math.abs(b.to[1] - h.z) < 14),
      line = w.sevrin?.move === 'pour' && w.sevrin.step === 1 || w.slag.fuses.some(q => (h.x - q.x) * q.dir > 0 && Math.abs(q.z - h.z) < 12), hot = w.slag.pools.some(q => Math.abs(q.x - h.x) < q.r + 6 && Math.abs(q.z - h.z) < q.r * .34 + 5);
    const lone = w.yoke ?? w.stoker, down = lone?.move === 'bound' && lone.vy < -1.5 && Math.abs(lone.x - h.x) < 70, wind = !!w.stoker && (w.stoker.move === 'suck' && w.stoker.step === 1 || w.stoker.move === 'blast' && w.stoker.step < 3) && (h.x - w.stoker.x) * w.stoker.face > -10;
    const sky = f ? undefined : w.foes().filter(q => q.who === 'shrike' && q.y < 90).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], fall = w.storm.falls.some(q => q.t > q.wait - 24 && q.t < q.wait && Math.abs(q.x - h.x) < q.r + 6 && Math.abs(q.z - h.z) < 15), rod = w.storm.rods.find(q => q.state !== 'fly' && q.t > 56 && Math.abs(q.x - h.x) < 48 && Math.abs(q.z - h.z) < 21), dart = w.quills.all.some(q => !q.his && q.state === 'fly' && Math.abs(q.x - h.x) < 74 && (h.x - q.x) * q.vx > 0),
      v = w.veyra, comes = v?.move === 'glide' && v.step === 0 && v.t > 13 || v?.move === 'glide' && v.step === 1 && v.t < 5;
    const gift = w.lights.filter(l => !l.gone); if (!w.scene && gift.length && !w.foes().length) { const l = gift.find(q => q.prize.k === 'more' && q.prize.of === 'heart' && h.hp < h.max * .6) ?? gift.reduce((b, q) => worth(q.prize, w.run!) > worth(b.prize, w.run!) ? q : b), dx = l.x - h.x, dz = l.z - h.z; p.x = Math.abs(dx) > 14 ? Math.sign(dx) : 0; p.z = Math.abs(dz) > 9 ? Math.sign(dz) : 0; p.attack = !p.x && !p.z && i % 9 === 0; return p; }
    if (!w.scene && w.waif.way) { p.x = w.waif.way.dir; return p; }
    if (!w.scene && w.waif.once) { if (w.waif.bare >= 0) p.attack = w.waif.bare > 90 && i % 9 === 0; else if (w.waif.sees && w.waif.once.known) p.guard = h.move === 'lays'; else p.attack = i % 26 === 0; return p; } // until he has seen what his sword does to her
    const cask = w.heel?.comes(w) && Math.abs(w.heel.comes(w)!.x - h.x) < 64; const claw = w.child, under = !!claw && w.waif.body === 'look' && w.waif.shade > .74 && Math.abs(claw.x - h.x) < 56 && Math.abs(claw.z - h.z) < 26, sweep = claw?.move === 'rake' && (h.x - claw.x) * claw.face > 0 && Math.abs(h.x - claw.x) < 150;
    if (!w.scene && w.mother.plea) { const at = w.mother.plea.t % (PLEA.calm + PLEA.warn + PLEA.blow); p.x = 1; p.guard = at > PLEA.calm + 20; return p; }
    if (!w.scene && !w.smith.grasp) {
      if (/^(caught|gripped|dragged)$/.test(h.move)) p.attack = i % 7 === 0; else if (w.gaol.plea) { const m = w.morrow!; if (opts.cruel) { p.x = Math.abs(m.x - h.x) > 60 ? Math.sign(m.x - h.x) : 0; p.attack = !p.x && i % 14 === 0; } else { const o = w.yard?.get('offer'); if (o) { p.x = Math.abs(o.x - h.x) > 24 ? Math.sign(o.x - h.x) : 0; p.z = Math.abs(o.z - h.z) > 10 ? Math.sign(o.z - h.z) : 0; p.guard = !p.x && !p.z; } } /* or he lets the blade sink and takes what is held out to him */ }
      else if (hook || race) { if (dodge-- <= 0) { dodge = 30; if (rnd() < skill) { if (race) p.jump = true; else aside(); } } }
      else if (over || net) { if (dodge-- <= 0 && (net || over!.move === 'fall' || over!.move === 'aim')) { dodge = 34; if (rnd() < .75) { p.guard = true; p.x = h.x > w.cam + 320 ? -1 : 1; } } }
      else if ((ring || iron || line) && dodge <= 0 && !plan) { dodge = 30; if (rnd() < skill) { if (ring) p.jump = true; else aside(); } }
      else if (cask && !plan && dodge <= 0) { dodge = 34; if (rnd() < skill) p.jump = true; } else if (w.heel?.calls && !w.locked && !w.foes().length) p.guard = true;
      else if (sweep && dodge <= 0 && !plan) { dodge = 40; if (rnd() < skill) p.jump = true; }
      else if ((fall || dart || comes || under) && dodge-- <= 0 && !plan) { dodge = 30; if (rnd() < skill) aside(); }
      else if (down && dodge-- <= 0 && !plan) { dodge = 40; if (rnd() < skill) aside(); }
      else if (wind && !plan) { const s = w.stoker!, side = Math.sign(s.x - h.x) || 1; if (s.move === 'blast') { p.z = h.z > 36 ? 1 : -1; if (dodge-- <= 0) { dodge = 26; if (rnd() < skill) aside(); } } else if (Math.abs(s.x - h.x) > 62) p.x = side; else { p.x = h.face !== side ? side : 0; if (s.t < 52) { if (--cool <= 0) { p.attack = true; cool = 9 + rnd() * 8; } } else if (dodge-- <= 0) { dodge = 30; if (rnd() < skill) { p.guard = true; p.x = side; } } } }
      else if (rod && !plan) { if (rnd() < .1 && (rod.x - h.x) * h.face > 0) p.attack = true; else { p.x = Math.sign(h.x - rod.x) || 1; if (h.x < w.cam + 40 || h.x > w.cam + 600) p.z = h.z > 36 ? -1 : 1; } }
      else if (plan) { since++; if (plan === 'flit') { p.jump = since === 6; if (since > 20) plan = ''; } else if (plan === 'roll') p.attack = since === 9; else p.attack = since === 15; if (since > 24) plan = ''; }
      else if (sky) { const dx = sky.x - h.x, dz = sky.z - h.z; dodge--; if (w.arm === 'quill') { p.x = h.face !== Math.sign(dx) ? Math.sign(dx) : 0; p.z = Math.abs(dz) > 9 ? Math.sign(dz) : 0; if (--cool <= 0) { p.attack = true; cool = 9 + rnd() * 8; } } else if (Math.abs(dx) < 56 && Math.abs(dz) < 13 && --cool <= 0) { plan = 'air'; since = 0; p.jump = true; p.x = Math.sign(dx); cool = 26 + rnd() * 20; } else { p.x = Math.abs(dx) > 44 ? Math.sign(dx) * .5 : 0; p.z = Math.abs(dz) > 9 ? Math.sign(dz) : 0; } }
      else if (meets) { const n = meets.hp > 0 ? coming(meets) : null; if (!n) meets = null; else if (n.wait <= early) { p.guard = true; meets = null; } } else if (!f) { dodge--; p.x = w.mill?.ram.a ? 0 : claw ? h.x < w.cam + 170 ? 1 : h.x > w.cam + 470 ? -1 : h.face : w.met || w.veyra ? 0 : 1; } else {
        const dx = f.x - h.x, dz = f.z - h.z, reach = f.who === 'giant' || f.who === 'morrow' || f.who === 'sevrin' || f.who === 'stoker' || f.who === 'ram' ? 68 : 52, near = w.arm === 'shard' ? reach - 12 : w.arm === 'anchor' ? 66 : w.arm === 'quill' ? 190 : reach, bolt = w.bolts.some(b => b.state === 'out' && Math.abs(b.z - h.z) < 12 && (h.x - b.x) * b.dir > 0 && Math.abs(h.x - b.x) < 90); dodge--;
        const waits = (q: Actor) => { const p = PATIENT[w.now(q).pic] ?? 2; return p < 0 ? w.now(q).ticks + p : p; }, late = (q: Actor) => q.t > (q.who === 'hound' ? 12 : waits(q) + (q.move === 'press' ? 7 : 0)), d = w.foes().find(q => WARNING.has(w.now(q).pic) && Math.abs(q.x - h.x) < 130 && late(q)) ?? (bolt ? f : undefined);
        // two marks over the smith's head: a third of the same is a mistake, and he usually sees it
        const n = w.sevrin && w.smith.marks === 2 && w.deed.kind === w.smith.of ? w.deed.n : -1; if (n >= 0 && n !== thought) { thought = n; sees = !opts.stubborn && rnd() < .8; }
        const other = n >= 0 && sees;
        if (d && dodge <= 0) { dodge = d === claw ? 15 : 30; if (rnd() < skill) { if (OVER.has(w.now(d).pic)) p.jump = true; else if (all && isSmall(d.who) && (d.x - h.x) * h.face > 0 && (coming(d)?.wait ?? 99) < 60 && rnd() < .5) { meets = d; early = 2 + rnd() * 9; } else aside(); } }
        else if (w.gifts.has('bell') && w.place === 'church' && w.rage >= 30 && w.rage < 90 && Math.abs(dx) < 120 && !h.y && i % 200 < 14) { p.guard = true; p.attack = i % 200 === 8; }
        else if (w.rage >= 100 && i % 20 === 0) p.rage = true;
        else if (f === claw && (/^(slap|press)$/.test(claw.move) && claw.step < 4 || claw.move === 'knock' && claw.step < 2)) p.x = Math.abs(dx) > 90 ? Math.sign(dx) : 0; // nobody strikes at a hand that is about to come down
        else if ((sunken(f) || f.move === 'ward') && w.arm !== 'anchor' && Math.abs(dx) < 76 && Math.abs(dz) < 13) { if (--cool <= 0) { plan = 'air'; since = 0; p.jump = true; cool = 22 + rnd() * 26; } }
        else if (w.gifts.has('storm') && w.rage > 40 && Math.abs(dx) > 70 && Math.abs(dx) < 240 && !h.y && rnd() < .02) { plan = 'flit'; since = 0; p.guard = true; p.x = Math.sign(dx); }
        else if (hot && f.who !== 'sevrin' && Math.abs(dx) <= near) p.z = h.z > 36 ? -1 : 1;
        else if (Math.abs(dx) > near || Math.abs(dz) > 10) { if (Math.abs(dx) > near - 6) p.x = Math.sign(dx); if (Math.abs(dz) > 6) p.z = Math.sign(dz); }
        else if (other && w.deed.kind !== 'roll') { if (--cool <= 0) { plan = 'roll'; since = 0; p.guard = true; p.x = Math.sign(dx); cool = 14; } }
        else if (other) { if (--cool <= 0) { plan = 'air'; since = 0; p.jump = true; cool = 14; } }
        else { p.x = h.face !== Math.sign(dx) ? Math.sign(dx) : 0; if (--cool <= 0) { p.attack = true; cool = (w.arm === 'shard' ? 6 : 9) + rnd() * 8; } }
      }
    }
    return p;
  };
  return w => { const p = cuts(w, plays(w), i); if (w.two.spare && !w.two.rest && w.two.hit < 10 && !w.scene && !w.quiet && rnd() < .14) p.swap = true; return p; };
}
/** The thing under the raft: he waits in the middle, where it can't reach him from either end, and is there as soon as its teeth are stuck in the wood. */
function fisher(rnd: () => number, skill: number) {
  let cool = 0, dodge = 0, was = '', misses = false;
  return (w: World): Pad | null => {
    const r = w.raft, a = r?.maw.a; if (!r || r.part !== 'maw' || w.scene || !a) return null; const h = w.hero, p: Pad = { ...REST }, m = a.move, mid = (r.port + r.shore) / 2; if (a.hp <= 0) return p; dodge--; if (m !== was) { was = m; misses = rnd() > skill; }
    const go = (x: number, near = 8) => { const d = x - h.x; if (Math.abs(d) <= near) return true; p.x = Math.sign(d); return false; }, deep = (z: number) => { if (Math.abs(z - h.z) > 8) p.z = Math.sign(z - h.z); }, hit = () => { const d = Math.sign(a.x - h.x); if (d && h.face !== d) p.x = d; else if (--cool <= 0) { p.attack = true; cool = 9 + rnd() * 8; } }, away = (x: number) => { if (dodge > 0) return; dodge = 34; p.guard = true; p.x = x; };
    if (w.rage >= 100 && /^(stuck|gasp|crash)$/.test(m) && !a.step) { p.rage = true; return p; }
    if (w.rings.some(q => !q.spent && Math.abs(Math.hypot(h.x - q.x, (h.z - q.z) * 2) - q.r) < 34)) { if (dodge <= 0) { dodge = 30; if (rnd() < skill) p.jump = true; } return p; }
    if (m === 'stuck' || m === 'gasp' || m === 'suck' && a.step === 1 && a.t < 84) { deep(a.z); if (go(a.x + a.face * 92, 7) || Math.abs(a.x - h.x) < 100) { p.x = 0; hit(); } return p; }
    if (m === 'crash') { deep(48); if (Math.abs(a.x - h.x) < 78) { hit(); } else go(a.x); return p; }
    if (m === 'lure') { if (misses) { go(mid, 30); return p; } deep(a.z); if (Math.abs(a.x - h.x) < 84) hit(); else go(a.x + a.face * 76, 6); return p; }
    if (m === 'over' && !a.step) { if (a.t > 17 && !misses) away(h.x > mid ? -1 : 1); return p; } if (m === 'heave') { if (a.step === 1 && a.t > 13 && !misses && dodge <= 0 && !h.y) { p.jump = true; dodge = 40; } return p; }
    if (m === 'suck' || m === 'burst') { if (!misses) away(a.face); return p; }
    if (misses && m === 'rise') return p; go(/^(rise|bite)$/.test(m) ? a.x + a.face * 190 : mid, 26); return p;
  };
}
/** The Collector: he stays in front of him, steps out of the line of his voices, lets the house roll past, and stands fast when something small calls. */
function buyer(rnd: () => number, skill: number) {
  let cool = 0, dodge = 0, leapt = 0, was = '', misses = false;
  return (w: World): Pad | null => {
    const s = w.market?.hoard, a = s?.a; if (!s || !a || w.market!.part !== 'hoard' || w.scene) return null; const h = w.hero, p: Pad = { ...REST }, m = a.move, dx = a.x - h.x, gap = Math.abs(dx); if (a.hp <= 0) return p; dodge--; leapt--; if (m !== was) { was = m; misses = rnd() > skill; }
    const hit = () => { if (dx && h.face !== Math.sign(dx)) p.x = Math.sign(dx); else if (--cool <= 0) { p.attack = true; cool = 9 + rnd() * 8; } }, near = () => { if (gap > 84) p.x = Math.sign(dx); if (Math.abs(a.z - h.z) > 9) p.z = Math.sign(a.z - h.z); if (!p.x && !p.z) hit(); }, away = (x: number, z = 0) => { if (dodge > 0) return; dodge = 34; p.guard = true; p.x = x; p.z = z; }, aside = a.z > 36 ? -1 : 1;
    if (m === 'lure') { p.guard = !misses && a.step > 0; return p; } if (w.rage >= 100 && /^(stuck|gasp|crash|shiver)$/.test(m)) { p.rage = true; return p; }
    if (w.rings.some(q => !q.spent && Math.abs(Math.hypot(h.x - q.x, (h.z - q.z) * 2) - q.r) < 34)) { if (leapt <= 0) { leapt = 30; if (rnd() < skill) p.jump = true; } return p; }
    const mark = s.shells.find(q => q.t > q.long - 34 && Math.abs(q.x - h.x) < 30 && Math.abs(q.z - h.z) < 15); if (mark) { if (!misses) { p.x = h.x > mark.x ? 1 : -1; p.z = h.z > 60 || h.z > mark.z && h.z > 14 ? -1 : 1; } return p; }
    if (/^(stuck|gasp|crash|shiver|hurt)$/.test(m)) { near(); return p; } if (misses) { if (/^(idle|walk|split)$/.test(m)) near(); return p; }
    if (m === 'curl' || m === 'roll' || (m === 'voice' || m === 'both') && a.step < 3) { if (Math.abs(a.z - h.z) < 34) p.z = aside; return p; }
    if (m === 'sweep') { if (!a.step && a.t > 15) away(-Math.sign(dx)); return p; } if (m === 'slam') { if (!a.step && a.t > 20) away(-Math.sign(dx)); return p; }
    if (m === 'smash') { if (gap < 190) p.x = -Math.sign(dx); return p; } if (m === 'throw' && gap > 120 && s.shells.length) return p; near(); return p;
  };
}
/** In the reeds: he steps aside when somebody is about to come out of them or down on him, and lets the one with the lantern go by. */
function gardener(rnd: () => number, skill: number) {
  let dodge = 0;
  return (w: World): Pad | null => {
    const r = w.reeds, h = w.hero; dodge--; if (!r || w.scene) return null; const p: Pad = { ...REST }, s = r.seeker, close = (q: Actor, far: number) => Math.abs(q.x - h.x) < far;
    const next = w.foes().find(q => { const l = r.waking(q); return l !== null && l < 9 && close(q, 110) || q.who === 'mower' && close(q, 130) && (q.move === 'leap' || q.move === 'shear' && !q.step && q.t > 12); });
    if (next && dodge <= 0 && !h.y) { dodge = 34; if (rnd() < skill) { if (next.move === 'shear') p.jump = true; else { p.guard = true; p.z = h.z > 36 ? -1 : 1; } return p; } }
    return !w.locked && (s.part === 'in' && h.x < s.a.x && close(s.a, 62) || /^(comes|looks|shows)$/.test(s.part) || s.part === 'goes' && s.a.x > h.x - 40) ? p : null;
  };
}
/** The hall of the hammers: he steps under one only while it is on its way up, gets out from below it in time, and jumps whatever comes along the belt. Says nothing as long as there is nothing to heed. */
function counter(rnd: () => number) {
  let nerve = 12, last = -1, deaf = false;
  return (w: World): Pad | null => {
    const m = w.mill!, h = w.hero, r = m.ram, p: Pad = { ...REST }, k = r.k(w), belt = !r.a && h.x > 3900 && h.x < 4860 ? BELT.step / m.k : 0, turn = r.a ? r.t : m.clock % m.long; if (turn < last) { nerve = 5 + rnd() * 16; deaf = rnd() < .06; } last = turn; if (/^(thrown|floor|hurt|wake)$/.test(h.move) || m.clock < 0 && !r.a) return p; if (r.state === 'broken') { p.x = Math.sign(RAM.gate - h.x); return p; }
    // how long until each of them comes down
    const all: [p: Hammer, left: number, down: boolean][] = r.a ? r.sides.map(q => [q, q.c < 0 ? -q.c : 999, q.c >= 0 && q.h < DROP.clear]) : m.hammers.map(q => [q, m.long - q.c, q.h < DROP.clear && q.c < DROP.lies + DROP.up]); if (r.a && (r.state === 'up' && r.t > 0 || r.state === 'again')) all.push([{ ...r.foot }, r.state === 'up' ? 2 * k - r.t : RAM.again - r.t, false]);
    for (const b of w.slag.blobs) all.push([{ x: b.to[0], z: b.to[1], half: 24, deep: 10, big: false, on: 0, c: 0, h: 0 }, b.long - b.t, false]);
    const over = all.filter(([q]) => Math.abs(q.x - h.x) < q.half + 10 && Math.abs(q.z - h.z) < q.deep + 8).sort((a, b) => a[1] - b[1])[0];
    if (over && !h.y && !deaf) {
      const [q, left] = over, ways: [t: number, x: number, z: number][] = [[(q.x + q.half + 11 - h.x) / (2.55 - belt), 1, 0], [(h.x - q.x + q.half + 11) / (2.55 + belt), -1, 0]]; if (!q.big) { if (q.z - q.deep - 9 > 2) ways.push([(h.z - q.z + q.deep + 9) / 1.1, 0, -1]); if (q.z + q.deep + 9 < 74) ways.push([(q.z + q.deep + 9 - h.z) / 1.1, 0, 1]); }
      const free = ways.filter(([, x]) => !x || !all.some(([o, l]) => o !== q && Math.abs(o.x - (q.x + x * (q.half + 14))) < o.half + 8 && Math.abs(o.z - h.z) < o.deep + 8 && l < 40) && h.x + x * 60 > w.cam + 14 && h.x + x * 60 < w.cam + 626), best = (free.length ? free : ways).sort((a, b) => a[0] - b[0])[0]; if (left < best[0] + nerve) { p.x = best[1]; p.z = best[2]; return p; }
    }
    const burns = r.a && !h.y ? w.slag.pools.find(q => Math.abs(q.x - h.x) < q.r + 5 && Math.abs(q.z - h.z) < q.r * .34 + 5) : null; if (burns) { p.z = h.z > burns.z && h.z < 66 || h.z < 10 ? 1 : -1; return p; }
    if (belt) for (const o of m.moulds) { const d = o.x - h.x; if (d > -20 && d < 74 && Math.abs(o.z - h.z) < BELT.deep + 3 && !h.y) { p.x = 1; if (d < 58 && d > 0) p.jump = true; return p; } }
    if (r.a && r.state !== 'lies' && !h.y) { const mid = w.cam + 320 - h.x; if (Math.abs(mid) > 100 && r.t < k * 1.2) { p.x = Math.sign(mid); return p; } } if (r.a || w.locked) return null; const pool = w.slag.pools.find(q => q.x > h.x && q.x - h.x < q.r + 44 && Math.abs(q.z - h.z) < q.r * .34 + 7), next = all.filter(([q]) => q.x > h.x && q.x - q.half - h.x < 24 && q.x - q.half - h.x > -4 && Math.abs(q.z - h.z) < q.deep + 6).sort((a, b) => a[0].x - b[0].x)[0];
    if (next) { const [q, left, down] = next, need = (q.x + q.half + 12 - h.x) / (2.55 - belt); if (down || left < need + nerve * .6) { p.x = belt ? (q.x - q.half - h.x < 14 ? -1 : 1) : q.x - q.half - h.x < 8 ? -1 : 0; return p; } }
    if (pool) { p.x = pool.x - pool.r - h.x > 10 ? 1 : 0; p.z = h.z > pool.z ? 1 : -1; if (h.z > 66) p.z = -1; return p; } return null;
  };
}
/** The night: he waits behind something until the light has gone by, follows it, and when he has her in his arms he runs. */
function lurker(rnd: () => number, skill: number) {
  let hear = 0, press = 0, wait = 0; const lazy = skill < .5;
  return (w: World): Pad => {
    const n = w.night!, h = w.hero, p: Pad = { ...REST }; if (w.scene || w.over) return p; press++;
    if (h.move === 'seized') { p.attack = press % (lazy ? 17 : 11) < 4; return p; }
    if (n.cries >= 0) { if (++hear > 24 + rnd() * (lazy ? 90 : 34)) { p.attack = true; } else p.guard = true; return p; } hear = 0;
    if (n.arms) {
      p.x = 1; if (h.y > 0) return p; const b = n.beams.map(q => across(q, h.z) - h.x).filter(d => d > -4).sort((a, c) => a - c)[0]; if (b !== undefined && b < 30 + rnd() * 6 && b > 9 && rnd() < .3 + skill * .5) { p.jump = true; return p; }
      const near = [...n.fires.map(f => [f.x, f.z, 14]), ...n.guards.filter(g => g.state === 'claw').map(g => [g.a.x, g.a.z, 16])].filter(q => q[0] > h.x - 24 && q[0] - h.x < (lazy ? 90 : 170)), bad = (z: number) => near.reduce((s, q) => s + (Math.abs(q[1] - z) < q[2] ? 200 - (q[0] - h.x) : 0), 0) + Math.abs(z - h.z) * .6;
      const best = [4, 12, 20, 28, 37, 46, 54, 62, 70].sort((a, c) => bad(a) - bad(c))[0]; p.z = Math.abs(best - h.z) > 3 ? Math.sign(best - h.z) : 0; return p;
    }
    if (h.y > 0) { p.x = 1; return p; } const log = n.beams.find(q => q.t >= 0 && across(q, h.z) > h.x - 4 && across(q, h.z) - h.x < 62); if (log && (log.t < log.wait || across(log, h.z) - h.x < 34) && !n.guards.some(g => /^(spot|hunt)$/.test(g.state))) { if (log.t >= log.wait && across(log, h.z) - h.x > 8) { p.x = 1; p.jump = press % 3 === 0; } return p; }
    const up = n.guards.filter(g => g.state !== 'down'), after = up.find(g => /^(spot|hunt)$/.test(g.state)), spots = COVERS.filter(c => c.x > h.x - 260 && c.x < h.x + 260).sort((a, c) => Math.abs(a.x - h.x) - Math.abs(c.x - h.x)), to = (x: number, fast = false) => { p.x = Math.abs(x - h.x) > 6 ? Math.sign(x - h.x) : 0; if (fast && p.x) p.guard = true; const z = 39; p.z = Math.abs(h.z - z) > 5 ? Math.sign(z - h.z) * .7 : 0; };
    const near = up.filter(g => Math.abs(g.a.x - h.x) < 40 && Math.abs(g.a.z - h.z) < 18)[0]; if (after) { if (near && Math.abs(near.a.x - h.x) < 38) { p.x = Math.sign(near.a.x - h.x) * .3; p.attack = press % 9 < 3; return p; } const s = spots[0]; if (s && Math.abs(after.a.x - h.x) > 170) { if (Math.abs(s.x - h.x) < 10) { p.guard = true; return p; } to(s.x, true); return p; } return p; }
    const danger = (x: number, more = 34) => up.some(g => { const d = (x - g.a.x) * g.a.face; return d > -LIGHT.back - 26 && d < LIGHT.long + more; }), here = spots.find(c => Math.abs(c.x - h.x) < 14), next = COVERS.find(c => c.x > h.x + 20);
    if (n.march >= 0 && !n.past) { const c = COVERS[COVERS.length - 1]; if (Math.abs(c.x - h.x) < 10) p.guard = true; else to(c.x, Math.abs(c.x - h.x) > 60); return p; }
    if (here) { const goal = next ? next.x : h.x + 200; if (danger(h.x) || danger(h.x + 40) || up.some(g => g.a.face < 0 && g.a.x > h.x && g.a.x < goal + LIGHT.long + 60) || up.some(g => g.a.face > 0 && g.a.x > h.x - 40 && g.a.x < h.x + 74)) { wait = 0; if (rnd() < .1 + skill || h.move === 'hide') { p.guard = true; if (Math.abs(here.x - h.x) > 9) { p.guard = false; to(here.x); } return p; } } if (++wait < 10) { p.guard = h.move === 'hide'; return p; } }
    if (danger(h.x, 60) && !here) { const s = spots[0]; if (s) { to(s.x, true); if (!p.x) p.guard = true; return p; } }
    if (!here && up.some(g => g.a.face > 0 && g.a.x > h.x && g.a.x < h.x + 58)) return p; to(h.x + 100); return p;
  };
}
/** The bridge falls behind him: he runs, takes the lane that stays whole the longest, and leaps where none does. Now and then he leaps too early or too late. */
function runner(rnd: () => number, skill: number) {
  let hole = -1, at = 0, tow = -1, sees = true, beat = 0;
  return (w: World): Pad => {
    const r = w.ruin!, h = w.hero, p: Pad = { ...REST }; if (w.scene || r.down || r.done || h.move === 'floor') return p; if (r.hang) { if (r.hang.held < 0) p.x = 1; else p.attack = ++beat % 9 === 0; return p; } p.x = 1; const chasm = r.holes.find(q => q.x1 - q.x0 > 70 && q.z1 - q.z0 > 70 && h.x > q.x0 - 30 && h.x < q.x1); if (h.y > 0) { p.jump = !!chasm && h.vy < 1.4 && ++beat % 5 === 0; return p; }
    const free = (z: number) => { for (let d = 10; d < 180; d += 8) { const x = h.x + d; if (r.holes.some(q => x > q.x0 - 4 && x < q.x1 + 4 && z > q.z0 - 4 && z < q.z1 + 4) || w.storm.falls.some(f => f.t < f.wait && Math.abs(f.x - x) < f.r && Math.abs(f.z - z) < f.r * .4 + 3)) return d; } return 180; };
    const pulled = (z: number) => r.tows.some(c => c.t > 8 && Math.abs(c.z - z) < 13 && c.x - h.x < 240 && c.x + 172 > h.x) ? 70 : 0, best = [8, 22, 37, 52, 66].map(z => ({ z, far: free(z) - pulled(z) - Math.abs(z - h.z) * .7 })).sort((a, b) => b.far - a.far)[0], here = free(h.z);
    if (best.far > here - pulled(h.z) + 6 && Math.abs(best.z - h.z) > 3) p.z = Math.sign(best.z - h.z);
    const next = r.holes.filter(q => q.x1 > h.x + 8 && h.z > q.z0 - 2 && h.z < q.z1 + 2).sort((a, b) => a.x0 - b.x0)[0]; if (next && next.id !== hole) { hole = next.id; at = rnd() < skill * .3 + .68 ? 4 + rnd() * 18 : rnd() < .5 ? -14 : 44; }
    if (next && next.x0 + 8 - h.x < at + 10 && (next.z1 - next.z0 > 70 || Math.abs(best.z - h.z) > 12 || best.far < 60)) p.jump = true;
    const c = r.tows.find(q => q.t > 30 && !q.struck && Math.abs(q.z - h.z) < 12 && q.x - h.x < 46 && q.x + 172 > h.x); if (c && !p.jump) { if (Math.round(c.z * 7 + r.falls) !== tow) { tow = Math.round(c.z * 7 + r.falls); sees = rnd() < skill; } if (sees) p.guard = true; }
    return p;
  };
}
/** He takes what sounds useful to somebody who throws few blows back and rolls when he has to, and deepens what he has. */
const LIKES: Record<string, number> = { life: 3, bolt: 2.4, fire: 2.2, iron: 1.8, ring: 1.6, rage: 1.4, fall: 1.2, last: 1.2, hurt: 1, roll: .7, parry: .5, breath: 5, hide: 3, edge: 2.6, wing: 1, heart: 4 };
const worth = (p: Prize, r: Run) => p.k === 'scar' ? LIKES[p.what] * LIKES[p.when] + (r.scars.some(s => s.when === p.when && s.what === p.what) ? .8 : 0) : p.k === 'more' ? LIKES[p.of] - r.more[p.of] * .3 : p.k === 'gift' ? 3.6 : 1;
/** In the dark he only knows where she is while she hums, while something lights her, or when she is right beside him. */
const heard = (w: World, q: Actor) => q.who !== 'veyra' || w.mother.hum > 0 || w.mother.seen > 0 || w.storm.lit > 6 || Math.abs(q.x - w.hero.x) < 70;
export function fight(place: Place, seed: number, opts: Fight = {}): Result {
  const w = new World(place, { seed, ...opts }), play = player(seed, opts), h = w.hero, by: Record<string, number> = {}; let lost = 0, from = 'ground'; const hurt = w.hurt.bind(w); w.hurt = (b, hit, a, ...rest) => { if (b === h) from = `${a.who}-${a.move}`; return hurt(b, hit, a, ...rest); };
  const long = place === 'deep' && !opts.half ? 400 : 240; for (let i = 0; i < 60 * long; i++) { // both halves of the last fight are one
    const was = h.hp; w.step(play(w)); if (h.hp < was) { lost += was - h.hp; by[from] = (by[from] ?? 0) + was - h.hp; } from = 'ground';
    const last = w.beats.find(b => b.k === 'lost' || b.k === 'cleared' || b.k === 'end' || b.k === 'seen' && b.pic === 'parts'); w.beats = []; if (last) return { how: last.k === 'seen' ? 'end' : last.k, sec: i / 60, hp: h.hp, lost, by }; // what has taken him is no fight any more
  }
  return { how: 'stuck', sec: long, hp: 0, lost, by };
}

/** A whole run, from his cell to himself, or as far as he comes. */
export function goThrough(seed: number, opts: { hard?: Hard; marks?: number; arm?: Arm; skill?: number; till?: number } = {}): { won: boolean; run: Run; sec: number; lost: number[]; by: Record<string, number>; how: string } {
  const run = setOut(seed * 7919, opts.marks ?? 0, opts.arm ?? 'sword'), by: Record<string, number> = {}, lost: number[] = []; let sec = 0;
  for (;;) {
    if (!run.way) { const all = ways(run); run.way = all[seed % all.length]; }
    const land = LANDS[run.way.land], w = new World(run.lair ? land.lair : land.street, { seed: seed + run.layer * 10 + (run.lair ? 5 : 0), run, hard: opts.hard }), play = player(seed + run.layer, opts), h = w.hero; let from = 'ground', gone = 0, how = 'stuck'; const hurt = w.hurt.bind(w); w.hurt = (b, hit, a, ...rest) => { if (b === h) from = `${a.who}-${a.move}`; return hurt(b, hit, a, ...rest); };
    for (let i = 0; i < 60 * 300; i++) { const was = h.hp; w.step(play(w)); if (h.hp < was) { gone += was - h.hp; by[from] = (by[from] ?? 0) + was - h.hp; } from = 'ground'; const last = w.beats.find(b => b.k === 'lost' || b.k === 'cleared' || b.k === 'end'); w.beats = []; sec += 1 / 60; if (last) { how = last.k; break; } }
    lost.push(Math.round(gone)); if (how === 'stuck') how = `stuck ${w.place} ${w.wave} ${w.locked} ${w.scene?.len} ${w.actors.filter(a => a !== h).map(a => `${a.who}:${a.move}:${Math.round(a.hp)}:${Math.round(a.x)},${Math.round(a.z)},${Math.round(a.y)}`).join(' ')} hero ${h.move} ${Math.round(h.x)},${Math.round(h.z)} lights ${w.lights.length}`; if (how === 'lost' || how.startsWith('stuck')) return { won: false, run, sec, lost, by, how }; if (onward(run, h.hp, w.rage) || run.layer >= (opts.till ?? LAYERS)) return { won: true, run, sec, lost, by, how };
  }
}
/** Under water: he goes from breath to breath, waits behind a pillar while the sea pushes, and when that thing comes he puts a gate between himself and it, or gets out of its way. */
export function swimmer(rnd: () => number, skill = .7) {
  let i = 0, press = 0, slow = 0, side = 1, was = '', hungry = false, high = 1, idle = 0;
  return (w: World): Pad => {
    const p: Pad = { ...REST }, s = w.sunk!, h = w.hero, e = s.eel; i++; if (press > 0) press--; if (w.scene) return p;
    const to = (x: number, y: number) => { const dx = x - h.x, dy = y - h.y; p.x = Math.abs(dx) < 5 ? 0 : Math.max(-1, Math.min(1, dx / 14)); p.z = Math.abs(dy) < 5 ? 0 : -Math.max(-1, Math.min(1, dy / 14)); }, tap = (k: 'attack' | 'guard', every = 12) => { if (!press) { p[k] = true; press = every; } };
    if (h.move === 'held') { tap('attack', 9); return p; } if (e.state !== was) { was = e.state; slow = Math.round((1 - skill) * 40 * rnd()); side = h.y > e.y ? 1 : -1; high = rnd() < .5 ? 1 : -1; } if (slow > 0) slow--; if (idle > 0) { idle--; return p; } if (rnd() < (1 - skill) * .012) idle = 14 + rnd() * 34;
    const coming = e.state === 'aims' && !e.far, rush = e.state === 'rushes' && !e.far, ahead = (h.x - e.x) * e.dir;
    if (rush && ahead > -120 && !slow) { // out of its lane, up or down, where there is more room
      const g = BARS.at.find((x, n) => w.up && s.eel.shut[n] > .6 && (x - h.x) * e.dir < -70 && (x - e.x) * e.dir > 0); if (!g || e.y < BARS.clear) { const up = Math.abs(h.y - e.y) < 8 ? h.y < 116 : h.y > e.y, room = up ? DEPTH.top - e.y > 40 : e.y - DEPTH.low > 40; p.z = (up === room) ? -1 : 1; if (Math.abs(h.y - e.y) < 42 && ahead < 210 && ahead > -40) { p.x = 0; if (rnd() < skill) tap('guard', 26); } return p; }
    }
    if (s.air < 44) hungry = true; if (s.air > 92) hungry = false;
    if (w.up) {
      const g = BARS.at.find((_, n) => e.shut[n] > .6); if (s.air < 30 && !/^(sucks|peers)$/.test(e.state) && !(rush && ahead > -60)) { const at = [...POCKETS.filter(x => x > SUNK.lair[0] && x < SUNK.lair[1]).map(x => [x, 268]), ...s.breaths.filter(q => !q.spent).map(q => [q.x, q.y])].sort((a, c) => Math.hypot(a[0] - h.x, a[1] - h.y) - Math.hypot(c[0] - h.x, c[1] - h.y))[0], wall = BARS.at.find((x, n) => e.shut[n] > .6 && (x - h.x) * (x - at[0]) < 0); if (wall && h.y > BARS.clear - 8 && Math.abs(wall - h.x) < 40) to(at[0], 40); else if (wall) to(at[0], 44); else to(at[0], at[1]); return p; }
      if (e.state === 'hangs' && !slow) { const at = e.x + e.dir * 26, f = h.x < at ? 1 : -1; const y = e.y + (h.y > e.y ? 33 : -33) * (e.y > 190 ? -Math.sign(h.y - e.y) || 1 : e.y < 50 ? Math.sign(h.y - e.y) || 1 : 1); to(at - f * 26, y); if (Math.abs(h.x + f * 24 - at) < 40 && Math.abs(h.y - e.y) < 41) { p.x = f; tap('attack', 14); } return p; }
      if (e.state === 'sucks' || e.state === 'peers') { p.x = h.x < SUNK.drain ? -1 : 1; if (e.state === 'sucks' && Math.abs(h.x - SUNK.drain) < 170) tap('guard', 38); return p; }
      if ((e.state === 'snaps' || e.state === 'gasps') && !slow && s.air > 14) { const f = h.x < e.x ? 1 : -1; to(e.x - f * 34, e.y + 12); if (Math.abs(h.x - e.x) < 62 && Math.abs(h.y - e.y) < 40) { p.x = f; tap('attack', 14); } return p; }
      if ((coming || rush) && g && !slow) { const x = g + e.dir * 104; if ((h.x - g) * e.dir < 14) to(x, 40); else to(x, 116 + high * 24); return p; }
    }
    const b = s.breaths.filter(q => !q.spent && Math.abs(q.x - h.x) < 300).sort((a, c) => Math.abs(a.x - h.x) - Math.abs(c.x - h.x))[0], pocket = POCKETS.filter(x => !s.weighs || x < SUNK.gate).sort((a, c) => Math.abs(a - h.x) - Math.abs(c - h.x))[0], soul = s.souls.filter(q => q.state !== 'free' && q.x > h.x - 70 && q.x < h.x + 270).sort((a, c) => a.x - c.x)[0];
    if (s.breathes && s.air < 96 && !(coming && s.air > 60)) { to(pocket, 268); return p; } if (b && s.air < 90) { to(b.x, b.y - 4); return p; } if (hungry && Math.abs(pocket - h.x) < 420) { to(pocket, 268); return p; }
    if (!w.up && s.swell > .3 && !slow) { const post = STUMPS.filter(x => x > h.x - 6 && x < h.x + (s.flow > .3 ? 60 : 190) || x - h.x < 0 && x > h.x - 90).sort((a, c) => Math.abs(a - 26 - h.x) - Math.abs(c - 26 - h.x))[0]; if (post) { to(post - 26, 56); return p; } }
    if (soul && s.air < (w.up ? 60 : 88)) { const f = h.x < soul.x ? 1 : -1; to(soul.x - f * 34, soul.high + 26); if (Math.abs(soul.x - h.x) < 48 && Math.abs(h.y - soul.high - 20) < 42) { p.x = f; tap('attack', 20); } return p; }
    if (s.weighs && h.x > SUNK.weight - 260) { to(SUNK.weight - 24, 170); if (Math.abs(SUNK.weight - h.x) < 46 && h.y > 110) { p.x = 1; tap('attack', 20); } return p; }
    if (s.boat < 0 && Math.abs(h.x - SUNK.boat) < 200) { to(SUNK.boat, 268); return p; } if (w.up) { to(g0(e.shut) + (h.x > SUNK.drain ? 90 : -90), 120); return p; }
    const near = s.souls.find(q => q.wakes && q.state !== 'free' && q.state !== 'dazed' && Math.abs(q.x - h.x) < 90); to(h.x + 200, near ? near.high + 96 : 120); return p;
  };
}
const g0 = (shut: number[]) => BARS.at[shut[1] > .5 ? 1 : 0];
/** On the way up: from light to light, out of the way of what comes from below, and never too near the walls. */
export function climber(rnd: () => number, skill = .7) {
  let press = 0, slow = 0, was = '', side = 1, idle = 0, bold = false;
  return (w: World): Pad => {
    const p: Pad = { ...REST }, r = w.rise!, h = w.hero, c = r.claw, e = r.high(h); if (press > 0) press--; if (w.scene) return p;
    const to = (x: number, y: number) => { const dx = x - h.x, dy = y - e; p.x = Math.abs(dx) < 5 ? 0 : Math.max(-1, Math.min(1, dx / 14)); p.z = Math.abs(dy) < 5 ? 0 : -Math.max(-1, Math.min(1, dy / 14)); }, tap = (k: 'attack' | 'guard', every = 12) => { if (!press) { p[k] = true; press = every; } };
    if (h.move === 'held') { if (r.shut < 0 || r.pushing) tap('attack', 9); return p; } if (c.s !== was) { was = c.s; slow = Math.round((1 - skill) * 40 * rnd()); if (c.s === 'gathers') { side = h.x < 320 === rnd() < .8 ? 1 : -1; bold = rnd() < .3; } } if (slow > 0) slow--; if (idle > 0) { idle--; return p; } if (rnd() < (1 - skill) * .012) idle = 14 + rnd() * 34;
    if (r.shut >= 0) return p;
    if ((c.s === 'gathers' && c.t > CLAW.gathers[w.hard] * .66 || c.s === 'shoots' || c.s === 'open') && !c.way && Math.abs(c.x - h.x) < CLAW.near + 24 && !slow) { if (bold && c.s !== 'gathers') { if (Math.abs(c.high - e) < 90) tap('attack', 14); return p; } p.x = Math.abs(h.x - c.x) > 16 ? Math.sign(h.x - c.x) : side; if (c.s === 'shoots' || rnd() < .1) tap('guard', 26); return p; }
    if (c.way && (c.s === 'gathers' && c.t > CLAW.gathers[w.hard] * .56 || c.s === 'shoots' || c.s === 'open') && Math.abs(c.high - e) < CLAW.side.near + 26 && !slow) { if (bold && c.s !== 'gathers') { if (Math.abs(c.x - h.x) < 92) tap('attack', 14); return p; } p.z = e > c.high - 12 ? -1 : 1; if (c.s === 'shoots' || c.t > CLAW.gathers[w.hard] * .8) tap('guard', 26); return p; }
    const drop = r.drops.find(d => !d.spent && Math.abs(d.x - h.x) < 24 && d.high > e && (d.t <= SLAG.glows || d.high - e < 190)); if (drop && !slow) { if (drop.t > SLAG.glows && drop.high - e < 54 && rnd() < skill) tap('attack', 14); p.x = h.x < drop.x === h.x > 60 ? -1 : 1; p.z = -.4; return p; }
    const arm = r.arms.find(q => q.s === 'waits' && q.out > .5 && Math.abs(q.high - e) < 44 && (q.side < 0 ? h.x : 640 - h.x) < REACH.holds + 40); if (arm && rnd() < skill * .3) { p.x = arm.side; tap('attack', 14); return p; }
    const l = r.lights.filter(q => q.s === 'hangs' && q.high > e - 70 && q.high < e + 280).sort((a, b) => a.high - b.high)[0]; if (l) { const f = h.x < l.x ? 1 : -1; to(l.x - f * 32, l.high - 34); if (Math.abs(l.x - h.x) < 50 && e > l.high - 120 && e < l.high + 38) { p.x = f; tap('attack', 16); } return p; }
    to(Math.max(150, Math.min(490, RISE.hole.x)), e + 90); return p;
  };
}
