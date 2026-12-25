#!/usr/bin/env node
// Encode PNG sequence + mix audio → MP4 H.264/AAC (1080x1920, 30 fps).
//   npm run export              → versi bersih + versi subtitle burn-in
//   npm run export -- --no-subs → hanya versi bersih
//   npm run export -- --crf 18
// Membutuhkan ffmpeg di PATH.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const { TOTAL_FRAMES, FPS, DURATION } = await import(path.join(ROOT, 'src/timeline/timeline.js'));

const ff = spawnSync('ffmpeg', ['-version']);
if (ff.status !== 0) { console.error('✗ ffmpeg tidak ditemukan di PATH.'); process.exit(1); }

const clean = path.join(ROOT, 'output/frames/clean'), subs = path.join(ROOT, 'output/frames/subs');
const mix = path.join(ROOT, 'assets/mix/film_mix.wav');
const outDir = path.join(ROOT, 'output/video');
fs.mkdirSync(outDir, { recursive: true });
const missing = [];
for (let f = 0; f < TOTAL_FRAMES; f++) if (!fs.existsSync(path.join(clean, `f_${String(f).padStart(5, '0')}.png`))) missing.push(f);
if (missing.length) { console.error(`✗ ${missing.length} frame hilang (mis. ${missing.slice(0, 5).join(', ')}). Jalankan: npm run render`); process.exit(1); }
if (!fs.existsSync(mix)) { console.error('✗ assets/mix/film_mix.wav tidak ada. Jalankan: npm run audio'); process.exit(1); }

const crf = String(arg('crf', 18));
const common = ['-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  // normalisasi loudness untuk platform video pendek (−14 LUFS, true peak −1.5 dB)
  '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
  '-frames:v', String(TOTAL_FRAMES), '-t', DURATION.toFixed(3), '-movflags', '+faststart', '-metadata', 'title=Di Kota Ini — 1000 Mangkuk Kekuatan'];

function run(args, label) {
  console.log(`[export] ${label} …`);
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-stats', ...args], { stdio: 'inherit' });
  if (r.status !== 0) { console.error(`✗ ffmpeg gagal: ${label}`); process.exit(1); }
}
const outClean = path.join(outDir, 'di_kota_ini_1000_mangkuk.mp4');
run(['-framerate', String(FPS), '-i', path.join(clean, 'f_%05d.png'), '-i', mix, '-map', '0:v', '-map', '1:a', ...common, outClean], 'versi bersih (tanpa subtitle)');
if (!arg('no-subs', false)) {
  const outSubs = path.join(outDir, 'di_kota_ini_1000_mangkuk_subtitled.mp4');
  run(['-framerate', String(FPS), '-i', path.join(clean, 'f_%05d.png'), '-framerate', String(FPS), '-i', path.join(subs, 's_%05d.png'), '-i', mix,
    '-filter_complex', '[0:v][1:v]overlay=0:0:format=auto[v]', '-map', '[v]', '-map', '2:a', ...common, outSubs], 'versi subtitle burn-in');
}
spawnSync(process.execPath, [path.join(ROOT, 'scripts/export-srt.js')], { stdio: 'inherit' });
console.log('✓ selesai → output/video/');
