#!/usr/bin/env node
// QA otomatis: durasi/frame timeline, kebijakan audio (tanpa folder/aset musik),
// keberadaan file wajib, dan (bila ada) verifikasi MP4 hasil render dengan ffprobe.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { FPS, DURATION, TOTAL_FRAMES, SCENES, VO_CUES } = await import(path.join(ROOT, 'src/timeline/timeline.js'));
let fail = 0;
const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if (!c) fail++; };

// timeline
ok(FPS === 30, `FPS = ${FPS}`);
ok(DURATION < 60, `durasi ${DURATION.toFixed(3)} s < 60 s`);
ok(TOTAL_FRAMES === Math.round(DURATION * FPS), `total frame ${TOTAL_FRAMES}`);
ok(SCENES.length === 11, `${SCENES.length} scene`);
ok(SCENES.every((s, i) => i === 0 || Math.abs(s.start - SCENES[i - 1].end) < 1e-6), 'scene bersambung tanpa celah');
ok(VO_CUES.every((c) => c.end <= DURATION), 'semua cue VO di dalam durasi film');
ok(VO_CUES.every((c, i) => i === 0 || c.start >= VO_CUES[i - 1].end - 1e-3), 'cue VO tidak tumpang tindih');

// audio policy: no music folders / files
const banned = /^(bgm|music|musik|soundtrack|ost|score)$/i;
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.git', 'output'].includes(e.name)) continue; const p = path.join(d, e.name); out.push(p); if (e.isDirectory()) walk(p, out); } return out; };
const all = walk(ROOT);
const badDirs = all.filter((p) => fs.statSync(p).isDirectory() && banned.test(path.basename(p)));
ok(badDirs.length === 0, `tidak ada folder BGM/Music/Soundtrack${badDirs.length ? ': ' + badDirs.join(', ') : ''}`);
const badFiles = all.filter((p) => /(bgm|music|musik|soundtrack|jingle|fanfare|melody)/i.test(path.basename(p)) && /\.(wav|mp3|ogg|m4a|flac|mid|midi)$/i.test(p));
ok(badFiles.length === 0, `tidak ada file audio bernama musik${badFiles.length ? ': ' + badFiles.join(', ') : ''}`);

// required files
for (const f of ['README.md', 'documents/storyboard.md', 'documents/voiceover.txt', 'documents/subtitles.srt', 'assets/voiceover/vo_conformed.wav', 'assets/mix/film_mix.wav', 'src/timeline/vo-timing.generated.js', 'index.html'])
  ok(fs.existsSync(path.join(ROOT, f)), `ada ${f}`);

// rendered video
const probe = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration', '-of', 'json', file]);
  return r.status === 0 ? JSON.parse(r.stdout.toString()) : null;
};
for (const name of ['di_kota_ini_skill_issue.mp4', 'di_kota_ini_skill_issue_subtitled.mp4']) {
  const file = path.join(ROOT, 'output/video', name);
  if (!fs.existsSync(file)) { console.log(`· ${name} belum dirender (lewati)`); continue; }
  const j = probe(file);
  if (!j) { ok(false, `ffprobe ${name}`); continue; }
  const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
  const dur = +j.format.duration;
  ok(v && v.codec_name === 'h264', `${name}: video H.264`);
  ok(v && v.width === 1080 && v.height === 1920, `${name}: ${v?.width}x${v?.height}`);
  ok(v && v.r_frame_rate === '30/1', `${name}: ${v?.r_frame_rate} fps`);
  ok(v && +v.nb_read_frames === TOTAL_FRAMES, `${name}: ${v?.nb_read_frames} frame`);
  ok(a && a.codec_name === 'aac', `${name}: audio ${a?.codec_name} ${a?.sample_rate} Hz ${a?.channels}ch`);
  ok(dur < 60, `${name}: durasi ${dur.toFixed(3)} s`);
  console.log(`  ukuran ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
console.log(fail ? `\n✗ ${fail} pemeriksaan gagal` : '\n✓ semua pemeriksaan lolos');
process.exit(fail ? 1 : 0);
