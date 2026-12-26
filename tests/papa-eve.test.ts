// The last evening (eve.ts): hand in hand from the shore, two wooden swords, and she does whatever he does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LATE, type Eve, type Part } from '../src/papa/eve';
import { DEN, HOME, POST } from '../src/papa/kin';
import { MOVES } from '../src/papa/moves';
import { TALES } from '../src/papa/tale';
import { REST, World, type Beat, type Pad } from '../src/papa/world';
import { evening } from './papa-player';

const run = (w: World, ticks: number, pad: (i: number) => Partial<Pad> = () => ({})) => { const all: Beat[] = []; for (let i = 0; i < ticks && !w.over; i++) { w.step({ ...REST, ...pad(i) }); all.push(...w.beats); w.beats = []; } return all; };
const said = (l: Beat[], n: string) => l.filter(b => b.k === 'voice' && b.name === n).length, cues = (l: Beat[], n: string) => l.filter(b => b.k === 'cue' && b.name === n).length;
/** Plays until this part of the evening begins. */
const at = (part: Part): { w: World; e: Eve; l: Beat[] } => { const w = new World('home', { seed: 4 }), e = w.eve!, l: Beat[] = []; for (let i = 0; i < 6000 && e.part !== part; i++) { w.step(evening(w, i)); l.push(...w.beats); w.beats = []; } assert.equal(e.part, part, `he never gets to ${part}`); return { w, e, l }; };

