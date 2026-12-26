// How often the fair player of tests/papa-player.ts gets through each part of the story mode, and how long it takes him.
// npx esbuild tools/papa-odds.ts --bundle --platform=node --define:import.meta.env={} --outfile=/tmp/odds.cjs && node /tmp/odds.cjs 40 [part]
import { fight, type Fight } from '../tests/papa-player';
import type { Place } from '../src/papa/world';

const both = ['bell', 'chain'], three = [...both, 'ember'], all = [...three, 'storm'], PARTS: Record<string, [Place, Fight?]> = {
  village: ['village'], wreck: ['wreck'], church: ['church'], flood: ['church', { flood: true }], cells: ['cells'], wheel: ['wheel'], out: ['cells', { out: true, gifts: both }], back: ['cells', { out: false, gifts: both }],
  foundry: ['foundry', { gifts: both }], yoke: ['cells', { out: true, gifts: both, wave: 3 }], stoker: ['foundry', { gifts: both, wave: 4 }], crucible: ['crucible', { gifts: both }], shard: ['crucible', { gifts: both, arm: 'shard' }], stubborn: ['crucible', { gifts: both, stubborn: true }], flooded: ['flooded', { gifts: [...both, 'ember'] }], cold: ['flooded', { gifts: [...both, 'ember'], arm: 'shard' }],
  sea: ['sea', { gifts: all }], drowned: ['sea', { gifts: all, arm: 'anchor' }], child: ['deep', { gifts: all }], anchor: ['deep', { gifts: all, arm: 'anchor' }], song: ['deep', { gifts: all, half: 'song' }],
  bridge: ['bridge', { gifts: three }], span: ['bridge', { gifts: three, arm: 'shard' }], pier: ['pier', { gifts: three }], quill: ['pier', { gifts: three, arm: 'quill' }], plea: ['pier', { gifts: three, half: 'plea' }], mill: ['mill', { gifts: both, arm: 'shard' }], wave: ['mill', { gifts: both, arm: 'shard', wave: 1 }], brawl: ['mill', { gifts: both, arm: 'shard', wave: 2 }], belt: ['mill', { gifts: both, arm: 'shard', wave: 3 }], ram: ['mill', { gifts: both, arm: 'shard', wave: 4 }], sunk: ['sunk', { gifts: ['bell'], wave: 3 }], eel: ['sunk', { gifts: ['bell'], wave: 4 }], bare: ['mill', { gifts: both, wave: 4 }], dark: ['pier', { gifts: three, half: 'dark', arm: 'quill' }], night: ['night'], alley: ['night', { wave: 1 }], march: ['night', { wave: 2 }], arms: ['night', { wave: 3 }], shore: ['night', { wave: 4 }], ruin: ['bridge', { gifts: all, fall: true }], tail: ['bridge', { gifts: all, fall: true, wave: 1 }], gale: ['pier', { gifts: [...three, 'storm'], gale: true }], feathers: ['pier', { gifts: [...three, 'storm'], gale: true, arm: 'quill' }],
};
const n = +process.argv[2] || 24, only = process.argv.slice(3);
for (const [name, [place, opts]] of Object.entries(PARTS)) {
  if (only.length && !only.includes(name)) continue; const r = Array.from({ length: n }, (_, i) => fight(place, i + 1, opts)), won = r.filter(x => x.how === 'cleared' || x.how === 'end'), mean = (v: number[]) => Math.round(v.reduce((a, x) => a + x, 0) / (v.length || 1)), by: Record<string, number> = {};
  for (const x of r) for (const k in x.by) by[k] = (by[k] ?? 0) + x.by[k] / n;
  console.log(name.padEnd(9), `won ${won.length}/${n}`, `stuck ${r.filter(x => x.how === 'stuck').length}`, `sec ${mean(r.map(x => x.sec))}`, `lost ${mean(r.map(x => x.lost))}`, `left ${mean(won.map(x => x.hp))}`, Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' '));
}
