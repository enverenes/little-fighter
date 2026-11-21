import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
const port=18787;
const server=spawn(process.execPath,['server-dist/index.mjs'],{env:{...process.env,NODE_ENV:'test',ALLOWED_ORIGINS:'https://test.invalid',PORT:String(port),RECONNECT_GRACE_MS:'2500'},stdio:['ignore','pipe','inherit']});
const clients=[];
function until(check,timeout=8000){return new Promise((resolve,reject)=>{const start=Date.now();const poll=setInterval(()=>{if(check()){clearInterval(poll);resolve();}else if(Date.now()-start>timeout){clearInterval(poll);reject(new Error('Timed out'));}},20);});}
async function connect(message,origin='https://test.invalid'){
 const ws=new WebSocket(`ws://127.0.0.1:${port}`,{origin}),messages=[];clients.push(ws);
 ws.on('message',raw=>messages.push(JSON.parse(raw)));await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
 if(message)ws.send(JSON.stringify(message));return{ws,messages};
}
const queue=mode=>connect({t:'queue',mode,fighter:'ronin'});
try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(new Error('Server failed')));});
 const first=await queue('1v1');await until(()=>first.messages.some(x=>x.t==='queued'&&x.needed===2));
 const six=[];for(let i=0;i<5;i++)six.push(await queue('3v3'));
 await until(()=>six[0].messages.some(x=>x.t==='queued'&&x.count===5));assert.ok(!six[0].messages.some(x=>x.t==='matched'));
 six.push(await queue('3v3'));await until(()=>six.every(c=>c.messages.some(x=>x.t==='state')));
 const states=six.map(c=>c.messages.find(x=>x.t==='state'));assert.equal(new Set(states.map(s=>s.self)).size,6);states.forEach(s=>{assert.equal(s.fighters.length,6);assert.equal(s.members.filter(m=>m.team===0).length,3);});
 const second=await queue('1v1');await until(()=>second.messages.some(x=>x.t==='state'));assert.equal(second.messages.find(x=>x.t==='state').fighters.length,2);
 const token=six[0].messages.find(x=>x.t==='session').token;
 six[0].ws.terminate();await until(()=>six[1].messages.some(x=>x.t==='connection'&&x.paused));
 const last=six[1].messages.filter(x=>x.t==='state').at(-1);
 const invalid=await connect({t:'resume',token:'wrong-token'});await until(()=>invalid.messages.some(x=>x.t==='error'));assert.ok(!invalid.messages.some(x=>x.t==='matched'));
 const restored=await connect({t:'resume',token});await until(()=>restored.messages.some(x=>x.t==='state'));
 const rs=restored.messages.find(x=>x.t==='state');assert.equal(rs.self,states[0].self);assert.deepEqual(rs.members,states[0].members);assert.equal(rs.seconds,last.seconds);
 assert.ok(!six[1].messages.some(x=>x.t==='ended'));
 restored.ws.terminate();await until(()=>six.slice(1).every(c=>c.messages.some(x=>x.t==='ended')));
 assert.ok(!first.messages.some(x=>x.t==='ended'));
 const expired=await connect({t:'resume',token});await until(()=>expired.messages.some(x=>x.t==='error'));
 const ping=123;first.ws.send(JSON.stringify({t:'ping',at:ping}));await until(()=>first.messages.some(x=>x.t==='pong'&&x.at===ping));
 second.ws.send(JSON.stringify({t:'leave'}));await until(()=>first.messages.some(x=>x.t==='ended'));
 const denied=await connect(null,'https://not-allowed.invalid');await until(()=>denied.ws.readyState===WebSocket.CLOSED);
 assert.equal(denied.messages.length,0);
 const health=await fetch(`http://127.0.0.1:${port}/health`).then(r=>r.json());assert.equal(health.matches,0);assert.equal(health.queued,0);
 console.log('PASS: 1v1/3v3 isolation, six unique slots, reconnect restores identity, pause freezes clock, invalid/expired token rejection, cumulative timeout, explicit leave, ping, origin restriction and cleanup.');
}finally{for(const ws of clients)ws.terminate();server.kill('SIGTERM');}