test('the story begins with her hand in his', () => {
  const w = new World('home', { seed: 1 }); assert.equal(w.hero.who, 'pair'); assert.equal(w.scene, null, 'nobody has to watch first'); assert.equal(w.foes().length, 0); assert.equal(w.mood, 'hope');
  const l = run(w, 900, () => ({ x: 1 })); assert.equal(w.hero.who, 'dad'); assert.ok(w.eve!.girl, 'she has let go'); assert.equal(cues(l, 'toll'), 1, 'the evening bell'); assert.ok((l.find(b => b.k === 'cue' && b.name === 'toll') as { level?: number }).level! < .5, 'from far away'); assert.ok(l.every(b => b.k !== 'voice' || b.name === 'girl_papa'), 'nobody has to say anything yet, she only calls him when he stands about');
  for (const who of ['dad', 'girl', 'wife'] as const) for (const [n, m] of Object.entries(MOVES[who])) assert.ok(m.steps.some(s => s.cue?.length), `${who} ${n} makes no sound`);
});
test('nothing goes on by itself: whoever does nothing is shown the key, and is waited for', () => {
  const key: Partial<Record<Part, string>> = { hand: 'on', stick: 'blade', cut: 'blade', leap: 'leap', guard: 'shield', called: 'shield', arms: 'on', post: 'blade' };
  for (const [part, k] of Object.entries(key) as [Part, string][]) { const { w, e } = at(part); let seen = false; for (let i = 0; i < 260 && e.part === part; i++) { w.step(REST); w.beats = []; if (e.shows(w)?.keys.join() === k) seen = true; } assert.ok(seen, `${part}: nobody shows him ${k}`); if (part !== 'guard') assert.equal(e.part, part, `${part} is over although he did nothing`); assert.equal(w.over, false); }
});
test('she does what he does, a little later', () => {
  const when = (pad: Partial<Pad>, his: RegExp, hers: RegExp) => { const { w, e } = at('cut'); run(w, 60); const g = e.girl!; let a = -1, b = -1; for (let i = 0; i < 120 && b < 0; i++) { w.step({ ...REST, ...(i === 5 ? pad : {}) }); w.beats = []; if (a < 0 && his.test(w.hero.move)) a = i; if (a >= 0 && hers.test(g.move)) b = i; } return b - a; };
  for (const [pad, his, hers] of [[{ attack: true }, /^cut$/, /^(cut|back)$/], [{ jump: true }, /^crouch$/, /^crouch$/]] as const) { const d = when(pad, his, hers); assert.ok(Math.abs(d - LATE) <= 2, `${d} ticks`); }
  const { w, e } = at('cut'); run(w, 60); run(w, LATE + 12, () => ({ guard: true })); assert.equal(e.girl!.move, 'guard'); run(w, 8); run(w, 40); assert.notEqual(e.girl!.move, 'guard', 'and lets it sink when he does');
});
test('nobody is hurt in this place, whatever he does', () => {
  const { w, e } = at('guard'), l = run(w, 1400); assert.equal(w.hero.hp, 100); assert.ok(e.missed + e.done >= 0); assert.ok(cues(l, 'giggle') >= 2, 'she giggles at him'); assert.equal(e.part, 'called', 'after a few tries it is good'); run(w, 300, i => ({ attack: i % 25 === 0, x: i % 90 < 45 ? 1 : -1 })); assert.equal(w.hero.hp, 100); assert.equal(e.part, 'called'); assert.ok(e.girl!.x > HOME.lets - 200 && e.girl!.x < HOME.wife);
});
test('stick meets stick when he holds his up, and then all three of them are one picture', () => {
  const { w, l } = at('called'); assert.ok(cues(l, 'clack') >= 2); assert.equal(l.filter(b => b.k === 'seen').length, 1); const p = TALES.yard; assert.equal(p.shots[0].pic, 'yard'); assert.ok(p.len < 6, 'a moment, not a speech'); assert.deepEqual(p.notes.filter(n => n.voice).map(n => n.voice), ['wife_laugh'], 'one of them laughs, once');
  assert.ok(TALES.mine1.shots[0].pic === 'yard' && !TALES.mine1.shots.slice(1).some(s => s.pic === 'yard'), 'the first gift takes somebody out of this very picture'); const m = run(w, 160); assert.equal(said(m, 'wife_in'), 1); assert.equal(said(m, 'girl_again'), 1);
});
test('he lays the stick down with the key that will end the last fight, and she lays hers down too', () => {
  const { w, e } = at('called'); run(w, 30, () => ({ guard: true })); assert.ok(e.laid > .2 && e.laid < 1, 'it takes a moment'); run(w, 60); assert.equal(e.laid, 0, 'and he can think better of it'); assert.equal(e.part, 'called');
  const l = run(w, 70, () => ({ guard: true })); assert.equal(e.part, 'down'); l.push(...run(w, 190)); assert.equal(e.part, 'arms'); assert.equal(w.hero.who, 'pair'); assert.equal(e.girl, null); assert.ok(l.every(b => b.k !== 'voice' || b.name === 'girl_again'), 'he holds her, and nobody says a word'); assert.equal(w.yard!.things.filter(t => t.name === 'stick' || t.name === 'twig').length, 2, 'both of them stay where they are');
});
test('he carries her in through the door, and not before', () => {
  const early = at('called'), d = early.w.yard!.get('in')!; early.w.hero.x = d.x; early.w.hero.z = 0; run(early.w, 40, () => ({ z: -1 })); assert.equal(early.w.over, false); assert.equal(early.w.yard!.through, null);
  const { w } = at('arms'), l: Beat[] = []; for (let i = 0; i < 900 && !w.over; i++) { w.step(evening(w, i)); l.push(...w.beats); w.beats = []; } assert.equal(l.filter(b => b.k === 'cleared').length, 1); assert.equal(w.hero.who, 'pair');
});
test('before they go in she wants to know whether she has grown, and it is the player who marks it', () => {
  const { w, e, l } = at('post'), g = e.girl!; assert.equal(e.up, POST.step, 'up on the step before the door'); assert.equal(w.hero.who, 'dad'); assert.equal(g.move, 'tall'); assert.equal(g.face, -1, 'with her back to the stones'); assert.equal(said(l, 'girl_grow'), 0);
  const idle = run(w, 400); assert.equal(e.part, 'post', 'she stands there as long as it takes'); assert.equal(e.mark, 0); assert.equal(said(idle, 'girl_grow'), 1); assert.equal(w.hero.move, 'level');
  const m = run(w, 60, i => ({ attack: i === 0 })); assert.equal(e.mark, 1); assert.equal(cues(m, 'scratch'), 1, 'the sound he will hear so often in his cell'); assert.equal(e.part, 'look');
  const end = run(w, 600); assert.equal(said(end, 'papa_much'), 1, 'the same answer as at the very end'); assert.equal(end.filter(b => b.k === 'voice').length, 1); assert.equal(cues([...m, ...end], 'chime'), POST.marks.length, 'one light for every year'); assert.equal(end.filter(b => b.k === 'cleared').length, 1, 'then they go in'); assert.equal(w.hero.who, 'pair');
});
test('every mark is higher than the last, and in her cell she went on where he had stopped', () => {
  const all = [...POST.marks, ...DEN.grown]; for (let i = 1; i < all.length; i++) assert.ok(all[i] - all[i - 1] >= 3, `${all[i]} is not above ${all[i - 1]}`); assert.equal(DEN.grown.length, 3, 'three years');
  const hold = TALES.hold.notes.filter(n => n.voice).map(n => n.voice); assert.deepEqual(hold.slice(0, 4), ['papa_here', 'girl_grow2', 'papa_much2', 'demon_mine'], 'once more, in his arms');
});
test('whoever presses everything at once gets home as well', () => {
  let s = 9; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, w = new World('home', { seed: 2 }); let hold: Pad = REST;
  for (let i = 0; i < 60 * 240 && !w.over; i++) { if (i % 9 === 0) hold = { x: rnd() < .55 ? 1 : rnd() < .5 ? -1 : 0, z: rnd() < .4 ? -1 : rnd() < .5 ? 1 : 0, attack: rnd() < .4, jump: rnd() < .2, guard: rnd() < .2, rage: rnd() < .1 }; w.step(w.eve!.part === 'called' && w.eve!.t > 900 ? { ...REST, guard: true } : hold); w.beats = []; } assert.ok(w.over, `still in ${w.eve!.part} after four minutes`);
});
