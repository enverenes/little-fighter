// Sample-based audio: layered SFX (round-robin variants, tools/audio-gen.py -> public/audio/sfx) and
// recorded voices listed in public/audio/performed/index.json (ultimate incantations: tools/incantations.py).
// Falls back to the procedural synth in sfx.ts for any SFX without a file, so nothing ever goes silent.
//
// API used by the game:
//   audio.play(name, { vol?, rate?, jitter? })   one-shot; `name` may be a base name with variants
//   audio.playLoop(name, key) / audio.stopLoop(key)
//   audio.voice(name, opts?: boolean | { slot?, priority? }): boolean   (boolean = legacy priority flag)
//   audio.hasVoice(name)

import { sfx } from './sfx';
import { music } from './music';

/** Round-robin variant counts: files are `<name>_1..n.mp3`; everything else is `<name>.mp3`. */
export const VARIANTS: Record<string, number> = {
  hit_light: 3, hit_heavy: 3, hit_crit: 2, finisher: 2, block: 3, block_heavy: 2, counter: 2, armor: 2,
  guard: 2, guard_break: 2, body_fall: 2, body_fall_armor: 2, bounce: 2, land: 2, crouch: 2,
  step: 4, step_armor: 4, jump: 2, launch: 2, smash: 2, skid: 2, getup: 2, spin: 3,
  swing_katana_light: 3, swing_katana_heavy: 3, swing_saber_light: 3, swing_saber_heavy: 3,
  swing_greatsword_light: 3, swing_greatsword_heavy: 3, swing_shortblade_light: 3, swing_shortblade_heavy: 3,
};
const SINGLES = [
  ...['ronin','kaito','bastion','kade','sora','isana'].flatMap(id=>[`ult_charge_${id}`,`ult_release_${id}`]),
  ...['warden','glasswitch','regent','sevrin'].flatMap(id=>[`ult_charge_${id}`,`ult_release_${id}`,`boss_arrive_${id}`,`boss_phase_${id}`,`boss_pulse_${id}`]),
  'sevrin_needle', 'sevrin_vice', 'sevrin_backpressure',
  'shot_kade', 'shot_sora', 'shot_hit_kade', 'shot_hit_sora',
  'dizzy', 'dash', 'dive', 'blink', 'blink_out', 'charge', 'slam', 'slam_windup', 'heavy_leap', 'whirl_loop',
  'sweep_low', 'stance_draw', 'iai', 'ko', 'round_start', 'round_gong', 'pickup', 'throw', 'ui_move', 'ui_confirm', 'ui_lock',
];
export const SFX_NAMES: string[] = [...Object.keys(VARIANTS), ...SINGLES];
/** Loops ship as WAV so Safari/iOS never hears LAME's padding at the seam. */
const WAV_NAMES = new Set(['whirl_loop']);

