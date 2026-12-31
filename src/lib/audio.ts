// Subtle synthesized game-show audio cues using browser Web Audio API.
// No external audio files required.

let audioCtx: AudioContext | null = null;
let muted = false;

function ensureCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  delaySec: number,
  type: OscillatorType,
  gainPeak: number
): void {
  const ctx = ensureCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function setAudioMuted(next: boolean): void {
  muted = next;
}

export function isAudioMuted(): boolean {
  return muted;
}

export function playNewGameChime(): void {
  playTone(392, 0.28, 0, 'triangle', 0.07); // G4
  playTone(587.33, 0.42, 0.14, 'triangle', 0.08); // D5
}

export function playQuestionSent(): void {
  playTone(523.25, 0.12, 0, 'sine', 0.045); // C5
}

export function playAnswerTick(): void {
  playTone(659.25, 0.14, 0, 'triangle', 0.055); // E5
  playTone(783.99, 0.18, 0.06, 'sine', 0.045); // G5
}

export function playWrongGuess(): void {
  playTone(196, 0.18, 0, 'sawtooth', 0.035); // G3
  playTone(164.81, 0.24, 0.13, 'sawtooth', 0.035); // E3
}

export function playWinFanfare(): void {
  playTone(523.25, 0.26, 0, 'triangle', 0.08); // C5
  playTone(659.25, 0.26, 0.11, 'triangle', 0.08); // E5
  playTone(783.99, 0.3, 0.22, 'triangle', 0.09); // G5
  playTone(1046.5, 0.65, 0.34, 'triangle', 0.095); // C6
}

export function playGameOverTone(): void {
  playTone(293.66, 0.32, 0, 'triangle', 0.06); // D4
  playTone(261.63, 0.34, 0.22, 'triangle', 0.055); // C4
  playTone(220, 0.6, 0.46, 'triangle', 0.055); // A3
}
