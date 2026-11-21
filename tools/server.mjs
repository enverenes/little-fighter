import {build} from 'esbuild';
import {spawn} from 'node:child_process';
await build({entryPoints:['server/index.ts'],bundle:true,platform:'node',format:'esm',packages:'external',outfile:'server-dist/index.mjs'});
if(!process.argv.includes('--build')){
 const child=spawn(process.execPath,['server-dist/index.mjs'],{stdio:'inherit'});
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
 child.on('exit',code=>process.exitCode=code??1);
}
