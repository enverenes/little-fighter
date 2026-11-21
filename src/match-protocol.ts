import type { FighterSnap, Snapshot } from './net';
import type { Intent } from './input';
export type QueueMode = '1v1' | '3v3';
export interface Member { id: string; team: 0 | 1; fighter: string }
export interface MatchState { projectiles?: Array<Omit<import('./game').Projectile,'owner'> & {owner:number}>; clones?: Array<FighterSnap & {owner:number; ticks?:number}>; hazards?: Array<Omit<import('./skills').Hazard,'owner'> & {owner:number}>; t: 'state'; snapshot: Snapshot; fighters: FighterSnap[]; members: Member[]; self: number; seconds: number; winner: 0 | 1 | 'draw' | null }
export type ServerMessage = {t:'session'; token:string} | {t:'pong'; at:number} | {t:'connection'; paused:boolean; seconds:number} | {t:'queued'; count:number; needed:number} | {t:'matched'; mode:QueueMode} | MatchState | {t:'ended'; reason:string} | {t:'error'; reason:string};
export type ClientMessage = {t:'resume'; token:string} | {t:'ping'; at:number} | {t:'queue'; mode:QueueMode; fighter:string} | {t:'input'; intent:Intent} | {t:'leave'};
