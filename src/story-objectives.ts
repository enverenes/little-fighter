import type { WaveSpawn } from './brawl';
import type { RouteId } from './campaign';

export type StoryObjectiveKind = 'ferry' | 'pumps' | 'cooling' | 'crossing' | 'anchors';
export const STORY_STEAM_DAMAGE = 8;
export interface StoryObjectiveDefinition { kind: StoryObjectiveKind; name: string }
export const STORY_OBJECTIVES: readonly StoryObjectiveDefinition[] = [
  { kind: 'ferry', name: 'Launch the last ferry' },
  { kind: 'pumps', name: 'Stop the prison pumps' },
  { kind: 'cooling', name: 'Open the cooling channel' },
  { kind: 'crossing', name: 'Hold the lantern crossing' },
  { kind: 'anchors', name: 'Silence the resonators' },
];
export interface StoryObjectiveProp {
  id: string;
  kind: 'lock' | 'seal' | 'anchor';
  x: number;
  z: number;
  hits: number;
  active: boolean;
  /** Distinct strikes, projectiles and thrown items register once per prop. */
  struckBy: Set<unknown>;
}
export interface ObjectiveActor { x: number; z: number; y?: number; alive: boolean }
export interface StoryObjectiveContext {
  player: ObjectiveActor;
  foes: readonly ObjectiveActor[];
  /** Includes living foes, queued spawns and reserved patrols. */
  allEnemiesClear: boolean;
}
export interface StoryObjectiveRuntime {
  kind: StoryObjectiveKind;
  props: StoryObjectiveProp[];
  ticks: number;
  progress: number;
  groups: number;
  activeAnchor: number;
  waitingForGuards: boolean;
  pendingWaves: number[];
  exitReached: boolean;
  zone: { x: number; z: number; radius: number } | null;
  holding: boolean;
  consequence: string | null;
  steamPulse: number;
  steamVictims: Set<ObjectiveActor>;
  releasedAt: number | null;
}

const prop = (id: string, kind: StoryObjectiveProp['kind'], x: number, z: number): StoryObjectiveProp =>
  ({ id, kind, x, z, hits: 2, active: true, struckBy: new Set() });

/** Encounter indices remain stable; objective state is rebuilt at encounter entrance. */
export function createStoryObjective(chapter: number, encounter: number, routes: readonly (RouteId | null)[] = []): StoryObjectiveRuntime | null {
  if (encounter !== 2 || !STORY_OBJECTIVES[chapter]) return null;
  const kind = STORY_OBJECTIVES[chapter].kind;
  const state: StoryObjectiveRuntime = {
    kind, props: [], ticks: 0, progress: 0, groups: 0, activeAnchor: 0,
    waitingForGuards: false, pendingWaves: [], exitReached: false, zone: null,
    holding: false, consequence: null, steamPulse: -1, steamVictims: new Set(), releasedAt: null,
  };
  if (kind === 'ferry') state.props = [prop('ferry-west', 'lock', 570, 395), prop('ferry-east', 'lock', 1090, 442)];
  if (kind === 'pumps') {
    state.zone = { x: 800, z: 418, radius: 68 };
    if (routes[0] === 'challenge') state.consequence = 'The convoy manifest exposed a gap in the pump guard.';
  }
  if (kind === 'cooling') {
    state.props = [prop('cooling-west', 'seal', 540, 390), prop('cooling-east', 'seal', 1080, 446)];
    if (routes[1] === 'refuge') {
      state.props[0].hits = 0;
      state.props[0].active = false;
      state.consequence = 'The freed pump crew opened the first cooling seal.';
    }
  }
  if (kind === 'crossing') {
    state.zone = { x: 820, z: 418, radius: 68 };
    if (routes[0] === 'refuge') {
      state.groups = 1;
      state.consequence = 'The ferry families guided the first group across.';
    }
  }
  if (kind === 'anchors') {
    state.props = [prop('anchor-west', 'anchor', 440, 418), prop('anchor-heart', 'anchor', 800, 418), prop('anchor-east', 'anchor', 1160, 418)];
    if (routes[3] === 'refuge') {
      state.props[0].hits = 0;
      state.activeAnchor = 1;
      state.consequence = 'Veyra has silenced the first anchor.';
    } else if (routes[3] === 'challenge') state.consequence = 'The silenced belfry has weakened each resonator guard.';
    syncAnchors(state);
  }
  return state;
}

