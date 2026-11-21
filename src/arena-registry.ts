import type { ArenaId } from './preferences';

/** One art direction and source of truth for battle, menus, previews and dialogue. */
export const ARENA_ART = {
  harbor: { name: 'Harbor Road', src: '/arenas/harbor-cinematic-v1.png', floor: '#263246', sky: '#202f4d', haze: '#576682', distant: '#364862', accent: '#dcac70' },
  saltworks: { name: 'The Saltworks', src: '/arenas/saltworks-cinematic-v1.png', floor: '#303c40', sky: '#465b64', haze: '#889b98', distant: '#5c7279', accent: '#d1b983' },
  foundry: { name: 'Ember Foundry', src: '/arenas/foundry-cinematic-v1.png', floor: '#2b303b', sky: '#303b52', haze: '#6c6971', distant: '#455063', accent: '#d58b58' },
  tidegate: { name: 'Kessai Tidegate', src: '/arenas/tidegate-cinematic-v1.png', floor: '#282e40', sky: '#1c2744', haze: '#54627e', distant: '#354564', accent: '#b7c7dd' },
} as const satisfies Record<ArenaId, { name: string; src: string; floor: string; sky: string; haze: string; distant: string; accent: string }>;

export const arenaSource = (id: ArenaId) => ARENA_ART[id].src;
export const chapterArena = (chapter: number): ArenaId => (['harbor', 'saltworks', 'foundry', 'tidegate', 'tidegate'] as const)[chapter] ?? 'tidegate';

type ArtState = { canvas: HTMLCanvasElement; status: 'loading' | 'ready' | 'fallback' };
const art: Partial<Record<ArenaId, ArtState>> = {};
let loading: Promise<void> | null = null;

/** Cached, low-detail pixel scenery remains playable even when artwork is offline. */
function fallback(id: ArenaId): HTMLCanvasElement {
  const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 270;
  const c = canvas.getContext('2d')!, p = ARENA_ART[id];
  c.fillStyle = p.sky; c.fillRect(0, 0, 800, 270);
  c.fillStyle = p.haze; c.fillRect(0, 100, 800, 62);
  c.fillStyle = p.distant;
  for (let x = 0; x < 800; x += 8) {
    const y = 83 + Math.round(Math.sin(x * .016) * 15 + Math.sin(x * .037) * 9);
    c.fillRect(x, y, 8, 164 - y);
  }
  c.fillStyle = p.sky;
  for (let i = 0; i < 14; i++) {
    const x = i * 63 - 12, roof = 102 + (i * 17 % 27), width = 32 + (i * 13 % 23);
    c.fillRect(x, roof, width, 162 - roof);
    c.fillRect(x - 4, roof - 4, width + 8, 4);
    if (id === 'foundry') c.fillRect(x + 7, roof - 35, 7, 35);
    c.fillStyle = p.accent; c.fillRect(x + 9, roof + 12, 3, 4); c.fillStyle = p.sky;
  }
  if (id === 'tidegate') {
    c.fillStyle = p.accent; c.fillRect(608, 30, 18, 24); c.fillRect(604, 34, 26, 16);
    c.fillStyle = p.sky; c.fillRect(609, 34, 6, 5);
  }
  c.fillStyle = p.floor; c.fillRect(0, 162, 800, 108);
  c.fillStyle = '#9aaab4'; c.globalAlpha = .09;
  for (let y = 175; y < 270; y += 23) {
    c.fillRect(0, y, 800, 1);
    for (let x = (y % 2) * 35; x < 800; x += 92) c.fillRect(x, y, 1, 22);
  }
  c.globalAlpha = 1;
  return canvas;
}

/** Resolves on success or fallback; a failed scenery request never blocks play. */
export function preloadArenaArt(): Promise<void> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return Promise.resolve();
  if (loading) return loading;
  loading = Promise.all((Object.keys(ARENA_ART) as ArenaId[]).map(id => new Promise<void>(resolve => {
    const state: ArtState = art[id] = { canvas: fallback(id), status: 'loading' };
    const image = new Image();
    let finished = false;
    const finish = (success: boolean) => {
      if (finished) return;
      finished = true; clearTimeout(timeout);
      image.onload = image.onerror = null;
      if (success && image.naturalWidth) {
        const c = state.canvas.getContext('2d')!;
        c.imageSmoothingEnabled = false;
        c.drawImage(image, 0, 0, 800, 270);
        state.status = 'ready';
      } else state.status = 'fallback';
      resolve();
    };
    const timeout = setTimeout(() => finish(false), 6000);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = arenaSource(id);
  }))).then(() => undefined);
  return loading;
}

export function arenaCanvas(id: ArenaId): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  void preloadArenaArt();
  return art[id]?.canvas ?? null;
}

export function arenaArtStatus(id: ArenaId): 'unloaded' | ArtState['status'] { return art[id]?.status ?? 'unloaded'; }
