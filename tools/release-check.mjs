import {loadEnv} from 'vite';
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const env={...loadEnv('production',process.cwd(),'VITE_'),...process.env};
const offline=process.argv.includes('--offline');
let failed=false;
function check(ok,label){console.log(`${ok?'PASS':'BLOCKED'}: ${label}`);if(!ok)failed=true;}
if(!offline){
 let valid=false;try{const u=new URL(env.VITE_MATCHMAKING_URL);valid=u.protocol==='wss:'&&!['localhost','127.0.0.1','::1','[::1]'].includes(u.hostname)&&!u.hostname.endsWith('.example')&&!u.hostname.includes('your-domain')&&!u.username&&!u.password;}catch{}
 check(valid,'Online release requires a real public VITE_MATCHMAKING_URL using wss://');
}
for(const file of ['public/sprites/kade-unarmed/punch-v3.png','public/sprites/kade-unarmed/motion-v2.png','public/arenas/tidegate-pixel-v2.png','CREDITS.md'])check(existsSync(file),`Required asset: ${file}`);
for(const task of ['check','test','build','server:build']){
 const r=spawnSync('npm',['run',task],{stdio:'inherit'});check(r.status===0,task);if(r.status!==0)break;
}
console.log('Manual release gates: signed packages, physical-device testing, store privacy disclosures, live-server/load tests. This command cannot certify them.');
process.exitCode=failed?1:0;
