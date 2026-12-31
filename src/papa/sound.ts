// Plays the story mode's audio. Every cue has several takes; the same take never plays twice in a row.
import { GROAN, speaks } from './hung';
import { Score, type Song, type Want } from './score';
const BASE = 'papa/sound/';
interface List {
  takes: Record<string, number>; loops: Record<string, number>; songs: Record<string, number>;
  /** In a finished build all files are joined into all0.mp3, all1.mp3 and so on (tools/pack-sound.mjs): where each one starts, how long it is and which of them it is in, and how large they are. */
  pack?: Record<string, [start: number, length: number, part: number]>; sizes?: number[];
}

/** The last stage: straight up to .6, then bending toward .95, for input up to `span`. */
export const ROUND = {
  span: 2.5,
  bend: (v: number) => { const a = Math.abs(v); return a < .6 ? v : Math.sign(v) * (.6 + .35 * Math.tanh((a - .6) / .35)); },
  curve() { const n = 4097, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = this.bend((i / (n - 1) * 2 - 1) * this.span); return o; },
};

/** Sea, wind and music stay this far under the blows. */
const BEDS = .7;
/** Up to which pitch he hears, in Hertz: always, and while his ears are shut. */
const EAR = { open: 20000, shut: 330 } as const;
/** What belongs to the lullaby. It is music, and it isn't in the two songs (score.ts). Once such a piece has died away it starts from its beginning again; the sea just goes on. */
const OWN = new Set(['evening', 'homeward', 'hush']);

export class Sound {
  private ctx: AudioContext | null = null;
  private raw = new Map<string, ArrayBuffer>();
  private ready = new Map<string, AudioBuffer>();
  private list: List = { takes: {}, loops: {}, songs: {} };
  /** The two songs. */
  readonly score = new Score();
  private out!: GainNode; private beds!: GainNode; private still!: GainNode; private echo!: ConvolverNode; private room!: GainNode;
  /** The player's own three volumes. */
  private tunes!: GainNode; private talk!: GainNode; private far!: GainNode; private fx!: GainNode; private air!: GainNode; private set = { music: .8, voice: .8, fx: .8 };
  private running = new Map<string, { gain?: GainNode; from?: AudioBufferSourceNode; level: number }>(); // no gain yet: asked for before it could be heard
  private last = new Map<string, { take: number; at: number }>();
  private lines = new Map<AudioBufferSourceNode, GainNode>(); private held = false; private ear!: BiquadFilterNode; private deaf = false;
  /** The very last thing before the speakers, for measuring. */
  end: AudioNode | null = null;

