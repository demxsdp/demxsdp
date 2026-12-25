#!/usr/bin/env node
// Membangun mix audio film "Di Kota Ini: 1000 Mangkuk Kekuatan":
//   voice-over + MUSIK LATAR ORISINAL (disintesis prosedural, per suasana) + SFX kartun + ambience.
//
// Musik (semua komposisi & sintesis orisinal di file ini, tanpa sampel pihak ketiga):
//   S01        ceria     — ukulele (Karplus-Strong) + glockenspiel + bass, 120 BPM, C mayor
//   S02–S04    jenaka    — marimba oom-pah + tuba + "trombon jatuh", 132 BPM, F mayor
//   S05        ringan    — gitar petik + pad lembut, 100 BPM, G mayor
//   S06–S07    lembut    — kotak musik + pad, 80 BPM, A minor (nostalgia/menunggu)
//   S08        dramatis  — ostinato senar rendah + taiko + brass stab, 90 BPM, D minor
//   S09        heroik    — mars: snare + brass fanfare + timpani, 100 BPM, Bb mayor
//   S10–S11    epik      — paduan suara sintetis + ostinato naik + taiko, 120 BPM, C minor → Eb mayor
//   S12        hangat    — gitar arpeggio + pad + bel, 76 BPM, F mayor, akord akhir
// Musik di-duck otomatis mengikuti envelope VO agar suara narator selalu jelas.
//
// Deterministik: semua acak memakai seed tetap → hasil identik setiap build.
// Output:
//   assets/music/music_bus.wav   — bus musik saja (sebelum ducking) untuk referensi
//   assets/sfx/*.wav             — sampel SFX tunggal
//   assets/sfx/sfx_cues.json     — daftar cue SFX (waktu, nama, gain)
//   assets/ambience/*.wav        — contoh bed ambience
//   assets/mix/film_mix.wav      — mix akhir 48 kHz stereo 16-bit, durasi = film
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
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function lp1(x, a) { let y = 0; for (let i = 0; i < x.length; i++) { y += (x[i] - y) * a; x[i] = y; } return x; }

// ================================================================== INSTRUMEN (musik)
const INST = {
  // gitar/ukulele: Karplus-Strong
  pluck(f, dur, { bright = 0.5, decay = 0.996, seed = 1 } = {}) {
    const n = buf(dur + 0.6).length, P = Math.max(2, Math.round(SR / f));
    const line = white(P, seed); lp1(line, 0.3 + bright * 0.6);
    const o = new Float32Array(n); let k = 0;
    for (let i = 0; i < n; i++) { const a = line[k], b = line[(k + 1) % P]; const y = (a + b) * 0.5 * decay; line[k] = y; o[i] = a; k = (k + 1) % P; }
    env(o, (t) => clamp((dur + 0.5 - t) / 0.5));
    return o;
  },
  bell(f, dur, { tone = 1 } = {}) { // glockenspiel / kotak musik (FM)
    const n = buf(dur + 1.2).length, o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; const e = Math.exp(-t / (0.45 * tone)); o[i] = Math.sin(2 * Math.PI * f * t + 1.4 * e * Math.sin(2 * Math.PI * f * 3.5 * t)) * e * clamp(t / 0.002) + 0.25 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.12); }
    return o;
  },
  marimba(f, dur) {
    const n = buf(0.5).length, o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; o[i] = (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.16) + 0.35 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t / 0.03)) * clamp(t / 0.001); }
    return o;
  },
  // saw detuned → low-pass: pad, senar, brass, paduan suara
  saw(f, dur, { voices = 3, detune = 0.006, cut = 1800, att = 0.05, rel = 0.3, sweep = 0, q = 0.8, vib = 0, vowel = 0 } = {}) {
    const n = buf(dur + rel).length, o = new Float32Array(n);
    for (let v = 0; v < voices; v++) {
      const fv = f * (1 + (v - (voices - 1) / 2) * detune); let ph = (v * 0.37) % 1;
      for (let i = 0; i < n; i++) { const t = i / SR; ph += fv * (1 + vib * Math.sin(2 * Math.PI * 5.2 * t)) / SR; ph -= Math.floor(ph); o[i] += (2 * ph - 1) / voices; }
    }
    biquad(o, 'lp', sweep ? (i) => cut * (0.35 + 0.65 * clamp((i / SR) / sweep)) : cut, q);
    if (vowel) { const a = biquad(Float32Array.from(o), 'bp', 700, 3), b = biquad(Float32Array.from(o), 'bp', 1150, 4); for (let i = 0; i < n; i++) o[i] = o[i] * 0.3 + a[i] * 1.6 + b[i] * 1.1; }
    env(o, (t) => clamp(t / att) * clamp((dur + rel - t) / rel));
    return o;
  },
  bass(f, dur, { growl = 0.2 } = {}) {
    const n = buf(dur + 0.08).length, o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; ph += f / SR; o[i] = Math.sin(2 * Math.PI * ph) + growl * Math.sin(4 * Math.PI * ph) * 0.5; }
    env(o, (t) => clamp(t / 0.006) * clamp((dur + 0.08 - t) / 0.08) * (0.75 + 0.25 * Math.exp(-t / 0.15)));
    return o;
  },
  tuba(f, dur) { const o = INST.saw(f, dur, { voices: 2, cut: 520, att: 0.02, rel: 0.08, q: 1.2 }); return o; },
  slide(f0, f1, dur) { // trombon jatuh (komedi)
    const n = buf(dur).length, o = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, k = t / dur; const f = f0 * Math.pow(f1 / f0, k * k) * (1 + 0.02 * Math.sin(2 * Math.PI * 6 * t)); ph += f / SR; ph -= Math.floor(ph); o[i] = 2 * ph - 1; }
    biquad(o, 'lp', 900, 1.5); env(o, (t) => clamp(t / 0.02) * clamp((dur - t) / 0.1));
    return o;
  },
  // perkusi
  kick() { const n = buf(0.35).length; const o = sine(n, 140, 42, 0.4); env(o, expDecay(0.12, 0.001)); return o; },
  snare(seed = 3) { const n = buf(0.2).length; const o = env(biquad(white(n, seed), 'bp', 2200, 0.7), expDecay(0.05, 0.001)); add(o, env(sine(n, 210, 170), expDecay(0.04)), 0.6); return o; },
  hat(seed = 5) { return env(biquad(white(buf(0.06).length, seed), 'hp', 7000), expDecay(0.015, 0.0005)); },
  clap(seed = 9) { const n = buf(0.18).length; const o = new Float32Array(n); for (let k = 0; k < 3; k++) mixInto(o, env(biquad(white(buf(0.05).length, seed + k), 'bp', 1400, 1.2), expDecay(0.01)), k * 0.011); add(o, env(biquad(white(n, seed + 7), 'bp', 1200, 1), (t) => t < 0.03 ? 0 : Math.exp(-(t - 0.03) / 0.05)), 0.6); return o; },
  taiko(f = 70) { const n = buf(0.9).length; const o = sine(n, f * 1.6, f, 0.25); env(o, expDecay(0.28, 0.002)); add(o, env(biquad(white(n, 77), 'lp', 900), expDecay(0.03)), 0.5); return o; },
  timpani(f) { const n = buf(1.0).length; const o = sine(n, f * 1.05, f, 0.3); add(o, sine(n, f * 1.5), 0.3); env(o, expDecay(0.4, 0.003)); add(o, env(biquad(white(n, 88), 'lp', 600), expDecay(0.02)), 0.4); return o; },
  cymbal(dur = 1.6, seed = 99) { const n = buf(dur).length; return env(biquad(white(n, seed), 'hp', 4500), expDecay(dur / 3.5, 0.002)); },
  swell(dur = 1.2, seed = 98) { const n = buf(dur).length; return env(biquad(white(n, seed), 'bp', (i) => 600 + 6000 * (i / n), 0.8), (t) => Math.pow(t / dur, 2.5)); },
};

