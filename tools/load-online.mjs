// Local synthetic load only; this does not measure internet or phone latency.
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
import assert from 'node:assert/strict';
const count=Number(process.env.LOAD_PLAYERS||30),seconds=Number(process.env.LOAD_SECONDS||10);
if(!Number.isInteger(count)||count<6||count>120||count%6||seconds<3||seconds>120)throw new Error('Use 6–120 players (multiple of six), 3–120 seconds.');
const port=18788,clients=[],pings=[],ticks=[];
const child=spawn(process.execPath,['server-dist/index.mjs'],{env:{...process.env,PORT:String(port),NODE_ENV:'test',ALLOWED_ORIGINS:'https://load.invalid'},stdio:['ignore','pipe','inherit']});
let input,monitor;let matched=0,states=0,errors=0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('exit',()=>reject(new Error('Test server exited')));});
 for(let i=0;i<count;i++){
  const ws=new WebSocket(`ws://127.0.0.1:${port}`,{origin:'https://load.invalid'});clients.push(ws);
  ws.on('error',()=>errors++);ws.on('message',raw=>{const m=JSON.parse(raw);if(m.t==='matched')matched++;if(m.t==='state')states++;if(m.t==='pong')pings.push(Date.now()-m.at);if(m.t==='error'||m.t==='ended')errors++;});
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  ws.send(JSON.stringify({t:'queue',mode:'3v3',fighter:['ronin','kaito','bastion','kade','sora','isana'][i%6]}));
 }
 let frame=0;
 input=setInterval(()=>{frame++;clients.forEach((ws,i)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({t:'input',intent:{moveX:Math.floor(frame/60)%2?1:-1,moveZ:0,runX:0,attack:frame%12===0,jump:frame%90===0,defend:false,command:null,ultimate:frame%180===0}}));});},1000/60);
 monitor=setInterval(()=>{for(const ws of clients)if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({t:'ping',at:Date.now()}));},1000);
 for(let i=0;i<seconds;i++){await sleep(1000);const h=await fetch(`http://127.0.0.1:${port}/health`).then(r=>r.json());ticks.push(h.tickMs);}
 assert.equal(matched,count);assert.equal(errors,0);assert.ok(states>=count*seconds*10,'Snapshot delivery dropped below 10/sec/client');
 pings.sort((a,b)=>a-b);
 console.log(JSON.stringify({players:count,matches:count/6,seconds,states,errors,localPingP95Ms:pings[Math.floor(pings.length*.95)],largestSampledTickMs:Math.max(...ticks),note:'Local synthetic smoke, not a hosting capacity guarantee.'},null,2));
}finally{clearInterval(input);clearInterval(monitor);for(const ws of clients)ws.terminate();child.kill('SIGTERM');}
