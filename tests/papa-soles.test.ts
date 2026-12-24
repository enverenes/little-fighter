// What he and the boy walk on (soles.ts), and whether what is about to happen is heard early enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REST, World, type Beat, type Place } from '../src/papa/world';
import { TIDE } from '../src/papa/causeway';
import { LEFT, MAST, type Ebb } from '../src/papa/ebb';
import { GIVES, GUST } from '../src/papa/frost';
import { GROUND, underfoot, type Foot } from '../src/papa/soles';
import { IRON } from '../src/papa/rails';
import { CLAW } from '../src/papa/rise';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number> };
const FEET: readonly Foot[] = ['step', 'runstep', 'land', 'roll', 'bare', 'patter'];

test('every place knows what its ground sounds like, and every note of it is recorded', () => {
  for (const [place, ground] of Object.entries(GROUND)) for (const [foot, notes] of Object.entries(ground)) { assert.ok(FEET.includes(foot as Foot), foot); assert.ok(notes!.length, `${place}: ${foot} is silent`); for (const [cue, level, pitch] of notes!) { assert.ok(cue in list.takes, `${place}: no recording ${cue}`); assert.ok(level > 0 && level < 3 && pitch > .5 && pitch < 2, `${place}: ${cue}`); } }
});
test('wood, wet stones, rubble, snow and sand are not the stones of the village', () => {
  const heard = new Set<string>(); for (const p of ['village', 'wreck', 'causeway', 'vein', 'frost', 'ebb'] as Place[]) for (const f of ['step', 'runstep', 'land', 'roll'] as const) heard.add(`${f} ${JSON.stringify(underfoot(p, f) ?? f)}`); assert.equal(heard.size, 24);
  for (const p of ['gate', 'rails', 'vein', 'frost', 'ebb'] as Place[]) for (const f of ['bare', 'patter']) assert.ok(underfoot(p, f), `${p}: nobody hears the boy`); assert.equal(underfoot('frost', 'slash'), undefined, 'and only feet');
});
test('what is going to hurt him is heard at least forty ticks before', () => { for (const [what, ticks] of [['the wave', TIDE.breath], ['the mast', MAST.wait], ['the gust', GUST.heard], ['the ice', GIVES], ['the iron over the rails', IRON.warns], ['the claw', Math.min(...CLAW.gathers)]] as const) assert.ok(ticks >= 40, `${what}: ${ticks}`); });
test('while he drags somebody over the sand he keeps hold of him: no rattle of cloth, and his back moves', () => {
  const q = LEFT[0], w = new World('ebb', { seed: 5, gifts: ['bell'] }), e = w.stretch as Ebb, h = w.hero; h.x = q.x + 20; h.z = q.z; w.cam = Math.max(0, h.x - 300); w.lad!.a.x = h.x + 30; w.set(h, 'idle'); const l: Beat[] = []; let longest = 0;
  for (let i = 0; i < 120 && !e.friends; i++) { w.step({ ...REST, attack: true }); l.push(...w.beats); w.beats = []; if (h.move === 'drag') longest = Math.max(longest, h.step * 100 + h.t); } assert.ok(e.left[0].held || e.friends > 0); assert.ok(l.filter(b => b.k === 'cue' && b.name === 'cloth').length < 12); assert.ok(longest > 4, 'the pictures of dragging go on');
});