// ------------------------------------------------------------------ bus musik
const ML = new Float32Array(N), MR = new Float32Array(N);
const noteCache = new Map();
/** taruh nada pada waktu absolut. pan -1..1 */
function put(t, x, g = 1, pan = 0) {
  if (t >= DURATION) return;
  const pl = Math.cos((pan + 1) * Math.PI / 4) * 1.414, pr = Math.sin((pan + 1) * Math.PI / 4) * 1.414;
  mixInto(ML, x, t, g * pl); mixInto(MR, x, t, g * pr);
}
function play(t, inst, args, g, pan) {
  const key = inst + JSON.stringify(args);
  if (!noteCache.has(key)) noteCache.set(key, INST[inst](...args));
  put(t, noteCache.get(key), g, pan);
}
// akord: nama → semitone relatif dari root
const CH = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus: [0, 5, 7], add9: [0, 4, 7, 14] };
const chord = (root, q) => CH[q].map((s) => root + s);
/** helper section: waktu ketukan */
const SEC = (t0, bpm) => { const spb = 60 / bpm; return { spb, at: (beat) => t0 + beat * spb }; };

// gain otomatis per bagian (fade in/out) — ditulis ke kurva sectionGain
const secGain = new Float32Array(Math.ceil(DURATION * 100) + 2).fill(0);
function region(a, b, g, fin = 0.25, fout = 0.35) { for (let i = Math.floor(a * 100); i < Math.min(secGain.length, Math.ceil((b + fout) * 100)); i++) { const t = i / 100; const k = Math.min(clamp((t - a) / fin + (fin === 0 ? 1 : 0)), clamp((b + fout - t) / fout)); secGain[i] = Math.max(secGain[i], g * k); } }

const SC = Object.fromEntries(SCENES.map((s) => [s.num, s]));

// ================================================================== 1. CERIA (S01) 120 BPM, C mayor
{
  const { at, spb } = SEC(0.05, 120);
  const prog = [[48, 'M'], [43, 'M'], [45, 'm'], [41, 'M']]; // C G Am F
  for (let bar = 0; bar < 4; bar++) {
    const [r, q] = prog[bar];
    const tones = chord(r + 12, q);
    // strum ukulele: pola D-DU-UDU (8 per bar)
    [0, 1, 1.5, 2.5, 3, 3.5].forEach((b, j) => tones.concat([tones[0] + 12]).forEach((m, k) => play(at(bar * 4 + b) + k * 0.012, 'pluck', [mtof(m + 12), 0.4, { bright: 0.7, seed: 10 + k + j }], j % 2 ? 0.07 : 0.1, -0.3)));
    play(at(bar * 4), 'bass', [mtof(r - 12 + 12), spb * 1.8], 0.32, 0);
    play(at(bar * 4 + 2), 'bass', [mtof(r + 7 - 12 + 12), spb * 1.6], 0.28, 0);
    [0, 2].forEach((b) => play(at(bar * 4 + b), 'kick', [], 0.3, 0));
    [1, 3].forEach((b) => play(at(bar * 4 + b), 'clap', [9], 0.18, 0.1));
    for (let h = 0; h < 8; h++) play(at(bar * 4 + h * 0.5), 'hat', [5], 0.06, 0.3);
  }
  // melodi glockenspiel
  const mel = [[0, 76, 1], [1, 79, 1], [2, 81, 0.5], [2.5, 79, 1.5], [4, 74, 1], [5, 79, 1], [6, 83, 1], [7, 81, 1], [8, 81, 1], [9, 84, 1], [10, 88, 1], [11, 86, 1], [12, 84, 1], [13, 81, 0.5], [13.5, 79, 0.5]];
  mel.forEach(([b, m, d]) => play(at(b), 'bell', [mtof(m), d * spb], 0.16, 0.25));
  region(0, SC[1].end - 0.15, 1, 0.05, 0.3);
}

// ================================================================== 2. JENAKA (S02–S04) 132 BPM, F mayor
{
  const t0 = SC[2].start, t1 = SC[4].end;
  const { at, spb } = SEC(t0, 132);
  const prog = [[41, 'M'], [36, 'M'], [38, 'm'], [36, '7']]; // F C Dm C7
  const nb = Math.ceil((t1 - t0) / spb);
  for (let b = 0; b < nb; b++) {
    const [r, q] = prog[Math.floor(b / 4) % 4];
    if (b % 2 === 0) play(at(b), 'tuba', [mtof(r + (b % 4 === 2 ? 7 : 0)), spb * 0.6], 0.26, 0);
    else chord(r + 24, q).slice(0, 3).forEach((m, k) => play(at(b), 'marimba', [mtof(m), 0.2], 0.12, 0.2 * (k - 1)));
    play(at(b + 0.5), 'hat', [6], 0.05, -0.3);
  }
  // melodi marimba nakal (staccato), diulang per 4 bar
  const riff = [[0, 72], [0.5, 74], [1, 76], [1.5, 77], [2, 79], [3, 76], [4, 74], [4.5, 76], [5, 72], [6, 67], [7, 72], [8, 74], [8.5, 72], [9, 74], [9.5, 76], [10, 77], [11, 74], [12, 76], [12.5, 74], [13, 72], [13.5, 70], [14, 72]];
  for (let rep = 0; rep * 16 < nb; rep++) riff.forEach(([b, m]) => { const t = at(rep * 16 + b); if (t < t1 - 0.2) play(t, 'marimba', [mtof(m + 12), 0.2], 0.17, 0.35); });
  // aksen komedi
  play(EV.s2_tip - 0.05, 'slide', [mtof(58), mtof(34), 0.55], 0.26, 0);            // trombon jatuh saat Manabud tumbang
  play(EV.s3_croc, 'tuba', [mtof(29), 0.35], 0.35, 0); play(EV.s3_croc + 0.2, 'tuba', [mtof(34), 0.3], 0.3, 0);
  [0, 1, 2].forEach((k) => play(EV.s4_t1 + [0, EV.s4_t2 - EV.s4_t1, EV.s4_t3 - EV.s4_t1][k], 'bell', [mtof(84 + k * 4), 0.3], 0.13, 0.2)); // "+1" naik
  play(EV.s4_burp - 0.02, 'tuba', [mtof(24), 0.45], 0.3, 0);
  region(t0, t1 - 0.12, 0.9, 0.15, 0.3);
}

