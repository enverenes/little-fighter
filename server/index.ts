import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { Lobby } from './lobby';
import { Match, validIntent } from './match';
import { ReconnectBudget } from './reconnect';
import { CHARACTERS } from '../src/characters';
import type { ServerMessage, QueueMode } from '../src/match-protocol';

const port=Number(process.env.PORT||8787);
const origins=process.env.ALLOWED_ORIGINS?.split(',').map(x=>x.trim()).filter(Boolean);
if(process.env.NODE_ENV==='production'&&!origins?.length)throw new Error('Production requires ALLOWED_ORIGINS.');
const grace=process.env.NODE_ENV==='test'?Number(process.env.RECONNECT_GRACE_MS||15000):15000;
const log=(event:string,fields:Record<string,unknown>={})=>console.log(JSON.stringify({at:new Date().toISOString(),event,...fields}));
const lobby=new Lobby();
type Client={socket:WebSocket;token:string;match:Match|null;alive:boolean;rate:number;budget:ReconnectBudget;created:number};
const clients=new Map<string,Client>();
const matches=new Set<Match>();
let stopping=false,tickMs=0;
// Optional: STATIC_DIR serves the built web game from this same origin, so browser players need one
// link and the socket is same-origin. Unset (the default), only /health answers.
const staticDir=process.env.STATIC_DIR?resolve(process.env.STATIC_DIR):null;
const TYPES:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.ico':'image/x-icon',
  '.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'};
