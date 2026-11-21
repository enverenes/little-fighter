import type { Intent } from './input';
import type { QueueMode, ServerMessage, MatchState } from './match-protocol';
import { OnlineSmoothing } from './online-smoothing';

export class Matchmaking {
  private socket: WebSocket | null = null;
  private timeout: ReturnType<typeof setTimeout> | undefined;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private token='';
  private url='';
  private mode:QueueMode='1v1';
  private fighter='';
  private lastReceived=0;
  private deadline=0;
  private suspended=false;
  private smoothing=new OnlineSmoothing();
  active = false;
  searching = false;
  reconnecting=false;
  connectionNotice='';
  latencyMs:number|null=null;
  onStatus?: (text:string) => void;
  onState?: (state:MatchState) => void;
  onMatch?: () => void;
  onEnd?: (reason:string) => void;
  join(mode:QueueMode, fighter:string) {
    this.close();
    const configured = (import.meta as unknown as {env?:Record<string,string>}).env?.VITE_MATCHMAKING_URL;
    const local = ['localhost','127.0.0.1'].includes(location.hostname) && location.port;
    this.url = configured || (local ? `ws://${location.hostname}:8787` : '');
    if (!this.url) { this.onStatus?.('Online matchmaking is not available yet. Please try again later.'); return; }
    this.mode=mode;this.fighter=fighter;this.searching=true;
    this.onStatus?.('Connecting to matchmaking…');this.connect(false);
  }
  private connect(resuming:boolean){
    let socket:WebSocket;
    try{socket=new WebSocket(this.url);}catch{this.lost();return;}
    this.socket=socket;this.lastReceived=performance.now();
    this.timeout=setTimeout(()=>{if(this.socket===socket){this.socket=null;socket.close();this.lost();}},5000);
    socket.onopen=()=>{
      if(this.socket!==socket)return;
      socket.send(JSON.stringify(resuming?{t:'resume',token:this.token}:{t:'queue',mode:this.mode,fighter:this.fighter}));
      clearInterval(this.heartbeat);
      this.heartbeat=setInterval(()=>{
        if(this.socket!==socket)return;
        if(performance.now()-this.lastReceived>6000){this.socket=null;socket.close();this.lost();return;}
        if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({t:'ping',at:performance.now()}));
      },2000);
    };
    socket.onmessage=event=>{
      if(this.socket!==socket)return;
      let message:ServerMessage;try{message=JSON.parse(event.data);}catch{return;}
      this.lastReceived=performance.now();
      if(message.t==='session')this.token=message.token;
      if(message.t==='pong')this.latencyMs=Math.round(Math.max(0,performance.now()-message.at));
      if(message.t==='queued'){clearTimeout(this.timeout);this.onStatus?.(`Finding players · ${message.count} / ${message.needed} ready`);}
      if(message.t==='matched'){
        clearTimeout(this.timeout);this.searching=false;const wasActive=this.active;this.active=true;this.reconnecting=false;this.connectionNotice='';this.deadline=0;
        this.smoothing.clear();if(!wasActive)this.onMatch?.();
      }
      if(message.t==='connection'){this.connectionNotice=message.paused?`Match paused · Waiting for a player (${message.seconds}s)`:'';}
      if(message.t==='state'){this.connectionNotice='';this.smoothing.push(message,performance.now());}
      if(message.t==='ended'||message.t==='error'){
        const playing=this.active;this.close();if(playing)this.onEnd?.(message.reason);else this.onStatus?.(message.reason);
      }
    };
    socket.onclose=event=>{
      if(this.socket!==socket)return;this.socket=null;
      if(event.code===1008||event.code===1013||event.code===1001){const playing=this.active;this.close();const reason=event.code===1001?'Server restarting. Please queue again.':event.code===1013?'Server is full. Please try again shortly.':'Connection rejected. Please try again.';if(playing)this.onEnd?.(reason);else this.onStatus?.(reason);return;}
      this.lost();
    };
    socket.onerror=()=>{}; // close/timeout handles errors exactly once.
  }
  private lost(){
    clearTimeout(this.timeout);clearInterval(this.heartbeat);clearTimeout(this.retry);
    if(!this.active||!this.token){this.close();this.onStatus?.('Could not connect. Please try again.');return;}
    if(!this.deadline)this.deadline=Date.now()+15000;
    if(Date.now()>=this.deadline){this.close();this.onEnd?.('The reconnect window has ended. Please queue again.');return;}
    this.reconnecting=true;this.connectionNotice='Connection lost · Reconnecting…';
    if(!this.suspended)this.retry=setTimeout(()=>this.connect(true),700);
  }
  /** Called by the render loop; no prediction can change authoritative hit detection. */
  present(){if(this.active&&!this.reconnecting){const state=this.smoothing.sample(performance.now());if(state)this.onState?.(state);}}
  suspend(){
    if(!this.active||this.suspended)return;this.suspended=true;
    const old=this.socket;this.socket=null;old?.close();this.lost();
  }
  resume(){if(!this.suspended)return;this.suspended=false;if(this.active)this.lost();}
  sendIntent(intent:Intent) { if(this.active&&!this.reconnecting&&!this.connectionNotice&&this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify({t:'input',intent})); }
  close() {
    const old=this.socket;this.socket=null;clearTimeout(this.timeout);clearTimeout(this.retry);clearInterval(this.heartbeat);
    this.active=false;this.searching=false;this.reconnecting=false;this.suspended=false;this.token='';this.deadline=0;this.connectionNotice='';this.latencyMs=null;this.smoothing.clear();
    if(old?.readyState===WebSocket.OPEN)old.send(JSON.stringify({t:'leave'}));old?.close();
  }
}
