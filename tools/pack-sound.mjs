// After a build: joins the story mode's hundreds of small sound files into a few large ones, so a phone makes a handful of requests. None is larger than the page's host takes in one file.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const MOST = 20 * 1024 * 1024, dir = 'dist/papa/sound/', files = readdirSync(dir).filter(f => f.endsWith('.mp3')).sort(), pack = {}, parts = [[]]; let at = 0;
for (const f of files) { const b = readFileSync(dir + f); if (at + b.length > MOST) { parts.push([]); at = 0; } pack[f.slice(0, -4)] = [at, b.length, parts.length - 1]; parts.at(-1).push(b); at += b.length; }
const list = JSON.parse(readFileSync(dir + 'list.json', 'utf8')); for (const f of files) rmSync(dir + f);
const sizes = parts.map((p, i) => { const all = Buffer.concat(p); writeFileSync(`${dir}all${i}.mp3`, all); return all.length; });
writeFileSync(dir + 'list.json', JSON.stringify({ ...list, pack, sizes })); console.log(`sound: ${files.length} files in ${sizes.length}, ${sizes.map(n => (n / 1e6).toFixed(1)).join(' + ')} MB`);
