import { musicEngine } from './music';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0,
  slideToFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(slideToFreq, start + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.025);
}

export type SfxKind =
  | 'join'
  | 'ready'
  | 'unready'
  | 'copy'
  | 'start'
  | 'leave'
  | 'error'
  | 'accept'
  | 'mythic'
  | 'reject'
  | 'done'
  | 'reveal'
  | 'countdown_3'
  | 'countdown_2'
  | 'countdown_1'
  | 'countdown_go'
  | 'timer_tick'
  | 'win';

export function playSfx(kind: SfxKind, muted: boolean): void {
  if (muted) return;
  switch (kind) {
    case 'join':
      playTone(523.25, 0.11, 'triangle', 0.075, 0);
      playTone(659.25, 0.16, 'triangle', 0.08, 0.07);
      playTone(783.99, 0.18, 'sine', 0.045, 0.12);
      break;
    case 'ready':
      playTone(587.33, 0.1, 'triangle', 0.08, 0);
      playTone(880, 0.16, 'sine', 0.07, 0.06);
      break;
    case 'unready':
      playTone(440, 0.1, 'sine', 0.05, 0, 360);
      break;
    case 'copy':
      playTone(783.99, 0.09, 'sine', 0.055, 0);
      playTone(1046.5, 0.1, 'sine', 0.04, 0.05);
      break;
    case 'start':
      playTone(523.25, 0.12, 'triangle', 0.08, 0);
      playTone(659.25, 0.12, 'triangle', 0.08, 0.08);
      playTone(783.99, 0.24, 'triangle', 0.085, 0.16);
      break;
    case 'countdown_3':
      playTone(392, 0.26, 'sawtooth', 0.06, 0, 340);
      playTone(196, 0.28, 'sine', 0.12, 0, 110);
      break;
    case 'countdown_2':
      playTone(493.88, 0.26, 'sawtooth', 0.065, 0, 440);
      playTone(246.94, 0.28, 'sine', 0.12, 0, 130);
      break;
    case 'countdown_1':
      playTone(587.33, 0.3, 'sawtooth', 0.075, 0, 520);
      playTone(293.66, 0.32, 'sine', 0.13, 0, 150);
      break;
    case 'countdown_go':
      musicEngine.duck(0.35, 380);
      playTone(523.25, 0.36, 'triangle', 0.11, 0);
      playTone(659.25, 0.38, 'triangle', 0.1, 0.03);
      playTone(783.99, 0.42, 'triangle', 0.1, 0.06);
      playTone(1046.5, 0.55, 'sawtooth', 0.06, 0.09);
      break;
    case 'timer_tick':
      playTone(1320, 0.05, 'triangle', 0.045, 0, 880);
      break;
    case 'done':
      playTone(330, 0.1, 'triangle', 0.08, 0);
      playTone(659.25, 0.16, 'sine', 0.07, 0.05);
      playTone(987.77, 0.22, 'sine', 0.06, 0.1);
      break;
    case 'accept':
      musicEngine.duck(0.6, 200);
      playTone(659.25, 0.09, 'triangle', 0.085, 0);
      playTone(987.77, 0.15, 'triangle', 0.075, 0.055);
      playTone(1318.5, 0.18, 'sine', 0.045, 0.1);
      break;
    case 'mythic':
      musicEngine.duck(0.3, 550);
      playTone(523.25, 0.14, 'triangle', 0.09, 0);
      playTone(659.25, 0.14, 'triangle', 0.09, 0.06);
      playTone(783.99, 0.16, 'triangle', 0.09, 0.12);
      playTone(1046.5, 0.4, 'sine', 0.11, 0.18);
      playTone(1318.5, 0.45, 'triangle', 0.07, 0.24);
      break;
    case 'reject':
      playTone(230, 0.14, 'sawtooth', 0.045, 0, 150);
      playTone(170, 0.18, 'triangle', 0.05, 0.06, 120);
      break;
    case 'reveal':
      musicEngine.duck(0.45, 320);
      playTone(440, 0.14, 'triangle', 0.08, 0);
      playTone(554.37, 0.14, 'triangle', 0.08, 0.08);
      playTone(659.25, 0.24, 'triangle', 0.085, 0.16);
      playTone(880, 0.34, 'sine', 0.06, 0.24);
      break;
    case 'win':
      musicEngine.duck(0.3, 700);
      playTone(523.25, 0.18, 'triangle', 0.1, 0);
      playTone(659.25, 0.18, 'triangle', 0.1, 0.1);
      playTone(783.99, 0.18, 'triangle', 0.1, 0.2);
      playTone(1046.5, 0.65, 'triangle', 0.12, 0.3);
      playTone(1318.5, 0.65, 'sine', 0.08, 0.34);
      break;
    case 'leave':
      playTone(392, 0.12, 'sine', 0.055, 0);
      playTone(311.13, 0.18, 'sine', 0.05, 0.08);
      break;
    case 'error':
      playTone(220, 0.18, 'sawtooth', 0.045, 0, 180);
      break;
  }
}
