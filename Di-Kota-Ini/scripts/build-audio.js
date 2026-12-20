#!/usr/bin/env node
// Membangun mix audio film: voice-over + ambience + foley/SFX prosedural.
//
// KEBIJAKAN AUDIO: TANPA MUSIK. Tidak ada BGM, soundtrack, instrumental, jingle,
// fanfare, melodi, atau nada berurutan. Semua bunyi di sini adalah noise yang
// dibentuk filter (ambience, langkah, keyboard, tepuk tangan, kerumunan),
// klik/benturan, dengung getar HP, dan bip timer satu nada (diizinkan brief).
//
// Deterministik: semua acak memakai seed tetap → hasil identik setiap build.
// Output:
//   assets/sfx/*.wav            — sampel SFX tunggal (untuk referensi/penggantian)
//   assets/ambience/*.wav       — bed ambience per lokasi
//   assets/sfx/sfx_cues.json    — daftar cue (waktu, nama, gain)
//   assets/mix/film_mix.wav     — mix akhir 48 kHz stereo 16-bit, durasi = film
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { EV, SCENES, DURATION, FPS, VO_ENVELOPE, C, wordTime } = await import(path.join(ROOT, 'src/timeline/timeline.js'));

const SR = 48000;
const N = Math.round(DURATION * SR);
const L = new Float32Array(N), R = new Float32Array(N);

// ------------------------------------------------------------------ dsp utils
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const buf = (sec) => new Float32Array(Math.max(1, Math.round(sec * SR)));
function white(n, seed) { const r = mulberry32(seed); const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r() * 2 - 1; return o; }
function brown(n, seed) { const w = white(n, seed); let y = 0; for (let i = 0; i < n; i++) { y = (y + w[i] * 0.02) * 0.998; w[i] = y * 3.5; } return w; }
function pink(n, seed) { const w = white(n, seed); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const x = w[i]; b0 = 0.99765 * b0 + x * 0.099046; b1 = 0.963 * b1 + x * 0.2965164; b2 = 0.57 * b2 + x * 1.0526913; w[i] = (b0 + b1 + b2 + x * 0.1848) * 0.2; } return w; }
/** RBJ biquad, in-place. type: lp|hp|bp. f may be a function of sample index (sweeps). */
function biquad(x, type, f, q = 0.707) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0, b1, b2, a1, a2, lastF = -1;
  const calc = (fc) => {
    const w = 2 * Math.PI * clamp(fc, 20, SR * 0.45) / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    let B0, B1, B2; const A0 = 1 + al;
    if (type === 'lp') { B0 = (1 - cs) / 2; B1 = 1 - cs; B2 = (1 - cs) / 2; }
    else if (type === 'hp') { B0 = (1 + cs) / 2; B1 = -(1 + cs); B2 = (1 + cs) / 2; }
    else { B0 = al; B1 = 0; B2 = -al; }
    b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = (-2 * cs) / A0; a2 = (1 - al) / A0;
  };
  const dyn = typeof f === 'function';
  if (!dyn) calc(f);
  for (let i = 0; i < x.length; i++) {
    if (dyn && (i & 31) === 0) { const fc = f(i); if (fc !== lastF) { calc(fc); lastF = fc; } }
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
function env(x, fn) { for (let i = 0; i < x.length; i++) x[i] *= fn(i / SR, i); return x; }
const expDecay = (tau, att = 0.002) => (t) => (t < att ? t / att : Math.exp(-(t - att) / tau));
function norm(x, peak = 0.9) { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); const k = peak / m; for (let i = 0; i < x.length; i++) x[i] *= k; return x; }
function mixInto(dst, src, at, g = 1) { const o = Math.round(at * SR); for (let i = 0; i < src.length; i++) { const j = o + i; if (j >= 0 && j < dst.length) dst[j] += src[i] * g; } }
function sine(n, f0, f1 = f0, curve = 1) { const o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const k = Math.pow(i / n, curve); ph += (2 * Math.PI * (f0 + (f1 - f0) * k)) / SR; o[i] = Math.sin(ph); } return o; }
function add(a, b, g = 1) { for (let i = 0; i < Math.min(a.length, b.length); i++) a[i] += b[i] * g; return a; }

