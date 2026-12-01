// All sound is synthesised with WebAudio: no audio files, no network.
// A tiny synth builds bleeps, booms and pickups from oscillators, and a
// quiet bass pulse loops under play. Audio starts only after the first
// user gesture, and M toggles mute. Every call is guarded so a missing
// AudioContext can never break the game.
let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;
let musicStep = 0;

// Bassline: a slow minor pulse that keeps the arena humming.
const BASSLINE = [55, 0, 55, 65.41, 0, 49, 0, 58.27, 55, 0, 55, 82.41, 73.42, 0, 65.41, 49];

export function initAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master || muted) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch {
    // Sound is garnish; never let it interrupt play.
  }
}

function noiseBurst(dur, vol, lowpass) {
  if (!ctx || !master || muted) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  } catch {
    // Sound is garnish; never let it interrupt play.
  }
}

export const sfx = {
  shoot() { tone(720 + Math.random() * 120, 0.07, 'square', 0.05, 320); },
  enemyDie() { noiseBurst(0.18, 0.22, 900); tone(180, 0.16, 'sawtooth', 0.1, 50); },
  playerHit() { noiseBurst(0.4, 0.4, 500); tone(110, 0.4, 'sawtooth', 0.22, 40); },
  mote() { tone(880 + Math.random() * 220, 0.09, 'sine', 0.09, 1320); },
  graze() { tone(1568, 0.06, 'sine', 0.07, 2093); },
  powerup() { tone(523, 0.1, 'triangle', 0.14); setTimeout(() => tone(784, 0.14, 'triangle', 0.14), 70); },
  bomb() { noiseBurst(0.7, 0.5, 400); tone(60, 0.6, 'sine', 0.3, 28); },
  waveClear() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.13), i * 90)); },
  bossRoar() { tone(70, 0.7, 'sawtooth', 0.25, 45); noiseBurst(0.5, 0.25, 300); },
  gameOver() { [392, 311, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.15), i * 160)); },
  click() { tone(660, 0.05, 'sine', 0.08); },
};

export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const freq = BASSLINE[musicStep % BASSLINE.length];
    musicStep++;
    if (freq > 0) tone(freq, 0.22, 'triangle', 0.06);
  }, 210);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
