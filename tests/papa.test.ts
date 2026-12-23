import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { MOMENT_CUES, MOVES, type Small } from '../src/papa/moves';
import { LINES, Pact } from '../src/papa/pact';
import { FRESH, mend, reached, win } from '../src/papa/save';
import { ROUND, Sound } from '../src/papa/sound';
import { PICTURES, TALES } from '../src/papa/tale';
import { TIMES, ULTIS } from '../src/papa/ulti';
import { REST, World, type Actor, type Beat, type Pad, type Place } from '../src/papa/world';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const all = Object.entries(MOVES).flatMap(([who, moves]) => Object.entries(moves).map(([name, move]) => ({ who, name, move })));
function gather(w: World, ticks: number, pad: (i: number) => Pad = () => REST) { const out: Beat[] = []; for (let i = 0; i < ticks; i++) { w.step(pad(i)); out.push(...w.beats); w.beats = []; } return out; }

test('every move of every character has its own sound', () => {
  for (const { who, name, move } of all) assert.ok(move.hum || move.steps.some(s => s.cue?.length), `${who} ${name} is silent`);
});
test('every sound a move asks for exists, in every take', () => {
  const cues = new Set([...MOMENT_CUES, ...all.flatMap(({ move }) => move.steps.flatMap(s => s.cue ?? []))]);
  for (const c of cues) { assert.ok(list.takes[c] > 0, `no takes of ${c}`); for (let i = 1; i <= list.takes[c]; i++) assert.ok(existsSync(`public/papa/sound/${c}_${i}.mp3`), `${c}_${i}`); }
  for (const { move } of all) if (move.hum) assert.ok(list.loops[move.hum] > 0 && existsSync(`public/papa/sound/loop_${move.hum}.mp3`));
});
test('every spoken line and picture exists', () => {
  const code = ['world', 'main', 'scenes', 'gaoler', 'snare', 'smith'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join('');
  for (const m of code.matchAll(/voice\('(\w+)'/g)) assert.ok(existsSync(`public/papa/sound/voice_${m[1]}.mp3`), m[1]);
  for (const { who, name, move } of all) for (const s of move.steps) assert.ok(frames[who][s.pic], `${who} ${name} ${s.pic}`);
});
test('every story picture and everything heard over it exists, in order and in time', () => {
  for (const p of PICTURES) assert.ok(existsSync(`public/papa/art/${p}.webp`), p);
  for (const [name, t] of Object.entries(TALES)) {
    t.notes.forEach((n, i) => {
      assert.ok(n.at < t.len && (!i || n.at >= t.notes[i - 1].at), `${name} ${n.at}`);
      if (n.cue) assert.ok(list.takes[n.cue] !== undefined, n.cue); if (n.loop) assert.ok(list.loops[n.loop] > 0, n.loop); if (n.voice) assert.ok(existsSync(`public/papa/sound/voice_${n.voice}.mp3`), n.voice);
    });
    t.shots.forEach((s, i) => assert.ok(i ? s.at > t.shots[i - 1].at : s.at === 0, `${name} ${s.pic}`));
  }
});
test('nothing leaves the speakers above full scale, however loud it gets', () => {
  const c = ROUND.curve(); for (let i = 1; i < c.length; i++) assert.ok(c[i] >= c[i - 1]); assert.ok(c[c.length - 1] <= .95 && c[0] >= -.95);
  assert.ok(Math.abs(ROUND.bend(.5) - .5) < 1e-9, 'normal loudness stays untouched');
});
test('the story never writes a word on the screen', () => {
  for (const f of readdirSync('src/papa')) assert.doesNotMatch(readFileSync('src/papa/' + f, 'utf8'), /fillText|strokeText|innerText|textContent/, f);
  assert.equal(readFileSync('papa.html', 'utf8').replace(/<head>[\s\S]*<\/head>/, '').replace(/<[^>]+>/g, '').trim(), '');
});

const duel = () => { const w = new World('church', { seed: 3 }); w.set(w.hero, 'idle'); w.giant!.wait = 1e9; w.hero.z = w.giant!.z; w.hero.x = w.giant!.x - 80; w.beats = []; return w; };
test('four quick presses run through four different cuts', () => {
  const w = duel(), seen: string[] = [];
  for (let i = 0; i < 190; i++) { w.step(press({ attack: i % 8 === 0 })); if (seen[seen.length - 1] !== w.hero.move) seen.push(w.hero.move); }
  assert.deepEqual(seen.slice(0, 4), ['cut1', 'cut2', 'cut3', 'slam']); assert.ok(w.giant!.hp < w.giant!.max - 50);
});
test('attacking out of a roll carries him through his enemy, attacking in the air turns him over once', () => {
  const w = duel(), from = w.hero.x, before = w.giant!.hp, seen = new Set<string>(); w.step(press({ guard: true, x: 1 }));
  for (let i = 0; i < 110; i++) { w.step(press({ attack: i === 8 })); seen.add(w.hero.move); }
  assert.ok(seen.has('dash')); assert.ok(w.hero.x - from > 120, 'passed through'); assert.ok(w.giant!.hp <= before - 18, 'two cuts');
  const v = duel(), air: string[] = []; v.step(press({ jump: true }));
  for (let i = 0; i < 120; i++) { v.step(press({ attack: i === 8 })); if (air[air.length - 1] !== v.hero.move) air.push(v.hero.move); }
  assert.deepEqual(air.slice(-4), ['dive', 'plunge', 'crash', 'idle']);
});
for (const kind of ULTIS) test(`his full bar, "${kind}": nobody can touch him, nothing small survives it, and he ends on his feet`, () => {
  const w = duel(), g = w.giant!, before = g.hp, seen: string[] = [], T = TIMES[kind], first = kind === 'hand' ? TIMES.hand.shut : kind === 'line' ? TIMES.line.fall : TIMES.shade.blows[0]; w.ulti = kind; w.rage = 100; w.set(g, 'slam');
  for (let i = 0; i < 240; i++) {
    const t = w.great?.t; w.step(press({ rage: i === 0 })); if (seen[seen.length - 1] !== w.hero.move) seen.push(w.hero.move);
    if (t !== undefined && t < first) assert.equal(g.hp, before, 'no blow before its time'); if (i > T.over) { assert.equal(w.great, null); assert.equal(g.y, 0, 'he stands on the street again'); break; }
  }
  assert.deepEqual(seen, [kind, 'idle']); assert.ok(before - g.hp > 55 && before - g.hp < 90, String(before - g.hp)); assert.equal(w.hero.hp, 100);
  const v = new World('village', { seed: 5 }); v.scene = null; v.wave = 1; for (const x of [90, 150, 230]) v.drown(v.hero.x + x, 20 + x / 5, 38); for (let i = 0; i < 110; i++) { v.step(REST); v.hero.hp = 100; }
  v.ulti = kind; v.rage = 100; for (let i = 0; i < T.over + 90; i++) v.step(press({ rage: i === 0 })); assert.equal(v.foes().length, 0); assert.equal(v.actors.length, 1, 'their bodies are gone'); assert.equal(v.hero.hp, 100);
});
test('a roll passes through the slam, a raised blade at the right moment throws it back', () => {
  const hit = (act: (w: World, pic: string, t: number) => Pad) => { const w = duel(); w.set(w.giant!, 'slam'); for (let i = 0; i < 140; i++) w.step(act(w, w.now(w.giant!).pic, w.giant!.t)); return w; };
  assert.ok(hit(() => REST).hero.hp < 100, 'standing still hurts');
  assert.equal(hit((_, pic, t) => press(pic === 'b15' && t > 1 ? { guard: true, x: 1 } : {})).hero.hp, 100, 'rolled');
  let stagger = false; const p = hit((w, pic) => { stagger ||= w.giant!.move === 'hurt'; return press({ guard: pic === 'b15' || pic === 'b16' || pic === 'b17' }); });
  assert.equal(p.hero.hp, 100, 'parried'); assert.ok(stagger, 'the bell reels');
});
test('the ring of a toll must be jumped', () => {
  const ring = (jump: boolean) => { const w = duel(); w.phase = 2; w.hero.x = w.giant!.x - 180; w.set(w.giant!, 'toll'); for (let i = 0; i < 140; i++) { const r = w.rings[0]; w.step(press({ jump: jump && !!r && 180 - r.r < 38 })); } return w.hero.hp; };
  assert.ok(ring(false) < 100); assert.equal(ring(true), 100);
});
test('half beaten, the bell lets him hear her, and the father answers with rage', () => {
  const w = duel(); w.giant!.hp = w.giant!.max / 2 + 1; w.hurt(w.giant!, { dmg: 5, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, w.hero, 1);
  const b = gather(w, 1100), said = b.filter(x => x.k === 'voice').map(x => (x as { name: string }).name);
  assert.deepEqual(said, ['girl_hum', 'girl_scream', 'demon_hear']); assert.equal(w.phase, 2); assert.equal(w.mood, 'rage'); assert.ok(b.some(x => x.k === 'cue' && x.name === 'scream'));
});
test('skipping a scene leaves the same fight behind, without its voices', () => {
  const w = new World('village', { intro: true, seed: 1 }); w.step(REST); w.beats = []; w.skip();
  assert.equal(w.scene, null); assert.equal(w.hero.move, 'idle'); assert.equal(w.mood, 'hope'); assert.equal(w.beats.filter(b => b.k === 'voice').length, 0);
});

test('he stays on his feet: after his blows, after what his full bar does, and after the bell has fallen', () => {
  const low = (pic: string) => /^grief/.test(pic) || /^d(8|11|14|17|20|23|49|5\d)$/.test(pic) && pic !== 'd58';
  for (const [name, m] of Object.entries(MOVES.hero)) for (const s of m.steps) assert.ok(!low(s.pic), `${name} ${s.pic}`);
  const w = duel(), g = w.giant!; w.hero.x = g.x - 190; w.hurt(g, { dmg: 999, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, w.hero, 1);
  const seen = new Set<string>(), said: string[] = [];
  for (let i = 0; i < 1100 && !w.over; i++) { w.step(REST); seen.add(w.hero.move); for (const b of w.beats) if (b.k === 'voice') said.push(b.name); w.beats = w.beats.filter(b => b.k === 'end'); }
  assert.deepEqual([...seen].sort(), ['hurt', 'idle', 'walk']); assert.deepEqual(said, ['boss_heard', 'girl_song']); assert.ok(Math.abs(g.x - w.hero.x) < 120, 'he walked to her voice'); assert.ok(w.beats.some(b => b.k === 'end'));
});
test('the being makes its offer, and he takes it before the chains break', () => {
  const said = TALES.deal.notes.filter(n => n.voice).map(n => n.voice), free = TALES.deal.shots.find(s => s.pic === 'cell-free')!;
  assert.deepEqual(said, ['demon_lives', 'girl_hum', 'demon_price', 'papa_take', 'demon_good']);
  assert.ok(TALES.deal.notes.every(n => !n.voice || n.at < free.at)); assert.ok(TALES.deal.notes.some(n => n.cue === 'pact'));
});
test('the being whispers rarely: once in the village, never over a fight or a scene, and not at every fall', () => {
  for (const l of Object.values(LINES)) assert.ok(existsSync(`public/papa/sound/voice_${l}.mp3`), l);
  const w = new World('village', { seed: 4 }), p = new Pact(), heard = (ticks: number) => { let n = 0; for (let i = 0; i < ticks; i++) if (p.listen(w)) n++; return n; };
  assert.equal(heard(3000), 0); w.wave = 1; w.locked = true; assert.equal(heard(3000), 0, 'not while he fights');
  w.locked = false; w.play({ len: 9999, beats: [], done: () => {} }); assert.equal(heard(3000), 0, 'not over a scene'); w.scene = null; assert.equal(heard(6000), 1);
  assert.deepEqual([1, 2, 3, 4, 5].map(() => p.fallen()), [LINES.up, null, null, LINES.up, null]);
});

const clear = (who: Small, dx: number, o: { gifts?: string[]; seed?: number } = {}) => { // the two of them alone on an open street
  const w = new World('village', { seed: o.seed ?? 5, gifts: o.gifts }); w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); w.hero.x = 700; w.cam = 380; const f = w.drown(700 + dx, w.hero.z, undefined, who); f.x = 700 + dx; while (f.move === 'rise') w.step(REST); w.hero.hp = 100; w.hero.face = dx > 0 ? 1 : -1; return { w, f, h: w.hero };
};
test('a hound sinks to the ground before it springs; a cut in that moment stops it, a blade held up at the last moment throws it down', () => {
  const leap = (pad: (w: World, f: Actor) => Pad) => { const { w, f, h } = clear('hound', 120); f.wait = 0; const seen = new Set<string>(); for (let i = 0; i < 400 && !(seen.has('skid') || seen.has('floor') || seen.has('dying')); i++) { w.step(pad(w, f)); seen.add(f.move); } return { hp: h.hp, seen }; };
  const still = leap(() => REST); assert.ok(still.hp < 100 && still.seen.has('spring'));
  const back = leap((w, f) => press({ guard: f.move === 'leap' && Math.abs(f.x - w.hero.x) < 52 })); assert.equal(back.hp, 100); assert.ok(back.seen.has('thrown'));
});
test('a harpoon pulls him in; it can be stepped aside, jumped, blocked, or sent back into its owner', () => {
  const shot = (pad: (w: World) => Pad) => { const { w, f, h } = clear('whaler', 230); w.set(f, 'cast'); const x = h.x, seen = new Set<string>(); let pulled = 0; for (let i = 0; i < 170; i++) { w.step(pad(w)); seen.add(h.move); pulled = Math.max(pulled, h.x - x); } return { hp: h.hp, foe: f.hp, pulled, bolts: w.bolts.length, f, seen }; };
  const near = (w: World) => { const b = w.bolts[0]; return b?.state === 'out' ? b.x - w.hero.x : 999; };
  const hit = shot(() => REST); assert.equal(hit.hp, 89); assert.ok(hit.pulled > 40, String(hit.pulled)); assert.equal(hit.bolts, 0, 'hauled back');
  assert.equal(shot(w => press({ jump: near(w) < 95 })).hp, 100, 'jumped'); assert.equal(shot(w => press(near(w) < 200 ? { z: -1 } : {})).hp, 100, 'stepped aside');
  const held = shot(() => press({ guard: true })); assert.ok(held.hp >= 98 && held.pulled < 5 && held.seen.has('block'), 'blocked');
  const back = shot(w => press({ guard: near(w) < 60 })); assert.equal(back.hp, 100); assert.ok(back.foe <= 34 - 30, 'his own iron');
});
test('nothing gets through the door from the front; a heavy blow opens it, and his back is bare', () => {
  const { w, f, h } = clear('bearer', 46), push = (dmg: number, breaks = false) => { h.x = f.x + f.face * 40; f.freeze = 0; w.hurt(f, { dmg, from: 0, to: 0, depth: 0, push: 0, stop: 0, breaks }, h, -f.face); };
  f.wait = 999; push(20); assert.equal(f.hp, 66); assert.equal(f.move, 'block'); for (let i = 0; i < 30; i++) w.step(REST);
  push(20, true); assert.equal(f.move, 'open'); assert.equal(f.hp, 58); push(10); assert.equal(f.hp, 45, 'open, and it hurts more'); assert.equal(f.move, 'open');
  while (f.move === 'open') w.step(REST); h.x = f.x - f.face * 40; w.hurt(f, { dmg: 10, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, h, f.face); assert.equal(f.hp, 35, 'from behind');
});
test('the bell he won stuns every small one it reaches, breaks open the door, costs a part of his bar, and answers nobody who has not won it', () => {
  const ring = (gifts: string[], rage: number) => { const { w, f, h } = clear('bearer', 150, { gifts }), g = w.drown(h.x - 90, 30, undefined, 'fisher'); while (g.move === 'rise') { w.step(REST); f.wait = 99; } h.hp = 100; w.rage = rage; for (let i = 0; i < 70; i++) { f.wait = g.wait = 99; w.step(press({ guard: true, attack: i === 6 })); } return { w, f, g }; };
  const a = ring(['bell'], 50); assert.ok(a.w.rung); assert.ok(a.g.daze > 20 && a.f.daze > 10, `${a.g.daze} ${a.f.daze}`); assert.equal(a.f.move, 'open'); assert.ok(a.w.rage < 40);
  const x = a.g.x; a.g.wait = 0; for (let i = 0; i < 15; i++) a.w.step(REST); assert.ok(Math.abs(a.g.x - x) < 1, 'it stands and hears nothing else');
  assert.ok(!ring([], 50).w.rung); assert.ok(!ring(['bell'], 20).w.rung);
});

/** Alone with the net-mender, after he has seen through her. */
function hold(set: (w: World, h: Actor, m: Actor) => void = () => {}, seed = 3) {
  const w = new World('wreck', { seed, wave: 2 }); gather(w, 185); const h = w.hero, m = w.mender!; h.x = w.cam + 260; h.z = 34; m.x = h.x + 120; m.z = 34; m.face = -1; m.wait = 999; w.set(m, 'idle'); w.set(h, 'idle'); h.face = 1; set(w, h, m); return { w, h, m };
}
test('her net closes around him until he tears it or waits long enough; it can be cut, rolled under, or sent back over her', () => {
  const thrown = (pad: (i: number, w: World) => Pad = () => REST) => { const { w, h, m } = hold((w, _, m) => w.set(m, 'cast')); let was = false; for (let i = 0; i < 90; i++) { w.step(pad(i, w)); m.wait = 999; was ||= h.move === 'caught'; } return { w, h, m, was }; };
  const a = thrown(); assert.ok(a.was, 'standing still he is caught');
  const free = (press1: boolean) => { const { w, h } = hold(); w.mender!.hp = 1e6; w.snare.catch(w); let i = 0; while (h.move === 'caught' && i < 400) { w.step(press({ attack: press1 && i % 6 < 3 })); w.mender!.x = w.cam + 600; w.set(w.mender!, 'idle'); i++; } return i; };
  const quick = free(true), slow = free(false); assert.ok(quick < 45 && slow > 150 && slow < 220, `${quick} ${slow}`);
  const near = (w: World, d: number) => w.snare.nets.some(n => n.state === 'air' && Math.abs(n.x - w.hero.x) < d);
  const cut = thrown((i, w) => press({ attack: near(w, 74) })); assert.ok(!cut.was && cut.h.hp === 100, 'cut out of the air');
  const roll = thrown((i, w) => press({ guard: near(w, 60), x: near(w, 60) ? 1 : 0 })); assert.ok(!roll.was, 'rolled under');
  let back = false; const parry = hold((w, _, m) => w.set(m, 'cast')); for (let i = 0; i < 120; i++) { parry.w.step(press({ guard: near(parry.w, 34) || parry.w.hero.move === 'guard' })); back ||= parry.m.move === 'hurt'; } assert.ok(back, 'thrown back over her');
});
test('she comes down where he stood; whoever moves finds her needle stuck in the planks', () => {
  const drop = (go: boolean) => { const { w, h, m } = hold((w, _, m) => { m.wait = 0; w.snare.drops = 1; w.set(m, 'climb'); }); let stuck = 0, high = 0; for (let i = 0; i < 300 && !stuck; i++) { w.step(press({ x: go && m.move === 'fall' ? -1 : 0 })); high = Math.max(high, m.y); if (m.move === 'stuck') stuck = i; } for (let i = 0; i < 6; i++) w.step(REST); return { hp: h.hp, stuck, high }; };
  const stay = drop(false), away = drop(true); assert.ok(stay.stuck && stay.high > 100 && stay.hp < 100, JSON.stringify(stay)); assert.ok(away.stuck && away.hp === 100, JSON.stringify(away));
});
test('half beaten she puts out the lights: three children sit there, only one hums, and only the right one bleeds', () => {
  const dark = () => { const { w, h, m } = hold(); m.hp = m.max / 2 + 1; w.hurt(m, { dmg: 4, from: 0, to: 60, depth: 20, push: 1, stop: 1 }, h, 1); const seen: Beat[] = []; for (let i = 0; i < 400 && m.move !== 'huddle'; i++) { w.step(REST); seen.push(...w.beats); w.beats = []; } assert.equal(m.move, 'huddle'); assert.equal(w.phase, 2); assert.equal(w.snare.dark, 1); assert.ok(seen.some(b => b.k === 'cue' && b.name === 'mwail')); return { w, h, m, dolls: w.actors.filter(a => a.move === 'doll') }; };
  const strike = (w: World, h: Actor, at: Actor) => { h.x = at.x - 34; h.z = at.z; h.face = 1; w.set(h, 'cut1'); for (let i = 0; i < 40 && !h.struck.length; i++) w.step(REST); };
  const right = dark(); assert.equal(right.dolls.length, 2); const hums = gather(right.w, 180).filter((b): b is Extract<Beat, { k: 'cue' }> => b.k === 'cue' && b.name === 'mhum'); assert.ok(hums.length && hums.every(b => Math.abs(b.x - right.m.x) < 2), 'the hum comes from her');
  const hp = right.m.hp; strike(right.w, right.h, right.m); assert.ok(right.m.hp < hp && right.m.move === 'hurt'); right.w.step(REST); assert.ok(!right.w.actors.some(a => a.move === 'doll'), 'the others were never there'); assert.ok(right.w.snare.dark < 1);
  const wrong = dark(), before = wrong.m.hp; strike(wrong.w, wrong.h, wrong.dolls[0]); assert.equal(wrong.m.hp, before); assert.equal(wrong.h.move, 'caught'); assert.ok(wrong.m.y > 100, 'she is over him');
  const none = dark(); gather(none.w, 600); assert.ok(!none.w.actors.some(a => a.move === 'doll'), 'she does not wait for ever');
});
test('in the ship they drop out of the rigging, and whatever ends them in the air, they land', () => {
  const w = new World('wreck', { seed: 2, wave: 0 }); w.hero.x = 420; let high = 0; for (let i = 0; i < 90; i++) { w.step(REST); high = Math.max(high, ...w.actors.map(a => a.y)); } assert.ok(high > 150);
  const f = w.drown(w.hero.x + 90, 30); w.step(REST); f.y = 0; for (let i = 0; i < 5; i++) w.step(REST); assert.notEqual(f.move, 'tumble');
});
test('a jailer keeps the length of his chain between them: it drags him in, it can be jumped, blocked, or sent back', () => {
  const lash = (pad: (w: World, f: Actor) => Pad) => { const { w, f, h } = clear('jailer', 84); w.set(f, 'lash'); const x = h.x; let pulled = 0; for (let i = 0; i < 90; i++) { f.wait = 99; w.step(pad(w, f)); pulled = Math.max(pulled, h.x - x); } return { hp: h.hp, foe: f.hp, pulled }; };
  const now = (w: World, f: Actor) => w.now(f).pic === 'ja7' || w.now(f).pic === 'ja6';
  const hit = lash(() => REST); assert.ok(hit.hp < 100 && hit.pulled > 24, JSON.stringify(hit)); assert.equal(lash((w, f) => press({ jump: now(w, f) })).hp, 100, 'jumped');
  const held = lash(() => press({ guard: true })); assert.ok(held.hp >= 98 && held.pulled < 5, JSON.stringify(held));
});
test('he opens doors, but never more than the street can hold', () => {
  const { w, f } = clear('jailer', 200); for (let k = 0; k < 6; k++) { w.set(f, 'call'); for (let i = 0; i < 80; i++) { f.wait = 99; w.step(REST); w.hero.hp = 100; if (k === 0 && i === 79) assert.equal(w.actors.filter(a => a.who === 'wretch').length, 2); } }
  const v = clear('jailer', 200); v.f.poise = 0; let most = 0; for (let i = 0; i < 3000; i++) { v.w.step(REST); v.h.hp = 100; v.h.x = 700; most = Math.max(most, v.w.actors.filter(a => a.who === 'wretch').length); } assert.ok(most >= 2 && most <= 6, String(most));
});
test('wretches hold on to his legs until he tears loose; a blade in the way keeps them off, and shaking them off can end them', () => {
  const grab = (pad: (i: number) => Pad, hp = 20) => { const { w, f, h } = clear('wretch', 34); f.hp = hp; w.set(f, 'lunge'); let held = 0; for (let i = 0; i < 300; i++) { w.step(pad(i)); if (h.move === 'gripped') held++; else if (held) break; f.wait = 99; } for (let i = 0; i < 160; i++) { f.wait = 99; w.step(REST); } return { held, hp: h.hp, f }; };
  const free = grab(i => press({ attack: i > 30 && i % 6 < 3 })), slow = grab(() => REST); assert.ok(free.held > 4 && free.held < 60, String(free.held)); assert.ok(slow.held > 150 && slow.held < 230 && slow.hp < 100 && slow.hp > 60, JSON.stringify([slow.held, slow.hp]));
  assert.equal(grab(() => press({ guard: true })).held, 0, 'kept off'); const last = grab(i => press({ attack: i > 30 && i % 6 < 3 }), 4); assert.ok(last.f.gone || last.f.move === 'dying', `${last.f.move} ${last.f.hp}`);
});
test('nobody small waits where he cannot follow', () => {
  const w = new World('cells', { seed: 3 }); w.scene = null; w.hero.x = 440; for (let i = 0; i < 40; i++) w.step(REST); assert.ok(w.locked); const f = w.drown(500, 20, undefined, 'whaler'); f.x = w.cam - 80; for (let i = 0; i < 120; i++) { w.step(REST); w.hero.hp = 100; } assert.ok(f.x >= w.cam + 10, `${f.x} ${w.cam}`);
});

/** Alone with Morrow. */
function gaol(set: (w: World, h: Actor, m: Actor) => void = () => {}, seed = 3, gifts: string[] = []) { const w = new World('wheel', { seed, gifts }), h = w.hero, m = w.morrow!; for (let i = 0; i < 70; i++) { m.wait = 99; w.step(REST); } h.x = m.x - 200; h.z = m.z; h.face = 1; m.face = -1; w.set(m, 'idle'); m.wait = 999; set(w, h, m); return { w, h, m }; }
test('his hook brings the father to him, unless it is jumped, blocked, torn out in time, or sent back to its owner', () => {
  const cast = (pad: (w: World, i: number) => Pad) => { const { w, h, m } = gaol((w, _, m) => w.set(m, 'hook')); const seen = new Set<string>(); let near = 999; for (let i = 0; i < 260; i++) { w.step(pad(w, i)); seen.add(h.move); seen.add('m ' + m.move); near = Math.min(near, m.x - h.x); if (m.move === 'idle' || m.move === 'walk') { m.wait = 999; } } return { hp: h.hp, foe: m.hp, max: m.max, seen, near, hook: w.gaol.hook }; };
  const gap = (w: World) => w.gaol.hook?.state === 'out' ? w.gaol.hook.x - w.hero.x : 999;
  const hit = cast(() => REST); assert.ok(hit.seen.has('dragged') && hit.seen.has('m snap') && hit.near < 90 && hit.hp < 85, JSON.stringify([...hit.seen, hit.near, hit.hp])); assert.equal(hit.hook, null, 'hauled back');
  const jump = cast(w => press({ jump: gap(w) < 120 })); assert.ok(!jump.seen.has('dragged') && jump.hp === 100, 'jumped'); const held = cast(() => press({ guard: true })); assert.ok(!held.seen.has('dragged') && held.hp >= 98, 'blocked');
  const torn = cast((w, i) => press({ attack: w.hero.move === 'dragged' && i % 4 < 2 })); assert.ok(torn.seen.has('dragged') && !torn.seen.has('m snap') && torn.hp > 85, JSON.stringify([...torn.seen, torn.hp]));
  const back = cast(w => press({ guard: gap(w) < 50 })); assert.equal(back.hp, 100); assert.ok(back.max - back.foe >= 16 && back.seen.has('m hurt'), 'his own hook');
});
test('a chain of the room rattles before its hook comes, and whoever is in the air or in another lane is not hit', () => {
  const run = (pad: (w: World) => Pad) => { const { w, h } = gaol(); w.gaol.release(w); assert.equal(w.gaol.runners.length, 1); let first = 0; for (let i = 1; i < 200; i++) { w.step(pad(w)); w.morrow!.wait = 999; if (!first && h.hp < 100) first = i; } assert.equal(w.gaol.runners.length, 0); return { hp: h.hp, first }; };
  const near = (w: World) => w.gaol.runners.some(r => r.wait <= 0 && Math.abs(r.x - w.hero.x) < 95), stay = run(() => REST); assert.ok(stay.hp < 100 && stay.first > 60, JSON.stringify(stay));
  assert.equal(run(w => press({ jump: near(w) })).hp, 100, 'jumped'); assert.equal(run(w => press({ z: w.gaol.runners.some(r => r.wait < 16) ? -1 : 0 })).hp, 100, 'stepped aside');
});
test('beaten, he kneels and begs: a blade that rests lets him live, five more blows do not', () => {
  const beg = () => { const s = gaol((w, h, m) => { w.phase = 2; m.hp = 3; h.x = m.x - 50; }); s.w.hurt(s.m, { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 1 }, s.h, 1); assert.ok(s.w.gaol.plea && s.m.hp > 0); return s; };
  const a = beg(), seen = new Set<string>(), said: string[] = []; let end = false; for (let i = 0; i < 1500 && !end; i++) { a.w.step(REST); seen.add(a.m.move); for (const b of a.w.beats) { if (b.k === 'voice') said.push(b.name); end ||= b.k === 'end'; } a.w.beats = []; }
  assert.ok(end); assert.equal(a.w.gaol.mercy, true); assert.ok(['kneel', 'beg', 'give'].every(m => seen.has(m)), [...seen].join()); assert.ok(said.includes('morrow_please') && said.includes('girl_hum')); assert.equal(a.h.hp, 100, 'he never lifts a hand again');
  const b = beg(); end = false; seen.clear(); for (let i = 0; i < 2500 && !end; i++) { b.w.step(press({ attack: i % 12 < 3 })); seen.add(b.m.move); end = b.w.beats.some(x => x.k === 'end'); b.w.beats = []; } assert.ok(end); assert.equal(b.w.gaol.mercy, false); assert.ok(seen.has('struck') && seen.has('dying') && !seen.has('give'), [...seen].join());
});
test('the chain he takes from him: the small ones come to him, to whoever is bigger he goes himself, and it answers nobody who has not won it', () => {
  const pull = (who: Small, gifts: string[], rage = 50) => { const { w, f, h } = clear(who, 170, { gifts }); f.wait = 999; w.rage = rage; const seen = new Set<string>(), x = h.x; for (let i = 0; i < 90; i++) { w.step(press({ guard: i < 12, jump: i === 6 })); seen.add(h.move); if (seen.has('reel') && h.move === 'idle') break; } return { w, f, h, seen, gap: Math.abs(f.x - h.x), went: Math.abs(h.x - x) }; };
  for (const who of ['jailer', 'whaler', 'wretch'] as const) { const a = pull(who, ['chain']); assert.ok(a.seen.has('reel') && a.gap < 60 && a.f.daze > 20 && a.went < 10, `${who} ${[...a.seen]} ${a.gap} ${a.f.daze}`); assert.ok(a.w.roped && a.w.rage < 45); }
  assert.ok(!pull('jailer', []).seen.has('toss')); assert.ok(!pull('jailer', ['chain'], 8).seen.has('toss'), 'not without the strength for it');
  const { w, h, m } = gaol(w => { w.rage = 40; }, 3, ['chain']), before = m.hp, seen = new Set<string>(); for (let i = 0; i < 90; i++) { m.wait = 999; w.step(press({ guard: i < 12, jump: i === 6 })); seen.add(h.move); } assert.ok(seen.has('ride') && seen.has('touch') && m.x - h.x < 90 && before - m.hp >= 15, `${[...seen]} ${m.x - h.x} ${before - m.hp}`); assert.equal(h.y, 0);
});
test('the way out remembers what he did: whoever was spared is followed by no wretch', () => {
  const met = (out: boolean) => { const w = new World('cells', { seed: 3, out, gifts: ['bell', 'chain'] }), who = new Set<string>(); w.waves.forEach(v => v.foes.forEach(f => who.add(f[3] ?? ''))); return who; };
  assert.ok(!met(true).has('wretch') && met(false).has('wretch'));
});

/** Walks up, cuts, and answers a wind-up most of the time. */
function fight(place: Place, seed: number, opts: { flood?: boolean; out?: boolean; gifts?: string[] } = {}) {
  const w = new World(place, { seed, ...opts }), flood = !!opts.flood; let s = seed * 77 + 5, cool = 0, dodge = 0; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 60 * 240; i++) {
    const h = w.hero, p = press({}), child = w.mender?.move === 'huddle' && w.met, f = child ? w.mender! : w.foes().filter(q => q.y < 60).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], over = w.mender && w.mender.y > 60 ? w.mender : null, net = w.snare.nets.some(n => n.state === 'air' && Math.abs(n.x - h.x) < 70), hook = w.gaol.hook?.state === 'out' && Math.abs(w.gaol.hook.x - h.x) < 80,
      race = w.gaol.runners.some(r => r.wait <= 0 && (h.x - r.x) * r.dir > 0 && Math.abs(r.x - h.x) < 130 && Math.abs(r.z - h.z) < 14);
    if (!w.scene) {
      if (/^(caught|gripped|dragged)$/.test(h.move)) p.attack = i % 7 === 0; else if (w.gaol.plea) { /* he lets the blade sink */ }
      else if (hook || race) { if (dodge-- <= 0) { dodge = 30; if (rnd() < .7) { if (race) p.jump = true; else { p.guard = true; p.z = h.z > 36 ? -1 : 1; } } } }
      else if (over || net) { if (dodge-- <= 0 && (net || over!.move === 'fall' || over!.move === 'aim')) { dodge = 34; if (rnd() < .75) { p.guard = true; p.x = h.x > w.cam + 320 ? -1 : 1; } } }
      else if (!f) p.x = w.met ? 0 : 1; else {
        const dx = f.x - h.x, dz = f.z - h.z, reach = f.who === 'giant' || f.who === 'morrow' ? 68 : 52, bolt = w.bolts.some(b => b.state === 'out' && Math.abs(b.z - h.z) < 12 && (h.x - b.x) * b.dir > 0 && Math.abs(h.x - b.x) < 90); dodge--;
        const d = w.foes().find(q => (['b14', 'b15', 'b37', 'fish7', 'hha7', 'ba7', 'ba10', 'wb3', 'na6', 'na10', 'ja7', 'ob1', 'ob7']).includes(w.now(q).pic) && Math.abs(q.x - h.x) < 130 && q.t > (q.who === 'hound' ? 12 : 2)) ?? (bolt ? f : undefined);
        if (d && dodge <= 0) { dodge = 30; if (rnd() < .7) { if (/^(b37|ob1)$/.test(w.now(d).pic)) p.jump = true; else { p.guard = true; p.z = h.z > 36 ? -1 : 1; } } }
        else if (flood && w.rage >= 30 && w.rage < 90 && Math.abs(dx) < 120 && !h.y && i % 200 < 14) { p.guard = true; p.attack = i % 200 === 8; }
        else if (w.rage >= 100 && i % 20 === 0) p.rage = true;
        else if (Math.abs(dx) > reach || Math.abs(dz) > 10) { if (Math.abs(dx) > reach - 6) p.x = Math.sign(dx); if (Math.abs(dz) > 6) p.z = Math.sign(dz); }
        else { p.x = h.face !== Math.sign(dx) ? Math.sign(dx) : 0; if (--cool <= 0) { p.attack = true; cool = 9 + rnd() * 8; } }
      }
    }
    w.step(p); const last = w.beats.find(b => b.k === 'lost' || b.k === 'cleared' || b.k === 'end'); w.beats = [];
    if (last) return { how: last.k, sec: i / 60, hp: h.hp };
  }
  return { how: 'stuck', sec: 240, hp: 0 };
}
test('a fair player gets through the village and the ship; the bell can be beaten, and can beat him', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], v = seeds.map(s => fight('village', s)), n = seeds.map(s => fight('wreck', s)), c = seeds.map(s => fight('church', s)), f = seeds.map(s => fight('church', s, { flood: true }));
  assert.ok(v.filter(r => r.how === 'cleared').length >= 7 && v.every(r => r.how !== 'stuck'), JSON.stringify(v)); assert.ok(f.filter(r => r.how === 'end').length >= 6 && f.every(r => r.how !== 'stuck'), JSON.stringify(f)); assert.ok(c.every(r => r.how !== 'stuck'), JSON.stringify(c));
  assert.ok(n.filter(r => r.how === 'cleared').length >= 4 && n.every(r => r.how !== 'stuck'), JSON.stringify(n));
  const won = c.filter(r => r.how === 'end').length; assert.ok(won >= 3 && won < c.length, JSON.stringify(c));
});
test('a fair player gets through the prison, past Morrow, and out again', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], gifts = ['bell', 'chain'], n = seeds.map(s => fight('cells', s)), m = [...seeds, 9, 10, 11, 12].map(s => fight('wheel', s)), o = seeds.flatMap(s => [fight('cells', s, { out: true, gifts }), fight('cells', s, { out: false, gifts })]);
  assert.ok(n.filter(r => r.how === 'cleared').length >= 7 && n.every(r => r.how !== 'stuck'), JSON.stringify(n)); assert.ok(o.filter(r => r.how === 'cleared').length >= 14 && o.every(r => r.how !== 'stuck'), JSON.stringify(o));
  const won = m.filter(r => r.how === 'end').length; assert.ok(won >= 6 && m.every(r => r.how !== 'stuck'), JSON.stringify(m));
});

