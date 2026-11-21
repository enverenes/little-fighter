import { build } from 'esbuild';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const directory = await mkdtemp(join(tmpdir(), 'little-fighter-tests-'));
try {
  const files=(await readdir('tests')).filter(f=>f.endsWith('.test.ts'));
  await build({entryPoints:files.map(f=>'tests/'+f),bundle:true,platform:'node',format:'cjs',define:{'import.meta.env':'{}'},outdir:directory,outExtension:{'.js':'.cjs'}});
  const result = spawnSync(process.execPath,['--test',...files.map(f=>join(directory,f.replace('.ts','.cjs')))],{stdio:'inherit'});
  process.exitCode = result.status ?? 1;
} finally { await rm(directory,{recursive:true,force:true}); }
