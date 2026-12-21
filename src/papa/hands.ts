// Keyboard, controller and touch, all turned into the same small Pad.
import { PAD, padDirection } from '../gamepad';
import { REST, type Pad } from './world';

const KEYS: Record<string, keyof Pad | 'left' | 'right' | 'up' | 'down'> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'attack', KeyS: 'jump', KeyD: 'guard', KeyF: 'rage', KeyR: 'rage', KeyQ: 'rage',
  KeyZ: 'attack', KeyX: 'jump', KeyC: 'guard', KeyV: 'rage', Space: 'jump',
};
// Plain signs instead of words: blade, arrow up, shield, flame.
const SIGNS: Record<'attack' | 'jump' | 'guard' | 'rage', string> = {
  attack: '<path d="M5 19 17.5 6.5 20 4l-1 4L7 21zM4 15l5 5"/>',
  jump: '<path d="M12 20V6M6 12l6-7 6 7"/>',
  guard: '<path d="M12 3l7 3v6c0 5-3.4 8-7 9-3.6-1-7-4-7-9V6z"/>',
  rage: '<path d="M12 3c1 4 5 5.500 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 1.600 1 2.400 2 3 4 .9-2 .7-5 0-8z"/>',
};

export class Hands {
  private down = new Set<string>(); private stick = { x: 0, z: 0 }; private touch: Partial<Record<'attack' | 'jump' | 'guard' | 'rage', boolean>> = {}; private padStart = false;
  /** Presses so short that no tick saw them yet; kept until one did. */
  private tapped = new Set<string>();
  /** Called on any press at all; browsers need it to allow sound. */
  onPress: () => void = () => {};
  onSkip: () => void = () => {};

  constructor(private root: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.code] || e.code === 'Enter' || e.code === 'Escape') e.preventDefault();
      if (e.repeat) return;
      if (KEYS[e.code]) { this.down.add(e.code); this.tapped.add(KEYS[e.code]); }
      this.onPress(); if (e.code === 'Enter' || e.code === 'Escape') this.onSkip();
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.touch = {}; this.stick = { x: 0, z: 0 }; });
    addEventListener('pointerdown', () => this.onPress());
    if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && innerWidth < 1100) this.fingers();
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
    (Object.keys(SIGNS) as (keyof typeof SIGNS)[]).forEach(k => {
      const b = document.createElement('button'); b.className = k; b.setAttribute('aria-label', k); b.innerHTML = `<svg viewBox="0 0 24 24">${SIGNS[k]}</svg>`;
      b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); this.touch[k] = true; this.tapped.add(k); }); const up = () => { this.touch[k] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); box.append(b);
    });
    this.root.append(box); document.body.classList.add('fingers');
    addEventListener('contextmenu', e => e.preventDefault());
  }
  spent() { this.tapped.clear(); }
  ready(full: boolean) { this.root.classList.toggle('full', full); }

  read(): Pad {
    const has = (n: string) => this.tapped.has(n) || [...this.down].some(c => KEYS[c] === n);
    const p: Pad = { ...REST, x: (has('right') ? 1 : 0) - (has('left') ? 1 : 0), z: (has('down') ? 1 : 0) - (has('up') ? 1 : 0), attack: has('attack') || !!this.touch.attack, jump: has('jump') || !!this.touch.jump, guard: has('guard') || !!this.touch.guard, rage: has('rage') || !!this.touch.rage };
    if (this.stick.x || this.stick.z) { p.x = this.stick.x; p.z = this.stick.z; }
    const g = navigator.getGamepads?.().find(q => q?.connected && q.buttons.length > 9);
    if (g) {
      const b = g.buttons.map(q => q.pressed), d = padDirection({ buttons: b, axes: [...g.axes] }, true);
      if (d.x || d.z) { const push = Math.min(1, Math.hypot(g.axes[0] ?? 0, g.axes[1] ?? 0)); const k = d.dpad ? 1 : push < .62 ? .5 : 1; p.x = d.x * k; p.z = d.z * k; }
      p.attack ||= b[PAD.X]; p.jump ||= b[PAD.A]; p.guard ||= b[PAD.B] || b[PAD.RT] || b[PAD.LT]; p.rage ||= b[PAD.Y] || b[PAD.RB];
      const start = b[PAD.START]; if (b.some(Boolean)) this.onPress(); if (start && !this.padStart) this.onSkip(); this.padStart = start;
    }
    return p;
  }
}
