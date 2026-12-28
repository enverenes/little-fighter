// Keyboard, controller and touch, all turned into the same small Pad.
import { PAD, padDirection } from '../gamepad';
import { desk } from './desk';
import { sign } from './signs';
import { REST, type Arm, type Pad } from './world';

/** Everything a hand can ask for, and what the hands are on. */
export type Deed = 'attack' | 'jump' | 'guard' | 'rage' | 'swap' | 'left' | 'right' | 'up' | 'down';
export type Ask = Deed | 'skip';
export type Held = 'keys' | 'pad' | 'glass';
export const DEEDS: readonly Deed[] = ['attack', 'jump', 'guard', 'rage', 'swap', 'left', 'right', 'up', 'down'];
export type Keys = Record<Deed, string>;
/** Two ways to lay the hands: the right one on the arrows, or the left one on W, A, S and D. */
export const LAYS: readonly Keys[] = [
  { attack: 'KeyA', jump: 'KeyS', guard: 'KeyD', rage: 'KeyF', swap: 'KeyE', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' },
  { attack: 'KeyJ', jump: 'KeyK', guard: 'KeyL', rage: 'KeyI', swap: 'KeyU', left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' },
];
/** These work as well, as long as nothing else lies on them. */
const SPARE: Record<string, Deed> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyZ: 'attack', KeyX: 'jump', KeyC: 'guard', KeyV: 'rage', KeyB: 'swap', Space: 'jump' };
const SIGN: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'space', Enter: 'enter', Comma: ',', Period: '.', Minus: '-', Semicolon: ';' };
/** What is written on a key: a letter, a number or an arrow. Null for keys nobody could draw. */
export function written(code: string, layout?: ReadonlyMap<string, string> | null) { if (SIGN[code]) return SIGN[code]; const own = layout?.get(code)?.toUpperCase(); return own && /^[A-Z0-9]$/.test(own) ? own : /^(Key|Digit)(.)$/.exec(code)?.[2] ?? null; }
/** Where the same lies on a controller. */
const ON_PAD: Record<Ask, string> = { attack: 'X', jump: 'A', guard: 'B', rage: 'Y', swap: 'LB', left: 'left', right: 'right', up: 'up', down: 'down', skip: 'A' };
/** Everything a thumb can press. The bell is his guard and his blade at once, the chain his guard and his leap and the burning sword his guard and his rage, for a hand that has no two fingers free. */
const THUMBS = ['attack', 'jump', 'guard', 'rage', 'swap', 'bell', 'chain', 'ember'] as const;

export class Hands {
  private down = new Set<string>(); private stick = { x: 0, z: 0 }; private touch: Partial<Record<typeof THUMBS[number], boolean>> = {}; private padStart = false; private quiet = false;
  /** Presses so short that no tick saw them yet; kept until one did. */
  private tapped = new Set<string>();
  /** Called on any press at all; browsers need it to allow sound. */
  onPress: () => void = () => {};
  /** Enter; Escape, P or Start; and any other key by its code. */
  onEnter: () => void = () => {};
  onPause: () => void = () => {};
  onKey: (code: string) => void = () => {};

  /** What he is played with, as of the last press, and what is written on whatever does each thing. */
  held: Held = 'keys'; private codes: Record<string, Deed> = {}; private keys: Keys = LAYS[0]; private layout: ReadonlyMap<string, string> | null = null;
  /** The next key that is pressed goes here and nowhere else. */
  private catcher: ((code: string) => void) | null = null;
  catch(on: ((code: string) => void) | null) { this.catcher = on; }
  lay(keys: Keys) { this.keys = keys; this.codes = { ...SPARE }; for (const d of DEEDS) this.codes[keys[d]] = d; this.down.clear(); }
  get caps() { return this.written(this.held); }
  written(on: Held): Record<Ask, string> { if (on === 'pad') return ON_PAD; const o = { skip: 'enter' } as Record<Ask, string>; for (const d of DEEDS) o[d] = written(this.keys[d], this.layout) ?? '-'; return o; }
  /** He holds down what ends a scene. */
  get skips() { return this.down.has('Enter') || this.padA; }
  private padA = false;