// ------------------------------------------------------------------ SFX library (non-musical)
let seedN = 1000;
const S = {
  keyClick: (v = 0) => { const x = biquad(white(buf(0.035).length, ++seedN), 'hp', 2500 + v * 600); env(x, expDecay(0.006, 0.0005)); add(x, env(biquad(white(buf(0.03).length, ++seedN), 'bp', 400, 2), expDecay(0.008)), 0.6); return norm(x, 0.8); },
  keyBig: () => { const x = biquad(white(buf(0.09).length, 7), 'hp', 1800); env(x, expDecay(0.012, 0.0005)); add(x, env(biquad(white(buf(0.08).length, 8), 'bp', 220, 2.5), expDecay(0.02)), 1.2); return norm(x, 0.9); },
  mouseClick: () => { const x = biquad(white(buf(0.02).length, ++seedN), 'hp', 3500); env(x, expDecay(0.003, 0.0003)); return norm(x, 0.7); },
  phoneBuzz: (dur = 0.4) => { const n = buf(dur).length; const x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; const sq = Math.sign(Math.sin(2 * Math.PI * 165 * t)) * 0.6 + Math.sin(2 * Math.PI * 330 * t) * 0.2; x[i] = sq * (0.6 + 0.4 * Math.sin(2 * Math.PI * 28 * t)); } biquad(x, 'lp', 1400); add(x, biquad(white(n, 31), 'bp', 2400, 3), 0.25); env(x, (t) => clamp(t / 0.01) * clamp((dur - t) / 0.02)); return norm(x, 0.8); },
  pop: () => { const n = buf(0.07).length; const x = sine(n, 900, 260, 0.6); env(x, expDecay(0.02, 0.001)); add(x, env(biquad(white(n, 41), 'hp', 1500), expDecay(0.004)), 0.4); return norm(x, 0.7); },
  step: (soft = 0) => { const n = buf(0.12).length; const x = biquad(white(n, ++seedN), 'lp', soft ? 500 : 900); env(x, expDecay(0.025, 0.002)); add(x, env(biquad(white(n, ++seedN), 'bp', 2500 + soft * -800, 1.2), expDecay(0.01)), soft ? 0.15 : 0.35); return norm(x, 0.8); },
  chairRoll: (dur = 0.5) => { const n = buf(dur).length; const x = biquad(brown(n, 51), 'bp', 180, 1.2); add(x, biquad(white(n, 52), 'bp', 1200, 4), 0.08); env(x, (t) => clamp(t / 0.05) * clamp((dur - t) / 0.15) * (0.7 + 0.3 * Math.sin(t * 60))); return norm(x, 0.7); },
  roll: (dur = 1.2, seed = 61) => { const n = buf(dur).length; const x = biquad(brown(n, seed), 'lp', 260); add(x, biquad(white(n, seed + 1), 'bp', 900, 3), 0.05); env(x, (t) => clamp(t / 0.06) * clamp((dur - t) / 0.3) * (0.75 + 0.25 * Math.sin(t * 2 * Math.PI * 7))); return norm(x, 0.75); },
  whoosh: (dur = 0.45, up = 1) => { const n = buf(dur).length; const x = pink(n, ++seedN); biquad(x, 'bp', (i) => (up ? 300 + 2500 * Math.sin(Math.PI * i / n) : 2600 - 2200 * i / n), 1.4); env(x, (t) => Math.sin(Math.PI * clamp(t / dur)) ** 2); return norm(x, 0.7); },
  pew: () => { const n = buf(0.16).length; const x = sine(n, 1500, 280, 0.5); env(x, expDecay(0.05, 0.001)); add(x, env(biquad(white(n, 71), 'hp', 1200), expDecay(0.02)), 0.5); add(x, env(biquad(white(n, 72), 'lp', 200), expDecay(0.04)), 0.8); return norm(x, 0.85); },
  poof: () => { const n = buf(0.5).length; const x = biquad(white(n, 81), 'lp', (i) => 4000 * Math.exp(-i / (SR * 0.12)) + 200); env(x, expDecay(0.12, 0.003)); for (let k = 0; k < 6; k++) mixInto(x, env(biquad(white(buf(0.02).length, 90 + k), 'bp', 1800 + k * 300, 3), expDecay(0.006)), 0.04 + k * 0.035, 0.5); return norm(x, 0.85); },
  glitch: () => { const n = buf(0.55).length; const w = white(n, 99); const x = new Float32Array(n); const r = mulberry32(5); let hold = 0, v = 0; for (let i = 0; i < n; i++) { if (hold-- <= 0) { hold = Math.floor(20 + r() * 400); v = w[i]; } const gate = Math.floor(i / (SR * 0.035)) % 3 !== 1 ? 1 : 0.1; x[i] = Math.round(v * 4) / 4 * gate; } biquad(x, 'lp', 5000); env(x, (t) => clamp((0.55 - t) / 0.1)); return norm(x, 0.7); },
  beep: () => { const n = buf(0.08).length; const x = sine(n, 1180); env(x, (t) => clamp(t / 0.003) * clamp((0.08 - t) / 0.01)); return norm(x, 0.5); },
  hiss: (dur = 0.95) => { const n = buf(dur).length; const x = biquad(white(n, 111), 'bp', (i) => 800 + 3200 * (i / n), 2); env(x, (t) => clamp(t / 0.1) * clamp((dur - t) / 0.05) * (0.5 + 0.5 * t / dur)); return norm(x, 0.6); },
  clunk: () => { const n = buf(0.3).length; const x = env(biquad(white(n, 121), 'lp', 600), expDecay(0.05, 0.001)); add(x, env(biquad(white(n, 122), 'bp', 2000, 4), expDecay(0.015)), 0.5); return norm(x, 0.9); },
  thud: () => { const n = buf(0.35).length; const x = env(biquad(brown(n, 131), 'lp', 180), expDecay(0.08, 0.002)); add(x, env(biquad(white(n, 132), 'hp', 3000), expDecay(0.01)), 0.15); return norm(x, 0.95); },
  wood: () => { const n = buf(0.18).length; const x = env(biquad(white(n, 141), 'bp', 700, 5), expDecay(0.03, 0.001)); add(x, env(biquad(white(n, 142), 'bp', 1600, 6), expDecay(0.02)), 0.5); return norm(x, 0.8); },
  clack: () => { const n = buf(0.08).length; const x = env(biquad(white(n, 151), 'bp', 2800, 3), expDecay(0.01, 0.0005)); return norm(x, 0.7); },
  rustle: (dur = 0.35) => { const n = buf(dur).length; const x = biquad(white(n, ++seedN), 'hp', 2500); env(x, (t) => Math.sin(Math.PI * t / dur) * (0.5 + 0.5 * Math.abs(Math.sin(t * 45)))); return norm(x, 0.4); },
  cricket: () => { const n = buf(0.7).length; const x = new Float32Array(n); const w = biquad(white(n, 161), 'bp', 4600, 12); for (let i = 0; i < n; i++) { const t = i / SR; const g = (Math.floor(t / 0.045) % 4 < 3 && t % 0.23 < 0.14) ? 1 : 0; x[i] = w[i] * g; } return norm(x, 0.35); },
  confettiPop: () => { const n = buf(0.6).length; const x = env(biquad(white(n, 171), 'lp', 2500), expDecay(0.05, 0.001)); add(x, env(biquad(white(n, 172), 'hp', 4000), (t) => clamp(t / 0.05) * Math.exp(-t / 0.3)), 0.4); return norm(x, 0.9); },
  stamp: () => { const n = buf(0.3).length; const x = env(biquad(brown(n, 181), 'lp', 250), expDecay(0.06, 0.001)); add(x, env(biquad(white(n, 182), 'bp', 1200, 2), expDecay(0.02)), 0.6); return norm(x, 0.9); },
  switchClick: () => { const n = buf(0.05).length; const x = env(biquad(white(n, 191), 'bp', 3200, 4), expDecay(0.004, 0.0003)); return norm(x, 0.7); },
};

