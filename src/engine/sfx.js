// Polyphonic Web Audio Fantasy Foley SFX (Node-safe, zero external audio assets).
let ctx = null;
let noiseBuf = null;
let muted = false;
const lastByTag = {};

export const setMuted = (v) => {
  muted = !!v;
};
export const isMuted = () => muted;

function getCtx() {
  if (muted || typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = ctx || new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function allowTag(tag, minGapMs = 28) {
  if (typeof performance === 'undefined') return false;
  const now = performance.now();
  if (now - (lastByTag[tag] || 0) < minGapMs) return false;
  lastByTag[tag] = now;
  return true;
}

function getNoise(c) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const len = Math.floor(c.sampleRate * 0.35);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuf = buf;
  return buf;
}

function voice(c, { freq = 440, endFreq = null, type = 'triangle', vol = 0.06, attack = 0.006, dur = 0.14, delay = 0, cutoff = 3200 }) {
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(f).connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.015);
}

function noiseBurst(c, { vol = 0.05, dur = 0.09, delay = 0, filterType = 'bandpass', freq = 1400, q = 1.4 }) {
  const t0 = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = getNoise(c);
  const f = c.createBiquadFilter();
  f.type = filterType;
  f.frequency.setValueAtTime(freq, t0);
  f.Q.setValueAtTime(q, t0);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.01);
}

export function playTone(freq = 660, dur = 0.09, type = 'triangle', vol = 0.05) {
  try {
    const c = getCtx();
    if (!c) return;
    voice(c, { freq, dur, type, vol });
  } catch {}
}

export const sfx = {
  click: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('click', 25)) return;
      voice(c, { freq: 580, endFreq: 290, type: 'triangle', vol: 0.055, dur: 0.065, cutoff: 2200 });
      noiseBurst(c, { vol: 0.02, dur: 0.03, freq: 2100, q: 2 });
    } catch {}
  },
  dice: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('dice', 80)) return;
      // Carved ivory die tumbling on oak table: 4 rhythmic clacks + golden settle chime
      [
        [0, 420, 0.06],
        [0.085, 510, 0.055],
        [0.175, 460, 0.05],
        [0.275, 380, 0.065],
      ].forEach(([d, f, v]) => {
        voice(c, { freq: f, endFreq: f * 0.48, type: 'triangle', vol: v, dur: 0.06, delay: d, cutoff: 1900 });
        noiseBurst(c, { vol: v * 0.45, dur: 0.035, delay: d, freq: 1650, q: 2.2 });
      });
      voice(c, { freq: 880, type: 'sine', vol: 0.045, dur: 0.22, delay: 0.36, cutoff: 3600 });
    } catch {}
  },
  step: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('step', 40)) return;
      voice(c, { freq: 310, endFreq: 135, type: 'sine', vol: 0.06, dur: 0.075, cutoff: 1200 });
      voice(c, { freq: 740, endFreq: 920, type: 'triangle', vol: 0.03, dur: 0.06, cutoff: 2400 });
    } catch {}
  },
  coin: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('coin', 45)) return;
      [987.77, 1318.51, 1567.98].forEach((f, i) =>
        voice(c, { freq: f, type: 'triangle', vol: 0.05, dur: 0.18, delay: i * 0.055, cutoff: 4200 })
      );
    } catch {}
  },
  hit: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('hit', 55)) return;
      noiseBurst(c, { vol: 0.08, dur: 0.12, filterType: 'bandpass', freq: 1250, q: 1.1 });
      voice(c, { freq: 195, endFreq: 52, type: 'sawtooth', vol: 0.085, dur: 0.18, cutoff: 950 });
    } catch {}
  },
  crit: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('crit', 55)) return;
      noiseBurst(c, { vol: 0.1, dur: 0.16, filterType: 'highpass', freq: 900, q: 0.9 });
      voice(c, { freq: 240, endFreq: 44, type: 'sawtooth', vol: 0.1, dur: 0.24, cutoff: 1200 });
      voice(c, { freq: 1174.66, endFreq: 880, type: 'triangle', vol: 0.055, dur: 0.22, delay: 0.03, cutoff: 3800 });
    } catch {}
  },
  flip: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('flip', 60)) return;
      noiseBurst(c, { vol: 0.035, dur: 0.08, freq: 2400, q: 1.6 });
      [659.25, 783.99, 987.77, 1318.51].forEach((f, i) =>
        voice(c, { freq: f, type: 'triangle', vol: 0.045, dur: 0.16, delay: i * 0.042, cutoff: 3800 })
      );
    } catch {}
  },
  win: () => {
    try {
      const c = getCtx();
      if (!c || !allowTag('win', 90)) return;
      [
        [0, 523.25, 0.16],
        [0.09, 659.25, 0.16],
        [0.18, 783.99, 0.18],
        [0.28, 1046.5, 0.36],
      ].forEach(([d, f, dur]) => {
        voice(c, { freq: f, type: 'triangle', vol: 0.06, dur, delay: d, cutoff: 3400 });
        voice(c, { freq: f * 0.5, type: 'sine', vol: 0.04, dur, delay: d, cutoff: 1400 });
      });
    } catch {}
  },
};