// Mix levels after loudness normalisation. The impact / weight files are no longer level-matched
// as one block: audio-gen.py's SPK_TRIM now spreads them by small-speaker (200 Hz high-passed) RMS,
// so a jab is 2.4 dB under a body blow and a landing 8.5 dB under that *in the file*. These numbers
// only place that family back where it sat in the mix; they are ~1.5x because the files themselves
// dropped ~5 dB to make room for the finisher at the top of the range. Everything outside that
// family is untouched.
const LEVEL: Array<[RegExp, number]> = [
  [/^boss_arrive_/, .8], [/^boss_phase_/, .7], [/^boss_pulse_/, .72],
  [/^ult_charge_/, .55], [/^ult_release_/, .95], [/^shot_hit_/, .65], [/^shot_/, .6],
  [/^hit_light$/, 1.5], [/^hit_heavy$/, 1.6], [/^hit_crit$/, 1.6], [/^finisher$/, 1.55], [/^slam$/, 1.7], [/^ko$/, 1.6],
  [/^counter$/, 1.6], [/^block_heavy$/, 1.65], [/^block$/, 1.5], [/^guard_break$/, 1.45], [/^armor$/, 1.4],
  [/^body_fall/, 1.45], [/^bounce$/, 1.25], [/^smash$/, 1.4], [/^round_/, 0.9], [/^iai$/, 1.45], [/^launch$/, 1.35],
  [/^blink_out$/, 0.75], [/^blink$/, 0.7], [/^sweep_low$/, 1.4], [/^swing_.*_heavy$/, 0.65], [/^dive$/, 0.6],
  [/^charge$/, 0.6], [/^pickup$/, 0.6], [/^throw$/, 1.15], [/^stance_draw$/, 0.6], [/^heavy_leap$/, 1.2],
  [/^slam_windup$/, 0.6], [/^whirl_loop$/, 0.55], [/^land$/, 1.7], [/^crouch$/, 1.4], [/^skid$/, 0.95],
  [/^getup$/, 1.65], [/^dizzy$/, 0.45], [/^dash$/, 0.5], [/^swing_.*_light$/, 0.5], [/^spin$/, 0.45], [/^ui_/, 0.45],
  [/^jump$/, 0.4], [/^guard$/, 0.35], [/^step/, 1.15],
];
// Random playback-rate spread: tonal / UI / announcer cues stay in tune, impacts get real variety
const JITTER: Array<[RegExp, number]> = [
  [/^(ult_|shot_|boss_)/, 0],
  [/^(ui_|round_|ko$|pickup|dizzy|whirl_loop)/, 0],
  [/^(swing_|step|hit_|block|land|crouch|body_fall|bounce|armor|guard|skid|getup|spin)/, 0.10],
];
// Old event names used across the game -> sample names
const LEGACY: Record<string, string> = {
  hit: 'hit_light', throwW: 'throw', blast: 'launch',
  // Isana's harpoon: a quick saber-weight whistle for thrusts, the greatsword's heavy air for big swings
  swing_harpoon_light: 'swing_saber_light', swing_harpoon_heavy: 'swing_greatsword_heavy',
  step_1: 'step', step_2: 'step', step_armor_1: 'step_armor', step_armor_2: 'step_armor',
};
const levelFor = (base: string) => PERFORMED_SFX.has(base) ? 1 : LEVEL.find(([re]) => re.test(base))?.[1] ?? 0.9;
const jitterFor = (base: string) => JITTER.find(([re]) => re.test(base))?.[1] ?? 0.05;

// Fighters don't grunt or yell in combat (the impact sounds carry every hit); the ultimate's incantation is
// their only combat line. Inside a slot an equal-or-higher class interrupts, a lower one is dropped.
const VOICE_CLASS: Array<[RegExp, number]> = [[/_ultimate\d*$/, 5], [/_phase$/, 4], [/_(win|lose|intro|rivalry|quote)\d*$/, 3]];
const ANN_CLASS = 9;
/** With two other fighters already talking (3v3), only lines of this class or above still get through. */
const CROWD_CLASS = 5;
const MUSIC_LEVEL = 0.26;
const PERFORMED_SFX = new Set(['hit_light','hit_heavy','hit_crit','block','block_heavy','armor','step','body_fall']);
// These calls are intentionally dry: keep the actor's pitch and one clear delivery.
const CLEAN_ULTIMATES = new Set(['ronin_ultimate','kaito_ultimate','kade_ultimate']);

export type VoiceSlot = 'ann' | 'p1' | 'p2' | `fighter-${number}`;
export interface VoiceOpts { slot?: VoiceSlot; priority?: boolean }
interface PlayOpts { vol?: number; rate?: number; jitter?: number }
interface Playing { src: AudioBufferSourceNode; g: GainNode; until: number; cls: number }