// ================================================================== 3. RINGAN (S05) 100 BPM, G mayor
{
  const t0 = SC[5].start, t1 = SC[5].end;
  const { at, spb } = SEC(t0, 100);
  const prog = [[43, 'M'], [38, 'M'], [40, 'm'], [36, 'M']]; // G D Em C
  const nb = Math.ceil((t1 - t0) / spb);
  for (let b = 0; b < nb; b++) {
    const [r, q] = prog[Math.floor(b / 2) % 4];
    const tones = chord(r + 12, q);
    [0, 0.5].forEach((h, j) => play(at(b + h), 'pluck', [mtof(tones[(b * 2 + j) % 3] + 12), 0.5, { bright: 0.45, seed: 40 + j }], 0.1, -0.2));
    if (b % 2 === 0) { play(at(b), 'bass', [mtof(r), spb * 1.8, { growl: 0.1 }], 0.22, 0); tones.forEach((m) => play(at(b), 'saw', [mtof(m + 12), spb * 2, { cut: 1200, att: 0.25, rel: 0.4 }], 0.035, 0)); }
  }
  const mel = [[2, 74], [3, 71], [4, 74], [5, 76], [6, 79], [8, 78], [9, 76], [10, 74]];
  mel.forEach(([b, m]) => { if (at(b) < EV.s5_refuse - 0.1) play(at(b), 'bell', [mtof(m), 0.5, { tone: 0.7 }], 0.09, 0.3); });
  play(EV.s5_refuse + 0.05, 'slide', [mtof(55), mtof(50), 0.3], 0.16, 0); play(EV.s5_refuse + 0.38, 'slide', [mtof(52), mtof(43), 0.55], 0.16, 0); // "bwomp" menolak
  region(t0, t1 - 0.15, 0.85, 0.2, 0.3);
}

// ================================================================== 4. LEMBUT/NOSTALGIA (S06–S07) 80 BPM, A minor
{
  const t0 = SC[6].start, t1 = SC[7].end;
  const { at, spb } = SEC(t0, 80);
  const prog = [[45, 'm'], [41, 'M'], [36, 'M'], [43, 'M'], [45, 'm'], [41, 'M7']]; // Am F C G Am Fmaj7
  const nb = Math.ceil((t1 - t0) / spb);
  for (let c = 0; c * 2 < nb; c++) {
    const [r, q] = prog[c % prog.length]; const t = at(c * 2);
    chord(r + 12, q).forEach((m, k) => play(t, 'saw', [mtof(m + 12), spb * 2.2, { cut: 900, att: 0.4, rel: 0.6, detune: 0.004 }], 0.04, (k - 1) * 0.3));
    play(t, 'bass', [mtof(r), spb * 2, { growl: 0 }], 0.16, 0);
  }
  // melodi kotak musik
  const mel = [[0, 81], [0.5, 84], [1, 88], [2, 89], [2.5, 88], [3, 84], [4, 84], [4.5, 83], [5, 79], [6, 79], [6.5, 81], [7, 83], [8, 81], [9, 76], [10, 77], [10.5, 76], [11, 72]];
  mel.forEach(([b, m]) => play(at(b), 'bell', [mtof(m), 0.4, { tone: 1.6 }], 0.1, 0.15));
  play(EV.s6_pinky, 'bell', [mtof(96), 0.6, { tone: 2 }], 0.12, 0); // "ting" janji
  region(t0, t1 - 0.1, 0.8, 0.3, 0.25);
}

// ================================================================== 5. DRAMATIS (S08) 90 BPM, D minor
{
  const t0 = SC[8].start, t1 = SC[8].end;
  const { at, spb } = SEC(t0, 90);
  const nb = Math.ceil((t1 - t0) / spb);
  play(t0, 'saw', [mtof(26), t1 - t0, { cut: 380, att: 0.8, rel: 0.4, voices: 4, detune: 0.01 }], 0.2, 0); // drone
  const ost = [50, 50, 53, 50, 57, 50, 53, 50];
  for (let s = 0; s < nb * 4; s++) { const t = at(s / 4); if (t < EV.s8_crack - 0.1 && s % 2) continue; play(t, 'saw', [mtof(ost[s % 8] - 12), spb / 4 * 0.8, { cut: 1500, att: 0.004, rel: 0.05, voices: 2, sweep: 0 }], 0.09, s % 2 ? 0.3 : -0.3); }
  for (let b = 0; b < nb; b++) if (b % 2 === 0 || at(b) > EV.s8_collide) play(at(b), 'taiko', [62], 0.32, 0);
  const stab = (t, root, q, g = 0.14) => chord(root, q).concat([root + 12]).forEach((m, k) => play(t, 'saw', [mtof(m), 0.55, { cut: 2400, att: 0.01, rel: 0.4, sweep: 0.08, voices: 3 }], g, (k - 1.5) * 0.25));
  play(EV.s8_crack - 1.1, 'swell', [1.1, 61], 0.22, 0);
  stab(EV.s8_crack, 50, 'm', 0.16); play(EV.s8_crack, 'timpani', [mtof(38)], 0.4, 0); play(EV.s8_crack, 'cymbal', [2.0, 62], 0.12, 0);
  stab(EV.s8_collide, 46, 'M', 0.16); play(EV.s8_collide, 'timpani', [mtof(34)], 0.4, 0);
  stab(EV.s8_heroes, 48, 'M', 0.12); stab(EV.s8_watch, 50, 'm', 0.09);
  region(t0 - 0.05, t1 - 0.1, 0.95, 0.4, 0.2);
}

// ================================================================== 6. HEROIK (S09) 100 BPM, Bb mayor, mars
{
  const t0 = SC[9].start, t1 = SC[9].end;
  // gulungan snare membangun sampai pasukan muncul
  for (let t = t0; t < EV.s9_emerge; t += 0.06) play(t, 'snare', [3 + Math.floor(t * 50) % 5], 0.04 + 0.12 * clamp((t - t0) / (EV.s9_emerge - t0)), 0);
  play(t0, 'timpani', [mtof(34)], 0.3, 0);
  const { at, spb } = SEC(EV.s9_emerge, 100);
  const prog = [[46, 'M'], [41, 'M'], [43, 'm'], [39, 'M']]; // Bb F Gm Eb
  const nb = Math.ceil((t1 - EV.s9_emerge) / spb);
  for (let b = 0; b < nb; b++) {
    const [r, q] = prog[Math.floor(b / 4) % 4];
    play(at(b), b % 2 ? 'snare' : 'taiko', b % 2 ? [4] : [58], b % 2 ? 0.14 : 0.3, 0);
    play(at(b + 0.5), 'snare', [6], 0.06, 0.15); play(at(b + 0.75), 'snare', [7], 0.05, -0.15);
    if (b % 4 === 0) { chord(r, q).forEach((m, k) => play(at(b), 'saw', [mtof(m + 12), spb * 4, { cut: 1400, att: 0.1, rel: 0.3, voices: 3 }], 0.05, (k - 1) * 0.35)); play(at(b), 'timpani', [mtof(r - 12)], 0.25, 0); }
    play(at(b), 'bass', [mtof(r - 12), spb * 0.9], 0.22, 0);
  }
  // fanfare brass (melodi heroik)
  const fan = [[0, 70, 0.5], [0.5, 74, 0.5], [1, 77, 1.5], [3, 74, 0.5], [3.5, 77, 0.5], [4, 82, 2], [6, 81, 1], [7, 79, 1], [8, 79, 1.5], [9.5, 77, 0.5], [10, 75, 1], [11, 74, 1], [12, 77, 1], [13, 79, 0.5], [13.5, 81, 0.5], [14, 82, 2]];
  fan.forEach(([b, m, d]) => { const t = at(b); if (t < t1 - 0.1) play(t, 'saw', [mtof(m), d * spb * 0.92, { cut: 2600, att: 0.03, rel: 0.12, sweep: 0.06, voices: 3, vib: 0.004 }], 0.1, 0.1); });
  region(t0, t1 - 0.12, 0.85, 0.1, 0.2);
}

