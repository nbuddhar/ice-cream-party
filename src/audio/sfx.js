// Sound effects made in code with Web Audio: no audio files needed.
// Browsers (especially iPhone/iPad Safari) only allow sound after the first touch, so
// unlock() is called from the first pointer events. The on/off switch is saved in
// localStorage ('icp.sfx' = 'off' turns sounds off); the parent settings screen comes in M3.

const KEY = 'icp.sfx';
let ctx = null;
let master = null;
let noiseBuf = null;
const lastPlayed = {};

export const isOn = () => localStorage.getItem(KEY) !== 'off';
export function setOn(on) { localStorage.setItem(KEY, on ? 'on' : 'off'); }

export function unlock() {
  if (ctx && ctx.state === 'running') return;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
    // iOS: playing a silent sound inside the touch handler fully unlocks audio.
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch (e) { /* no sound is fine */ }
}

// ---- building blocks
function env(gainNode, t, attack, hold, release, peak = 1) {
  const g = gainNode.gain;
  g.setValueAtTime(0.0001, t);
  g.exponentialRampToValueAtTime(peak, t + attack);
  g.setValueAtTime(peak, t + attack + hold);
  g.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  return t + attack + hold + release;
}

function tone({ type = 'sine', f0, f1 = f0, t = 0, dur = 0.15, peak = 0.6, attack = 0.005 }) {
  const now = ctx.currentTime + t;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, now);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, now + dur);
  o.connect(g).connect(master);
  const end = env(g, now, attack, 0, dur, peak);
  o.start(now);
  o.stop(end + 0.02);
  return o;
}

function noise({ t = 0, dur = 0.15, peak = 0.4, filter = 'bandpass', f0 = 1000, f1 = f0, q = 1, attack = 0.005 }) {
  const now = ctx.currentTime + t;
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf;
  flt.type = filter;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f0, now);
  if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(f1, now + dur);
  src.connect(flt).connect(g).connect(master);
  const end = env(g, now, attack, 0, dur, peak);
  src.start(now, Math.random() * 0.5);
  src.stop(end + 0.02);
}

// ---- the sounds
const SOUNDS = {
  tap: () => tone({ f0: 900, f1: 1200, dur: 0.05, peak: 0.25 }),
  pop: () => tone({ f0: 500, f1: 1300, dur: 0.08, peak: 0.5 }),
  plop: () => { tone({ f0: 420, f1: 110, dur: 0.18, peak: 0.7 }); noise({ dur: 0.08, filter: 'lowpass', f0: 800, peak: 0.25 }); },
  boing: () => {
    const o = tone({ type: 'triangle', f0: 220, f1: 220, dur: 0.45, peak: 0.45 });
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 14; depth.gain.value = 90;
    lfo.connect(depth).connect(o.frequency);
    o.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.12);
    o.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.45);
    lfo.start(); lfo.stop(ctx.currentTime + 0.5);
  },
  whoosh: () => noise({ dur: 0.32, filter: 'bandpass', f0: 500, f1: 3500, q: 1.5, peak: 0.45, attack: 0.08 }),
  squish: () => { noise({ dur: 0.12, filter: 'lowpass', f0: 900, f1: 300, peak: 0.35 }); tone({ f0: 180, f1: 120, dur: 0.1, peak: 0.2 }); },
  rattle: () => { for (let i = 0; i < 4; i++) noise({ t: i * 0.035, dur: 0.03, filter: 'highpass', f0: 3500, peak: 0.3 }); },
  scrape: () => noise({ dur: 0.14, filter: 'bandpass', f0: 1400, f1: 900, q: 3, peak: 0.4, attack: 0.02 }),
  sparkle: () => [1568, 2093, 2637, 3136].forEach((f, i) => tone({ f0: f, t: i * 0.06, dur: 0.25, peak: 0.25 })),
  dunk: () => { tone({ f0: 300, f1: 90, dur: 0.25, peak: 0.6 }); [0.08, 0.15, 0.22].forEach((t) => tone({ f0: 700, f1: 1100, t, dur: 0.05, peak: 0.15 })); },
  crunch: () => { for (let i = 0; i < 5; i++) noise({ t: i * 0.03, dur: 0.04, filter: 'lowpass', f0: 2500, peak: 0.4 * Math.random() + 0.2 }); },
  // Eating sounds. chew = wet, soft munching; lick = a slurpy swipe with a little smack; bite = soft crunch.
  chew: () => {
    for (let i = 0; i < 3; i++) {
      const at = i * 0.2 + Math.random() * 0.02;
      noise({ t: at, dur: 0.15, filter: 'bandpass', f0: 520 + Math.random() * 260, f1: 300, q: 3.2, peak: 0.7, attack: 0.025 });
      tone({ t: at, f0: 150, f1: 70, dur: 0.13, peak: 0.28, attack: 0.012 });
      noise({ t: at + 0.11, dur: 0.035, filter: 'highpass', f0: 3200, peak: 0.1 }); // tiny wet smack
    }
  },
  lick: () => {
    const now = ctx.currentTime, dur = 0.42;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    bp.type = 'bandpass'; bp.Q.value = 5;
    bp.frequency.setValueAtTime(650, now);
    bp.frequency.exponentialRampToValueAtTime(2300, now + dur);
    const trem = ctx.createOscillator(), depth = ctx.createGain(); // fast wobble = wet tongue
    trem.frequency.value = 16; depth.gain.value = 0.18;
    trem.connect(depth).connect(g.gain);
    src.connect(bp).connect(g).connect(master);
    const end = env(g, now, 0.06, 0.08, dur - 0.14, 0.7);
    src.start(now, Math.random() * 0.5); trem.start(now);
    src.stop(end + 0.02); trem.stop(end + 0.02);
    tone({ t: dur - 0.06, f0: 380, f1: 920, dur: 0.1, peak: 0.22, attack: 0.01 }); // the "schlup" at the end
  },
  // drinking through a straw: bubbly sucking, then a little gulp
  slurp: () => {
    for (let i = 0; i < 6; i++) noise({ t: i * 0.06, dur: 0.07, filter: 'bandpass', f0: 500 + Math.random() * 500, q: 4, peak: 0.35 });
    tone({ t: 0.38, f0: 260, f1: 140, dur: 0.12, peak: 0.3 });
  },
  bite: () => {
    for (let i = 0; i < 3; i++) noise({ t: i * 0.028, dur: 0.05, filter: 'lowpass', f0: 1800, peak: 0.16 + Math.random() * 0.1 });
    tone({ f0: 220, f1: 110, dur: 0.08, peak: 0.2 });
  },
  bell: () => { tone({ f0: 1318, dur: 1.0, peak: 0.35 }); tone({ f0: 2637, dur: 0.6, peak: 0.12 }); },
  undo: () => tone({ f0: 900, f1: 450, dur: 0.12, peak: 0.3 }),
};

// Play a sound by name. minGap stops a sound repeating too fast (e.g. while drawing sauce).
export function play(name, minGap = 0) {
  if (!ctx || !isOn() || ctx.state !== 'running') return;
  const now = performance.now();
  if (minGap && lastPlayed[name] && now - lastPlayed[name] < minGap) return;
  lastPlayed[name] = now;
  try { SOUNDS[name] && SOUNDS[name](); } catch (e) { /* ignore */ }
}