function syncAnchors(state: StoryObjectiveRuntime) {
  state.props.forEach((p, index) => { p.active = p.hits > 0 && index === state.activeAnchor && !state.waitingForGuards; });
}

export function objectiveTargets(state: StoryObjectiveRuntime): StoryObjectiveProp[] {
  return state.props.filter(p => p.active && p.hits > 0);
}

/** The caller supplies the identity of the strike, rather than a per-frame token. */
export function hitStoryObjective(state: StoryObjectiveRuntime, id: string, attackToken: unknown): boolean {
  const target = state.props.find(p => p.id === id);
  if (!target?.active || target.hits <= 0 || target.struckBy.has(attackToken)) return false;
  target.struckBy.add(attackToken);
  target.hits--;
  if (target.hits === 0) {
    target.active = false;
    if (state.kind === 'ferry' && state.props.every(p => p.hits === 0)) state.releasedAt = state.ticks;
    if (state.kind === 'anchors') {
      state.waitingForGuards = true;
      state.pendingWaves.push(state.activeAnchor);
      syncAnchors(state);
    }
  }
  return true;
}

/** Drain once after a broken anchor; the caller enqueues that finite guard group. */
export function takeObjectiveWaves(state: StoryObjectiveRuntime): number[] {
  return state.pendingWaves.splice(0);
}

function canHold(state: StoryObjectiveRuntime, context: StoryObjectiveContext): boolean {
  const { player, foes } = context, zone = state.zone;
  if (!zone || !player.alive || (player.y ?? 0) > 18 || Math.abs(player.x - zone.x) > zone.radius || Math.abs(player.z - zone.z) > 38) return false;
  return !foes.some(f => f.alive && Math.hypot(f.x - zone.x, (f.z - zone.z) * 1.5) < 90);
}

/** Call only while gameplay advances; all timings use 60Hz simulation ticks. */
export function updateStoryObjective(state: StoryObjectiveRuntime, context: StoryObjectiveContext, ticks = 1) {
  const elapsed = Number.isFinite(ticks) ? Math.max(0, Math.floor(ticks)) : 0;
  if (elapsed === 0) return;
  state.ticks += elapsed;
  state.holding = false;
  if (state.kind === 'pumps' || state.kind === 'crossing') {
    const done = state.kind === 'pumps' ? state.progress >= 360 : state.groups >= 3;
    state.holding = !done && canHold(state, context);
    if (state.holding) {
      state.progress += elapsed;
      if (state.kind === 'pumps') state.progress = Math.min(360, state.progress);
      else while (state.progress >= 480 && state.groups < 3) { state.progress -= 480; state.groups++; }
      if (state.groups >= 3) state.progress = 0;
    }
  }
  if (state.kind === 'cooling' && state.props.every(p => p.hits === 0) && context.allEnemiesClear && context.player.alive && context.player.x >= 1390) state.exitReached = true;
  if (state.kind === 'anchors' && state.waitingForGuards && state.pendingWaves.length === 0 && context.allEnemiesClear) {
    state.waitingForGuards = false;
    state.activeAnchor++;
    syncAnchors(state);
  }
}

export function storyObjectiveComplete(state: StoryObjectiveRuntime): boolean {
  if (state.kind === 'pumps') return state.progress >= 360;
  if (state.kind === 'crossing') return state.groups >= 3;
  if (state.kind === 'cooling') return state.exitReached;
  if (state.kind === 'anchors') return state.props.every(p => p.hits === 0) && !state.waitingForGuards && state.pendingWaves.length === 0;
  return state.props.every(p => p.hits === 0);
}