// ================================================================== 7. EPIK (S10–S11) C minor → Eb mayor
{
  const t0 = SC[10].start, t1 = SC[11].end;
  // "Baiklah." — satu akord tertahan yang hangat
  chord(48, 'add9').forEach((m, k) => play(EV.s10_accept, 'saw', [mtof(m + 12), EV.s10_eat - EV.s10_accept + 0.2, { cut: 1600, att: 0.15, rel: 0.3, vowel: 1 }], 0.05, (k - 1.5) * 0.3));
  // montase makan: ostinato 16-an yang naik terus
  {
    const { at, spb } = SEC(EV.s10_eat, 140);
    const n16 = Math.floor((EV.s10_done - EV.s10_eat) / (spb / 4));
    for (let s = 0; s < n16; s++) {
      const k = s / n16, base = 60 + Math.floor(k * 12);
      play(at(s / 4), 'marimba', [mtof(base + [0, 3, 7, 12][s % 4]), 0.1], 0.12, (s % 2 ? 0.3 : -0.3));
      if (s % 4 === 0) play(at(s / 4), 'kick', [], 0.3, 0);
      if (s % 2 === 1) play(at(s / 4), 'hat', [5], 0.07, 0.2);
    }
    play(EV.s10_done - 1.0, 'swell', [1.0, 97], 0.25, 0);
  }
  // kekuatan penuh + terbang + menyelamatkan semesta
  {
    const { at, spb } = SEC(EV.s10_done, 120);
    const prog = [[48, 'm'], [44, 'M'], [39, 'M'], [46, 'M'], [48, 'm'], [44, 'M'], [46, 'sus'], [46, 'M']]; // Cm Ab Eb Bb ...
    const nb = Math.ceil((EV.s11_seal - EV.s10_done) / spb);
    for (let b = 0; b < nb; b++) {
      const [r, q] = prog[Math.floor(b / 2) % prog.length];
      if (b % 2 === 0) {
        chord(r + 12, q).forEach((m, k) => play(at(b), 'saw', [mtof(m + 12), spb * 2.1, { cut: 2000, att: 0.08, rel: 0.25, vowel: 1, voices: 4, vib: 0.003 }], 0.06, (k - 1) * 0.4));
        play(at(b), 'bass', [mtof(r - 12), spb * 1.9, { growl: 0.35 }], 0.28, 0);
        play(at(b), 'timpani', [mtof(r - 12)], 0.18, 0);
      }
      play(at(b), 'taiko', [60], 0.26, 0); play(at(b + 0.5), 'taiko', [80], 0.13, 0.2);
      for (let s = 0; s < 4; s++) play(at(b + s / 4), 'saw', [mtof(chord(r + 24, q)[s % 3]), spb / 4 * 0.7, { cut: 2600, att: 0.003, rel: 0.04, voices: 2 }], 0.045, s % 2 ? 0.4 : -0.4);
    }
    // melodi brass epik
    const mel = [[0, 72, 2], [2, 75, 1], [3, 79, 1], [4, 80, 2], [6, 79, 1], [7, 75, 1], [8, 82, 2], [10, 79, 2], [12, 84, 2], [14, 82, 1], [15, 84, 1], [16, 87, 2]];
    mel.forEach(([b, m, d]) => { const t = at(b); if (t < EV.s11_seal - 0.05) play(t, 'saw', [mtof(m), d * spb * 0.95, { cut: 3000, att: 0.04, rel: 0.15, sweep: 0.1, voices: 3, vib: 0.005 }], 0.09, 0); });
    play(EV.s10_done, 'cymbal', [2.2, 71], 0.14, 0); play(EV.s10_done, 'timpani', [mtof(36)], 0.4, 0);
    play(EV.s11_fly, 'cymbal', [1.6, 72], 0.1, 0);
    play(EV.s11_seal - 1.0, 'swell', [1.0, 96], 0.3, 0);
  }
  // segel: hit besar → resolusi Eb mayor terang (langit cerah)
  chord(51, 'add9').concat([39, 63, 70]).forEach((m, k) => play(EV.s11_seal, 'saw', [mtof(m + 12), 1.6, { cut: 2600, att: 0.01, rel: 0.6, vowel: 1, voices: 4 }], 0.06, (k - 3) * 0.2));
  play(EV.s11_seal, 'timpani', [mtof(39)], 0.45, 0); play(EV.s11_seal, 'cymbal', [3.0, 73], 0.16, 0);
  [0, 0.15, 0.3, 0.45].forEach((d, k) => play(EV.s11_clear + d, 'bell', [mtof(87 + [0, 4, 7, 12][k]), 0.6, { tone: 1.4 }], 0.1, (k - 1.5) * 0.3));
  region(t0, t1 - 0.1, 0.95, 0.1, 0.25);
}

// ================================================================== 8. HANGAT (S12) 76 BPM, F mayor
{
  const t0 = SC[12].start, t1 = DURATION;
  const { at, spb } = SEC(t0 + 0.05, 76);
  const prog = [[41, 'M'], [36, 'M'], [38, 'm7'], [46, 'M'], [41, 'M']]; // F C Dm7 Bb F
  const nb = Math.ceil((t1 - t0) / spb);
  for (let c = 0; c * 1.5 < nb; c++) {
    const [r, q] = prog[Math.min(c, prog.length - 1)]; const tb = c * 1.5;
    const last = c >= prog.length - 1;
    chord(r + 12, q).forEach((m, k) => play(at(tb), 'saw', [mtof(m + 12), last ? 2.8 : spb * 1.7, { cut: 1100, att: 0.3, rel: last ? 1.2 : 0.5, detune: 0.005 }], 0.045, (k - 1) * 0.35));
    play(at(tb), 'bass', [mtof(r), last ? 2.4 : spb * 1.4, { growl: 0 }], 0.2, 0);
    const arp = chord(r + 24, q).concat([r + 36]);
    for (let s = 0; s < (last ? 4 : 6); s++) play(at(tb + s * 0.25), 'pluck', [mtof(arp[s % arp.length]), 0.6, { bright: 0.4, seed: 60 + s }], 0.09, -0.25 + s * 0.1);
    if (last) break;
  }
  const mel = [[0.5, 84], [1, 81], [1.5, 77], [2, 79], [3, 76], [3.5, 79], [4, 81], [4.5, 77], [5, 74], [6, 82], [6.5, 81], [7, 79]];
  mel.forEach(([b, m]) => play(at(b), 'bell', [mtof(m), 0.6, { tone: 1.2 }], 0.075, 0.2));
  play(EV.s12_end, 'bell', [mtof(89), 1.5, { tone: 2.5 }], 0.08, 0); play(EV.s12_end + 0.05, 'bell', [mtof(84), 1.5, { tone: 2.5 }], 0.07, 0.3);
  region(t0 - 0.05, t1, 0.9, 0.25, 0.01);
}