test('what was saved comes back, and nothing broken or invented gets in', () => {
  for (const junk of [null, 3, 'x', [], { at: 'moon', wave: 99, music: 7, ultis: 'all', gifts: ['sword'] }]) { const m = mend(junk); assert.deepEqual({ ...m, wave: 0 }, { ...FRESH, wave: 0 }); assert.ok(m.wave <= 4); }
  const s = mend(null); reached(s, 'village', 3); assert.deepEqual([s.at, s.wave, s.reach], ['village', 3, 1]); reached(s, 'flood'); reached(s, 'flood'); assert.deepEqual(s.gifts, ['bell'], 'the bell is his, once');
  reached(s, 'home'); assert.deepEqual([s.at, s.wave, s.reach], ['home', 0, 4], 'going back keeps what he has seen'); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s);
  assert.equal(mend({ at: 'church', reach: 2 }).reach, 3, 'saved before there was a ship'); assert.equal(mend({ at: 'home', reach: 3 }).reach, 4); assert.equal(mend({ at: 'home', reach: 1 }).reach, 1);
  assert.equal(mend({ chosen: 'shade' }).chosen, 'hand', 'only what he has won'); assert.equal(mend({ chosen: 'shade', ultis: ['shade'] }).chosen, 'shade');
  win(s, 'chain', 'line'); win(s, 'chain', 'line'); s.spared = false; s.roped = true; const again = mend(JSON.parse(JSON.stringify(s))); assert.deepEqual([again.gifts, again.ultis, again.spared, again.roped], [['bell', 'chain'], ['hand', 'line'], false, true]); assert.equal(mend({ spared: 'yes' }).spared, null);
});

