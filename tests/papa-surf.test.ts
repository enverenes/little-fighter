// How his way begins, and what calls him along it: the sword between the stones (src/papa/surf.ts), and the cry from far out at sea (scenes.ts, farCry).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { HOME } from '../src/papa/kin';
import { MOVES } from '../src/papa/moves';
import { bellFalls, letsFind, smallHand, someoneSmall } from '../src/papa/scenes';
import { SURF } from '../src/papa/surf';
import { STRIPS } from '../src/papa/strips';
import { CLAIM, CLASP, FALLS, FILM, LETS, TALES } from '../src/papa/tale';
import { WAY } from '../src/papa/waif';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { player } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number> };
const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const run = (w: World, n: number, pad: (w: World, i: number) => Pad = () => REST, till: (w: World) => boolean = () => false): Beat[] => { const out: Beat[] = []; for (let i = 0; i < n && !till(w); i++) { w.step(pad(w, i)); out.push(...w.beats); w.beats = []; } return out; };

test('he comes out of the sea with empty hands: he can walk, and nothing else, and nobody comes', () => {
  const w = new World('village', { seed: 2, intro: true }), h = w.hero; assert.ok(w.surf && !w.surf.taken); assert.ok(w.quiet); assert.equal(w.foes().length, 0); assert.ok(h.x < SURF.sword - 100);
  const moves = new Set<string>(); run(w, 200, (_, i) => press({ x: i % 50 < 25 ? 1 : -1, attack: i % 9 === 0, jump: i % 17 === 0, guard: i % 40 > 30, rage: i % 31 === 0 }), () => { moves.add(h.move); return h.y > 0; }); assert.deepEqual([...moves].sort(), ['bare', 'wade']); assert.equal(h.y, 0);
  for (const m of ['bare', 'wade'] as const) for (const s of MOVES.hero[m].steps) assert.match(s.pic, /^Ba\d+$/, 'without a sword on his back');
});
test('he doesn\'t get past it, and it is his when he puts his hand on it', () => {
  const w = new World('village', { seed: 2, intro: true }), h = w.hero, all = run(w, 400, () => press({ x: 1 })); assert.ok(h.x <= SURF.sword - SURF.arm); assert.ok(all.some(b => b.k === 'cue' && b.name === 'lure'), 'it hums when he comes near'); assert.equal(w.wave, -1); assert.ok(!all.some(b => b.k === 'won')); assert.equal(w.yard!.at(w)?.name, 'sword');
  const at = h.x, stands = () => w.yard!.things.find(t => t.name === 'sword')!.pic, got = run(w, SURF.reach - 6, (_, i) => press({ attack: i === 2 })); assert.equal(h.move, 'takes'); assert.ok(w.surf!.taken); assert.ok(w.lens, 'and one stands close by'); assert.equal(h.x, at, 'he stands where he stood'); assert.ok(!got.some(b => b.k === 'won')); assert.equal(stands(), 'sword', 'it stays where it is until his hand is on it'); assert.ok(got.some(b => b.k === 'quiet'), 'and it is silent now');
  let empty = 0; const more = run(w, 14, () => { if (/^Ba/.test(MOVES.hero.takes.steps[h.step].pic) !== (stands() === 'sword')) empty++; return press({}); }); assert.equal(empty, 0, 'never two swords, and never none'); const won = more.find(b => b.k === 'won'); assert.ok(won?.k === 'won' && won.arm === 'sword' && won.x === SURF.sword); assert.equal(stands(), 'sword1'); assert.ok(w.quiet, 'he needs a moment');
  run(w, 90); assert.ok(!w.quiet && !w.lens); assert.equal(w.mood, 'hope'); run(w, 500, () => press({ x: 1 })); assert.ok(h.x > SURF.sword + 60); assert.equal(w.wave, 0, 'and there they come');
});
test('he reaches for it with the hand that he holds out to her at the very end', () => {
  const pics = (m: string) => MOVES.hero[m].steps.map(s => s.pic); assert.deepEqual(pics('takes').slice(0, 10), pics('palm').slice(0, 10)); assert.ok(MOVES.hero.takes.steps.every(s => s.safe)); for (const s of MOVES.hero.takes.steps) for (const c of s.cue ?? []) assert.ok(c in list.takes, c);
});
test('whoever falls in the village has it already, and so has everybody in every other place', () => {
  for (const wave of [1, 2]) { const w = new World('village', { seed: 1, wave }); assert.equal(w.surf, null); assert.ok(!w.quiet); } assert.equal(new World('wreck', { intro: true }).surf, null); assert.equal(new World('village', { empty: true }).surf, null);
});
test('whoever reaches for it from further away steps up to it first', () => {
  const w = new World('village', { seed: 2, intro: true }), h = w.hero; run(w, 400, () => press({ x: 1 })); h.x = SURF.sword - 33; h.z = SURF.z + 9; run(w, 12, (_, i) => press({ attack: i === 2 })); assert.equal(h.move, 'takes'); assert.ok(Math.abs(h.x - (SURF.sword - SURF.arm)) < .01 && Math.abs(h.z - SURF.z) < .01, `${h.x} ${h.z}`);
});
test('a player finds it in a few seconds', () => {
  for (const seed of [1, 2, 3]) { const w = new World('village', { seed, intro: true }), p = player(seed); run(w, 600, q => p(q), q => !q.quiet); assert.ok(w.surf!.taken && w.tick < 500, `${w.tick}`); }
});
test('from the church to the last sea something calls from out there, and every time somebody hears it', () => {
  const src = readFileSync('src/papa/market.ts', 'utf8'); assert.match(src, /farCry\(w/); assert.ok(list.takes.farcry >= 2);
  for (const s of [bellFalls(), someoneSmall(), smallHand(), letsFind()]) { const w = new World('foundry', { seed: 1 }), heard: number[] = []; for (const b of s.beats) { try { b.act(w); } catch { /* the place isn't there */ } if (w.beats.some(q => q.k === 'cue' && q.name === 'farcry')) heard.push(b.at); w.beats = []; } assert.equal(heard.length, 1); assert.ok(heard[0] < s.len - 100, 'and there is time after it'); }
});
test('what took her comes for her once more, and this time the hand doesn\'t open', () => {
  assert.ok(CLAIM.there < CLAIM.at && CLAIM.at < CLAIM.shut); assert.ok(LETS.from < LETS.open && LETS.open < LETS.gone); const [first, last] = TALES.sink.shots, of = TALES.hold.shots[1]; assert.equal(of.pic, 'sea-claim'); const comes = of.play!.find(p => p.of === STRIPS['sea-claim'].comes)!; assert.equal(comes.at, of.at); assert.ok(CLAIM.shut * FILM < comes.of.length, 'it closes around the two of them'); const grabs = TALES.hold.notes.find(n => n.cue === 'seagrab')!.at - of.at; assert.ok(grabs >= CLAIM.there && grabs <= CLAIM.shut, 'and one hears it close'); assert.equal(first.pic, 'sea-clasp'); assert.ok(first.play!.some(p => p.of === STRIPS['sea-clasp'].closes && p.at === CLASP.at)); assert.ok(last.play!.some(p => p.of === STRIPS['sea-sink'].opens && Math.abs(p.at - last.at - LETS.from) < 1e-9), 'and it has to open again'); assert.equal(TALES.sink.stops!.length, 1); assert.equal(TALES.sink.stops![0].at, CLASP.at);
});
test('when he falls into that night once more, there is a hole in it where she stood', () => {
  const t = TALES.sinks, [, door] = t.shots, crash = t.notes.find(n => n.cue === 'doorbreak')!; assert.equal(door.pic, 'raid-door'); assert.equal(door.at, FALLS); assert.ok(Math.abs(crash.at - FALLS) < .2, 'it breaks as it did then'); assert.ok(!t.notes.some(n => n.voice), 'and where she cried out nobody does');
  const fire = t.notes.filter(n => n.loop === 'blaze').map(n => n.level!); assert.ok(fire[0] > .5 && fire[1] === 0 && fire[2] > 0, 'even the fire is gone for that long');
});
test('her little boat lies on the shore that evening, and it floats before him on his last way', () => {
  const home = new World('home', { intro: true }), boat = home.yard!.things.find(t => t.name === 'little')!; assert.equal(boat.x, HOME.boat); assert.ok(boat.still, 'nobody has to do anything with it');
  const w = new World('deep', { half: 'last', seed: 1 }); run(w, 60, () => press({ x: 1 })); const toy = w.yard!.things.find(t => t.pic === 'toy'); assert.ok(toy, 'it floats there'); assert.ok(toy!.x > WAY.near && toy!.x < 1000);
});
test('it is night when he comes back to the village', () => {
  const view = readFileSync('src/papa/view.ts', 'utf8'); for (const n of ['late-far', 'late-floor']) { assert.ok(existsSync(`public/papa/art/${n}.webp`)); assert.ok(view.includes(`'${n}'`)); } assert.match(view, /w\.empty \? 'late' : w\.place/);
});