// ================================================================== SFX kartun (non-musik)
let seedN = 1000;
const S = {
  pop: () => { const n = buf(0.08).length; const x = sine(n, 900, 260, 0.6); env(x, expDecay(0.02, 0.001)); add(x, env(biquad(white(n, 41), 'hp', 1500), expDecay(0.004)), 0.4); return norm(x, 0.7); },
  step: (soft = 0) => { const n = buf(0.12).length; const x = biquad(white(n, ++seedN), 'lp', soft ? 500 : 900); env(x, expDecay(0.025, 0.002)); return norm(x, 0.8); },
  cartRoll: (dur = 1.4, seed = 61) => { const n = buf(dur).length; const x = biquad(brown(n, seed), 'lp', 300); add(x, biquad(white(n, seed + 1), 'bp', 1400, 4), 0.1); for (let t = 0.05; t < dur; t += 0.19) mixInto(x, env(biquad(white(buf(0.04).length, seed + Math.floor(t * 100)), 'bp', 1100, 3), expDecay(0.008)), t, 0.6); env(x, (t) => clamp(t / 0.1) * clamp((dur - t) / 0.35)); return norm(x, 0.7); },
  whoosh: (dur = 0.45, up = 1) => { const n = buf(dur).length; const x = pink(n, ++seedN); biquad(x, 'bp', (i) => (up ? 300 + 2500 * Math.sin(Math.PI * i / n) : 2600 - 2200 * i / n), 1.4); env(x, (t) => Math.sin(Math.PI * clamp(t / dur)) ** 2); return norm(x, 0.7); },
  zap: () => { const n = buf(0.35).length; const x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += (1800 - 1400 * t / 0.35 + 300 * Math.sin(t * 2 * Math.PI * 60)) / SR; x[i] = Math.sign(Math.sin(2 * Math.PI * ph)) * 0.5; } biquad(x, 'lp', 4000); env(x, (t) => clamp(t / 0.005) * clamp((0.35 - t) / 0.1)); add(x, env(biquad(white(n, 71), 'hp', 2000), expDecay(0.08)), 0.3); return norm(x, 0.7); },
  sparkle: (dur = 0.7, seed = 81) => { const n = buf(dur).length; const x = new Float32Array(n); const r = mulberry32(seed); for (let k = 0; k < 16; k++) { const f = 2500 + r() * 4500; const t0 = r() * (dur - 0.15); const m = buf(0.12).length; const s = env(sine(m, f), expDecay(0.03, 0.001)); mixInto(x, s, t0, 0.3 + r() * 0.5); } return norm(x, 0.5); },
  slurp: (dur = 0.5, seed = 91) => { const n = buf(dur).length; const x = biquad(white(n, seed), 'bp', (i) => 900 + 1800 * (i / n) + 500 * Math.sin(i / SR * 70), 3.5); env(x, (t) => clamp(t / 0.03) * clamp((dur - t) / 0.08) * (0.6 + 0.4 * Math.sin(t * 90))); return norm(x, 0.6); },
  clink: (f = 3200) => { const n = buf(0.35).length; const x = sine(n, f); add(x, sine(n, f * 2.71), 0.5); env(x, expDecay(0.06, 0.0005)); add(x, env(biquad(white(n, 93), 'hp', 3000), expDecay(0.004)), 0.5); return norm(x, 0.55); },
  stoneCrack: (dur = 0.6, seed = 101) => { const n = buf(dur).length; const x = new Float32Array(n); const r = mulberry32(seed); for (let t = 0; t < dur; t += 0.008 + r() * 0.03) mixInto(x, env(biquad(white(buf(0.03).length, seed + Math.floor(t * 1e3)), 'bp', 900 + r() * 2500, 2), expDecay(0.005)), t, 0.4 + r() * 0.6); add(x, env(biquad(brown(n, seed + 1), 'lp', 200), (t) => clamp(t / 0.1) * clamp((dur - t) / 0.2)), 0.5); return norm(x, 0.8); },
  thud: (big = 1) => { const n = buf(0.6).length; const x = env(sine(n, 90 * big, 38, 0.3), expDecay(0.16, 0.002)); add(x, env(biquad(brown(n, 131), 'lp', 220), expDecay(0.12, 0.002)), 0.9); add(x, env(biquad(white(n, 132), 'hp', 2000), expDecay(0.01)), 0.15); return norm(x, 0.95); },
  poof: () => { const n = buf(0.5).length; const x = biquad(white(n, 81), 'lp', (i) => 4000 * Math.exp(-i / (SR * 0.12)) + 200); env(x, expDecay(0.12, 0.003)); return norm(x, 0.85); },
  croc: () => { const n = buf(0.7).length; const x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += (55 + 25 * Math.sin(t * 9)) / SR; x[i] = (2 * (ph % 1) - 1) * (0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 23)); } biquad(x, 'bp', 450, 1.5); add(x, biquad(white(n, 141), 'bp', 300, 2), 0.3); env(x, (t) => clamp(t / 0.05) * clamp((0.7 - t) / 0.2)); return norm(x, 0.8); },
  jawSnap: () => { const n = buf(0.12).length; const x = env(biquad(white(n, 145), 'bp', 1600, 2), expDecay(0.012, 0.0005)); add(x, env(sine(n, 180, 90), expDecay(0.03)), 0.8); return norm(x, 0.85); },
  fire: (dur = 1.0, seed = 151) => { const n = buf(dur).length; const x = biquad(white(n, seed), 'lp', 1400); add(x, biquad(brown(n, seed + 1), 'lp', 160), 1.2); const r = mulberry32(seed); for (let t = 0; t < dur; t += 0.02 + r() * 0.05) mixInto(x, env(biquad(white(buf(0.02).length, seed + 7 + Math.floor(t * 1e3)), 'hp', 2500), expDecay(0.003)), t, 0.6 * r()); env(x, (t) => clamp(t / 0.06) * clamp((dur - t) / 0.25)); return norm(x, 0.8); },
  burp: () => { const n = buf(0.55).length; const x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += (95 - 30 * t + 15 * Math.sin(t * 60)) / SR; x[i] = (2 * (ph % 1) - 1) * (0.7 + 0.3 * Math.sin(t * 2 * Math.PI * 31)); } biquad(x, 'bp', 520, 2.5); env(x, (t) => clamp(t / 0.03) * clamp((0.55 - t) / 0.15)); return norm(x, 0.85); },
  gurgle: () => { const n = buf(0.6).length; const x = biquad(white(n, 161), 'bp', (i) => 250 + 200 * Math.sin(i / SR * 40), 6); return norm(env(x, (t) => Math.sin(Math.PI * t / 0.6)), 0.6); },
  powerUp: (dur = 0.6) => { const n = buf(dur).length; const x = sine(n, 300, 1400, 0.6); add(x, sine(n, 450, 2100, 0.6), 0.5); env(x, (t) => clamp(t / 0.02) * clamp((dur - t) / 0.15)); add(x, biquad(white(n, 171), 'bp', (i) => 1000 + 5000 * (i / n), 2), 0.25); return norm(x, 0.55); },
  buzzer: () => { const n = buf(0.35).length; const x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; x[i] = Math.sign(Math.sin(2 * Math.PI * 140 * t)) * 0.5 + Math.sign(Math.sin(2 * Math.PI * 147 * t)) * 0.5; } biquad(x, 'lp', 1500); env(x, (t) => clamp(t / 0.005) * clamp((0.35 - t) / 0.04)); return norm(x, 0.5); },
  page: () => { const n = buf(0.25).length; const x = biquad(white(n, ++seedN), 'bp', 2500, 0.8); env(x, (t) => Math.sin(Math.PI * t / 0.25) * (0.6 + 0.4 * Math.sin(t * 120))); return norm(x, 0.5); },
  rain: (dur = 1.1) => { const n = buf(dur).length; const x = biquad(white(n, 181), 'hp', 1800); const r = mulberry32(182); for (let t = 0; t < dur; t += 0.004) mixInto(x, env(biquad(white(buf(0.01).length, 183), 'bp', 3000 + r() * 3000, 3), expDecay(0.002)), t, r() * 1.5); env(x, (t) => clamp(t / 0.15) * clamp((dur - t) / 0.2)); return norm(x, 0.45); },
  rumble: (dur = 3, seed = 191) => { const n = buf(dur).length; const x = biquad(brown(n, seed), 'lp', 90); add(x, biquad(brown(n, seed + 1), 'lp', 300), 0.3); env(x, (t) => clamp(t / 0.4) * clamp((dur - t) / 0.5) * (0.8 + 0.2 * Math.sin(t * 13))); return norm(x, 0.9); },
  riftTear: () => { const n = buf(1.6).length; const x = new Float32Array(n); const r = mulberry32(201); for (let t = 0; t < 0.6; t += 0.004 + r() * 0.02) mixInto(x, env(biquad(white(buf(0.05).length, 202 + Math.floor(t * 1e3)), 'hp', 1500 + r() * 4000), expDecay(0.01)), t, 0.5 + r() * 0.5); add(x, env(sine(n, 220, 40, 0.5), expDecay(0.5, 0.01)), 0.7); add(x, env(biquad(white(n, 203), 'bp', (i) => 3000 - 2500 * (i / n), 1), expDecay(0.4, 0.01)), 0.6); return norm(x, 0.9); },
  boom: (dur = 2.0, seed = 211) => { const n = buf(dur).length; const x = env(sine(n, 70, 28, 0.3), expDecay(dur / 3.5, 0.003)); add(x, env(biquad(brown(n, seed), 'lp', 400), expDecay(dur / 4, 0.003)), 1.2); add(x, env(biquad(white(n, seed + 1), 'lp', (i) => 6000 * Math.exp(-i / (SR * 0.15)) + 300), expDecay(0.2, 0.002)), 0.6); return norm(x, 0.95); },
  clang: () => { const n = buf(0.9).length; const x = new Float32Array(n); [1, 2.32, 3.97, 5.4].forEach((m, k) => add(x, env(sine(n, 420 * m), expDecay(0.35 / (k + 1), 0.0005)), 1 / (k + 1))); add(x, env(biquad(white(n, 221), 'hp', 2500), expDecay(0.01)), 0.5); return norm(x, 0.8); },
  cosmic: (dur = 2.2, seed = 231) => { const n = buf(dur).length; const x = env(sine(n, 55, 30, 0.4), expDecay(dur / 3, 0.003)); add(x, env(biquad(white(n, seed), 'bp', (i) => 200 + 8000 * Math.exp(-i / (SR * 0.3)), 1.2), expDecay(dur / 4, 0.002)), 0.9); const sp = S.sparkle(dur * 0.8, seed + 1); add(x, sp, 0.6); return norm(x, 0.95); },
  hum: (dur = 1.4) => { const n = buf(dur).length; const x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; x[i] = Math.sin(2 * Math.PI * (110 + 40 * t) * t) * 0.5 + Math.sin(2 * Math.PI * 221 * t) * 0.25 * Math.sin(t * 40); } biquad(x, 'lp', 900); add(x, biquad(white(n, 241), 'bp', 1800, 4), 0.15); env(x, (t) => clamp(t / 0.2) * clamp((dur - t) / 0.2)); return norm(x, 0.55); },
  cheer: (dur = 2.5, seed = 251) => { const n = buf(dur).length; const x = new Float32Array(n); for (let v = 0; v < 8; v++) { const w = biquad(white(n, seed + v), 'bp', 600 + v * 180, 3); const r = mulberry32(seed + 30 + v); const rate = 3 + r() * 4; for (let i = 0; i < n; i++) x[i] += w[i] * (0.5 + 0.5 * Math.sin(i / SR * rate * 6.28 + v)); } const cl = applause(n, seed + 90, () => 0.9); add(x, cl, 1.3); env(x, (t) => clamp(t / 0.15) * clamp((dur - t) / 0.8)); return norm(x, 0.7); },
  chirp: () => { const n = buf(0.5).length; const x = new Float32Array(n); for (const t0 of [0, 0.13, 0.24]) mixInto(x, env(sine(buf(0.08).length, 3800, 5200, 0.5), (t) => Math.sin(Math.PI * t / 0.08)), t0, 1); return norm(x, 0.4); },
  tick: () => { const n = buf(0.03).length; return norm(env(biquad(white(n, ++seedN), 'bp', 3500, 4), expDecay(0.004, 0.0003)), 0.6); },
};
function applause(n, seed, density) {
  const x = new Float32Array(n); const r = mulberry32(seed);
  const clap = (k) => env(biquad(white(buf(0.03).length, seed + k), 'bp', 1100 + (k % 7) * 260, 1.6), expDecay(0.006, 0.0005));
  const bank = Array.from({ length: 24 }, (_, k) => clap(k));
  for (let i = 0; i < n; i += 48) { const d = density(i / SR); if (r() < d * 0.9) mixInto(x, bank[Math.floor(r() * 24)], i / SR, 0.3 + r() * 0.7); }
  return x;
}

