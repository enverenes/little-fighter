// Procedural fallback sound effects via WebAudio — no audio files.
// audio.ts plays these only when a sample is missing or not decoded yet, so every
// cue name the game can emit has a stub here and nothing ever goes silent.
// Everything is wrapped in try/catch: sound must never break the game.

let ctx: AudioContext | null = null;

function ac(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

/** Browsers require a user gesture before audio can play. */
export function initSfx() {
  const unlock = () => {
    try {
      ac().resume();
    } catch {
      /* no audio available */
    }
  };
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('pointerdown', unlock, { once: true });
}

function tone(
  freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0,
) {
  try {
    const a = ac();
    if (a.state !== 'running') return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  } catch {
    /* no audio available */
  }
}

function noise(dur: number, filterFreq: number, vol: number, kind: BiquadFilterType = 'lowpass', delay = 0) {
  try {
    const a = ac();
    if (a.state !== 'running') return;
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = a.createBufferSource();
    src.buffer = buf;
    const filter = a.createBiquadFilter();
    filter.type = kind;
    filter.frequency.value = filterFreq;
    const gain = a.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(a.destination);
    src.start(a.currentTime + delay);
  } catch {
    /* no audio available */
  }
}

const hit = () => { noise(0.05, 1800, 0.5, 'bandpass'); tone(150, 0.08, 'sine', 0.2, 60); };
const hitHeavy = () => { noise(0.08, 900, 0.6, 'bandpass'); tone(120, 0.16, 'sine', 0.3, 45); };
const block = () => { noise(0.02, 3000, 0.3, 'highpass'); tone(1100, 0.08, 'triangle', 0.12); tone(1750, 0.06, 'triangle', 0.06); };
const thud = () => { noise(0.12, 500, 0.5); tone(100, 0.12, 'sine', 0.25, 45); };
const swish = (f0: number, f1: number, dur: number, vol: number) => { noise(dur, (f0 + f1) / 2, vol, 'bandpass'); };
const step = () => { noise(0.04, 600, 0.12); };

export const sfx = {
  hit, hit_light: hit, hit_heavy: hitHeavy, hit_crit: () => { hitHeavy(); noise(0.05, 4000, 0.3, 'bandpass', 0.012); },
  finisher: () => { hitHeavy(); tone(60, 0.25, 'sine', 0.3); },
  block, block_heavy: () => { block(); tone(130, 0.1, 'sine', 0.2, 60); },
  counter: () => { block(); tone(2600, 0.25, 'triangle', 0.08); },
  armor: () => { block(); tone(720, 0.12, 'triangle', 0.1); tone(140, 0.09, 'sine', 0.2, 60); },
  guard: () => { noise(0.05, 3000, 0.15, 'bandpass'); },
  guard_break: () => { block(); noise(0.06, 2500, 0.4, 'bandpass'); tone(110, 0.1, 'sine', 0.25, 55); },
  blast: () => { swish(600, 2800, 0.25, 0.3); }, launch: () => { swish(600, 2800, 0.25, 0.3); },
  jump: () => { swish(500, 1800, 0.18, 0.2); },
  land: thud, crouch: () => { noise(0.06, 600, 0.3); },
  body_fall: () => { thud(); noise(0.1, 500, 0.4, 'lowpass', 0.07); },
  body_fall_armor: () => { thud(); noise(0.1, 500, 0.4, 'lowpass', 0.07); tone(3100, 0.05, 'triangle', 0.05, undefined, 0.09); },
  bounce: () => { noise(0.08, 500, 0.35); },
  ko: () => { hitHeavy(); tone(55, 0.8, 'sine', 0.3); noise(0.3, 500, 0.4); },
  pickup: () => { tone(2600, 0.08, 'triangle', 0.1, 3400); },
  grab: () => { noise(0.07, 700, 0.4, 'bandpass'); tone(160, 0.08, 'sine', 0.2, 80); },
  burn: () => { noise(0.35, 1400, 0.35, 'bandpass'); noise(0.2, 3200, 0.15, 'highpass', 0.08); tone(90, 0.3, 'sawtooth', 0.06, 60); },
  freeze: () => { tone(1800, 0.25, 'triangle', 0.08, 2600); tone(2400, 0.3, 'sine', 0.05, undefined, 0.05); noise(0.12, 5000, 0.12, 'highpass'); },
  shatter: () => { noise(0.25, 6000, 0.4, 'highpass'); tone(2200, 0.08, 'triangle', 0.08, 900); tone(3100, 0.06, 'triangle', 0.05, undefined, 0.04); },
  drink: () => { tone(420, 0.07, 'sine', 0.12, 300); tone(380, 0.07, 'sine', 0.1, 260, 0.12); tone(400, 0.07, 'sine', 0.1, 280, 0.24); },
  throwW: () => { swish(700, 2600, 0.25, 0.2); }, throw: () => { swish(700, 2600, 0.25, 0.2); },
  smash: () => { noise(0.2, 5000, 0.4); tone(1100, 0.1, 'triangle', 0.08, 300); },
  skid: () => { noise(0.25, 2500, 0.2, 'highpass'); },
  getup: () => { noise(0.1, 3000, 0.15, 'bandpass'); },
  dizzy: () => { tone(660, 0.15, 'triangle', 0.08); tone(520, 0.2, 'triangle', 0.08, undefined, 0.12); },
  step, step_armor: () => { step(); tone(3200, 0.03, 'triangle', 0.04); },
  spin: () => { swish(1200, 3500, 0.08, 0.2); },
  dash: () => { swish(600, 2500, 0.3, 0.25); }, dive: () => { swish(3500, 1200, 0.45, 0.25); },
  sweep_low: () => { swish(250, 900, 0.22, 0.3); },
  swing_katana_light: () => swish(1200, 4500, 0.12, 0.2), swing_katana_heavy: () => swish(700, 3200, 0.18, 0.25),
  swing_saber_light: () => swish(1000, 3800, 0.1, 0.2), swing_saber_heavy: () => swish(600, 2800, 0.16, 0.25),
  swing_greatsword_light: () => swish(180, 1100, 0.24, 0.3), swing_greatsword_heavy: () => swish(140, 900, 0.32, 0.35),
  swing_unarmed_light: () => swish(500, 1800, 0.07, 0.17), swing_unarmed_heavy: () => { swish(300, 1500, 0.11, 0.2); },
  swing_shortblade_light: () => swish(1500, 6000, 0.08, 0.18), swing_shortblade_heavy: () => swish(900, 4500, 0.12, 0.22),
  round_start: () => { thud(); noise(0.3, 4000, 0.15, 'highpass'); },
  round_gong: () => { tone(95, 1.5, 'sine', 0.25); tone(190, 1.2, 'sine', 0.12); noise(0.05, 1200, 0.3); },
  ui_move: () => { tone(1900, 0.03, 'triangle', 0.08); }, ui_confirm: () => { tone(1180, 0.3, 'triangle', 0.1); tone(1486, 0.3, 'triangle', 0.08, undefined, 0.09); },
  ui_lock: () => { noise(0.02, 3000, 0.2, 'highpass'); tone(880, 0.35, 'triangle', 0.1); },
};
