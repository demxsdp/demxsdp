#!/usr/bin/env node
/**
 * conform-vo.js
 * ---------------------------------------------------------------
 * Menyusun voice-over sumber (ElevenLabs / rekaman) menjadi track VO
 * final yang sinkron dengan film, berdasarkan src/timeline/vo-edl.json.
 *
 *  1. Memotong setiap cue (srcIn..srcOut) dari file sumber.
 *  2. Menerapkan tempo (atempo, pitch tetap) — default 1.10.
 *  3. Menempatkan cue berurutan dengan jeda yang diskalakan otomatis
 *     agar total durasi = targetDuration (58 dtk / 1740 frame).
 *  4. Menulis assets/voiceover/vo_conformed.wav
 *  5. Menghitung envelope amplitudo per frame (untuk lip-sync) dan
 *     timing kata (dari alignment Whisper bila ada) lalu menulis
 *     src/timeline/vo-timing.generated.js (dipakai preview & render).
 *
 * Tidak ada musik yang dibuat atau dipakai di sini.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => resolve(ROOT, p);

const edl = JSON.parse(readFileSync(P('src/timeline/vo-edl.json'), 'utf8'));
const { tempo, fps, targetDuration, head, tail } = edl;
const SR = 48000;

const src = P(edl.source);
if (!existsSync(src)) {
  console.error(`[conform] File voice-over tidak ditemukan: ${edl.source}`);
  process.exit(1);
}

// ---- 1. layout -------------------------------------------------------------
const speech = edl.cues.map((c) => (c.srcOut - c.srcIn) / tempo);
const speechTotal = speech.reduce((a, b) => a + b, 0);
const gapWeights = edl.cues.map((c) => c.gap);
const gapTotal = gapWeights.reduce((a, b) => a + b, 0);
const avail = targetDuration - head - tail - speechTotal;
if (avail < 0) {
  console.error(`[conform] VO terlalu panjang (${speechTotal.toFixed(2)} dtk ucapan). Naikkan tempo sedikit atau persingkat naskah.`);
  process.exit(1);
}
const gapScale = gapTotal > 0 ? avail / gapTotal : 0;
let t = head;
const cues = edl.cues.map((c, i) => {
  t += c.gap * gapScale;
  const start = t;
  const end = start + speech[i];
  t = end;
  return { ...c, start: +start.toFixed(4), end: +end.toFixed(4) };
});
const duration = targetDuration;
const totalFrames = Math.round(duration * fps);

// ---- 2. ffmpeg render ------------------------------------------------------
mkdirSync(P('assets/voiceover'), { recursive: true });
const outWav = P('assets/voiceover/vo_conformed.wav');
const parts = cues.map((c, i) => {
  const delay = Math.round(c.start * 1000);
  return `[0:a]atrim=start=${c.srcIn}:end=${c.srcOut},asetpts=PTS-STARTPTS,aresample=${SR},atempo=${tempo},afade=t=in:d=0.012,areverse,afade=t=in:d=0.03,areverse,adelay=${delay}[a${i}]`;
});
const mix = cues.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${cues.length}:normalize=0:dropout_transition=0,apad[out]`;
const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-filter_complex', parts.join(';') + ';' + mix, '-map', '[out]', '-t', String(duration), '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s16le', outWav], { stdio: 'inherit' });
if (ff.status !== 0) {
  console.error('[conform] ffmpeg gagal.');
  process.exit(1);
}

// ---- 3. envelope -----------------------------------------------------------
const raw = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', outWav, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
const pcm = new Float32Array(raw.stdout.buffer, raw.stdout.byteOffset, raw.stdout.byteLength / 4);
const spf = SR / fps;
const env = [];
let peak = 0;
for (let f = 0; f < totalFrames; f++) {
  // window centred on the frame, slightly ahead (mouth anticipates sound)
  const c = Math.floor((f + 0.5) * spf + 0.02 * SR);
  let s = 0, n = 0;
  for (let k = c - spf * 0.6; k < c + spf * 0.6; k++) {
    const v = pcm[Math.floor(k)] || 0;
    s += v * v; n++;
  }
  const rms = Math.sqrt(s / n);
  env.push(rms);
  peak = Math.max(peak, rms);
}
const envQ = env.map((v) => Math.round(Math.min(1, Math.pow(v / (peak * 0.55), 0.7)) * 100));

// ---- 4. words --------------------------------------------------------------
let align = [];
if (edl.alignment && existsSync(P(edl.alignment))) {
  const segs = JSON.parse(readFileSync(P(edl.alignment), 'utf8'));
  for (const s of segs) for (const w of s.words) align.push({ w: w.w.trim(), s: w.s, e: w.e });
}
for (const c of cues) {
  const map = (x) => c.start + (Math.min(Math.max(x, c.srcIn), c.srcOut) - c.srcIn) / tempo;
  const ws = align.filter((w) => (w.s + w.e) / 2 > c.srcIn && (w.s + w.e) / 2 < c.srcOut);
  c.words = ws.map((w) => ({ w: w.w, s: +map(Math.max(w.s, w.e - 0.6)).toFixed(3), e: +map(w.e).toFixed(3) }));
  // subtitle split time: proportional to words in alignment (fallback: characters)
  const scriptWords = c.text.split(/\s+/);
  if (c.split) {
    let tSplit;
    if (c.words.length >= 2) {
      const ratio = c.split / scriptWords.length;
      const idx = Math.min(c.words.length - 1, Math.max(1, Math.round(ratio * c.words.length)));
      tSplit = c.words[idx].s;
    } else {
      const a = scriptWords.slice(0, c.split).join(' ').length;
      tSplit = c.start + (c.end - c.start) * (a / c.text.length);
    }
    c.splitTime = +tSplit.toFixed(3);
  }
  delete c.srcIn; delete c.srcOut; delete c.gap;
}

const out = {
  generatedBy: 'scripts/conform-vo.js',
  fps, duration, totalFrames, tempo, gapScale: +gapScale.toFixed(4),
  audio: 'assets/voiceover/vo_conformed.wav',
  cues,
  envelope: envQ,
};
writeFileSync(P('src/timeline/vo-timing.generated.js'),
  `// AUTO-GENERATED oleh scripts/conform-vo.js — jangan diedit manual.\n` +
  `// Jalankan ulang "npm run conform" setelah mengganti voice-over.\n` +
  `export const VO_TIMING = ${JSON.stringify(out)};\nexport default VO_TIMING;\n`);

console.log(`[conform] ${cues.length} cue, ucapan ${speechTotal.toFixed(2)} dtk @tempo ${tempo}, skala jeda ${gapScale.toFixed(3)}`);
console.log(`[conform] durasi ${duration} dtk = ${totalFrames} frame → assets/voiceover/vo_conformed.wav`);
for (const c of cues) console.log(`  ${c.id} [${c.speaker.padEnd(8)}] ${c.start.toFixed(2)}–${c.end.toFixed(2)}  ${c.text}`);