// ------------------------------------------------------------------ ambience beds
const BEDS = {
  town: (() => { const x = biquad(brown(N, 301), 'lp', 260); add(x, biquad(pink(N, 302), 'bp', 1000, 0.8), 0.18); const r = mulberry32(303); for (let t = 0.5; t < DURATION; t += 1.2 + r() * 2.5) mixInto(x, S.chirp(), t, 0.25); return norm(x, 0.5); })(),
  incursion: (() => { const x = biquad(pink(N, 311), 'bp', (i) => 300 + 200 * Math.sin(i / SR * 0.9), 0.6); add(x, biquad(brown(N, 312), 'lp', 70), 1.5); return norm(x, 0.6); })(),
};
const BED_LEVEL = { town: 0.12, incursion: 0.16 };
function bedGain(name, t) {
  const inc = clamp((t - SC[8].start) / 0.8) * clamp((EV.s11_seal + 0.3 - t) / 0.3);
  return name === 'incursion' ? inc : 1 - inc;
}

// ------------------------------------------------------------------ cue sheet SFX
const cues = [];
const cue = (t, name, gain = 0.3, pan = 0, ...args) => cues.push({ t: +t.toFixed(3), name, gain, pan, args });
// S01
cue(0.12, 'pop', 0.2, 0);
cue(EV.s1_toCart - 0.3, 'cartRoll', 0.22, -0.3, 1.0, 61);
cue(EV.s1_treat + 0.25, 'slurp', 0.22, 0.1, 0.5, 91);
cue(EV.s1_power - 0.05, 'powerUp', 0.25, 0, 0.6);
cue(EV.s1_speed, 'whoosh', 0.32, -0.4, 0.35, 0); cue(EV.s1_speed + 0.18, 'whoosh', 0.22, 0.4, 0.3, 0);
cue(EV.s1_fly, 'whoosh', 0.3, 0, 0.6, 1);
cue(EV.s1_tk, 'hum', 0.18, 0.2, 0.6); cue(EV.s1_tk + 0.05, 'sparkle', 0.12, 0, 0.5, 82);
cue(EV.s1_laser, 'zap', 0.25, 0.2);
// S02 Manabud
cue(EV.s2_stone, 'stoneCrack', 0.3, 0, 0.6, 101); cue(EV.s2_full, 'stoneCrack', 0.2, 0, 0.3, 105);
cue(EV.s2_thud, 'thud', 0.55, 0, 1);
// S03 Manazi
cue(EV.s3_croc - 0.05, 'poof', 0.28, 0); cue(EV.s3_croc + 0.2, 'croc', 0.3, 0); cue(EV.s3_croc + 0.6, 'jawSnap', 0.22, 0.1);
cue(EV.s3_invis, 'sparkle', 0.18, 0, 0.7, 83);
cue(EV.s3_fire, 'fire', 0.38, 0.1, 1.0, 151);
// S04 kapasitas
[EV.s4_t1, EV.s4_t2, EV.s4_t3].forEach((t, k) => { cue(t, 'slurp', 0.16, -0.2 + k * 0.2, 0.35, 92 + k); cue(t + 0.3, 'pop', 0.14, 0); });
cue(EV.s4_full + 0.2, 'slurp', 0.15, 0, 0.6, 96); cue(EV.s4_full + 0.6, 'gurgle', 0.25, 0);
cue(EV.s4_burp, 'burp', 0.4, 0);
// S05 Manamas
cue(EV.s5_name - 0.1, 'whoosh', 0.14, 0, 0.35, 1);
cue(EV.s5_zero, 'buzzer', 0.16, 0);
[0, 0.22, 0.45, 0.7].forEach((d, k) => cue(EV.s5_offers + d, 'pop', 0.14, -0.4 + k * 0.27));
cue(EV.s5_refuse, 'whoosh', 0.12, 0, 0.3, 0);
// S06–S07
cue(SC[6].start, 'sparkle', 0.14, 0, 0.8, 84);
cue(EV.s7_days, 'page', 0.2, 0.2); cue(EV.s7_weeks, 'page', 0.2, 0.2); cue(EV.s7_years, 'page', 0.2, 0.2);
for (let t = EV.s7_days; t < SC[7].end; t += 0.25) cue(t, 'tick', 0.06, 0.3);
cue(EV.s7_weeks, 'rain', 0.2, 0, 1.05);
cue(EV.s7_days + 0.3, 'cartRoll', 0.12, 0.4, 1.3, 63); cue(EV.s7_years + 0.1, 'cartRoll', 0.12, -0.4, 0.9, 64);
// S08 Incursion
cue(SC[8].start + 0.1, 'rumble', 0.35, 0, EV.s8_watch - SC[8].start + 0.5, 191);
cue(EV.s8_crack, 'riftTear', 0.5, 0); cue(EV.s8_crack, 'boom', 0.45, 0, 2.0, 211);
cue(EV.s8_collide, 'boom', 0.5, 0, 2.2, 212);
cue(EV.s8_heroes + 0.28, 'clang', 0.42, 0.1);
cue(EV.s8_heroes + 0.68, 'croc', 0.2, -0.2); cue(EV.s8_heroes + 0.8, 'fire', 0.3, -0.1, 1.0, 152);
// S09 pasukan
cue(EV.s9_rumble, 'rumble', 0.45, 0, 2.6, 193);
for (let k = 0; k < 6; k++) cue(EV.s9_emerge - 0.2 + k * 0.28, 'cartRoll', 0.17, -0.6 + k * 0.24, 1.6, 70 + k);
cue(EV.s9_emerge, 'cheer', 0.14, 0, 1.5, 252);
cue(EV.s9_plea + 0.25, 'clink', 0.18, -0.3, 3000); cue(EV.s9_plea + 0.32, 'clink', 0.16, 0.3, 3500); cue(EV.s9_plea + 0.4, 'clink', 0.14, 0, 2800);
// S10 seribu mangkuk
for (let t = EV.s10_eat; t < EV.s10_done - 0.05; t += 0.16) { const k = Math.round((t - EV.s10_eat) / 0.16); cue(t, k % 2 ? 'clink' : 'slurp', k % 2 ? 0.1 : 0.12, (k % 3 - 1) * 0.4, ...(k % 2 ? [2600 + (k % 5) * 300] : [0.18, 94 + (k % 4)])); }
cue(EV.s10_done, 'cosmic', 0.55, 0, 2.2, 231);
cue(EV.s10_done + 0.1, 'cheer', 0.12, 0, 2.0, 253);
// S11 menyelamatkan
cue(EV.s11_fly + 0.1, 'boom', 0.35, 0, 1.4, 213); cue(EV.s11_fly + 0.1, 'whoosh', 0.35, 0, 0.6, 1);
cue(EV.s11_push - 0.2, 'hum', 0.25, 0, EV.s11_seal - EV.s11_push + 0.2);
[0, 1, 2, 3, 4].forEach((k) => cue(EV.s11_push - 0.15 + k * 0.3, 'pop', 0.13, -0.5 + k * 0.1));
cue(EV.s11_seal, 'cosmic', 0.6, 0, 2.4, 232);
cue(EV.s11_clear + 0.1, 'chirp', 0.2, 0.4); cue(EV.s11_clear + 0.5, 'chirp', 0.16, -0.4);
// S12
cue(EV.s12_land + 0.45, 'thud', 0.25, 0, 0.6);
cue(EV.s12_thanks + 0.35, 'cheer', 0.2, 0, 2.2, 254);
cue(EV.s12_feast, 'clink', 0.14, -0.2, 3100); cue(EV.s12_feast + 0.4, 'slurp', 0.1, 0.2, 0.45, 98); cue(EV.s12_feast + 0.9, 'clink', 0.12, 0.3, 3400);

