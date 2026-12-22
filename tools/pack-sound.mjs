// After a build: joins the story mode's ~200 small sound files into one, so a phone makes one request instead of 200.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const dir = 'dist/papa/sound/', files = readdirSync(dir).filter(f => f.endsWith('.mp3')).sort(), parts = files.map(f => readFileSync(dir + f)), pack = {}; let at = 0;
files.forEach((f, i) => { pack[f.slice(0, -4)] = [at, parts[i].length]; at += parts[i].length; });
const list = JSON.parse(readFileSync(dir + 'list.json', 'utf8')); for (const f of files) rmSync(dir + f);
writeFileSync(dir + 'all.mp3', Buffer.concat(parts)); writeFileSync(dir + 'list.json', JSON.stringify({ ...list, pack })); console.log(`sound: ${files.length} files in one, ${(at / 1e6).toFixed(1)} MB`);
