// Somebody who plays the story mode fairly: walks up, cuts, answers a wind-up most of the time, and gets it wrong now and then.
// The tests ask whether he gets through; tools/papa-odds.ts asks how often.
import { REST, World, type Actor, type Arm, type Pad, type Place } from '../src/papa/world';

export interface Fight { flood?: boolean; out?: boolean; gifts?: string[]; arm?: Arm; stubborn?: boolean }
export interface Result { how: string; sec: number; hp: number; lost: number; by: Record<string, number> }
/** The pictures of a blow that is on its way, and those of them he jumps over instead of rolling away. */
const WARNING = new Set(['b14', 'b15', 'b37', 'fish7', 'hha7', 'ba7', 'ba10', 'wb3', 'na6', 'na10', 'ja7', 'ob1', 'ob7', 'la11', 'ua6', 'ua8', 'sa7', 'sb0']), OVER = new Set(['b37', 'ob1']);
/** Slow blows: he waits this many ticks before he moves out of the way. */
const PATIENT: Record<string, number> = { fish7: 2, ua6: 15, ua8: 18, sa7: 10, sb0: 12, la11: 8 };

/** What he presses on every tick. He only looks at what a player can see. */
export function player(seed: number, opts: { stubborn?: boolean; cruel?: boolean; skill?: number } = {}) {
  const skill = opts.skill ?? .7; let i = -1, s = seed * 77 + 5, cool = 0, dodge = 0, plan = '', since = 0, thought = -1, sees = true; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  return (w: World): Pad => {
    i++; const h = w.hero, p: Pad = { ...REST }, child = w.mender?.move === 'huddle' && w.met, f = child ? w.mender! : w.foes().filter(q => q.y < 60).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], over = w.mender && w.mender.y > 60 ? w.mender : null, net = w.snare.nets.some(n => n.state === 'air' && Math.abs(n.x - h.x) < 70), hook = w.gaol.hook?.state === 'out' && Math.abs(w.gaol.hook.x - h.x) < 80,
      race = w.gaol.runners.some(r => r.wait <= 0 && (h.x - r.x) * r.dir > 0 && Math.abs(r.x - h.x) < 130 && Math.abs(r.z - h.z) < 14), aside = () => { p.guard = true; p.z = h.z > 36 ? -1 : 1; },
      ring = !!w.sevrin && w.rings.some(r => !r.spent && Math.abs(Math.hypot(h.x - r.x, (h.z - r.z) * 2) - r.r) < 34), iron = w.slag.blobs.find(b => b.t > b.long - 26 && !b.home && Math.abs(b.to[0] - h.x) < 26 && Math.abs(b.to[1] - h.z) < 14),
      line = w.sevrin?.move === 'pour' && w.sevrin.step === 1 || w.slag.fuses.some(q => (h.x - q.x) * q.dir > 0 && Math.abs(q.z - h.z) < 12), hot = w.slag.pools.some(q => Math.abs(q.x - h.x) < q.r + 6 && Math.abs(q.z - h.z) < q.r * .34 + 5);
    if (!w.scene && !w.smith.grasp) {
      if (/^(caught|gripped|dragged)$/.test(h.move)) p.attack = i % 7 === 0; else if (w.gaol.plea) { const m = w.morrow!; if (opts.cruel) { p.x = Math.abs(m.x - h.x) > 60 ? Math.sign(m.x - h.x) : 0; p.attack = !p.x && i % 14 === 0; } /* or he lets the blade sink */ }
      else if (hook || race) { if (dodge-- <= 0) { dodge = 30; if (rnd() < skill) { if (race) p.jump = true; else aside(); } } }
      else if (over || net) { if (dodge-- <= 0 && (net || over!.move === 'fall' || over!.move === 'aim')) { dodge = 34; if (rnd() < .75) { p.guard = true; p.x = h.x > w.cam + 320 ? -1 : 1; } } }
      else if ((ring || iron || line) && dodge <= 0 && !plan) { dodge = 30; if (rnd() < skill) { if (ring) p.jump = true; else aside(); } }
      else if (plan) { since++; if (plan === 'roll') p.attack = since === 9; else p.attack = since === 15; if (since > 24) plan = ''; }
      else if (!f) p.x = w.met ? 0 : 1; else {
        const dx = f.x - h.x, dz = f.z - h.z, reach = f.who === 'giant' || f.who === 'morrow' || f.who === 'sevrin' ? 68 : 52, near = w.arm === 'shard' ? reach - 12 : reach, bolt = w.bolts.some(b => b.state === 'out' && Math.abs(b.z - h.z) < 12 && (h.x - b.x) * b.dir > 0 && Math.abs(h.x - b.x) < 90); dodge--;
        const late = (q: Actor) => q.t > (q.who === 'hound' ? 12 : PATIENT[w.now(q).pic] ?? 2), d = w.foes().find(q => WARNING.has(w.now(q).pic) && Math.abs(q.x - h.x) < 130 && late(q)) ?? (bolt ? f : undefined);
        // two marks over the smith's head: a third of the same is a mistake, and he usually sees it
        const n = w.sevrin && w.smith.marks === 2 && w.deed.kind === w.smith.of ? w.deed.n : -1; if (n >= 0 && n !== thought) { thought = n; sees = !opts.stubborn && rnd() < .8; }
        const other = n >= 0 && sees;
        if (d && dodge <= 0) { dodge = 30; if (rnd() < skill) { if (OVER.has(w.now(d).pic)) p.jump = true; else aside(); } }
        else if (w.gifts.has('bell') && w.place === 'church' && w.rage >= 30 && w.rage < 90 && Math.abs(dx) < 120 && !h.y && i % 200 < 14) { p.guard = true; p.attack = i % 200 === 8; }
        else if (w.rage >= 100 && i % 20 === 0) p.rage = true;
        else if (hot && f.who !== 'sevrin' && Math.abs(dx) <= near) p.z = h.z > 36 ? -1 : 1;
        else if (Math.abs(dx) > near || Math.abs(dz) > 10) { if (Math.abs(dx) > near - 6) p.x = Math.sign(dx); if (Math.abs(dz) > 6) p.z = Math.sign(dz); }
        else if (other && w.deed.kind !== 'roll') { if (--cool <= 0) { plan = 'roll'; since = 0; p.guard = true; p.x = Math.sign(dx); cool = 14; } }
        else if (other) { if (--cool <= 0) { plan = 'air'; since = 0; p.jump = true; cool = 14; } }
        else { p.x = h.face !== Math.sign(dx) ? Math.sign(dx) : 0; if (--cool <= 0) { p.attack = true; cool = (w.arm === 'shard' ? 6 : 9) + rnd() * 8; } }
      }
    }
    return p;
  };
}
export function fight(place: Place, seed: number, opts: Fight = {}): Result {
  const w = new World(place, { seed, ...opts }), play = player(seed, opts), h = w.hero, by: Record<string, number> = {}; let lost = 0, from = 'ground'; const hurt = w.hurt.bind(w); w.hurt = (b, hit, a, ...rest) => { if (b === h) from = `${a.who}-${a.move}`; return hurt(b, hit, a, ...rest); };
  for (let i = 0; i < 60 * 240; i++) {
    const was = h.hp; w.step(play(w)); if (h.hp < was) { lost += was - h.hp; by[from] = (by[from] ?? 0) + was - h.hp; } from = 'ground';
    const last = w.beats.find(b => b.k === 'lost' || b.k === 'cleared' || b.k === 'end'); w.beats = []; if (last) return { how: last.k, sec: i / 60, hp: h.hp, lost, by };
  }
  return { how: 'stuck', sec: 240, hp: 0, lost, by };
}
