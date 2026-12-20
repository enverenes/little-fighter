// Online play over WebRTC (PeerJS free signaling, no server of our own).
// Host-authoritative: the host runs the simulation and streams snapshots;
// the client sends its input intents and just renders what it receives.

import Peer, { type DataConnection } from 'peerjs';
import type { Intent } from './input';
import type { Command } from './characters';

import type { WeaponKind } from './weapons';
export interface FighterSnap {
  id: string; name: string; color: string;
  x: number; z: number; y: number; vx: number; vy: number; facing: 1 | -1;
  hp: number; maxHp: number; mp: number;
  ultimateAge?: number; ultimateX?: number; ultimateZ?: number; ultimateFacing?: 1|-1; slowTicks?: number; prisonTicks?: number;
  ultimateCharge?: number; ultimate?: boolean; powerTicks?: number; bellTicks?: number; bellCast?: number; empowered?: boolean;
  state: string; t: number; freeze: number; weapon: string | null; pickupX?: number; pickupZ?: number;
  gaitPhase?: number; // presentation phase follows authoritative ground travel
  move: Command | null; seg: number; hidden: boolean; armored: boolean;
  inv: number;                                                   // wake-up invincibility ticks
  hit: { n: number; k: number; x: number; y: number } | null;    // last hit record: seq, kind, contact point
  cap?: number;   // recoverable HP ceiling (dark-red bar)
  burn?: number;  // burning ticks left
  xh?: number;    // strikes added to the current multi-hit
  cs?: number;    // ATTACK chain step (the heavy and the launcher share poses with other hits)
  ac?: number;    // jump attacks this jump (the third spikes)
  ch?: number;    // hits taken in the current combo
  cd?: number;    // damage taken in it
}
export interface Snapshot {
  phase: 'select' | 'fight';
  p1Sel: number; p2Sel: number; p1Locked: boolean; p2Locked: boolean; starting: boolean;
  introTimer: number;
  wins: [number, number]; koTimer: number; camX: number; shake: number; combo: [number, number];
  f: [FighterSnap, FighterSnap];
  pr: Array<{ x: number; z: number; y: number; vx: number; radius: number; core: string; glow: string; shape: 'orb' | 'slash'; owner: 0 | 1; caster?: string; kind?: 'orb' | 'dart' | 'falcon' | 'harpoon'; phase?: 'out' | 'reel' | 'back' }>;
  w: Array<{ kind: WeaponKind; x: number; z: number; y: number; vx: number; vy: number; state: 'ground' | 'flying'; spin: number; thrower: -1 | 0 | 1 }>;
  sp: Array<{ x: number; z: number; y: number; life: number; color?: string }>; // legacy: host sends [], guest ignores it
  ev: string[];
}

type Msg = { t: 'i'; i: Intent } | { t: 's'; s: Snapshot };

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PREFIX = 'lf2remake-';

export class Net {
  role: 'host' | 'client' | null = null;
  code = '';
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private queue: Intent[] = [];
  private last: Intent | null = null;

  onState?: (s: Snapshot) => void;
  onConnected?: () => void;
  onClosed?: (reason: string) => void;
  onStatus?: (text: string) => void;

  host(): Promise<string> {
    this.close();
    this.code = Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
    return new Promise((resolve, reject) => {
      const peer = new Peer(PREFIX + this.code);
      this.peer = peer;
      peer.on('open', () => { this.role = 'host'; resolve(this.code); });
      peer.on('error', (err) => { this.onStatus?.(`Error: ${err.type}`); reject(err); });
      peer.on('connection', (conn) => {
        if (this.conn) { conn.close(); return; } // one guest only
        this.wire(conn);
      });
    });
  }

  join(code: string): Promise<void> {
    this.close();
    this.code = code.trim().toUpperCase();
    return new Promise((resolve, reject) => {
      const peer = new Peer();
      this.peer = peer;
      peer.on('error', (err) => { this.onStatus?.(`Error: ${err.type}`); reject(err); });
      peer.on('open', () => {
        const conn = peer.connect(PREFIX + this.code, { reliable: true });
        this.role = 'client';
        this.wire(conn, resolve);
      });
    });
  }

  private wire(conn: DataConnection, onOpen?: () => void) {
    this.conn = conn;
    conn.on('open', () => { onOpen?.(); this.onConnected?.(); });
    conn.on('data', (raw) => {
      const msg = raw as Msg;
      if (msg.t === 'i') this.queue.push(msg.i);
      else if (msg.t === 's') this.onState?.(msg.s);
    });
    conn.on('close', () => this.drop('Opponent disconnected'));
    conn.on('error', () => this.drop('Connection error'));
  }

  private drop(reason: string) {
    if (!this.role) return;
    this.close();
    this.onClosed?.(reason);
  }

  get connected(): boolean {
    return !!this.conn?.open;
  }

  sendIntent(i: Intent) {
    if (this.conn?.open) this.conn.send({ t: 'i', i } satisfies Msg);
  }

  sendState(s: Snapshot) {
    if (this.conn?.open) this.conn.send({ t: 's', s } satisfies Msg);
  }

  /** Host side: one intent per tick; edges are consumed, held keys persist. */
  takeIntent(): Intent {
    if (this.queue.length > 8) this.queue.splice(0, this.queue.length - 8);
    const next = this.queue.shift();
    if (next) { this.last = next; return next; }
    if (!this.last) return { moveX: 0, moveZ: 0, attack: false, jump: false, defend: false, command: null, runX: 0 };
    return { ...this.last, ultimate: false, projectile: false, attack: false, jump: false, command: null, runX: 0 };
  }

  close() {
    this.conn?.close();
    this.peer?.destroy();
    this.conn = null;
    this.peer = null;
    this.role = null;
    this.queue = [];
    this.last = null;
  }
}