  /** Fetch everything up front, so no blow is ever silent the first time. */
  async load(progress: (part: number) => void) {
    this.list = await (await fetch(BASE + 'list.json')).json();
    if (this.list.pack && this.list.sizes) {
      const sizes = this.list.sizes, total = sizes.reduce((a, n) => a + n, 0); let got = 0;
      const parts = await Promise.all(sizes.map(async (size, i) => {
        const all = new Uint8Array(size), read = (await fetch(`${BASE}all${i}.mp3`)).body!.getReader(); let at = 0;
        for (;;) { const { done, value } = await read.read(); if (done) return all; all.set(value.subarray(0, size - at), at); at += value.length; got += value.length; progress(Math.min(1, got / total)); }
      }));
      for (const [n, [at, size, i]] of Object.entries(this.list.pack)) this.raw.set(n, parts[i].buffer.slice(at, at + size)); return;
    }
    const files = Object.entries(this.list.takes).flatMap(([n, c]) => c ? Array.from({ length: c }, (_, i) => `${n}_${i + 1}`) : [n]).concat(Object.keys(this.list.loops).map(n => 'loop_' + n), Object.keys(this.list.songs ?? {}).map(n => 'song_' + n));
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
    // Everything is evened out first, then rounded off. The compressor quietly adds volume of its own (about 4 dB here), which used to push
    // loud moments past full scale: "trim" takes it back out, and the last stage bends whatever is still too loud instead of cutting it flat.
    const even = c.createDynamicsCompressor(); even.threshold.value = -10; even.knee.value = 10; even.ratio.value = 3; even.attack.value = .003; even.release.value = .2;
    const trim = c.createGain(), round = c.createWaveShaper(); trim.gain.value = .88 / ROUND.span; round.curve = ROUND.curve(); round.oversample = '4x';
    this.out = c.createGain(); this.out.gain.value = .9; this.ear = c.createBiquadFilter(); this.ear.type = 'lowpass'; this.ear.frequency.value = EAR.open; this.ear.Q.value = .4; this.out.connect(this.ear).connect(even).connect(trim).connect(round).connect(c.destination); this.end = round;
    this.beds = c.createGain(); this.still = c.createGain(); this.still.gain.value = BEDS; this.beds.connect(this.still).connect(this.out);
    this.echo = c.createConvolver(); this.echo.buffer = this.hall(c, 2.6);
    this.room = c.createGain(); this.room.gain.value = .1; this.room.connect(this.echo).connect(this.out);
    this.fx = c.createGain(); this.fx.connect(this.out); this.fx.connect(this.room); this.air = c.createGain(); this.air.connect(this.beds); this.tunes = c.createGain(); this.tunes.connect(this.beds);
    this.talk = c.createGain(); this.talk.connect(this.out); this.far = c.createGain(); this.far.connect(this.echo); this.levels(this.set, 0); this.score.opens(c, this.tunes, this.echo);
    await c.resume();
    const songs = Object.keys(this.list.songs ?? {}).reverse(); // the menu has been waiting for one of them
    await Promise.all([...songs.map(async n => { try { this.score.songs[n as Song] = await c.decodeAudioData(this.raw.get('song_' + n)!); } catch { /* then it is quiet */ } }), ...[...this.raw].map(async ([n, b]) => { if (n.startsWith('song_')) return; try { this.ready.set(n, await c.decodeAudioData(b)); } catch { /* skip a broken file */ } })]);
    this.raw.clear();
    for (const [n, r] of [...this.running]) { this.running.delete(n); this.loop(n, r.level, 1); }
  }
  /** 0 to 1 each. Everything was mixed at .8, so there is a little room above it. */
  levels(v: { music: number; voice: number; fx: number }, soft = .05) {
    this.set = { music: v.music, voice: v.voice, fx: v.fx }; const c = this.ctx; if (!c || !this.fx) return;
    const to = (g: GainNode, x: number) => { const y = (x / .8) ** 2; if (soft) g.gain.setTargetAtTime(y, c.currentTime, soft); else g.gain.value = y; };
    to(this.tunes, v.music); to(this.talk, v.voice); to(this.far, v.voice); to(this.fx, v.fx); to(this.air, v.fx);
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

  cue(name: string, pan = 0, level = 1, pitch = 1) {
    if (name.startsWith('voice_') && !speaks(name.slice(6))) { name = GROAN.name; pitch = GROAN.pitch; }
    const c = this.ctx, takes = this.list.takes[name]; if (!c || takes === undefined) return;
    const was = this.last.get(name), t = c.currentTime;
    if (was && t - was.at < .03) return;
    let take = 1 + Math.floor(Math.random() * takes); if (takes > 1 && take === was?.take) take = take % takes + 1;
    this.last.set(name, { take, at: t });
    const b = this.ready.get(takes ? `${name}_${take}` : name); if (!b) return;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = b; s.playbackRate.value = pitch * (takes && !name.startsWith('gather') ? .96 + Math.random() * .08 : 1); g.gain.value = level * (.92 + Math.random() * .16); p.pan.value = Math.max(-.8, Math.min(.8, pan));
    this.track(s).connect(g).connect(p).connect(this.fx); s.start(); if (name === 'farcry') this.makesRoom(.22, b.duration * .7);
  }
  /** The music and the wind step back for somebody who has to be heard. */
  private makesRoom(level: number, sec: number) { const now = this.ctx!.currentTime; this.beds.gain.cancelScheduledValues(now); this.beds.gain.setTargetAtTime(level, now, .12); this.beds.gain.setTargetAtTime(1, now + sec, .5); }
  /** Spoken lines. A ghost line comes from far away: thin, and mostly echo. The being speaks inside his head: the room barely answers. */
  voice(name: string, ghost = false) {
    const c = this.ctx, b = speaks(name) ? this.ready.get('voice_' + name) : undefined; if (!c || !b) return 0;
    const s = c.createBufferSource(), g = c.createGain(), wet = c.createGain(), from = this.track(s); s.buffer = b;
    g.gain.value = ghost ? .7 : 1; wet.gain.value = ghost ? 1.3 : name.startsWith('boss') ? .6 : name.startsWith('demon') ? .08 : .16;
    if (ghost) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 320; from.connect(f); f.connect(g); f.connect(wet); } else { from.connect(g); from.connect(wet); }
    g.connect(this.talk); wet.connect(this.far); s.start();
    this.makesRoom(.4, b.duration); return b.duration;
  }
  /** Remembers a sound while it plays, behind a volume of its own, so it can be faded out early. */
  private track(s: AudioBufferSourceNode) { const g = this.ctx!.createGain(); s.connect(g); this.lines.set(s, g); s.onended = () => this.lines.delete(s); return g; }
  /** Fades out everything that is being said or struck, when a scene is skipped. Stopping it dead would click. */
  hush() {
    const c = this.ctx; if (!c) return; const now = c.currentTime;
    this.lines.forEach((g, s) => { g.gain.setTargetAtTime(0, now, .05); try { s.stop(now + .35); } catch { /* already over */ } }); this.lines.clear();
    this.beds.gain.cancelScheduledValues(now); this.beds.gain.setTargetAtTime(1, now, .2); this.deafen(false);
  }
  /** As if his head were under water: he hears his own blood, and everything else only from very far away. */
  deafen(v: boolean) { if (!this.ctx || v === this.deaf) return; this.deaf = v; this.ear.frequency.setTargetAtTime(v ? EAR.shut : EAR.open, this.ctx.currentTime, v ? .05 : .4); }
  /** The world holds its breath: only blows and voices are left. */
  hold(v: boolean, soft = v ? .12 : .5) { if (!this.ctx || v === this.held) return; this.held = v; this.still.gain.setTargetAtTime(v ? .04 : BEDS, this.ctx.currentTime, soft); }