// ------------------------------------------------------------------ ambience beds
function crowd(n, seed, excite) {
  // murmur: several band-noise voices with slow AM; excite(t) 0..1 opens filter + adds cheering
  const x = new Float32Array(n);
  for (let v = 0; v < 6; v++) {
    const w = biquad(white(n, seed + v), 'bp', 350 + v * 160, 1.1);
    const r = mulberry32(seed + 50 + v);
    const rate = 1.5 + r() * 2.5, ph = r() * 6.28;
    for (let i = 0; i < n; i++) { const t = i / SR; x[i] += w[i] * (0.55 + 0.45 * Math.sin(t * rate * 6.28 + ph)); }
  }
  const cheer = biquad(white(n, seed + 99), 'bp', (i) => 900 + 1400 * excite(i / SR), 0.8);
  for (let i = 0; i < n; i++) { const e = excite(i / SR); x[i] = x[i] * (0.4 + 0.6 * e) + cheer[i] * e * e * 2.2; }
  return x;
}
function applause(n, seed, density) {
  const x = new Float32Array(n); const r = mulberry32(seed);
  const clap = (k) => env(biquad(white(buf(0.03).length, seed + k), 'bp', 1100 + (k % 7) * 260, 1.6), expDecay(0.006, 0.0005));
  const bank = Array.from({ length: 24 }, (_, k) => clap(k));
  for (let i = 0; i < n; i += 48) { const d = density(i / SR); if (r() < d * 0.9) mixInto(x, bank[Math.floor(r() * 24)], i / SR, 0.3 + r() * 0.7); }
  return x;
}

