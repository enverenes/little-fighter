// What splashes, burns and flies: dots of one size, all in the net of the picture, and seen in the light of the place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { nets, on, patch, TONES } from '../src/papa/ink';
import { AIR, tonesIn, type Sky } from '../src/papa/shine';

const fx = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')).fx as Record<string, number[]>, code = readdirSync('src/papa').filter(f => f.endsWith('.ts')).map(f => [f, readFileSync('src/papa/' + f, 'utf8')] as const);
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), grey = (h: string) => { const [r, g, b] = rgb(h); return r * .3 + g * .59 + b * .11; }, SKIES = Object.keys(AIR) as Sky[];
/** The parts of a call, without falling over the commas inside them. */
const parts = (s: string, from: number) => { const out = ['']; for (let i = from, deep = 0; ; i++) { const c = s[i]; if ('([{'.includes(c)) deep++; if (')]}'.includes(c) && --deep < 0) return out.map(q => q.trim()); if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } };

test('every burst is drawn from its first picture to its last, and nobody sets off one there is none of', () => {
  const many = new Map<string, number[]>(); for (const n of Object.keys(fx)) { const [strip, i] = n.split('.'); many.set(strip, [...many.get(strip) ?? [], +i]); } for (const [strip, l] of many) assert.deepEqual(l.sort((a, b) => a - b), l.map((_, i) => i), strip);
  let calls = 0; for (const [f, s] of code) for (const m of s.matchAll(/flares\.(?:add\(|put\(\w+, )'(\w+)'/g)) { calls++; assert.ok(many.has(m[1] + '1a') || many.has(m[1] + '3a'), `${f}: ${m[1]}`); } assert.ok(calls > 120, `${calls}`);
});
test('a dot never lies half across the net, and what lies on the ground keeps its place while the picture goes over it', () => {
  for (let cam = 0; cam < 9; cam += .5) { nets(cam); for (const x of [40, 40.3, 40.5, 40.9]) { const at = on(x - cam) + cam; nets(0); assert.equal(at, on(x), `${x} at ${cam}`); nets(cam); } }
  const got: number[][] = [], c = { fillRect: (...a: number[]) => got.push(a) } as unknown as CanvasRenderingContext2D; nets(.5); patch(c, 10.2, 7.4, .3, .2); patch(c, 9.9, 7, 4.6, 2.4); assert.deepEqual(got, [[10.5, 7, 1, 1], [9.5, 7, 5, 2]]); nets(0);
});
test('nothing painted by the code is thinner than a dot', () => {
  for (const [f, s] of code) for (const m of s.matchAll(/fillRect\(/g)) { const a = parts(s, m.index! + m[0].length); if (a.length === 4) for (const v of a.slice(2)) assert.ok(!/^-?\d*\.\d+$|1 \/ FINE|[?:] \.\d/.test(v), `${f}: fillRect(${a.join(', ')})`); }
});
test('dust has the colours of the ground it comes from, and water those of the sky over it', () => {
  for (const s of SKIES) for (const of of ['sea', 'tide', 'smoke', 'soot', 'wood', 'cold'] as const) { const t = tonesIn(TONES[of], s, of); assert.equal(t.length, 5); for (const [i, h] of t.entries()) { assert.match(h, /^#[0-9a-f]{6}$/, `${s} ${of}`); if (i) assert.ok(grey(h) < grey(t[i - 1]), `${s} ${of}: ${t}`); } }
  const smoke = (s: Sky) => rgb(tonesIn(TONES.smoke, s, 'smoke')[1]), sea = (s: Sky) => rgb(tonesIn(TONES.sea, s, 'sea')[1]); { const [r, , b] = smoke('rails'); assert.ok(r > b * 1.3, 'the boards of the wagon'); } { const [r, , b] = smoke('pier'); assert.ok(b > r * 1.1, 'the stones by night'); }
  { const [r, g, b] = sea('pier'); assert.ok(b > g && r > g, 'violet under a violet sky'); } { const cold = (s: Sky, n: number) => rgb(tonesIn(TONES.cold, s, 'cold')[n]); for (const s of ['crucible', 'foundry', 'home'] as const) { const [r, , b] = cold(s, 1); assert.ok(r > b * 1.2, `${s}: steel in front of a fire flashes warm`); } for (const s of ['church', 'pier', 'raft'] as const) { const [r, , b] = cold(s, 1); assert.ok(b > r * 1.1, `${s}: and cold at night`); } for (const s of SKIES) assert.ok(grey(tonesIn(TONES.cold, s, 'cold')[0]) > 190, `${s}: white at the heart`); } { const [r, g, b] = sea('reeds'); assert.ok(g > r && g > b, 'green in the reeds'); } for (const s of SKIES) assert.ok(grey(tonesIn(TONES.smoke, s, 'smoke')[1]) > grey(tonesIn(TONES.soot, s, 'soot')[1]), `${s}: soot is darker than dust`);
});