// ------------------------------------------------------------------ ducking dari envelope VO
const voEnv = (t) => { const f = t * FPS; const i = Math.floor(f), k = f - i; const a = VO_ENVELOPE[i] || 0, b = VO_ENVELOPE[i + 1] || 0; return (a + (b - a) * k) / 100; };
const duck = new Float32Array(Math.ceil(DURATION * 100) + 2);
{ let d = 0; for (let i = 0; i < duck.length; i++) { let tgt = 0; for (let j = -3; j <= 8; j++) tgt = Math.max(tgt, clamp(voEnv((i + j) / 100) * 3)); d += (tgt - d) * (tgt > d ? 0.5 : 0.05); duck[i] = d; } }
const duckAt = (t) => duck[Math.min(duck.length - 1, Math.max(0, Math.floor(t * 100)))];
const sgAt = (t) => { const f = t * 100, i = Math.floor(f), k = f - i; return (secGain[i] || 0) * (1 - k) + (secGain[i + 1] || 0) * k; };

// musik → mix (dengan gain bagian + ducking ~ -11 dB saat VO)
let mpk = 1e-9; for (let i = 0; i < N; i++) mpk = Math.max(mpk, Math.abs(ML[i]), Math.abs(MR[i]));
const MUSIC_LEVEL = 0.42 / mpk;
const musicCopyL = Float32Array.from(ML, (v) => v / mpk * 0.9), musicCopyR = Float32Array.from(MR, (v) => v / mpk * 0.9);
for (let i = 0; i < N; i++) { const t = i / SR; const g = MUSIC_LEVEL * sgAt(t) * (1 - 0.72 * duckAt(t)); L[i] += ML[i] * g; R[i] += MR[i] * g; }

