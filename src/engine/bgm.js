// 16-Bar Multi-Voice Fantasy Adventure Web Audio Soundtrack (board 124 BPM, battle/final-fever 144 BPM). Node-safe.
export const BGM_BPM = { board: 124, battle: 144 };

const NOTES = {
  _: 0,
  A2: 110.0, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, Gs3: 207.65,
  A3: 220.0, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, Gs4: 415.3,
  A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

// 64 eighth-notes (8 full bars per phrase, rich JRPG / Celtic floating-island adventure melody with musical rests)
const SCORE = {
  board: {
    lead: [
      'G4','C5','D5','E5', 'G5','_','E5','D5', 'C5','E5','D5','B4', 'G4','_','_','G4',
      'A4','C5','E5','A5', 'G5','_','E5','C5', 'D5','E5','F5','E5', 'D5','_','_','G4',
      'E5','_','F5','G5', 'A5','G5','F5','E5', 'D5','_','E5','F5', 'G5','F5','E5','D5',
      'C5','E5','G5','E5', 'F5','D5','B4','G4', 'C5','_','D5','B4', 'C5','_','_','_',
    ],
    arp: [
      'C4','E4','G4','E4', 'C4','E4','G4','E4', 'B3','D4','G4','D4', 'B3','D4','G4','D4',
      'A3','C4','E4','C4', 'A3','C4','E4','C4', 'F3','A3','C4','A3', 'G3','B3','D4','B3',
      'C4','E4','G4','E4', 'F4','A4','C5','A4', 'D4','F4','A4','F4', 'B3','D4','G4','D4',
      'C4','E4','G4','E4', 'A3','D4','F4','D4', 'G3','C4','E4','D4', 'C4','G3','E4','C4',
    ],
    bass: [
      'C3','_','_','_', 'G3','_','_','_', 'G3','_','_','_', 'D3','_','_','_',
      'A2','_','_','_', 'E3','_','_','_', 'F3','_','_','_', 'G3','_','_','_',
      'C3','_','_','_', 'F3','_','_','_', 'D3','_','_','_', 'G3','_','_','_',
      'C3','_','A2','_', 'D3','_','G3','_', 'C3','_','G3','_', 'C3','_','_','_',
    ],
  },
  battle: {
    lead: [
      'A4','_','C5','D5', 'E5','_','E5','F5', 'E5','D5','C5','B4', 'C5','A4','_','E4',
      'F4','_','A4','C5', 'D5','_','C5','B4', 'G4','_','B4','D5', 'E5','_','_','E4',
      'A4','C5','E5','A5', 'G5','E5','C5','A4', 'F5','E5','D5','C5', 'B4','D5','G5','F5',
      'E5','_','D5','C5', 'B4','C5','D5','B4', 'A4','_','Gs4','E4', 'A4','_','_','_',
    ],
    arp: [
      'A3','E4','A4','E4', 'A3','E4','A4','E4', 'G3','D4','G4','D4', 'A3','E4','A4','E4',
      'F3','C4','F4','C4', 'D3','A3','D4','A3', 'G3','D4','G4','D4', 'E3','B3','E4','Gs4',
      'A3','E4','A4','E4', 'C4','E4','G4','E4', 'D4','F4','A4','F4', 'G3','D4','G4','D4',
      'A3','E4','A4','E4', 'F3','B3','D4','F4', 'E3','B3','E4','Gs4', 'A3','E4','A3','_',
    ],
    bass: [
      'A2','_','A2','_', 'A2','_','E3','_', 'G3','_','G3','_', 'A2','_','E3','_',
      'F3','_','F3','_', 'D3','_','D3','_', 'G3','_','G3','_', 'E3','_','B2','_',
      'A2','_','A2','_', 'C3','_','C3','_', 'D3','_','D3','_', 'G3','_','G3','_',
      'A2','_','F3','_', 'D3','_','B2','_', 'E3','_','E3','_', 'A2','_','A2','_',
    ],
  },
};

let ctx = null;
let timer = null;
let step = 0;
let nextTime = 0;
let mode = 'board';
let enabled = true;

export const isBgmEnabled = () => enabled;
export function setBgmMode(m) {
  if ((m === 'board' || m === 'battle') && m !== mode) {
    mode = m;
    step = 0;
  }
}
export function setBgmEnabled(v) {
  enabled = !!v;
  if (!enabled) stopBgm();
  else startBgm();
}
export function stopBgm() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
export function startBgm() {
  if (!enabled || typeof window === 'undefined' || timer) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    nextTime = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 90);
  } catch {
    /* audio unavailable: silent */
  }
}

function playNote(freq, t0, dur, { type = 'triangle', vol = 0.04, cutoff = 1800, attack = 0.015 }) {
  if (!freq || !ctx) return;
  const o = ctx.createOscillator();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(f).connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function schedule() {
  if (!ctx) return;
  const spb = 60 / BGM_BPM[mode] / 2; // eighth note duration
  if (nextTime < ctx.currentTime - 0.1) nextTime = ctx.currentTime + 0.05;

  while (nextTime < ctx.currentTime + 0.26) {
    const sc = SCORE[mode];
    const idx = step % sc.lead.length;
    const isBattle = mode === 'battle';

    // Voice 1: Expressive Ocarina / Battle Brass Lead
    const leadFreq = NOTES[sc.lead[idx]];
    if (leadFreq) {
      playNote(leadFreq, nextTime, spb * 1.45, {
        type: isBattle ? 'sawtooth' : 'triangle',
        vol: isBattle ? 0.032 : 0.042,
        cutoff: isBattle ? 2100 : 1750,
        attack: 0.018,
      });
    }

    // Voice 2: Plucked Lute / Harp Arpeggio
    const arpFreq = NOTES[sc.arp[idx]];
    if (arpFreq) {
      playNote(arpFreq, nextTime, spb * 1.15, {
        type: 'triangle',
        vol: isBattle ? 0.022 : 0.026,
        cutoff: 1450,
        attack: 0.008,
      });
    }

    // Voice 3: Warm Acoustic Bass
    const bassFreq = NOTES[sc.bass[idx]];
    if (bassFreq) {
      playNote(bassFreq, nextTime, spb * 2.4, {
        type: 'sine',
        vol: isBattle ? 0.055 : 0.048,
        cutoff: 650,
        attack: 0.012,
      });
    }

    step++;
    nextTime += spb;
  }
}
