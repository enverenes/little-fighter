// How far the fair player of tests/papa-player.ts gets on a run, and what stops him.
// npx esbuild tools/papa-run.ts --bundle --platform=node --define:import.meta.env={} --outfile=/tmp/run.cjs && node /tmp/run.cjs 40 [marks] [hard 0-2] [arm]
import { goThrough } from '../tests/papa-player';
import type { Hard } from '../src/papa/hard';
import type { Arm } from '../src/papa/world';

const n = +process.argv[2] || 24, had = +(process.argv[3] ?? 0), hard = +(process.argv[4] ?? 1) as Hard, arm = (process.argv[5] ?? 'sword') as Arm;
const all = Array.from({ length: n }, (_, i) => goThrough(i + 1, { marks: had, hard, arm })), by: Record<string, number> = {}, ends: Record<string, number> = {};
for (const r of all) { for (const k in r.by) by[k] = (by[k] ?? 0) + r.by[k] / n; const at = r.won ? 'won' : `${r.run.layer}${r.run.lair ? ' ' + r.run.way!.land + ' keeper' : ' street'}${r.how.startsWith('stuck') ? ' ' + r.how : ''}`; ends[at] = (ends[at] ?? 0) + 1; }
console.log(`marks ${had} hard ${hard} ${arm}: won ${all.filter(r => r.won).length}/${n}, minutes ${(all.reduce((a, r) => a + r.sec, 0) / n / 60).toFixed(1)}, won in ${(all.filter(r => r.won).reduce((a, r) => a + r.sec, 0) / 60 / (all.filter(r => r.won).length || 1)).toFixed(1)}`);
console.log('ends:', Object.entries(ends).sort().map(([k, v]) => `${k} ${v}`).join(', ')); console.log('lost by:', Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
console.log('stage:', Array.from({ length: 10 }, (_, i) => { const l = all.map(r => r.lost[i]).filter(v => v !== undefined); return l.length ? Math.round(l.reduce((a, v) => a + v, 0) / l.length) : '-'; }).join(' '));
