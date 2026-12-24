/**
 * RareBird Adaptive Arcade Music Engine
 * Pure Web Audio API multi-voice soundtrack that adapts seamlessly to every game phase
 * and reacts dynamically when the round timer runs low.
 */

export type MusicTrack = 'dashboard' | 'countdown' | 'playing' | 'urgent' | 'reveal' | 'finished';

interface MusicConfig {
  track: MusicTrack;
  /** 0 = calm/normal, 1 = maximum panic (last seconds) */
  urgency: number;
  enabled: boolean;
}

const MIDI_FREQ = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

// Chord progressions (MIDI notes)
const CHORDS_DASHBOARD = [
  [53, 57, 60, 64], // Fmaj7
  [55, 59, 62, 64], // G6
  [52, 55, 59, 62], // Em7
  [57, 60, 64, 67], // Am7
];
const BASS_DASHBOARD = [41, 43, 40, 45];
const ARP_DASHBOARD = [
  [72, 69, 64, 67, 72, 76, 72, 69],
  [74, 71, 67, 69, 74, 79, 74, 71],
  [71, 67, 64, 67, 71, 74, 71, 67],
  [72, 69, 64, 67, 76, 72, 69, 64],
];

const CHORDS_PLAYING = [
  [57, 60, 64, 67], // Am7
  [53, 57, 60, 64], // Fmaj7
  [60, 64, 67, 71], // Cmaj7
  [55, 59, 62, 67], // G
];
const BASS_PLAYING = [45, 41, 48, 43];
const LEAD_PLAYING = [
  76, 0, 72, 74, 76, 0, 79, 76,
  72, 0, 69, 72, 76, 74, 72, 0,
  79, 0, 76, 79, 84, 83, 79, 76,
  74, 0, 71, 74, 79, 76, 74, 0,
];

const CHORDS_URGENT = [
  [57, 60, 64], // Am
  [56, 60, 63], // Ab+tension / Fm/Ab
  [55, 59, 62], // G
  [52, 56, 59], // E7 tension
];
const BASS_URGENT = [45, 44, 43, 40];
const ARP_URGENT = [
  [81, 76, 84, 76, 81, 76, 88, 76],
  [80, 75, 84, 75, 80, 75, 87, 75],
  [79, 74, 83, 74, 79, 74, 86, 74],
  [76, 71, 80, 71, 76, 71, 83, 76],
];

const CHORDS_REVEAL = [
  [60, 64, 67, 71, 74], // Cmaj9
  [57, 60, 64, 67, 71], // Am9
  [53, 57, 60, 64], // Fmaj7
  [55, 59, 62, 65, 69], // G9
];
const BASS_REVEAL = [48, 45, 41, 43];

const CHORDS_FINISHED = [
  [60, 64, 67, 72], // C
  [55, 59, 62, 67], // G
  [57, 60, 64, 69], // Am
  [53, 57, 60, 65], // F
];
const BASS_FINISHED = [48, 43, 45, 41];
const FANFARE_LEAD = [
  72, 72, 76, 79, 84, 0, 81, 79,
  79, 74, 76, 79, 83, 0, 79, 0,
  81, 76, 79, 81, 84, 0, 79, 76,
  77, 77, 76, 74, 72, 0, 0, 0,
];

class RareBirdMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private config: MusicConfig = {
    track: 'dashboard',
    urgency: 0,
    enabled: true,
  };

  private unlocked = false;
  private timerId: number | null = null;
  private step = 0;
  private nextNoteTime = 0;
  private duckTimer: number | null = null;
  private fanfarePlayed = false;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private hidden = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.hidden = document.hidden;
        this.syncVolume(0.2);
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.14;

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 4200;
      this.musicFilter.Q.value = 0.7;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.musicFilter.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Build reusable short white-noise buffer for snares/hats/shakers
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate * 0.5, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.syncVolume(0.25);
    this.startLoopIfNeeded();
  }

  public setState(next: Partial<MusicConfig>): void {
    const prevTrack = this.config.track;
    this.config = { ...this.config, ...next };

    if (next.track && next.track !== prevTrack) {
      this.step = 0;
      if (next.track === 'finished') {
        this.fanfarePlayed = false;
      }
      if (next.track === 'countdown') {
        this.startCountdownDrone();
      } else {
        this.stopCountdownDrone();
      }
      if (this.ctx) {
        this.nextNoteTime = Math.max(this.ctx.currentTime + 0.04, this.nextNoteTime);
      }
    }

    if (this.unlocked) {
      this.syncVolume(0.25);
      this.startLoopIfNeeded();
    }
  }

  public duck(gainFactor = 0.42, durationMs = 240): void {
    if (!this.ctx || !this.masterGain || !this.config.enabled || this.hidden) return;
    const now = this.ctx.currentTime;
    const target = this.baseGain() * gainFactor;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.025);
    if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
    this.duckTimer = window.setTimeout(() => {
      this.syncVolume(0.18);
    }, durationMs);
  }

  private baseGain(): number {
    if (!this.config.enabled || this.hidden) return 0.0001;
    switch (this.config.track) {
      case 'dashboard':
        return 0.24;
      case 'countdown':
        return 0.22;
      case 'playing':
        return 0.26;
      case 'urgent':
        return 0.3 + this.config.urgency * 0.05;
      case 'reveal':
        return 0.22;
      case 'finished':
        return 0.28;
    }
  }

  private syncVolume(timeConstant = 0.2): void {
    if (!this.ctx || !this.masterGain || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.baseGain(), now, timeConstant);

    let cutoff = 4200;
    if (this.config.track === 'dashboard') cutoff = 3200;
    else if (this.config.track === 'reveal') cutoff = 3800;
    else if (this.config.track === 'playing') cutoff = 5200;
    else if (this.config.track === 'urgent') cutoff = 6800 + this.config.urgency * 3500;
    else if (this.config.track === 'finished') cutoff = 7200;
    this.musicFilter.frequency.setTargetAtTime(cutoff, now, 0.25);
  }

  private startCountdownDrone(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicFilter || !this.config.enabled || !this.unlocked) return;
    this.stopCountdownDrone();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 3.4);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 2.8);
    gain.gain.linearRampToValueAtTime(0.0001, now + 3.6);
    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + 3.7);
    this.droneOsc = osc;
    this.droneGain = gain;
  }

  private stopCountdownDrone(): void {
    if (this.droneGain && this.ctx) {
      try {
        this.droneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
      } catch {
        // ignore
      }
      this.droneOsc = null;
      this.droneGain = null;
    }
  }

  private getBpm(): number {
    switch (this.config.track) {
      case 'dashboard':
        return 108;
      case 'countdown':
        return 120;
      case 'playing':
        return 126;
      case 'urgent':
        return Math.round(142 + this.config.urgency * 16); // ramps 142 -> 158 BPM in final seconds!
      case 'reveal':
        return 102;
      case 'finished':
        return 122;
    }
  }

  private startLoopIfNeeded(): void {
    if (this.timerId !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timerId = window.setInterval(() => this.scheduler(), 32);
  }

  private scheduler(): void {
    if (!this.ctx || !this.unlocked) return;
    if (!this.config.enabled || this.hidden) {
      this.nextNoteTime = this.ctx.currentTime + 0.1;
      return;
    }
    if (this.ctx.state === 'suspended') return;

    const lookAhead = 0.14;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleStep(this.step, this.nextNoteTime);
      const sixteenth = 60 / this.getBpm() / 4;
      this.nextNoteTime += sixteenth;
      this.step = (this.step + 1) % 64; // 4 bars x 16 steps
    }
  }

  private scheduleStep(step: number, time: number): void {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    switch (this.config.track) {
      case 'dashboard':
        this.playDashboardStep(bar, beatStep, time);
        break;
      case 'countdown':
        // Countdown hits are driven precisely by CountdownScreen; subtle heartbeat pulse only
        if (beatStep % 4 === 0) {
          this.playKick(time, 0.22, 110, 42);
        }
        break;
      case 'playing':
        this.playPlayingStep(bar, beatStep, time);
        break;
      case 'urgent':
        this.playUrgentStep(bar, beatStep, time);
        break;
      case 'reveal':
        this.playRevealStep(bar, beatStep, time);
        break;
      case 'finished':
        this.playFinishedStep(bar, beatStep, time);
        break;
    }
  }

  private playDashboardStep(bar: number, s: number, t: number): void {
    // Warm sparkling pad on downbeat of each bar
    if (s === 0) {
      this.playPad(CHORDS_DASHBOARD[bar], t, 2.1, 0.045);
    }
    // Bouncy soft kick on 0 and 8
    if (s === 0 || s === 8 || (bar % 2 === 1 && s === 14)) {
      this.playKick(t, 0.24, 130, 46);
    }
    // Light shaker/hat
    if (s % 2 === 0) {
      this.playHat(t, s % 4 === 2 ? 0.042 : 0.018, 0.045);
    }
    // Warm round bass
    if (s === 0 || s === 6 || s === 10 || s === 14) {
      this.playBass(MIDI_FREQ(BASS_DASHBOARD[bar]), t, 0.28, 0.14, 'triangle');
    }
    // Shimmering marimba-pluck arp
    if (s % 2 === 0) {
      const note = ARP_DASHBOARD[bar][s / 2];
      this.playPluck(MIDI_FREQ(note), t, 0.26, 0.075, 'sine');
      this.playPluck(MIDI_FREQ(note + 12), t + 0.002, 0.11, 0.018, 'triangle');
    }
  }

  private playPlayingStep(bar: number, s: number, t: number): void {
    // Bright arcade chords pulsing on beats
    if (s === 0 || s === 8) {
      this.playPad(CHORDS_PLAYING[bar], t, 0.45, 0.036);
    }
    // Crisp 4-on-the-floor kick
    if (s % 4 === 0) {
      this.playKick(t, 0.34, 155, 48);
    }
    // Snare/clap on beats 2 & 4
    if (s === 4 || s === 12) {
      this.playSnare(t, 0.11);
    }
    // Driving offbeat hi-hats
    if (s % 2 === 0) {
      this.playHat(t, s % 4 === 2 ? 0.075 : 0.025, s % 4 === 2 ? 0.08 : 0.035);
    }
    // Bouncy octave synth bass
    const root = BASS_PLAYING[bar];
    if (s % 2 === 0) {
      const midi = s % 4 === 2 ? root + 12 : root;
      this.playBass(MIDI_FREQ(midi), t, 0.16, 0.16, 'sawtooth');
    }
    // Catchy staccato lead melody
    const leadIdx = (bar % 2) * 16 + s;
    const leadNote = LEAD_PLAYING[leadIdx];
    if (leadNote > 0) {
      this.playLead(MIDI_FREQ(leadNote), t, 0.14, 0.075);
    }
  }

  private playUrgentStep(bar: number, s: number, t: number): void {
    const u = this.config.urgency;
    // Driving heartbeat double-kick in final seconds!
    if (s % 4 === 0 || (u > 0.45 && s % 4 === 2)) {
      this.playKick(t, 0.38 + u * 0.1, 175, 44);
    }
    // Clockwork ticking rimshot on every 8th note (16th when super urgent)
    if (s % 2 === 0 || (u > 0.6 && s % 2 === 1)) {
      this.playTick(t, s % 4 === 0 ? 1580 : 1180, 0.045 + u * 0.03);
    }
    // Urgent snare & sizzling hats
    if (s === 4 || s === 12) {
      this.playSnare(t, 0.14);
    }
    this.playHat(t, s % 2 === 1 ? 0.08 : 0.03, 0.045);

    // Pulsing tension saw bass
    const root = BASS_URGENT[bar];
    this.playBass(MIDI_FREQ(s % 2 === 0 ? root : root + 12), t, 0.11, 0.16, 'sawtooth');

    // Frantic high-octave arpeggio
    const arpNote = ARP_URGENT[bar][s % 8];
    this.playLead(MIDI_FREQ(arpNote), t, 0.1, 0.058 + u * 0.025);

    // Subtle rising siren shimmer on bar downbeat when <= 5s
    if (s === 0 && u > 0.5) {
      this.playPad(CHORDS_URGENT[bar], t, 0.5, 0.05);
    }
  }

  private playRevealStep(bar: number, s: number, t: number): void {
    if (s === 0) {
      this.playPad(CHORDS_REVEAL[bar], t, 2.2, 0.055);
      this.playBass(MIDI_FREQ(BASS_REVEAL[bar]), t, 1.4, 0.11, 'sine');
    }
    // Sparkling harp cascade
    if (s % 2 === 0) {
      const chord = CHORDS_REVEAL[bar];
      const idx = (s / 2) % chord.length;
      this.playPluck(MIDI_FREQ(chord[idx] + 12), t, 0.42, 0.055, 'sine');
    }
    if (s === 8) {
      this.playHat(t, 0.025, 0.06);
    }
  }

  private playFinishedStep(bar: number, s: number, t: number): void {
    if (s === 0) {
      this.playPad(CHORDS_FINISHED[bar], t, 1.7, 0.055);
    }
    if (s % 4 === 0) {
      this.playKick(t, 0.3, 150, 48);
    }
    if (s === 4 || s === 12) {
      this.playSnare(t, 0.1);
    }
    if (s % 2 === 0) {
      this.playHat(t, s % 4 === 2 ? 0.065 : 0.024, 0.06);
    }
    if (s % 2 === 0) {
      this.playBass(MIDI_FREQ(BASS_FINISHED[bar] + (s % 4 === 2 ? 12 : 0)), t, 0.18, 0.14, 'triangle');
    }
    // Joyful brass-synth fanfare melody
    const note = FANFARE_LEAD[(bar % 2) * 16 + s];
    if (note > 0) {
      this.playLead(MIDI_FREQ(note), t, this.fanfarePlayed ? 0.18 : 0.24, 0.085);
    }
    if (bar === 3 && s === 15) {
      this.fanfarePlayed = true;
    }
  }

  // ===== Low-level synth voices =====

  private playPad(midis: number[], time: number, dur: number, peak: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const perVoice = peak / midis.length;
    for (const m of midis) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(MIDI_FREQ(m), time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(perVoice, time + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(gain);
      gain.connect(this.musicFilter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  private playBass(
    freq: number,
    time: number,
    dur: number,
    peak: number,
    type: OscillatorType
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(type === 'sawtooth' ? 520 : 400, time);
    lp.frequency.exponentialRampToValueAtTime(160, time + dur);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playPluck(
    freq: number,
    time: number,
    dur: number,
    peak: number,
    type: OscillatorType
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playLead(freq: number, time: number, dur: number, peak: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  private playKick(time: number, peak: number, startHz: number, endHz: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + 0.11);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playSnare(time: number, peak: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2100, time);
    hp.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicFilter);
    src.start(time);
    src.stop(time + 0.14);
  }

  private playHat(time: number, peak: number, dur: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7500, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicFilter);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  private playTick(time: number, freq: number, peak: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, time + 0.035);
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + 0.055);
  }
}

export const musicEngine = new RareBirdMusicEngine();