export function storyObjectiveStatus(state: StoryObjectiveRuntime): string {
  const broken = state.props.filter(p => p.hits === 0).length;
  switch (state.kind) {
    case 'ferry': return broken === 2 ? 'Moorings released · Clear the quay for the ferry.' : `Launch the last ferry · Break moorings ${broken}/2`;
    case 'pumps': return state.progress >= 360 ? 'Pumps stopped · Defeat the remaining guards.' : `Secure the pump wheel · ${Math.floor(state.progress / 60)}/6s${state.holding ? '' : ' · Stand in the ring'}`;
    case 'cooling': return broken < 2 ? `Open cooling seals ${broken}/2 · Avoid the marked steam lane.` : state.exitReached ? 'Cooling channel open.' : 'Steam stopped · Clear the guards and reach the east exit.';
    case 'crossing': return state.groups >= 3 ? 'Everyone is across · Clear the remaining patrol.' : `Hold the lantern crossing · ${state.groups}/3 groups · ${Math.floor(state.progress / 60)}/8s`;
    case 'anchors': return state.waitingForGuards ? `Anchors silenced ${broken}/3 · Defeat the released guard.` : `Silence the resonators · ${broken}/3 anchors`;
  }
}

export interface StorySteam { pulse: number; age: number; active: boolean; z: number; halfDepth: number }
export function storySteam(state: StoryObjectiveRuntime): StorySteam | null {
  if (state.kind !== 'cooling' || state.props.every(p => p.hits === 0)) return null;
  const pulse = Math.floor(state.ticks / 120), age = state.ticks % 120;
  return { pulse, age, active: age >= 90, z: pulse % 2 === 0 ? 370 : 450, halfDepth: 20 };
}

/** Return each actor once per active pulse; damage remains in the game's hit pipeline. */
export function storySteamHits<T extends ObjectiveActor>(state: StoryObjectiveRuntime, actors: readonly T[]): T[] {
  const steam = storySteam(state);
  if (!steam) return [];
  if (state.steamPulse !== steam.pulse) { state.steamPulse = steam.pulse; state.steamVictims.clear(); }
  if (!steam.active) return [];
  const hits = actors.filter(f => f.alive && (f.y ?? 0) < 24 && Math.abs(f.z - steam.z) < steam.halfDepth && !state.steamVictims.has(f));
  hits.forEach(f => state.steamVictims.add(f));
  return hits;
}

/** Apply a later consequence without changing the campaign's authored base queue. */
export function applyStoryRouteConsequences(queue: readonly WaveSpawn[], chapter: number, encounter: number, routes: readonly (RouteId | null)[]): WaveSpawn[] {
  const result = queue.map(entry => ({ ...entry }));
  if ((chapter === 1 && encounter === 2 && routes[0] === 'challenge') || (chapter === 2 && encounter === 3 && routes[1] === 'challenge')) {
    const index = result.findIndex(entry => entry.enemy === 'pikeguard' && entry.role !== 'boss');
    if (index >= 0) result.splice(index, 1);
  }
  return result;
}

/** Three deterministic, finite groups; a helped first anchor's group is never queued. */
export function splitObjectiveWaves(queue: readonly WaveSpawn[], routes: readonly (RouteId | null)[]): WaveSpawn[][] {
  const groups = Array.from({ length: 3 }, (_, i) => queue.slice(Math.floor(i * queue.length / 3), Math.floor((i + 1) * queue.length / 3)).map(entry => ({ ...entry })));
  if (routes[3] === 'challenge') for (const group of groups) {
    const index = group.findIndex(entry => entry.enemy === 'cinder' && entry.role !== 'boss');
    if (index >= 0) group.splice(index, 1);
  }
  return groups;
}