const BEDS = {};
const nAll = N;
// city: traffic rumble + distant murmur
BEDS.city = (() => { const x = biquad(brown(nAll, 201), 'lp', 300); add(x, biquad(pink(nAll, 202), 'bp', 900, 0.8), 0.25); return norm(x, 0.5); })();
// room tone: low hum-less air (no tonal hum to avoid any "pad" feeling)
BEDS.room = (() => { const x = biquad(pink(nAll, 211), 'lp', 700); add(x, biquad(brown(nAll, 212), 'lp', 120), 0.6); return norm(x, 0.35); })();
// in-game outdoor wind
BEDS.game = (() => { const x = biquad(pink(nAll, 221), 'bp', (i) => 500 + 300 * Math.sin(i / SR * 0.7), 0.7); return norm(x, 0.4); })();
// arena crowd, excitement curve over the film timeline
const exciteAt = (t) => {
  if (t < EV.s6_reveal) return 0.3;
  if (t < EV.s9_panic) return 0.45;
  if (t < EV.s9_arena) return 0.25;
  const k = t - EV.s9_arena;
  return clamp(1.0 - k * 0.06, 0.55, 1);
};
BEDS.arena = norm(crowd(nAll, 300, exciteAt), 0.6);
BEDS.applause = norm(applause(nAll, 400, (t) => (t < EV.s9_arena ? 0 : clamp(1 - (t - EV.s9_arena) * 0.09, 0.2, 1))), 0.6);

// bed gains per time (smooth crossfades)
const sc = (id) => SCENES.find((s) => s.id === id);
function bedGain(name, t) {
  const fade = (a, b, d = 0.08) => clamp((t - a) / d) * clamp((b - t) / d);
  const inArenaIRL = (t >= EV.s6_reveal && t < sc('S06').end) || (t >= EV.s9_panic && t < EV.s9_defuse) || (t >= EV.s9_arena && t < sc('S10').end);
  const inGame = (t >= sc('S07').start && t < EV.s8_static) || (t >= sc('S09').start && t < EV.s9_panic) || (t >= EV.s9_defuse && t < EV.s9_arena);
  switch (name) {
    case 'city': return t < EV.s1_toRoom ? fade(-1, EV.s1_toRoom) : t < sc('S01').end ? 0.12 : 0; // muffled through window
    case 'room': return (t >= EV.s1_toRoom && t < EV.s6_reveal) || (t >= sc('S11').start && t < EV.s11_black) ? 1 : 0;
    case 'game': return inGame ? 1 : (t >= EV.s8_static && t < sc('S08').end ? 0.04 : 0); // S08 static: near silence
    case 'arena': return inArenaIRL ? 1 : 0;
    case 'applause': return t >= EV.s9_arena && t < sc('S10').end ? 1 : 0;
  }
  return 0;
}
const BED_LEVEL = { city: 0.16, room: 0.05, game: 0.09, arena: 0.15, applause: 0.2 };

// ------------------------------------------------------------------ cue sheet
const cues = [];
const cue = (t, name, gain = 0.3, pan = 0, ...args) => cues.push({ t: +t.toFixed(3), name, gain, pan, args: args.map((a) => (name === 'keyClick' ? Math.floor(a * 4) / 4 : +a.toFixed(2))) });
const range = (a, b, step, fn) => { for (let t = a; t < b; t += step) fn(t); };

