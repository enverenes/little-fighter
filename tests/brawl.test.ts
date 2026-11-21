import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, WORLD_W, Z_MIN, Z_MAX } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { MATCHES } from '../src/preferences';
import { brawlSlots, wraithDef, bossDef, pickTarget, WAVES, MATCH_LABEL, MATCH_HINT } from '../src/brawl';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('brawl line-ups: team sizes, you first, and everyone on screen from the start', () => {
  const teams = { '2v2': [0, 0, 1, 1], '1v3': [0, 1, 1, 1], ffa: [0, 1, 2, 3], '3v3': [0, 0, 0, 1, 1, 1] } as const;
  for (const [kind, want] of Object.entries(teams)) {
    for (let seed = 1; seed < 30; seed++) {
      const slots = brawlSlots(kind as keyof typeof teams, def('kade'), seeded(seed));
      assert.deepEqual(slots.map((s) => s.team), want, kind);
      assert.equal(slots[0].def.id, 'kade'); assert.ok(slots[0].human && slots.slice(1).every((s) => !s.human));
      const xs = slots.map((s) => s.x);
      assert.ok(Math.max(...xs) - Math.min(...xs) <= 600, `${kind}: starts within one screen`);
      assert.ok(slots.every((s) => s.x > 0 && s.x < WORLD_W && s.z >= Z_MIN && s.z <= Z_MAX));
      // Four fighters never repeat a character; in 3v3 the one repeat wears its alternate colours
      const ids = slots.map((s) => s.def.id);
      if (slots.length <= CHARACTERS.length) assert.equal(new Set(ids).size, ids.length, kind);
      const seen = new Set<string>();
      for (const s of slots) { if (seen.has(s.def.id)) assert.equal(s.color, s.def.altColor); seen.add(s.def.id); }
    }
  }
});

test('every match type has a label and a hint for the picker', () => {
  for (const m of MATCHES) { assert.ok(MATCH_LABEL[m]); assert.ok(MATCH_HINT[m]); }
});

test('the stage: five waves that end with the Tide Lord; wraiths are fragile and never cast', () => {
  assert.equal(WAVES.length, 5);
  assert.ok(WAVES[WAVES.length - 1].some((s) => s.role === 'boss'));
  assert.ok(WAVES.some((w) => w.some((s) => s.role === 'champion')));
  for (const c of CHARACTERS) {
    const w = wraithDef(c), b = bossDef(c);
    assert.ok(w.maxHp < c.maxHp * 0.5 && b.maxHp > c.maxHp * 1.5);
    assert.equal(w.mpRegen, 0);
    assert.ok(w.name.includes(c.name));
  }
  const wraith = new Fighter('W', wraithDef(def('kaito')), 500, 400, 1);
  wraith.mp = 0;
  for (let i = 0; i < 300; i++) wraith.update(EMPTY_INTENT);
  wraith.update({ ...EMPTY_INTENT, command: { dir: 'right', trigger: 'attack' } });
  assert.notEqual(wraith.state, 'special', 'no energy, no specials');
});

test('bots choose nearby rivals independently and stick with a target instead of flip-flopping', () => {
  const you = new Fighter('You', def('ronin'), 500, 400, 1), ally = new Fighter('Ally', def('sora'), 520, 440, 1);
  const a = new Fighter('A', def('kade'), 700, 400, -1), b = new Fighter('B', def('kaito'), 720, 440, -1);
  const team = new Map([[you, 0], [ally, 0], [a, 1], [b, 1]]);
  const rivals = (x: Fighter, y: Fighter) => team.get(x) !== team.get(y);
  const targets = new Map<Fighter, Fighter>();
  const all = [you, ally, a, b];
  const ta = pickTarget(a, all, rivals, targets)!, tb = pickTarget(b, all, rivals, targets)!;
  assert.ok(rivals(a, ta) && rivals(b, tb));
  assert.equal(ta,ally);assert.equal(tb,ally,'crowds may chase the same nearby fighter');
  // A small shuffle does not make it switch
  ally.x = 505;
  assert.equal(pickTarget(a, all, rivals, targets), ta);
  // A downed target is dropped
  ta.hp = 0;
  assert.notEqual(pickTarget(a, all, rivals, targets), ta);
});

test('every member of a gang can target the same lone fighter', () => {
  const you = new Fighter('You', def('ronin'), 500, 400, 1);
  const gang = [560, 620, 700].map((x, i) => new Fighter(`G${i}`, def('kade'), x, 400, -1));
  const targets = new Map<Fighter,Fighter>();
  for(const f of gang)assert.equal(pickTarget(f,[you,...gang],(a,b)=>a===you||b===you,targets),you);
  assert.equal(targets.size,3);
});