async function serveStatic(req:IncomingMessage,res:ServerResponse):Promise<boolean>{
  if(!staticDir||(req.method!=='GET'&&req.method!=='HEAD'))return false;
  let path:string;try{path=decodeURIComponent((req.url||'/').split('?')[0]);}catch{return false;}
  let file=resolve(staticDir,'.'+(path.endsWith('/')?path+'index.html':path));
  if(file!==staticDir&&!file.startsWith(staticDir+sep))return false; // never outside the build
  try{
    let info=await stat(file);
    if(info.isDirectory()){file=join(file,'index.html');info=await stat(file);}
    const body=await readFile(file),ext=extname(file).toLowerCase();
    const hashed=file.startsWith(join(staticDir,'assets')+sep);
    res.writeHead(200,{'Content-Type':TYPES[ext]??'application/octet-stream','Content-Length':body.length,
      'Cache-Control':ext==='.html'?'no-cache':hashed?'public, max-age=31536000, immutable':'public, max-age=3600'});
    res.end(req.method==='HEAD'?undefined:body);
    return true;
  }catch{return false;}
}
const server=createServer((req,res)=>{
  if(req.url!=='/health'&&staticDir){
    void serveStatic(req,res).then(done=>{if(!done&&!res.headersSent){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Not found');}});
    return;
  }
  const ok=req.url==='/health'&&!stopping;
  res.writeHead(ok?200:req.url==='/health'?503:404,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(ok?{ok:true,connections:wss.clients.size,matches:matches.size,queued:lobby.tickets.length,tickMs}: {ok:false}));
});
const wss=new WebSocketServer({server,maxPayload:4096});
function send(id:string,data:ServerMessage){const socket=clients.get(id)?.socket;if(socket?.readyState===WebSocket.OPEN&&socket.bufferedAmount<256000)socket.send(JSON.stringify(data));}
function broadcastQueues(){for(const t of lobby.tickets)send(t.id,{t:'queued',count:lobby.count(t.mode),needed:t.mode==='1v1'?2:6});}
function end(match:Match,reason:string){matches.delete(match);for(const m of match.members){const c=clients.get(m.id);if(c)c.match=null;send(m.id,{t:'ended',reason});}log('match_ended',{reason,matches:matches.size});}
function remove(id:string,reason='A player left. Match cancelled; return to the queue.'){
  lobby.remove(id);const c=clients.get(id);if(c?.match)end(c.match,reason);clients.delete(id);broadcastQueues();
}
function paused(match:Match){return match.members.some(m=>clients.get(m.id)?.budget.disconnected);}
wss.on('connection',(socket,req)=>{
  if(stopping || wss.clients.size>300){socket.close(1013,'Server full');return;}
  if(origins && !origins.includes(req.headers.origin||'')){socket.close(1008,'Origin not allowed');return;}
  let id:string=randomUUID();
  clients.set(id,{socket,token:randomUUID(),match:null,alive:true,rate:0,budget:new ReconnectBudget(grace),created:Date.now()});
  socket.on('pong',()=>{const c=clients.get(id);if(c?.socket===socket)c.alive=true;});
  socket.on('message',raw=>{
    let c=clients.get(id);if(!c||c.socket!==socket)return;
    if(++c.rate>180){remove(id,'A connection exceeded the message limit.');socket.close(1008,'Too many messages');return;}
    let msg:any;try{msg=JSON.parse(raw.toString());}catch{remove(id);socket.close(1008,'Invalid JSON');return;}
    if(msg?.t==='resume' && !c.match && !lobby.tickets.some(t=>t.id===id)){
      const previous=typeof msg.token==='string'?Array.from(clients).find(([key,value])=>key!==id&&value.token===msg.token):undefined;
      if(!previous||!previous[1].match||!previous[1].budget.resume(Date.now())){send(id,{t:'error',reason:'The reconnect window has ended. Please join the queue again.'});return;}
      clients.delete(id);id=previous[0];c=previous[1];const old=c.socket;c.socket=socket;c.alive=true;c.rate=0;old.terminate();
      // Keep the bearer token stable: a dropped acknowledgement must not lock out its owner.
      send(id,{t:'session',token:c.token});send(id,{t:'matched',mode:c.match!.mode});
      c.match!.clearInputs();send(id,c.match!.state(c.match!.members.findIndex(m=>m.id===id)));log('player_reconnected');
    } else if(msg?.t==='ping'&&Number.isFinite(msg.at)){send(id,{t:'pong',at:msg.at});}
    else if(msg?.t==='queue'&&!c.match){
      if(!['1v1','3v3'].includes(msg.mode)||!CHARACTERS.some(f=>f.id===msg.fighter)){send(id,{t:'error',reason:'Choose a valid mode and fighter.'});return;}
      send(id,{t:'session',token:c.token});lobby.join({id,mode:msg.mode,fighter:msg.fighter});
      const members=lobby.take(msg.mode as QueueMode);
      if(members){const match=new Match(msg.mode,members);matches.add(match);for(const m of members){const member=clients.get(m.id)!;member.match=match;member.budget=new ReconnectBudget(grace);send(m.id,{t:'matched',mode:msg.mode});}log('match_started',{mode:msg.mode,matches:matches.size});}
      broadcastQueues();
    } else if(msg?.t==='input'&&c.match&&!paused(c.match)){const intent=validIntent(msg.intent);if(intent)c.match.input(c.match.members.findIndex(m=>m.id===id),intent);}
    else if(msg?.t==='leave'){remove(id);socket.close(1000);}
  });
  socket.on('close',()=>{
    const c=clients.get(id);if(!c||c.socket!==socket)return;
    if(c.match&&!stopping){c.budget.disconnect(Date.now());c.match.clearInputs();log('player_disconnected');}
    else remove(id);
  });
  socket.on('error',()=>socket.terminate());
});
let frame=0;
const simulation=setInterval(()=>{
  const start=performance.now(),now=Date.now();frame++;
  for(const [id,c] of clients){
    if(c.budget.disconnected&&c.budget.left(now)<=0){remove(id,'A player could not reconnect in time. Match cancelled.');c.socket.terminate();}
    else if(!c.match&&!lobby.tickets.some(t=>t.id===id)&&now-c.created>30000){clients.delete(id);c.socket.close(1000,'Idle connection');}
  }
  for(const match of matches){
    if(paused(match)){
      if(frame%30===0){const seconds=Math.ceil(Math.min(...match.members.map(m=>{const c=clients.get(m.id)!;return c.budget.disconnected?c.budget.left(now):Infinity;}))/1000);for(const m of match.members)send(m.id,{t:'connection',paused:true,seconds});}
      continue;
    }
    match.tick();if(match.winner!==null&&match.ticks-match.endedAt>300){end(match,'Match complete. Enter the queue to play again.');continue;}
    if(match.ticks%3===0)match.members.forEach((m,i)=>send(m.id,match.state(i)));
  }
  tickMs=Math.round((performance.now()-start)*100)/100;
},1000/60);
const rates=setInterval(()=>{for(const c of clients.values())c.rate=0;},1000);
const heartbeat=setInterval(()=>{for(const c of clients.values()){if(c.budget.disconnected)continue;if(!c.alive){c.socket.terminate();continue;}c.alive=false;c.socket.ping();}},5000);
// HOST=127.0.0.1 keeps it off the network (a tunnel on this machine can still reach it); unset, all interfaces
const host=process.env.HOST||undefined;
server.listen(port,host,()=>log('listening',{port,host:host??'all',static:!!staticDir}));
const stop=()=>{if(stopping)return;stopping=true;clearInterval(simulation);clearInterval(rates);clearInterval(heartbeat);for(const c of clients.values())c.socket.close(1001,'Server restarting');wss.close();server.close();setTimeout(()=>{for(const socket of wss.clients)socket.terminate();},1000).unref();};
process.on('SIGTERM',stop);process.on('SIGINT',stop);