// S01 city → room
cue(0.55, 'whoosh', 0.10, -0.5, 1.4, 1); cue(2.05, 'whoosh', 0.08, 0.6, 1.2, 1);
range(EV.s1_toStreet, EV.s1_toWindow, 0.31, (t) => cue(t, 'step', 0.06, -0.2, 0)); range(EV.s1_toStreet + 0.15, EV.s1_toWindow, 0.29, (t) => cue(t, 'step', 0.05, 0.3, 1));
cue(EV.s1_toWindow - 0.05, 'whoosh', 0.09, 0, 0.5, 1);
range(EV.s1_toRoom + 0.15, EV.s1_win - 0.1, 0.13, (t) => cue(t + ((t * 37) % 0.04), 'keyClick', 0.10, 0.1, (t * 7) % 1));
range(EV.s1_toHand, EV.s1_win, 0.42, (t) => cue(t, 'mouseClick', 0.14, -0.15));
cue(EV.s1_win, 'whoosh', 0.12, 0, 0.35, 1); cue(EV.s1_win + 0.12, 'stamp', 0.2, 0);
// S02 ball lesson → crickets in the awkward silence
cue(EV.s2_roll - 0.02, 'roll', 0.22, 0.1, 1.25, 61);
cue(EV.s2_toReact + 0.15, 'cricket', 0.09, 0.4); cue(EV.s2_toReact + 0.75, 'cricket', 0.07, -0.3);
// S03 phone DM
cue(EV.s3_buzz, 'pop', 0.16, 0.2); cue(EV.s3_buzz, 'phoneBuzz', 0.18, 0.2, 0.38); cue(EV.s3_buzz + 0.55, 'phoneBuzz', 0.16, 0.2, 0.38);
cue(EV.s3_pickup, 'rustle', 0.12, 0, 0.3);
range(EV.s3_run + 0.1, sc('S03').end, 0.16, (t) => cue(t, 'step', 0.12, 0, 0));
cue(EV.s3_run - 0.05, 'whoosh', 0.1, 0, 0.4, 1);
// S04 invite
cue(sc('S04').start, 'chairRoll', 0.14, 0, 0.35); cue(EV.s4_headset + 0.15, 'clack', 0.12, 0); cue(EV.s4_split - 0.05, 'whoosh', 0.1, 0, 0.35, 1);
range(EV.s4_split, sc('S04').end, 0.11, (t) => cue(t, 'keyClick', 0.035, 0.5, (t * 3) % 1));
// S05 party joins (non-tonal join pop)
for (const tj of [EV.s5_budIn, EV.s5_cengIn, EV.s5_andraIn]) cue(tj, 'pop', 0.13, 0);
cue(EV.s5_budIn + 0.05, 'chairRoll', 0.12, -0.3, 0.6); cue(EV.s5_cengIn + 0.1, 'chairRoll', 0.08, 0.3, 0.3); cue(EV.s5_andraIn - 0.05, 'switchClick', 0.16, 0.2);
// S06 montage of 5 wins
{
  const seg = (EV.s6_matchCut - EV.s6_montage) / 5;
  for (let i = 0; i < 5; i++) {
    const t0 = EV.s6_montage + i * seg;
    cue(t0, 'whoosh', 0.08, i % 2 ? -0.4 : 0.4, 0.25, 1);
    range(t0, t0 + seg * 0.25, 0.06, (t) => cue(t, 'keyClick', 0.05, 0, (t * 11) % 1));
    cue(t0 + seg * 0.25, 'pew', 0.08, 0.2); cue(t0 + seg * 0.25 + 0.02, 'stamp', 0.14, 0);
  }
}
cue(EV.s6_matchCut - 0.1, 'whoosh', 0.14, 0, 0.6, 1); cue(EV.s6_reveal + 0.05, 'thud', 0.14, 0);
// S07 luck #1
range(sc('S07').start, EV.s7_aim1 - 0.1, 0.27, (t) => { cue(t, 'step', 0.07, 0, 0); cue(t + 0.12, 'step', 0.045, -0.4, 1); cue(t + 0.2, 'step', 0.045, 0.4, 1); });
cue(EV.s7_aim1 + 0.05, 'rustle', 0.06, 0, 1.0);
cue(EV.s7_shot1, 'pew', 0.24, -0.35); cue(EV.s7_shot1 + 0.05, 'poof', 0.2, 0.1); cue(EV.s7_shot1 + 0.1, 'pop', 0.06, 0.6);
cue(EV.s7_shot2 - 0.02, 'pew', 0.16, -0.6); cue(EV.s7_shot2 + 0.05, 'poof', 0.15, 0.3); cue(EV.s7_shot2 + 0.1, 'pop', 0.06, 0.6);
cue(EV.s7_react + 0.15, 'clack', 0.1, 0);
// S08 luck #2: sneaky steps, freeze glitch, then silence
range(EV.s8_enemy, EV.s8_closeup - 0.1, 0.3, (t) => cue(t, 'step', 0.04, -0.2, 1));
cue(EV.s8_closeup + 0.2, 'clack', 0.12, 0);
cue(EV.s8_freeze, 'glitch', 0.2, 0);
range(EV.s8_static + 0.3, sc('S08').end, 0.36, (t) => cue(t, 'step', 0.03, -0.1, 1));
// S09 luck #3: timer beeps (single tone, allowed), wrong key, defuse
for (let k = Math.ceil(sc('S09').start * 2.2); k / 2.2 < EV.s9_done; k++) { const t = k / 2.2; const irl = t >= EV.s9_panic && t < EV.s9_defuse; cue(t, 'beep', irl ? 0.05 : 0.11, 0); }
cue(EV.s9_keys + 0.25, 'keyBig', 0.3, 0.1);
cue(EV.s9_defuse, 'hiss', 0.12, 0, EV.s9_done - EV.s9_defuse);
cue(EV.s9_done, 'clunk', 0.26, 0); cue(EV.s9_done + 0.02, 'whoosh', 0.12, 0, 0.4, 0);
cue(EV.s9_arena, 'confettiPop', 0.22, -0.5); cue(EV.s9_arena + 0.08, 'confettiPop', 0.2, 0.5); cue(EV.s9_arena, 'thud', 0.18, 0);
// S10 podium + stat board stamps
cue(sc('S10').start + 0.3, 'rustle', 0.06, 0, 1.2);
cue(wordTime('c10b', 4), 'stamp', 0.18, 0); cue(wordTime('c10b', 6), 'stamp', 0.18, 0); cue(wordTime('c10b', 6) + 0.3, 'stamp', 0.2, 0);
cue(EV.s10_hero - 0.05, 'whoosh', 0.08, 0, 0.35, 1);
// S11 ending
cue(EV.s11_ramp + 0.35, 'rustle', 0.08, 0.2, 0.5); cue(EV.s11_ramp + 1.05, 'wood', 0.2, 0.2);
cue(EV.s11_point, 'rustle', 0.05, 0.1, 0.3);
cue(EV.s11_climb, 'roll', 0.2, 0.2, 1.35, 71);
cue(EV.s11_climb + 1.37, 'wood', 0.07, 0.2);
cue(EV.s11_react + 0.3, 'rustle', 0.03, 0, 0.4);

