// sounds.js - synthesised sound effects (Web Audio, no files). Call unlock() from a user gesture.
let ctx = null;
let master = null;
let muted = false;
let vol = 0.7;

try { muted = localStorage.getItem("bz_muted") === "1"; } catch (e) { /* storage unavailable */ }

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor(); // keeps loud overlaps from clipping
      master = ctx.createGain();
      master.gain.value = vol;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch (e) { /* ignore */ }
}

export function setMuted(bool) {
  muted = !!bool;
  try { localStorage.setItem("bz_muted", muted ? "1" : "0"); } catch (e) { /* ignore */ }
}
export function isMuted() { return muted; }

export const volume = {
  get() { return vol; },
  set(v) {
    vol = Math.min(1, Math.max(0, Number(v) || 0));
    if (master) master.gain.value = vol;
  },
};

// --- helpers ---------------------------------------------------------------
// one oscillator note with an attack/decay envelope
function tone(t, freq, dur, { type = "sine", gain = 0.3, attack = 0.005, to = null } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

// filtered white-noise burst (whoosh, snare, cymbal)
function noise(t, dur, { gain = 0.2, filter = "highpass", f0 = 2000, f1 = null, q = 1, attack = 0.005 } = {}) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = filter; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t);
}

// bell-like ding: fundamental plus inharmonic partials
function bell(t, freq, dur, gain = 0.25) {
  tone(t, freq, dur, { gain });
  tone(t, freq * 2.76, dur * 0.5, { gain: gain * 0.4 });
  tone(t, freq * 5.4, dur * 0.25, { gain: gain * 0.2 });
}

// --- the sounds ------------------------------------------------------------
// base set (christmas bells). other themes override some names below; anything they leave out falls back to this set.
const base = {
  // game-show buzz-in: punchy square blip with a downward bend
  buzz(t) {
    tone(t, 440, 0.4, { type: "sawtooth", gain: 0.25, to: 330 });
    tone(t, 220, 0.4, { type: "square", gain: 0.15, to: 165 });
  },
  // low double bonk: two falling low sines
  wrong(t) {
    tone(t, 180, 0.22, { type: "triangle", gain: 0.4, to: 110 });
    tone(t + 0.25, 150, 0.35, { type: "triangle", gain: 0.4, to: 80 });
  },
  // bright two-note ding: E6 then A6 bells
  right(t) {
    bell(t, 1318.5, 0.5, 0.22);
    bell(t + 0.14, 1760, 0.9, 0.22);
  },
  // soft clock tick: tiny filtered click
  tick(t) {
    noise(t, 0.05, { filter: "bandpass", f0: 1800, q: 4, gain: 0.25 });
  },
  // slightly higher, firmer tick for the last 3 seconds
  tickLast(t) {
    noise(t, 0.06, { filter: "bandpass", f0: 2800, q: 5, gain: 0.3 });
    tone(t, 1500, 0.05, { gain: 0.08 });
  },
  // short whoosh then sparkle: rising filtered noise, then high twinkles
  reveal(t) {
    noise(t, 0.45, { filter: "bandpass", f0: 400, f1: 4000, q: 2, gain: 0.25, attack: 0.2 });
    [2093, 2637, 3136, 4186].forEach((f, i) => tone(t + 0.35 + i * 0.07, f, 0.3, { gain: 0.1 }));
  },
  // celebratory sting: rising C major arpeggio ending on a held chord
  fanfare(t) {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(t + i * 0.14, f, 0.25, { type: "triangle", gain: 0.25 }));
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(t + 0.45, f, 1.4, { type: "triangle", gain: 0.16 }));
    bell(t + 0.45, 1046.5, 1.5, 0.12);
  },
  // 1.5 s snare roll that speeds up and swells, ending in a cymbal-ish hit
  drumroll(t) {
    let at = t, step = 0.07, n = 0;
    while (at < t + 1.45) {
      const prog = (at - t) / 1.45;
      noise(at, 0.07, { filter: "bandpass", f0: 1500, q: 0.8, gain: 0.08 + 0.17 * prog });
      tone(at, 180, 0.06, { type: "triangle", gain: 0.05 + 0.08 * prog, to: 120 });
      step = 0.07 - 0.035 * prog;
      at += step; n++;
    }
    noise(t + 1.5, 1.0, { filter: "highpass", f0: 6000, q: 0.5, gain: 0.3 });
    tone(t + 1.5, 120, 0.3, { gain: 0.3, to: 60 });
  },
  // gentle sleigh-bell ding: three quick high jingles
  chime(t) {
    [2349, 3136, 2793].forEach((f, i) => {
      tone(t + i * 0.07, f, 0.5, { gain: 0.1 });
      tone(t + i * 0.07, f * 1.51, 0.3, { gain: 0.05 });
    });
    noise(t, 0.12, { filter: "highpass", f0: 7000, gain: 0.05 });
  },
  // tiny pop: very short sine dropping in pitch
  pop(t) {
    tone(t, 700, 0.09, { gain: 0.3, attack: 0.002, to: 250 });
  },
  // round-end podium sting: three rising notes, then a chord
  sting(t) {
    [392, 523.25, 659.25].forEach((f, i) => bell(t + i * 0.16, f, 0.6, 0.16));
    [523.25, 659.25, 783.99].forEach((f) => tone(t + 0.55, f, 1.1, { type: "triangle", gain: 0.12 }));
  },
  // a reaction landing on the tv
  react(t) { tone(t, 880, 0.1, { gain: 0.12, attack: 0.002, to: 1320 }); },
  // an award card turning up
  award(t) { bell(t, 1046.5, 0.8, 0.16); bell(t + 0.12, 1568, 1.0, 0.14); },
};