  constructor(private root: HTMLElement) {
    this.lay(LAYS[0]); void (navigator as unknown as { keyboard?: { getLayoutMap?(): Promise<ReadonlyMap<string, string>> } }).keyboard?.getLayoutMap?.().then(m => { this.layout = m; }).catch(() => {});
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (this.codes[e.code] || e.code === 'Enter' || e.code === 'Escape' || e.code === 'Tab') e.preventDefault();
      if (e.repeat) return; if (this.catcher) { const on = this.catcher; e.preventDefault(); on(e.code); return; } this.held = 'keys'; if (e.code === 'Enter') this.down.add(e.code);
      if (this.codes[e.code]) { this.down.add(e.code); this.tapped.add(this.codes[e.code]); }
      this.onPress(); if (e.code === 'Enter') this.onEnter(); else if (e.code === 'Escape' || e.code === 'KeyP') this.onPause(); else this.onKey(e.code);
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.touch = {}; this.stick = { x: 0, z: 0 }; });
    addEventListener('pointerdown', () => this.onPress());
    if (!desk && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && innerWidth < 1100)) this.fingers();
  }
  private fingers() {
    const area = document.createElement('div'); area.className = 'stick'; const knob = document.createElement('i'); area.append(knob); this.root.append(area);
    let id = -1, ox = 0, oy = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return; const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), k = Math.min(1, d / 44), far = Math.min(d, 44);
      this.stick = d < 9 ? { x: 0, z: 0 } : { x: dx / d * k, z: dy / d * k }; knob.style.transform = `translate(${d ? dx / d * far : 0}px,${d ? dy / d * far : 0}px)`;
    };
    area.addEventListener('pointerdown', e => { id = e.pointerId; area.setPointerCapture(id); const r = area.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; move(e); });
    area.addEventListener('pointermove', move);
    const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.stick = { x: 0, z: 0 }; knob.style.transform = ''; };
    area.addEventListener('pointerup', end); area.addEventListener('pointercancel', end);
    const box = document.createElement('div'); box.className = 'signs';
    THUMBS.forEach(k => {
      const b = document.createElement('button'); b.className = k; b.setAttribute('aria-label', k); b.innerHTML = sign(k, k === 'attack' ? 2 : 1.5);
      b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); this.touch[k] = true; this.tapped.add(k); }); const up = () => { this.touch[k] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); box.append(b);
    });
    this.swap = box.querySelector('.swap'); this.root.append(box); document.body.classList.add('fingers'); this.held = 'glass'; addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.held = 'glass'; });
    addEventListener('contextmenu', e => e.preventDefault());
  }
  /** The button for his other blade shows which one that is. */
  other(arm: Arm | null) { if (this.swap && arm && this.swap.dataset.arm !== arm) { this.swap.dataset.arm = arm; this.swap.innerHTML = sign(arm, 1.5); } }
  private swap: HTMLElement | null = null;
  spent() { this.tapped.clear(); }
  /** Which of his signs he can use right now. */
  ready(on: Partial<Record<'full' | 'great' | 'two' | 'other' | 'bell' | 'loud' | 'chain' | 'long' | 'ember' | 'hot', boolean>>) { for (const [k, v] of Object.entries(on)) this.root.classList.toggle(k, v); }
  /** Whatever is held down now belongs to the menu that just closed: it counts again once it has been let go. */
  calm() { this.quiet = true; this.tapped.clear(); }
  /** The controller shakes in his hands, 0 to 1. */
  rumble(v: number, ms: number) { for (const g of navigator.getGamepads?.() ?? []) void g?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: v, weakMagnitude: v * .6 }).catch(() => {}); }

  read(): Pad {
    const has = (n: string) => this.tapped.has(n) || [...this.down].some(c => this.codes[c] === n);
    const p: Pad = { ...REST, x: (has('right') ? 1 : 0) - (has('left') ? 1 : 0), z: (has('down') ? 1 : 0) - (has('up') ? 1 : 0), attack: has('attack') || !!this.touch.attack, jump: has('jump') || !!this.touch.jump, guard: has('guard') || !!this.touch.guard, rage: has('rage') || !!this.touch.rage, swap: has('swap') || !!this.touch.swap };
    const bell = this.tapped.has('bell') || !!this.touch.bell, chain = this.tapped.has('chain') || !!this.touch.chain, ember = this.tapped.has('ember') || !!this.touch.ember; if (bell || chain || ember) { p.guard = true; if (bell) p.attack = true; else if (chain) p.jump = true; else p.rage = true; p.x = p.z = 0; } else if (this.stick.x || this.stick.z) { p.x = this.stick.x; p.z = this.stick.z; }
    const g = navigator.getGamepads?.().find(q => q?.connected && q.buttons.length > 9); this.padA = false;
    if (g) {
      const b = g.buttons.map(q => q.pressed), d = padDirection({ buttons: b, axes: [...g.axes] }, true);
      if (d.x || d.z) { const push = Math.min(1, Math.hypot(g.axes[0] ?? 0, g.axes[1] ?? 0)); const k = d.dpad ? 1 : push < .62 ? .5 : 1; p.x = d.x * k; p.z = d.z * k; }
      p.attack ||= b[PAD.X]; p.jump ||= b[PAD.A]; p.guard ||= b[PAD.B] || b[PAD.RT] || b[PAD.LT]; p.rage ||= b[PAD.Y] || b[PAD.RB]; p.swap ||= b[PAD.LB];
      const start = b[PAD.START]; if (b.some(Boolean)) { this.onPress(); this.held = 'pad'; } else if (d.x || d.z) this.held = 'pad'; this.padA = b[PAD.A]; if (start && !this.padStart) this.onPause(); this.padStart = start;
    }
    if (this.quiet) { if (p.attack || p.jump || p.guard || p.rage || p.swap) { p.attack = p.jump = p.guard = p.rage = p.swap = false; } else this.quiet = false; }
    return p;
  }
}
