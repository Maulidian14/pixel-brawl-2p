// Pixel Brawl — sound effects, all synthesised with WebAudio. No audio files
// are loaded, so the game stays silent on disk and offline-safe. Every
// effect is a short oscillator/noise burst; the context is created lazily
// on the first user gesture (browsers block audio before one).
let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game */ }
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  } catch { /* audio is decoration */ }
}

// One named effect per game moment, so the loop reads like a script.
export function sfxSwing() { noise(0.08, 0.25, 2400); }
export function sfxHit(strength) {
  // strength 0 = jab, 1 = heavy, 2 = special: deeper thump as it grows.
  tone(strength === 2 ? 90 : 140, 0.12, 'square', 0.5, 55);
  noise(0.1, strength === 0 ? 0.3 : 0.55, strength === 0 ? 3200 : 1600);
}
export function sfxBlock() { tone(320, 0.07, 'triangle', 0.35, 220); noise(0.05, 0.2, 4200); }
export function sfxJump() { tone(280, 0.12, 'sine', 0.25, 560); }
export function sfxSpecial() { tone(180, 0.3, 'sawtooth', 0.35, 720); noise(0.22, 0.3, 3000); }
export function sfxKO() {
  tone(70, 0.6, 'sawtooth', 0.6, 32);
  noise(0.5, 0.6, 900);
  tone(1100, 0.25, 'square', 0.2, 300);
}
export function sfxBell() { tone(1180, 0.5, 'sine', 0.4); tone(1560, 0.4, 'sine', 0.25); }
export function sfxSelect() { tone(660, 0.08, 'square', 0.3, 880); }
export function sfxRoundWin() { tone(523, 0.12, 'square', 0.3); tone(659, 0.12, 'square', 0.3); tone(784, 0.25, 'square', 0.35); }
