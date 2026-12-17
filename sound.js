import { getState } from './state.js';

let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.14, type = 'sine', gainVal = 0.08, delay = 0) {
  if (!getState().soundEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap() {
  playTone(440, 0.08, 'triangle', 0.05);
}

export function playTile(index = 0) {
  const scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
  playTone(scale[index % scale.length], 0.16, 'sine', 0.07);
}

export function playWin() {
  playTone(523.25, 0.18, 'sine', 0.08, 0);
  playTone(659.25, 0.2, 'sine', 0.08, 0.09);
  playTone(783.99, 0.28, 'sine', 0.08, 0.18);
}

export function playGentleNudge() {
  playTone(329.63, 0.15, 'triangle', 0.05, 0);
  playTone(293.66, 0.18, 'triangle', 0.04, 0.08);
}