// lab: calm terminal blips (sine and triangle, pentatonic)
const lab = {
  buzz(t) { tone(t, 330, 0.25, { type: "square", gain: 0.12, to: 247 }); tone(t, 165, 0.25, { type: "triangle", gain: 0.2 }); },
  wrong(t) { tone(t, 196, 0.2, { type: "triangle", gain: 0.3, to: 130 }); tone(t + 0.2, 147, 0.3, { type: "triangle", gain: 0.3, to: 98 }); },
  right(t) { tone(t, 880, 0.22, { type: "triangle", gain: 0.22 }); tone(t + 0.12, 1318.5, 0.5, { type: "triangle", gain: 0.2 }); tone(t + 0.12, 2637, 0.2, { gain: 0.04 }); },
  reveal(t) { noise(t, 0.35, { filter: "bandpass", f0: 300, f1: 2400, q: 3, gain: 0.14, attack: 0.15 }); [659.25, 880, 1318.5].forEach((f, i) => tone(t + 0.3 + i * 0.07, f, 0.3, { type: "triangle", gain: 0.1 })); },
  fanfare(t) { [440, 554.37, 659.25, 880].forEach((f, i) => tone(t + i * 0.12, f, 0.3, { type: "triangle", gain: 0.2 })); [440, 554.37, 659.25].forEach((f) => tone(t + 0.5, f, 1.3, { type: "triangle", gain: 0.12 })); },
  chime(t) { [880, 1318.5].forEach((f, i) => tone(t + i * 0.09, f, 0.5, { gain: 0.12 })); },
  pop(t) { tone(t, 520, 0.07, { type: "triangle", gain: 0.25, attack: 0.002, to: 300 }); },
  sting(t) { [329.63, 440, 554.37].forEach((f, i) => tone(t + i * 0.15, f, 0.4, { type: "triangle", gain: 0.2 })); [440, 554.37, 659.25].forEach((f) => tone(t + 0.5, f, 1, { type: "triangle", gain: 0.1 })); },
  award(t) { tone(t, 988, 0.3, { type: "triangle", gain: 0.16 }); tone(t + 0.1, 1480, 0.6, { type: "triangle", gain: 0.14 }); },
};
// halloween: minor, hollow, a little creaky
const halloween = {
  buzz(t) { tone(t, 220, 0.4, { type: "sawtooth", gain: 0.16, to: 147 }); tone(t, 110, 0.4, { type: "square", gain: 0.1, to: 73 }); },
  wrong(t) { tone(t, 130, 0.5, { type: "sawtooth", gain: 0.2, to: 65 }); tone(t + 0.05, 138, 0.5, { type: "sawtooth", gain: 0.12, to: 69 }); },
  right(t) { bell(t, 698.46, 0.7, 0.2); bell(t + 0.15, 830.6, 1.2, 0.2); },
  reveal(t) { noise(t, 0.6, { filter: "bandpass", f0: 200, f1: 1800, q: 4, gain: 0.2, attack: 0.3 }); [440, 523.25, 622.25].forEach((f, i) => tone(t + 0.45 + i * 0.1, f, 0.6, { type: "triangle", gain: 0.1 })); },
  fanfare(t) { [220, 261.63, 329.63, 440].forEach((f, i) => tone(t + i * 0.18, f, 0.5, { type: "triangle", gain: 0.2 })); [220, 261.63, 329.63].forEach((f) => tone(t + 0.8, f, 1.6, { type: "sawtooth", gain: 0.06 })); bell(t + 0.8, 880, 1.6, 0.1); },
  chime(t) { bell(t, 523.25, 0.9, 0.12); bell(t + 0.2, 622.25, 1.0, 0.1); },
  pop(t) { tone(t, 330, 0.12, { type: "triangle", gain: 0.25, to: 140 }); },
  sting(t) { [220, 261.63, 311.13].forEach((f, i) => bell(t + i * 0.18, f * 2, 0.8, 0.14)); [220, 261.63, 329.63].forEach((f) => tone(t + 0.6, f, 1.2, { type: "triangle", gain: 0.12 })); },
  award(t) { bell(t, 622.25, 1.0, 0.15); bell(t + 0.15, 932.33, 1.2, 0.12); },
};
// birthday: bright blips and party-horn slides
const birthday = {
  buzz(t) { tone(t, 600, 0.2, { type: "square", gain: 0.14, to: 900 }); tone(t + 0.1, 900, 0.25, { type: "square", gain: 0.12 }); },
  wrong(t) { tone(t, 400, 0.2, { type: "square", gain: 0.12, to: 200 }); tone(t + 0.22, 300, 0.3, { type: "square", gain: 0.12, to: 120 }); },
  right(t) { [784, 988, 1175, 1568].forEach((f, i) => tone(t + i * 0.07, f, 0.35, { type: "triangle", gain: 0.18 })); },
  reveal(t) { tone(t, 300, 0.4, { type: "sawtooth", gain: 0.1, to: 1200 }); noise(t + 0.3, 0.25, { filter: "highpass", f0: 5000, gain: 0.15 }); [1318, 1760, 2093].forEach((f, i) => tone(t + 0.35 + i * 0.06, f, 0.3, { gain: 0.1 })); },
  fanfare(t) { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(t + i * 0.1, f, 0.3, { type: "square", gain: 0.1 })); [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(t + 0.6, f, 1.3, { type: "triangle", gain: 0.14 })); noise(t + 0.6, 0.5, { filter: "highpass", f0: 4000, gain: 0.2 }); },
  chime(t) { [1046.5, 1318.5, 1568].forEach((f, i) => tone(t + i * 0.06, f, 0.3, { type: "triangle", gain: 0.12 })); },
  pop(t) { noise(t, 0.05, { filter: "bandpass", f0: 1200, q: 1, gain: 0.3 }); tone(t, 500, 0.06, { gain: 0.2, to: 200 }); },
  sting(t) { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(t + i * 0.1, f, 0.35, { type: "square", gain: 0.1 })); noise(t + 0.4, 0.4, { filter: "highpass", f0: 5000, gain: 0.18 }); },
  award(t) { [1046.5, 1568, 2093].forEach((f, i) => tone(t + i * 0.07, f, 0.4, { type: "triangle", gain: 0.14 })); },
};
// pub: glass clinks and warm low notes
const clink = (t, f, g = 0.18) => { tone(t, f, 0.9, { gain: g }); tone(t, f * 2.32, 0.5, { gain: g * 0.5 }); tone(t, f * 4.1, 0.25, { gain: g * 0.25 }); };
const pub = {
  buzz(t) { tone(t, 196, 0.3, { type: "triangle", gain: 0.3, to: 150 }); noise(t, 0.05, { filter: "bandpass", f0: 900, q: 2, gain: 0.2 }); },
  wrong(t) { tone(t, 147, 0.3, { type: "triangle", gain: 0.35, to: 98 }); tone(t + 0.28, 123, 0.45, { type: "triangle", gain: 0.35, to: 82 }); },
  right(t) { clink(t, 2093); clink(t + 0.13, 2637); },
  reveal(t) { noise(t, 0.4, { filter: "bandpass", f0: 500, f1: 3000, q: 1.5, gain: 0.14, attack: 0.18 }); clink(t + 0.35, 2349, 0.14); },
  fanfare(t) { [[261.63, 329.63, 392], [293.66, 369.99, 440], [329.63, 415.3, 493.88]].forEach((c, i) => c.forEach((f) => tone(t + i * 0.3, f, 0.9, { type: "triangle", gain: 0.14 }))); clink(t + 0.9, 2093, 0.16); clink(t + 1.05, 3136, 0.12); },
  chime(t) { clink(t, 2349, 0.13); },
  pop(t) { tone(t, 600, 0.09, { type: "triangle", gain: 0.25, to: 220 }); },
  sting(t) { clink(t, 1568, 0.14); clink(t + 0.18, 1976, 0.14); clink(t + 0.36, 2349, 0.14); [261.63, 329.63, 392].forEach((f) => tone(t + 0.6, f, 1.0, { type: "triangle", gain: 0.12 })); },
  award(t) { clink(t, 2093, 0.14); clink(t + 0.1, 3136, 0.1); },
};
const SETS = { lab, halloween, birthday, pub };
const themeNow = () => { try { return (window.BuzzTheme && window.BuzzTheme.current()) || document.documentElement.getAttribute("data-theme") || "lab"; } catch (e) { return "lab"; } };
const pickSound = name => { const set = SETS[themeNow()]; return (set && set[name]) || base[name]; };

export function play(name, opts) {
  try {
    if (muted || !ctx || !master || ctx.state !== "running") return;
    const fn = pickSound(name);
    if (!fn) return;
    const delay = (opts && Number(opts.delay)) || 0;
    fn(ctx.currentTime + 0.01 + Math.max(0, delay));
  } catch (e) { /* never throw */ }
}
