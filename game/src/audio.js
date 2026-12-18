// audio.js — synthesized sound for Emberfall Accord. No audio files: every
// effect is a short WebAudio oscillator/noise envelope, and a quiet pentatonic
// pad loop plays under the duel. Browsers require a user gesture, so the
// context is created lazily on the first click or key press.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let step = 0;

const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];

/** Create (once) and resume the audio context. Safe to call repeatedly. */
export function unlockAudio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

/** One enveloped oscillator note. */
function tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A burst of filtered noise, for card snaps and impacts. */
function noise({ dur = 0.12, gain = 0.12, freq = 1800, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// Named effects the game triggers; each is a tiny composed gesture.
export const sfx = {
  draw() { noise({ dur: 0.07, gain: 0.05, freq: 2600 }); },
  play() { noise({ dur: 0.09, gain: 0.14, freq: 1400 }); tone(523.25, { type: 'triangle', dur: 0.12 }); },
  attack() { noise({ dur: 0.16, gain: 0.2, freq: 700 }); tone(160, { type: 'sawtooth', dur: 0.2, gain: 0.1, slide: -90 }); },
  block() { tone(196, { type: 'triangle', dur: 0.22, gain: 0.14 }); tone(294, { type: 'triangle', dur: 0.18, delay: 0.04 }); },
  burn() { noise({ dur: 0.3, gain: 0.08, freq: 900 }); tone(880, { dur: 0.25, gain: 0.05, slide: 300 }); },
  heal() { [392, 523.25, 659.25].forEach((f, i) => tone(f, { dur: 0.3, gain: 0.09, delay: i * 0.09 })); },
  hurt() { tone(110, { type: 'square', dur: 0.2, gain: 0.09, slide: -40 }); },
  deny() { tone(147, { type: 'square', dur: 0.12, gain: 0.06 }); },
  draft() { [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.35, gain: 0.1, delay: i * 0.08 })); },
  victory() { [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.6, gain: 0.12, delay: i * 0.13 })); },
  defeat() { [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, { dur: 0.7, gain: 0.11, delay: i * 0.22 })); },
  click() { tone(740, { dur: 0.05, gain: 0.05 }); },
};

/** Start the slow ambient pad loop (idempotent). */
export function startMusic() {
  if (!ctx || musicTimer) return;
  const bar = () => {
    if (!muted) {
      const root = SCALE[[0, 3, 4, 2][step % 4]];
      tone(root, { type: 'sine', dur: 2.4, gain: 0.045 });
      tone(root * 1.5, { type: 'sine', dur: 2.4, gain: 0.03, delay: 0.1 });
      tone(root * 2, { type: 'triangle', dur: 1.2, gain: 0.02, delay: 0.8 });
    }
    step += 1;
  };
  bar();
  musicTimer = setInterval(bar, 2600);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