test('music asked for while the sounds are still being unpacked starts as soon as they are', async () => {
  let started = 0; const g = globalThis as Record<string, unknown>, was = [g.AudioContext, g.fetch];
  // Just enough of a sound card: everything can be connected to everything, and started loops are counted.
  const node = (more = {}): object => new Proxy(more, { get: (o: Record<string, unknown>, k: string) => k in o ? o[k] : o[k] = /^(connect)$/.test(k) ? (to: unknown) => to : k === 'start' ? () => { started++; } : Object.assign(() => {}, { value: 0, setTargetAtTime() {}, cancelScheduledValues() {} }) });
  const kind = (_: object, k: string) => k === 'currentTime' ? 0 : k === 'sampleRate' ? 100 : k === 'state' ? 'running' : k === 'resume' ? async () => {} : k === 'decodeAudioData' ? async () => ({ duration: 1 }) : k === 'createBuffer' ? (_: number, n: number) => ({ getChannelData: () => new Float32Array(n), length: n, numberOfChannels: 2 }) : k === 'then' ? undefined : () => node();
  g.AudioContext = function () { return new Proxy({}, { get: kind }); }; g.fetch = async (url: string) => ({ ok: true, json: async () => ({ takes: {}, loops: { theme: 4, sea: 4 } }), arrayBuffer: async () => new ArrayBuffer(8), url });
  try {
    const s = new Sound(); await s.load(() => {}); const up = s.wake(); s.loop('theme', 1); s.loop('sea', 1); s.loop('sea', 0); assert.deepEqual(s.playing(), ['theme']); assert.equal(started, 0);
    await up; assert.deepEqual(s.playing(), ['theme']); assert.equal(started, 1);
  } finally { [g.AudioContext, g.fetch] = was; }
});
