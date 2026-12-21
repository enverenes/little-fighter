// Plays the story mode's audio. Every cue has several takes; the same take never plays twice in a row.
const BASE = 'papa/sound/';
interface List { takes: Record<string, number>; loops: Record<string, number> }

export class Sound {
  private ctx: AudioContext | null = null;
  private raw = new Map<string, ArrayBuffer>();
  private ready = new Map<string, AudioBuffer>();
  private list: List = { takes: {}, loops: {} };
  private out!: GainNode; private beds!: GainNode; private echo!: ConvolverNode; private room!: GainNode;
  private running = new Map<string, { gain?: GainNode; level: number }>(); // no gain yet: asked for before sound was allowed
  private last = new Map<string, { take: number; at: number }>();
  private lines = new Set<AudioBufferSourceNode>();

  /** Fetch everything up front, so no blow is ever silent the first time. */
  async load(progress: (part: number) => void) {
    this.list = await (await fetch(BASE + 'list.json')).json();
    const files = Object.entries(this.list.takes).flatMap(([n, c]) => c ? Array.from({ length: c }, (_, i) => `${n}_${i + 1}`) : [n]).concat(Object.keys(this.list.loops).map(n => 'loop_' + n));
    let done = 0;
    await Promise.all(files.map(async f => {
      try { const r = await fetch(`${BASE}${f}.mp3`); if (r.ok) this.raw.set(f, await r.arrayBuffer()); } catch { /* a missing sound must not stop the game */ }
      progress(++done / files.length);
    }));
  }
  /** Browsers only allow sound after a press. */
  wake() { if (this.ctx && this.ctx.state !== 'running') void this.ctx.resume(); return this.waking ??= this.open(); }
  private waking: Promise<void> | null = null;
  private async open() {
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 8; limit.attack.value = .002; limit.release.value = .14;
    this.out = c.createGain(); this.out.gain.value = .75; this.out.connect(limit).connect(c.destination);
    this.beds = c.createGain(); this.beds.connect(this.out);
    this.echo = c.createConvolver(); this.echo.buffer = this.hall(c, 2.6);
    this.room = c.createGain(); this.room.gain.value = .1; this.room.connect(this.echo).connect(this.out);
    await c.resume();
    await Promise.all([...this.raw].map(async ([n, b]) => { try { this.ready.set(n, await c.decodeAudioData(b)); } catch { /* skip a broken file */ } }));
    this.raw.clear();
    for (const [n, r] of [...this.running]) { this.running.delete(n); this.loop(n, r.level, 1); }
  }
  sleep() { void this.ctx?.suspend(); }
  resume() { void this.ctx?.resume(); }
  private hall(c: AudioContext, sec: number) {
    const b = c.createBuffer(2, c.sampleRate * sec, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < d.length; i++) { low += ((Math.random() * 2 - 1) - low) * .35; d[i] = low * Math.pow(1 - i / d.length, 2.6); } }
    return b;
  }
  /** A larger, wetter space for the ruined church. */
  space(wet: number) { if (this.ctx) this.room.gain.setTargetAtTime(wet, this.ctx.currentTime, .4); }

  cue(name: string, pan = 0, level = 1) {
    const c = this.ctx, takes = this.list.takes[name]; if (!c || takes === undefined) return;
    const was = this.last.get(name), t = c.currentTime;
    if (was && t - was.at < .03) return;
    let take = 1 + Math.floor(Math.random() * takes); if (takes > 1 && take === was?.take) take = take % takes + 1;
    this.last.set(name, { take, at: t });
    const b = this.ready.get(takes ? `${name}_${take}` : name); if (!b) return;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = b; s.playbackRate.value = takes ? .96 + Math.random() * .08 : 1; g.gain.value = level * (.92 + Math.random() * .16); p.pan.value = Math.max(-.8, Math.min(.8, pan));
    s.connect(g).connect(p); p.connect(this.out); p.connect(this.room); s.start();
  }
  /** Spoken lines. A ghost line comes from far away: thin, and mostly echo. */
  voice(name: string, ghost = false) {
    const c = this.ctx, b = this.ready.get('voice_' + name); if (!c || !b) return 0;
    const s = c.createBufferSource(), g = c.createGain(), wet = c.createGain(); s.buffer = b;
    g.gain.value = ghost ? .75 : 1; wet.gain.value = ghost ? 1.5 : name.startsWith('boss') ? .7 : .22;
    if (ghost) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 320; s.connect(f); f.connect(g); f.connect(wet); } else { s.connect(g); s.connect(wet); }
    g.connect(this.out); wet.connect(this.echo); s.start();
    const now = c.currentTime; this.beds.gain.cancelScheduledValues(now); this.beds.gain.setTargetAtTime(.4, now, .12); this.beds.gain.setTargetAtTime(1, now + b.duration, .5);
    this.lines.add(s); s.onended = () => this.lines.delete(s); return b.duration;
  }
  /** Cut every spoken line short, when a scene is skipped. */
  hush() { this.lines.forEach(s => { try { s.stop(); } catch { /* already over */ } }); this.lines.clear(); if (this.ctx) { this.beds.gain.cancelScheduledValues(0); this.beds.gain.setTargetAtTime(1, this.ctx.currentTime, .2); } }

  loop(name: string, level: number, fade = .25) {
    const r = this.running.get(name), c = this.ctx;
    if (!c) { if (level > 0) this.running.set(name, { level }); else this.running.delete(name); return; }
    if (r) { if (r.level !== level) { r.level = level; r.gain?.gain.setTargetAtTime(level, c.currentTime, fade / 2); } return; }
    const b = this.ready.get('loop_' + name); if (!b || level <= 0) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + this.list.loops[name];
    g.gain.value = 0; g.gain.setTargetAtTime(level, c.currentTime, fade / 2); s.connect(g).connect(this.beds); s.start(); this.running.set(name, { gain: g, level });
  }
  playing() { return [...this.running].filter(([, r]) => r.level > 0).map(([n]) => n); }
}
