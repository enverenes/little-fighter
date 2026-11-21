// Bundle tools/story-playtest.ts and run it in node. Usage: npm run playtest:story -- [options]
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`Bot playtest of the whole Story campaign (headless, about 10-30 s per run).
  --difficulty journey|veteran|tempest   (default journey)
  --skill easy|normal|hard|crazy         bot playing your fighter (default hard)
  --runs N                               (default 4)
  --hero N                               roster index of your fighter (default 0)
  --real                                 let the bot lose and retry instead of counting health bars
  --json                                 full per-area numbers
Compare before/after a balance change; bots are weaker than people in crowds.`);
  process.exit(0);
}
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const env = { ...process.env, PT_DIFFICULTY: opt('difficulty', 'journey'), PT_SKILL: opt('skill', 'hard'), PT_RUNS: opt('runs', '4'), PT_HERO: opt('hero', '0'),
  PT_REAL: args.includes('--real') ? '1' : '', PT_JSON: args.includes('--json') ? '1' : '' };
const dir = await mkdtemp(join(tmpdir(), 'little-fighter-playtest-'));
try {
  const out = join(dir, 'story-playtest.mjs');
  await build({ entryPoints: ['tools/story-playtest.ts'], bundle: true, platform: 'node', format: 'esm', define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'warning' });
  const result = spawnSync(process.execPath, ['--no-warnings', out], { stdio: 'inherit', env });
  process.exitCode = result.status ?? 1;
} finally { await rm(dir, { recursive: true, force: true }); }