class AudioBank {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private annBus!: GainNode;
  private charBus!: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private pending = new Map<string, ArrayBuffer>();
  private voiceFiles = new Set<string>();
  private lastVariant = new Map<string, number>();
  private lastPlay = new Map<string, number>();
  private loops = new Map<string, { src: AudioBufferSourceNode; g: GainNode }>();
  private slots: Partial<Record<VoiceSlot, Playing | null>> = { ann: null, p1: null, p2: null };
  private duckUntil = 0;
  private duckDip = MUSIC_LEVEL;
  private spellRoom: AudioBuffer | null = null;
  musicBus!: GainNode;
  muted = false;

  constructor() {
    for (const n of SFX_NAMES) {
      if(PERFORMED_SFX.has(n))continue;
      const count = VARIANTS[n];
      const ext = WAV_NAMES.has(n) ? 'wav' : 'mp3';
      if (count) for (let i = 1; i <= count; i++) this.prefetch(`${n}_${i}`, `/audio/sfx/${n}_${i}.${ext}`);
      else this.prefetch(n, `/audio/sfx/${n}.${ext}`);
    }
    fetch('/audio/performed/index.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((files: Record<string,string>) => {
        for (const [n,path] of Object.entries(files)) {
          const isVoice=/^(ronin|kaito|bastion|kade|sora|isana|warden|glasswitch|regent|sevrin|announcer)_/.test(n);
          if(isVoice)this.voiceFiles.add(n);
          this.prefetch(isVoice?`voice/${n}`:n,path);
        }
      })
      .catch(() => undefined);
    const unlock = () => this.unlock();
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);
  }

  private prefetch(key: string, url: string) {
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url))))
      .then((ab) => { this.pending.set(key, ab); this.decodePending(); })
      .catch(() => undefined);
  }

  unlock() {
    if (this.ctx) { this.ctx.resume().catch(() => undefined); return; }
    try {
      this.ctx = new AudioContext();
      // A quiet, long chamber around ultimate voices; the dry words remain in front.
      this.spellRoom=this.ctx.createBuffer(2,Math.floor(this.ctx.sampleRate*1.4),this.ctx.sampleRate);
      let seed=1717;
      for(let ch=0;ch<2;ch++) {
        const data=this.spellRoom.getChannelData(ch);
        for(let i=0;i<data.length;i++){seed=(seed*16807)%2147483647;data[i]=i<this.ctx.sampleRate*.045?0:(seed/2147483647*2-1)*Math.exp(-i/(this.ctx.sampleRate*.27));}
      }
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
      // SFX -> gentle bus compressor -> master: stacked impacts stay dense instead of clipping
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.8;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.15;
      this.annBus = this.ctx.createGain(); this.annBus.gain.value = 1.0;
      this.charBus = this.ctx.createGain(); this.charBus.gain.value = 1.0;
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = MUSIC_LEVEL;
      this.sfxBus.connect(comp).connect(this.master);
      this.annBus.connect(this.master); this.charBus.connect(this.master); this.musicBus.connect(this.master);
      const limiter=this.ctx.createDynamicsCompressor();
      limiter.threshold.value=-3;limiter.knee.value=0;limiter.ratio.value=12;limiter.attack.value=.002;limiter.release.value=.08;
      this.master.connect(limiter).connect(this.ctx.destination);
      music.attach(this.ctx, this.musicBus);
      this.decodePending();
    } catch { this.ctx = null; }
  }

  suspend() {
    music.stop();
    void this.ctx?.suspend().catch(() => {});
  }

  private decodePending() {
    if (!this.ctx) return;
    for (const [key, ab] of [...this.pending]) {
      this.pending.delete(key);
      this.ctx.decodeAudioData(ab.slice(0)).then((buf) => this.buffers.set(key, buf)).catch(() => undefined);
    }
  }

  get ready(): boolean { return !!this.ctx && this.buffers.size > 0; }
  get loadedCount(): number { return this.buffers.size; }

  /** Base name -> a decoded buffer: exact file, else a random variant (never the same index twice in a row). */
  private resolveSfx(base: string): AudioBuffer | null {
    const exact = this.buffers.get(base);
    if (exact) return exact;
    const n = VARIANTS[base];
    if (!n) return null;
    let i = 1 + Math.floor(Math.random() * n);
    if (n > 1 && i === this.lastVariant.get(base)) i = 1 + (i % n);
    let buf = this.buffers.get(`${base}_${i}`);
    for (let k = 1; k <= n && !buf; k++) { buf = this.buffers.get(`${base}_${k}`); i = k; }
    if (buf) this.lastVariant.set(base, i);
    return buf ?? null;
  }

  /** Play a sound effect by name (sample if loaded, procedural fallback otherwise). */
  play(name: string, opts: PlayOpts = {}) {
    if (this.muted) return;
    const base = LEGACY[name] ?? name;
    // overlap guard: the same cue re-triggered within 25 ms (both fighters landing, host+guest echo) is one sound
    const now = this.ctx ? this.ctx.currentTime : performance.now() / 1000;
    const last = this.lastPlay.get(base);
    if (last !== undefined && now - last < 0.025) return;
    this.lastPlay.set(base, now);
    const buf = this.ctx ? this.resolveSfx(base) : null;
    if(this.ctx && base.startsWith('ult_release_')) this.duck(-8,now,now+.65,false);
    if (!buf || !this.ctx) {
      const table = sfx as Record<string, (() => void) | undefined>;
      (table[name] ?? table[base])?.();
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const jitter = opts.jitter ?? jitterFor(base);
    src.playbackRate.value = (opts.rate ?? 1) * (1 + (Math.random() * 2 - 1) * jitter);
    const g = this.ctx.createGain();
    g.gain.value = (opts.vol ?? 1) * levelFor(base);
    src.connect(g).connect(this.sfxBus);
    src.start();
  }

  /** Start a looping cue under `key` (plain identifier, e.g. 'whirl0'); starting an existing key restarts it. */
  playLoop(name: string, key: string) {
    if (this.muted || !this.ctx) return;
    this.stopLoop(key);
    const base = LEGACY[name] ?? name;
    const buf = this.resolveSfx(base);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(levelFor(base), now + 0.015);
    src.connect(g).connect(this.sfxBus);
    src.start();
    this.loops.set(key, { src, g });
  }

  /** Stop a loop: 40 ms gain ramp to zero, then the source is released. */
  stopLoop(key: string) {
    const l = this.loops.get(key);
    if (!l || !this.ctx) return;
    this.loops.delete(key);
    const now = this.ctx.currentTime;
    l.g.gain.cancelScheduledValues(now);
    l.g.gain.setValueAtTime(l.g.gain.value, now);
    l.g.gain.linearRampToValueAtTime(0, now + 0.04);
    try { l.src.stop(now + 0.05); } catch { /* already stopped */ }
  }

  /** True if the exact voice file or any numbered variant (`name1..name9`) exists. */
  hasVoice(name: string): boolean {
    if (this.voiceFiles.has(name)) return true;
    for (let i = 1; i <= 9; i++) if (this.voiceFiles.has(name + i)) return true;
    return false;
  }

  private resolveVoice(name: string): string | null {
    if (this.buffers.has(`voice/${name}`)) return name;
    const cands: string[] = [];
    for (let i = 1; i <= 9; i++) if (this.buffers.has(`voice/${name}${i}`)) cands.push(name + i);
    if (!cands.length) return null;
    let i = Math.floor(Math.random() * cands.length);
    if (cands.length > 1 && i === this.lastVariant.get(`voice/${name}`)) i = (i + 1) % cands.length;
    this.lastVariant.set(`voice/${name}`, i);
    return cands[i];
  }

  /**
   * Voice lines on independent slots ('ann' | 'p1' | 'p2' | 'fighter-n'). Inside a slot an equal-or-higher class
   * interrupts, a lower one is dropped; never queued.
   * Legacy boolean arg = priority flag; without a slot, announcer lines take 'ann' and fighter lines 'p1'.
   * Returns false when the line was dropped.
   */
  voice(name: string, opts?: boolean | VoiceOpts): boolean {
    if (this.muted || !this.ctx) return false;
    const o: VoiceOpts = typeof opts === 'boolean' ? { priority: opts } : opts ?? {};
    const isAnn = name.startsWith('announcer_');
    const slot: VoiceSlot = o.slot ?? (isAnn ? 'ann' : 'p1');
    const file = this.resolveVoice(name);
    const buf = file ? this.buffers.get(`voice/${file}`) : undefined;
    if (!buf) return false;
    const cls = isAnn || o.priority ? ANN_CLASS : VOICE_CLASS.find(([re]) => re.test(name))?.[1] ?? 2;
    const now = this.ctx.currentTime;
    // Six-player fights keep two audible performers at a time; ultimates cut through.
    if(!isAnn && cls<CROWD_CLASS && Object.entries(this.slots).filter(([key,p])=>key!=='ann'&&key!==slot&&p&&p.until>now).length>=2)return false;
    const cur = this.slots[slot];
    if (cur && now < cur.until - 0.05) {
      if (cls < cur.cls) return false;
      // a 12 ms fade instead of a hard stop: cutting a waveform mid-cycle clicks
      cur.g.gain.setTargetAtTime(0, now, 0.004);
      try { cur.src.stop(now + 0.03); } catch { /* already ended */ }
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    src.connect(g).connect(slot === 'ann' ? this.annBus : this.charBus);
    const spell=/_ultimate\d*$/.test(name);
    const boss=/^(warden|glasswitch|regent|sevrin)_/.test(name);
    let room: ConvolverNode | null=null, wet: GainNode | null=null;
    if(spell && !boss && !CLEAN_ULTIMATES.has(name) && this.spellRoom) {
      room=this.ctx.createConvolver();room.buffer=this.spellRoom;
      wet=this.ctx.createGain();wet.gain.value=.20;
      g.connect(wet).connect(room).connect(this.charBus);
      const shadow=this.ctx.createBufferSource(),body=this.ctx.createGain(),low=this.ctx.createBiquadFilter();
      shadow.buffer=buf;shadow.playbackRate.value=2**(-5/12);body.gain.value=.13;
      low.type='lowpass';low.frequency.value=1300;
      shadow.connect(low).connect(body).connect(g);shadow.start(now+.025);shadow.stop(now+buf.duration);
      shadow.onended=()=>{shadow.disconnect();low.disconnect();body.disconnect();};
    }
    src.onended=()=>{g.disconnect();if(room)window.setTimeout(()=>{room?.disconnect();wet?.disconnect();},1500);};
    src.start();
    const until = now + buf.duration;
    this.slots[slot] = { src, g, until, cls };
    if (slot === 'ann') this.duck(-7, now, until, true);
    else if (boss) this.duck(-8, now, until, false);
    else if (spell) this.duck(-5, now, until, false);
    return true;
  }

  /** Music (and, for the announcer, the fighter bus) ducks while a line plays and eases back afterwards. */
  private duck(dipDb: number, now: number, until: number, chars: boolean) {
    const restoreAt = Math.max(until + 0.2, this.duckUntil);
    const dip = MUSIC_LEVEL * 10 ** (dipDb / 20);
    const target = this.duckUntil > now ? Math.min(dip, this.duckDip) : dip;
    this.duckDip = target; this.duckUntil = restoreAt;
    const mg = this.musicBus.gain;
    mg.cancelScheduledValues(now); mg.setValueAtTime(mg.value, now);
    mg.setTargetAtTime(target, now, 0.04); mg.setTargetAtTime(MUSIC_LEVEL, restoreAt, 0.08);
    if (chars) {
      const cg = this.charBus.gain;
      cg.cancelScheduledValues(now); cg.setValueAtTime(cg.value, now);
      cg.setTargetAtTime(0.5, now, 0.03); cg.setTargetAtTime(1, until, 0.05);
    }
  }
}

export const audio = new AudioBank();
