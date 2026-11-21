// Procedural soundtrack in WebAudio: exact-length loops scheduled with a
// lookahead timer, built from oscillators/noise so there are no assets and
// the fight track can react to the match (lead comes in when someone is low).

export type Track = 'title' | 'fight' | null;

const SIXTEENTH_FIGHT = 60 / 150 / 4; // 150 BPM
const FIGHT_STEPS = 128;             // 8 bars of 16ths
const TITLE_STEP = 60 / 96 / 2;      // 96 BPM, 8th grid
const TITLE_STEPS = 64;              // 8 bars of 8ths

const NOTE: Record<string, number> = {
  A1: 55, Bb1: 58.27, C2: 65.41, D2: 73.42, F2: 87.31, A2: 110, Bb2: 116.54, C3: 130.81, D3: 146.83, F3: 174.61,
  A3: 220, Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, Bb4: 466.16, C5: 523.25, D5: 587.33,
};

class Music {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private track: Track = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private noiseBuf: AudioBuffer | null = null;
  intensity = 0; // 0..1 — fight lead + faster hats when high
  enabled = true;

  attach(ctx: AudioContext, bus: GainNode) {
    this.ctx = ctx; this.bus = bus;
    const n = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, n, n);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }

  play(track: Track) {
    if (track === this.track) return;
    this.stop();
    this.track = track;
    if (!track || !this.ctx || !this.enabled) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.pump(), 25);
  }

  stop() {
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null; }
    this.track = null;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) { const t = this.track; this.stop(); this.track = t; }
    else { const t = this.track; this.track = null; this.play(t); }
    return this.enabled;
  }

  get playing(): Track { return this.timer !== null ? this.track : null; }

  private pump() {
    if (!this.ctx) return;
    const stepLen = this.track === 'fight' ? SIXTEENTH_FIGHT : TITLE_STEP;
    const total = this.track === 'fight' ? FIGHT_STEPS : TITLE_STEPS;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      if (this.track === 'fight') this.fightStep(this.step % total, this.nextTime);
      else this.titleStep(this.step % total, this.nextTime);
      this.nextTime += stepLen;
      this.step++;
    }
  }

  // --- instruments ---------------------------------------------------------
  private gain(at: number, peak: number, decay: number, dest: AudioNode): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    g.connect(dest);
    return g;
  }
  private kick(at: number) {
    const o = this.ctx!.createOscillator();
    o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
    o.connect(this.gain(at, 0.9, 0.18, this.bus!)); o.start(at); o.stop(at + 0.2);
  }
  private noise(at: number, peak: number, decay: number, type: BiquadFilterType, freq: number, q = 1) {
    const s = this.ctx!.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f).connect(this.gain(at, peak, decay, this.bus!)); s.start(at); s.stop(at + decay + 0.02);
  }
  private snare(at: number, peak = 0.5) {
    this.noise(at, peak, 0.12, 'bandpass', 1800, 1);
    const o = this.ctx!.createOscillator(); o.frequency.value = 200;
    o.connect(this.gain(at, peak * 0.6, 0.06, this.bus!)); o.start(at); o.stop(at + 0.08);
  }
  private hat(at: number, open = false) { this.noise(at, open ? 0.2 : 0.16, open ? 0.09 : 0.03, 'highpass', 7000); }
  private bass(at: number, freq: number, dur = 0.09, peak = 0.35) {
    const o1 = this.ctx!.createOscillator(); o1.type = 'square'; o1.frequency.value = freq;
    const o2 = this.ctx!.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = freq; o2.detune.value = -12;
    const f = this.ctx!.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(400, at); f.frequency.exponentialRampToValueAtTime(1800, at + 0.04); f.frequency.exponentialRampToValueAtTime(500, at + 0.15);
    const g = this.gain(at, peak, dur + 0.05, this.bus!);
    o1.connect(f); o2.connect(f); f.connect(g); o1.start(at); o2.start(at); o1.stop(at + dur + 0.06); o2.stop(at + dur + 0.06);
  }
  private lead(at: number, freq: number, dur: number, peak = 0.16) {
    const o1 = this.ctx!.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = freq;
    const o2 = this.ctx!.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = freq; o2.detune.value = 8;
    const f = this.ctx!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = 2;
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + 0.01);
    g.gain.setValueAtTime(peak, at + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o1.connect(f); o2.connect(f); f.connect(g).connect(this.bus!);
    o1.start(at); o2.start(at); o1.stop(at + dur + 0.02); o2.stop(at + dur + 0.02);
  }
  private pad(at: number, freqs: number[], dur: number, peak = 0.12) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + dur * 0.35);
    g.gain.setValueAtTime(peak, at + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    const f = this.ctx!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(600, at); f.frequency.linearRampToValueAtTime(1600, at + dur * 0.5); f.frequency.linearRampToValueAtTime(700, at + dur);
    f.connect(g).connect(this.bus!);
    for (const fr of freqs) {
      for (const det of [-6, 6]) {
        const o = this.ctx!.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det;
        o.connect(f); o.start(at); o.stop(at + dur + 0.05);
      }
    }
  }
  private pluck(at: number, freq: number, peak = 0.1) {
    const o = this.ctx!.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    o.connect(this.gain(at, peak, 0.45, this.bus!)); o.start(at); o.stop(at + 0.5);
  }

  // --- 'Iron Coast' (fight): 150 BPM, D minor, 8 bars --------------------
  private fightStep(i: number, at: number) {
    const bar = Math.floor(i / 16), s = i % 16;
    const KICK = 'x...x...x..x.x..';
    if (KICK[s] === 'x') this.kick(at);
    if (s === 4 || s === 12) this.snare(at);
    if (s === 10 && (bar === 3 || bar === 7)) this.snare(at, 0.18);
    if (s % 2 === 0) this.hat(at, s === 14 && bar % 2 === 1);
    else if (this.intensity > 0.5) this.hat(at); // 16th hats when the fight is hot
    const roots = ['D2', 'D2', 'Bb1', 'C2', 'D2', 'D2', 'F2', 'A1'];
    const root = NOTE[roots[bar]];
    if ([0, 3, 6, 10].includes(s)) this.bass(at, root);
    if (s === 13) this.bass(at, NOTE.C2);
    if (s === 15) this.bass(at, bar === 7 ? NOTE.C2 : root);
    // Lead riff on bars 5-8, or everywhere once someone is below half health
    const leadOn = bar >= 4 || this.intensity >= 1;
    if (leadOn) {
      const riff: Array<[number, string, number]> = [[0, 'D4', 2], [2, 'F4', 2], [4, 'A4', 3], [8, 'G4', 2], [10, 'F4', 2], [12, 'E4', 4]];
      const alt: Array<[number, string, number]> = [[0, 'D4', 2], [2, 'C4', 2], [4, 'D4', 3], [8, 'F4', 2], [10, 'A4', 2], [12, 'D5', 4]];
      for (const [pos, note, len] of (bar % 2 === 1 ? alt : riff)) if (s === pos) this.lead(at, NOTE[note], len * SIXTEENTH_FIGHT * 0.9);
    }
  }

  // --- 'Low Tide' (title/select): 96 BPM, slow pads + a sparse pluck ------
  private titleStep(i: number, at: number) {
    const bar = Math.floor(i / 8), s = i % 8;
    const chords: Array<[string, string, string]> = [['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['F3', 'A3', 'C4'], ['C3', 'E4', 'G4']];
    if (s === 0 && bar % 2 === 0) this.pad(at, chords[(bar / 2) % 4].map((n) => NOTE[n]), TITLE_STEP * 16);
    const arp = ['D4', 'A4', 'F4', 'D5', 'A4', 'F4'];
    if (s % 2 === 1 && (bar + s) % 3 !== 0) this.pluck(at, NOTE[arp[(bar * 8 + s) % arp.length]] * (bar % 4 === 1 ? 0.8909 : 1));
    if (s === 0) this.kick(at); // slow heartbeat
  }
}

export const music = new Music();