for (const [name, bed] of Object.entries(BEDS)) {
  const lvl = BED_LEVEL[name]; let g = 0;
  for (let i = 0; i < N; i++) { if ((i & 63) === 0) { const t = i / SR; g = bedGain(name, t) * lvl * (1 - 0.4 * duckAt(t)); } L[i] += bed[i] * g; R[i] += (bed[(i + 211) % N] || 0) * g; }
}
const cache = new Map();
for (const c of cues) {
  const key = c.name + JSON.stringify(c.args);
  if (!cache.has(key)) cache.set(key, S[c.name](...c.args));
  const x = cache.get(key);
  const g = c.gain * (1 - 0.35 * duckAt(c.t));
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
// sidechain dinamis: selama VO berbicara, seluruh latar (musik+SFX+ambience) dijaga ≥ 10 dB di bawah VO
{
  const HOP = 480, nb = Math.ceil(N / HOP), vdb = new Float32Array(nb), bdb = new Float32Array(nb);
  for (let b = 0; b < nb; b++) {
    let sv = 0, sb = 0; const a = Math.max(0, (b - 2) * HOP), e = Math.min(N, (b + 3) * HOP);
    for (let i = a; i < e; i++) { const v = (vo.x[i] || 0) * 0.95; sv += v * v; sb += (L[i] * L[i] + R[i] * R[i]) * 0.5; }
    vdb[b] = 10 * Math.log10(sv / (e - a) + 1e-12); bdb[b] = 10 * Math.log10(sb / (e - a) + 1e-12);
  }
  // VO aktif = di atas −45 dBFS; target latar = VO − 10 dB (pakai puncak VO di jendela ±150 ms agar stabil)
  const tg = new Float32Array(nb);
  for (let b = 0; b < nb; b++) {
    let vmax = -120; for (let j = -15; j <= 15; j++) vmax = Math.max(vmax, vdb[Math.min(nb - 1, Math.max(0, b + j))]);
    tg[b] = vmax > -45 ? Math.min(0, vmax - 10 - bdb[b]) : 0;
  }
  const gdb = new Float32Array(nb); let g = 0;
  for (let b = 0; b < nb; b++) { const t = tg[b]; g += (t - g) * (t < g ? 0.6 : 0.08); gdb[b] = g; }
  for (let i = 0; i < N; i++) { const b = i / HOP, b0 = Math.floor(b), k = b - b0; const d = gdb[b0] * (1 - k) + (gdb[Math.min(nb - 1, b0 + 1)] || 0) * k; const m = Math.pow(10, d / 20); L[i] *= m; R[i] *= m; }
}
for (let i = 0; i < Math.min(N, vo.x.length); i++) { L[i] += vo.x[i] * 0.95; R[i] += vo.x[i] * 0.95; }


// fade-in head & fade-out tail
for (let i = 0; i < SR * 0.05; i++) { const k = i / (SR * 0.05); L[i] *= k; R[i] *= k; }
for (let i = Math.round((DURATION - 0.4) * SR); i < N; i++) { const k = clamp((DURATION - i / SR) / 0.4); L[i] *= k; R[i] *= k; }
// peak safety: soft limit ke -1 dBFS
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
const sfxDir = path.join(ROOT, 'assets/sfx'), ambDir = path.join(ROOT, 'assets/ambience'), musDir = path.join(ROOT, 'assets/music');
for (const d of [sfxDir, ambDir, musDir]) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/\.(wav|json)$/.test(f)) fs.rmSync(path.join(d, f));
for (const [k, x] of cache) { const name = k.replace(/[^a-z0-9.]+/gi, '_').replace(/\./g, 'p').replace(/_+$/, ''); writeWav(path.join(sfxDir, `${name}.wav`), [x]); }
for (const [k, x] of Object.entries(BEDS)) writeWav(path.join(ambDir, `${k}_bed.wav`), [x.subarray(0, SR * 12)]);
fs.writeFileSync(path.join(sfxDir, 'sfx_cues.json'), JSON.stringify({ note: 'SFX kartun prosedural, deterministik. Musik ada di assets/music/music_bus.wav.', sampleRate: SR, beds: BED_LEVEL, cues }, null, 1));
writeWav(path.join(musDir, 'music_bus.wav'), [musicCopyL, musicCopyR]);
writeWav(path.join(ROOT, 'assets/mix/film_mix.wav'), [L, R]);
console.log(`✓ film_mix.wav  ${DURATION.toFixed(3)} s  ${noteCache.size} nada unik musik, ${cues.length} cue SFX, ${Object.keys(BEDS).length} bed, peak sebelum limit ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