// ------------------------------------------------------------------ render beds
const voEnv = (t) => { const f = t * FPS; const i = Math.floor(f), k = f - i; const a = VO_ENVELOPE[i] || 0, b = VO_ENVELOPE[i + 1] || 0; return (a + (b - a) * k) / 100; };
// smoothed duck curve (attack fast, release slower), evaluated per 10 ms
const duck = new Float32Array(Math.ceil(DURATION * 100) + 2);
{ let d = 0; for (let i = 0; i < duck.length; i++) { const tgt = clamp(voEnv(i / 100) * 3); d += (tgt - d) * (tgt > d ? 0.5 : 0.06); duck[i] = d; } }
const duckAt = (t) => duck[Math.min(duck.length - 1, Math.floor(t * 100))];

for (const [name, bed] of Object.entries(BEDS)) {
  const lvl = BED_LEVEL[name];
  let g = 0;
  for (let i = 0; i < N; i++) {
    if ((i & 63) === 0) { const t = i / SR; const tg = bedGain(name, t) * lvl * (1 - 0.45 * duckAt(t)); g = tg; }
    const s = bed[i] * g;
    // gentle stereo width: decorrelate with tiny offset
    L[i] += s; R[i] += (bed[(i + 211) % N] || 0) * g;
  }
}

