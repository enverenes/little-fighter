import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matchmaking} from '../src/matchmaking';
import {Match} from '../server/match';
class Socket {
 static OPEN=1;static instances:Socket[]=[];readyState=0;sent:any[]=[];
 onopen?:()=>void;onmessage?:(e:{data:string})=>void;onclose?:(e:{code:number})=>void;onerror?:()=>void;
 constructor(public url:string){Socket.instances.push(this);}
 open(){this.readyState=1;this.onopen?.();}
 message(value:unknown){this.onmessage?.({data:JSON.stringify(value)});}
 send(raw:string){this.sent.push(JSON.parse(raw));}
 close(){this.readyState=3;this.onclose?.({code:1000});}
}
const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
test('client restores a session automatically, emits first state before a fight is drawn, and leaves explicitly',async()=>{
 const oldWS=globalThis.WebSocket,oldLocation=Object.getOwnPropertyDescriptor(globalThis,'location');
 Object.defineProperty(globalThis,'WebSocket',{value:Socket,configurable:true,writable:true});
 Object.defineProperty(globalThis,'location',{value:{hostname:'localhost',port:'5199'},configurable:true});
 const client=new Matchmaking();let matches=0,states=0;client.onMatch=()=>matches++;client.onState=()=>states++;
 try{
  client.join('1v1','ronin');const a=Socket.instances.at(-1)!;a.open();
  assert.equal(a.sent[0].t,'queue');a.message({t:'session',token:'private-token'});a.message({t:'matched',mode:'1v1'});
  const match=new Match('1v1',[{id:'a',team:0,fighter:'ronin'},{id:'b',team:1,fighter:'kade'}]);
  a.message(match.state(0));client.present();assert.equal(states,1);
  a.close();assert.equal(client.reconnecting,true);await delay(800);
  const b=Socket.instances.at(-1)!;assert.notEqual(a,b);b.open();assert.deepEqual(b.sent[0],{t:'resume',token:'private-token'});
  b.message({t:'matched',mode:'1v1'});b.message(match.state(0));assert.equal(client.reconnecting,false);assert.equal(matches,1);
  // Old socket events must not replace the restored session.
  a.message({t:'ended',reason:'stale'});assert.equal(client.active,true);
  client.close();assert.equal(b.sent.at(-1).t,'leave');assert.equal(client.active,false);
 }finally{
  client.close();Object.defineProperty(globalThis,'WebSocket',{value:oldWS,configurable:true,writable:true});
  if(oldLocation)Object.defineProperty(globalThis,'location',oldLocation);else Reflect.deleteProperty(globalThis,'location');
 }
});