  /** The one piece that plays: a part of the two songs, or one that belongs to the lullaby. Nothing else does. */
  tune(w: Want) { const own = OWN.has(w.name); for (const n of OWN) this.loop(n, n === w.name ? w.level : 0, n === w.name ? w.fade : w.out); this.score.want(own ? { ...w, name: '' } : w); }

  loop(name: string, level: number, fade = .25) {
    const r = this.running.get(name), c = this.ctx, b = this.ready.get('loop_' + name);
    if (!c || !b) { if (level > 0) this.running.set(name, { level }); else this.running.delete(name); return; } // open() starts it once it can be heard
    if (r) {
      if (r.level !== level) { r.level = level; r.gain?.gain.setTargetAtTime(level, c.currentTime, fade / 2); }
      if (level <= 0 && OWN.has(name)) { r.from?.stop(c.currentTime + fade * 4); this.running.delete(name); }
      return;
    }
    if (level <= 0) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + this.list.loops[name];
    g.gain.value = 0; g.gain.setTargetAtTime(level, c.currentTime, fade / 2); s.connect(g).connect(OWN.has(name) ? this.tunes : this.air); s.start(); this.running.set(name, { gain: g, from: s, level });
  }
  playing() { return [...this.running].filter(([, r]) => r.level > 0).map(([n]) => n); }
}
