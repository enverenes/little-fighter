// Keyboard, controller and touch, all turned into the same small Pad.
import { PAD, padDirection } from '../gamepad';
import { desk } from './desk';
import { sign } from './signs';
import { REST, type Pad } from './world';

const KEYS: Record<string, keyof Pad | 'left' | 'right' | 'up' | 'down'> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'attack', KeyS: 'jump', KeyD: 'guard', KeyF: 'rage', KeyR: 'rage', KeyQ: 'rage',
  KeyZ: 'attack', KeyX: 'jump', KeyC: 'guard', KeyV: 'rage', Space: 'jump',
};
/** Everything a thumb can press. The bell is his guard and his blade at once, the chain his guard and his leap and the burning sword his guard and his rage, for a hand that has no two fingers free. */
const THUMBS = ['attack', 'jump', 'guard', 'rage', 'bell', 'chain', 'ember'] as const;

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

  constructor(private root: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.code] || e.code === 'Enter' || e.code === 'Escape' || e.code === 'Tab') e.preventDefault();
      if (e.repeat) return;
      if (KEYS[e.code]) { this.down.add(e.code); this.tapped.add(KEYS[e.code]); }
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
      const b = document.createElement('button'); b.className = k; b.setAttribute('aria-label', k); b.innerHTML = sign(k);
      b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); this.touch[k] = true; this.tapped.add(k); }); const up = () => { this.touch[k] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); box.append(b);
    });
    this.root.append(box); document.body.classList.add('fingers');
    addEventListener('contextmenu', e => e.preventDefault());
  }
  spent() { this.tapped.clear(); }
  /** Which of his signs he can use right now. */
  ready(on: Partial<Record<'full' | 'bell' | 'loud' | 'chain' | 'long' | 'ember' | 'hot', boolean>>) { for (const [k, v] of Object.entries(on)) this.root.classList.toggle(k, v); }
  /** Whatever is held down now belongs to the menu that just closed: it counts again once it has been let go. */
  calm() { this.quiet = true; this.tapped.clear(); }
  /** The controller shakes in his hands, 0 to 1. */
  rumble(v: number, ms: number) { for (const g of navigator.getGamepads?.() ?? []) void g?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: v, weakMagnitude: v * .6 }).catch(() => {}); }

  read(): Pad {
    const has = (n: string) => this.tapped.has(n) || [...this.down].some(c => KEYS[c] === n);
    const p: Pad = { ...REST, x: (has('right') ? 1 : 0) - (has('left') ? 1 : 0), z: (has('down') ? 1 : 0) - (has('up') ? 1 : 0), attack: has('attack') || !!this.touch.attack, jump: has('jump') || !!this.touch.jump, guard: has('guard') || !!this.touch.guard, rage: has('rage') || !!this.touch.rage };
    const bell = this.tapped.has('bell') || !!this.touch.bell, chain = this.tapped.has('chain') || !!this.touch.chain, ember = this.tapped.has('ember') || !!this.touch.ember; if (bell || chain || ember) { p.guard = true; if (bell) p.attack = true; else if (chain) p.jump = true; else p.rage = true; p.x = p.z = 0; } else if (this.stick.x || this.stick.z) { p.x = this.stick.x; p.z = this.stick.z; }
    const g = navigator.getGamepads?.().find(q => q?.connected && q.buttons.length > 9);
    if (g) {
      const b = g.buttons.map(q => q.pressed), d = padDirection({ buttons: b, axes: [...g.axes] }, true);
      if (d.x || d.z) { const push = Math.min(1, Math.hypot(g.axes[0] ?? 0, g.axes[1] ?? 0)); const k = d.dpad ? 1 : push < .62 ? .5 : 1; p.x = d.x * k; p.z = d.z * k; }
      p.attack ||= b[PAD.X]; p.jump ||= b[PAD.A]; p.guard ||= b[PAD.B] || b[PAD.RT] || b[PAD.LT]; p.rage ||= b[PAD.Y] || b[PAD.RB];
      const start = b[PAD.START]; if (b.some(Boolean)) this.onPress(); if (start && !this.padStart) this.onPause(); this.padStart = start;
    }
    if (this.quiet) { if (p.attack || p.jump || p.guard || p.rage) { p.attack = p.jump = p.guard = p.rage = false; } else this.quiet = false; }
    return p;
  }
}
