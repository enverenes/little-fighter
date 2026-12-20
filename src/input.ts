// Keyboard input with an event history buffer so we can detect
// double-taps (run) and LF2-style command sequences like D > A.
// Each Input instance owns one keymap so two players can share a keyboard.

export type GameKey = 'left' | 'right' | 'up' | 'down' | 'attack' | 'jump' | 'defend';

export type KeyMap = Record<GameKey, string>;

// Solo mode keeps the original scheme
export const SOLO_KEYS: KeyMap = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  attack: 'KeyA', jump: 'KeyS', defend: 'KeyD',
};

// Versus mode: P1 on the left half of the keyboard, P2 on arrows
export const VS_P1_KEYS: KeyMap = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  attack: 'KeyF', jump: 'KeyG', defend: 'KeyH',
};
export const VS_P2_KEYS: KeyMap = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  attack: 'Comma', jump: 'Period', defend: 'Slash',
};

export interface CommandInput {
  trigger: 'attack' | 'jump';
  dir: 'left' | 'right' | 'up';
}

export interface Intent {
  moveX: -1 | 0 | 1;
  moveZ: -1 | 0 | 1;
  ultimate?: boolean;
  projectile?: boolean;
  walkOnly?: boolean; // Analog touch stick inside its running ring.
  attack: boolean; // edge (pressed this tick)
  attackHeld?: boolean; // attack is being held down (channelled skills keep going while it is)
  jump: boolean;   // edge
  defend: boolean; // held
  guard?: boolean; // edge: GUARD pressed this tick (LF2 guard is a short timed block, started by the press)
  command: CommandInput | null; // D > direction > trigger detected
  runX: 0 | -1 | 1; // double-tap direction edge
}

interface HistEntry {
  key: GameKey;
  tick: number;
}

export class Input {
  private codeToKey: Record<string, GameKey> = {};
  private down = new Set<GameKey>();
  private pressQueue: GameKey[] = [];
  private releaseAfter = new Set<GameKey>();
  private history: HistEntry[] = [];
  private tick = 0;
  private ultimateQueued = false;
  private shortcut: 'KeyW' | 'KeyE' | null = null;
  private projectileQueued = false;

  constructor(keymap: KeyMap, target: Window = window) {
    this.setKeymap(keymap);
    target.addEventListener('keydown', (e) => {
      // Only an open dialog takes the keyboard; the phone's rotate prompt stays in the DOM, hidden
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('[aria-modal="true"]:not([hidden])')) return;
      if ((e as KeyboardEvent).code === (this.codeToKey['KeyF'] ? 'KeyE' : 'KeyQ') && !(e as KeyboardEvent).repeat) { this.projectileQueued = true; e.preventDefault(); }
      if ((e as KeyboardEvent).code === (this.codeToKey['KeyF'] ? 'KeyT' : 'KeyR') && !(e as KeyboardEvent).repeat) { this.ultimateQueued = true; e.preventDefault(); }
      if (this.codeToKey.KeyA === 'attack' && (e.code === 'KeyW' || e.code === 'KeyE') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        this.shortcut = e.code;
        e.preventDefault();
      }
      const k = this.codeToKey[(e as KeyboardEvent).code];
      if (!k) return;
      e.preventDefault();
      if (!this.down.has(k)) {
        this.down.add(k);
        this.pressQueue.push(k);
      }
    });
    target.addEventListener('keyup', (e) => {
      const k = this.codeToKey[(e as KeyboardEvent).code];
      if (!k) return;
      // A tap shorter than one tick (touch buttons) must still count as held
      // for that tick, so defer the release until getIntent has seen it
      if (this.pressQueue.includes(k)) this.releaseAfter.add(k);
      else this.down.delete(k);
    });
    target.addEventListener('blur', () => this.clear());
  }

  clear() {
    this.shortcut = null;
    this.ultimateQueued = false; this.projectileQueued = false;
    this.down.clear(); this.pressQueue = []; this.releaseAfter.clear(); this.history = [];
  }

  setKeymap(keymap: KeyMap) {
    this.shortcut = null;
    this.codeToKey = {};
    for (const [key, code] of Object.entries(keymap)) {
      this.codeToKey[code] = key as GameKey;
    }
    this.down.clear();
    this.pressQueue = [];
    this.history = [];
  }

  /** Call once per game tick. facing is needed to resolve command direction. */
  getIntent(facing: 1 | -1): Intent {

    this.tick++;
    const pressed = new Set(this.pressQueue);
    for (const key of this.pressQueue) {
      this.history.push({ key, tick: this.tick });
    }
    this.pressQueue = [];
    while (this.history.length > 0 && this.history[0].tick < this.tick - 60) {
      this.history.shift();
    }

    const moveX = (this.down.has('right') ? 1 : 0) - (this.down.has('left') ? 1 : 0);
    const moveZ = (this.down.has('down') ? 1 : 0) - (this.down.has('up') ? 1 : 0);

    // Double-tap left/right within 15 ticks -> run
    let runX: 0 | -1 | 1 = 0;
    for (const dir of ['left', 'right'] as const) {
      if (!pressed.has(dir)) continue;
      const taps = this.history.filter((h) => h.key === dir && h.tick >= this.tick - 15);
      if (taps.length >= 2) runX = dir === 'left' ? -1 : 1;
    }

    // Commands: D, then a direction, then attack or jump — within ~0.75s.
    // A horizontal direction decides where the move goes (turns you around).
    // Checked jump-first so a same-tick attack press wins.
    let command: CommandInput | null = null;
    for (const trigger of ['jump', 'attack'] as const) {
      if (!pressed.has(trigger)) continue;
      const recent = this.history.filter((h) => h.tick >= this.tick - 45);
      const dIdx = recent.findIndex((h) => h.key === 'defend');
      if (dIdx < 0) continue;
      const dirEntry = recent.find(
        (h, i) => i > dIdx && (h.key === 'left' || h.key === 'right' || h.key === 'up'),
      );
      if (dirEntry) command = { trigger, dir: dirEntry.key as CommandInput['dir'] };
    }

    if (this.shortcut) {
      command = {trigger:'attack',dir:this.shortcut === 'KeyE' ? 'up' : (moveX || facing) > 0 ? 'right' : 'left'};
      this.shortcut = null;
    }
    const intent: Intent = {
      moveX: moveX as -1 | 0 | 1,
      moveZ: moveZ as -1 | 0 | 1,
      attack: pressed.has('attack'),
      attackHeld: this.down.has('attack'),
      jump: pressed.has('jump'),
      defend: this.down.has('defend'),
      guard: pressed.has('defend'),
      command,
      ultimate: this.ultimateQueued, projectile: this.projectileQueued,
      runX,
    };
    for (const k of this.releaseAfter) this.down.delete(k);
    this.releaseAfter.clear();
    this.ultimateQueued = false; this.projectileQueued = false;
    return intent;
  }
}

export const EMPTY_INTENT: Intent = {
  ultimate: false, projectile: false,
  moveX: 0,
  moveZ: 0,
  attack: false,
  attackHeld: false,
  jump: false,
  defend: false,
  guard: false,
  command: null,
  runX: 0,
};