// ------------------------------------------------------------------ render cues
const cache = new Map();
for (const c of cues) {
  const key = c.name + JSON.stringify(c.args);
  if (!cache.has(key)) cache.set(key, S[c.name](...c.args));
  const x = cache.get(key);
  const g = c.gain * (1 - 0.3 * duckAt(c.t));
  const pl = Math.cos((c.pan + 1) * Math.PI / 4), pr = Math.sin((c.pan + 1) * Math.PI / 4);
  mixInto(L, x, c.t, g * pl * 1.414); mixInto(R, x, c.t, g * pr * 1.414);
}

// ------------------------------------------------------------------ voice-over
function readWav(file) {
  const b = fs.readFileSync(file);
  let p = 12, fmt = null, data = null;
  while (p < b.length) { const id = b.toString('ascii', p, p + 4), sz = b.readUInt32LE(p + 4); if (id === 'fmt ') fmt = { ch: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) }; if (id === 'data') data = b.subarray(p + 8, p + 8 + sz); p += 8 + sz + (sz & 1); }
  if (!fmt || !data || fmt.bits !== 16) throw new Error('WAV harus PCM 16-bit: ' + file);
  const n = data.length / 2 / fmt.ch; const o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = data.readInt16LE(i * 2 * fmt.ch) / 32768;
  return { x: o, sr: fmt.sr };
}
const voFile = path.join(ROOT, 'assets/voiceover/vo_conformed.wav');
if (!fs.existsSync(voFile)) { console.error('✗ vo_conformed.wav belum ada. Jalankan: npm run conform'); process.exit(1); }
const vo = readWav(voFile);
if (vo.sr !== SR) throw new Error('VO harus 48 kHz');
for (let i = 0; i < Math.min(N, vo.x.length); i++) { L[i] += vo.x[i] * 0.95; R[i] += vo.x[i] * 0.95; }

// hard cut to black: total silence after s11_black (tiny 15 ms fade to avoid click)
for (let i = Math.round(EV.s11_black * SR); i < N; i++) { const k = clamp(1 - (i / SR - EV.s11_black) / 0.015); L[i] *= k; R[i] *= k; }
// fade-in head
for (let i = 0; i < SR * 0.05; i++) { const k = i / (SR * 0.05); L[i] *= k; R[i] *= k; }

// peak safety: soft limit to -1 dBFS
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const ceil = 0.89;
if (peak > ceil) { const k = ceil / peak; for (let i = 0; i < N; i++) { L[i] *= k; R[i] *= k; } }

// ------------------------------------------------------------------ write
function writeWav(file, chans) {
  const n = chans[0].length, ch = chans.length;
  const b = Buffer.alloc(44 + n * ch * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * ch * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * ch * 2, 28); b.writeUInt16LE(ch * 2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(n * ch * 2, 40);
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { b.writeInt16LE(Math.round(clamp(chans[c][i], -1, 1) * 32767), o); o += 2; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, b);
}
const sfxDir = path.join(ROOT, 'assets/sfx'), ambDir = path.join(ROOT, 'assets/ambience');
for (const d of [sfxDir, ambDir]) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/\.(wav|json)$/.test(f)) fs.rmSync(path.join(d, f));
for (const [k, x] of cache) { const name = k.replace(/[^a-z0-9.]+/gi, '_').replace(/\./g, 'p').replace(/_+$/, ''); writeWav(path.join(sfxDir, `${name}.wav`), [x]); }
for (const [k, x] of Object.entries(BEDS)) writeWav(path.join(ambDir, `${k}_bed.wav`), [x.subarray(0, SR * 12)]); // 12 s loop sample each
fs.writeFileSync(path.join(sfxDir, 'sfx_cues.json'), JSON.stringify({ note: 'Tanpa musik. Semua bunyi non-musikal, prosedural, deterministik.', sampleRate: SR, beds: BED_LEVEL, cues }, null, 1));
writeWav(path.join(ROOT, 'assets/mix/film_mix.wav'), [L, R]);
console.log(`✓ film_mix.wav  ${DURATION.toFixed(3)} s  ${cues.length} cue SFX, ${Object.keys(BEDS).length} bed ambience, peak sebelum limit ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
