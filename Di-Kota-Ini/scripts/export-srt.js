#!/usr/bin/env node
// Ekspor subtitle .srt terpisah dari event subtitle yang sama dengan yang dipakai render.
// Output: documents/subtitles.srt (+ salinan output/video/ bila folder ada)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { buildSubtitleEvents } = await import(path.join(ROOT, 'src/subtitles/subtitles.js'));

const ts = (s) => {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(r).padStart(3, '0')}`;
};
// SRT polos: maks 2 baris, ±32 karakter per baris (dipecah di spasi)
function wrap(text, max = 32) {
  const words = text.split(/\s+/); const lines = [''];
  for (const w of words) { const cur = lines[lines.length - 1]; if ((cur + ' ' + w).trim().length > max && cur && lines.length < 2) lines.push(w); else lines[lines.length - 1] = (cur + ' ' + w).trim(); }
  return lines.join('\n');
}
const ev = buildSubtitleEvents();
const label = { MANAZI: 'MANAZI', MANABUD: 'MANABUD', MANACENG: 'MANACENG', MANAMAS: 'MANAMAS' };
const srt = ev.map((e, i) => `${i + 1}\n${ts(e.start)} --> ${ts(e.end)}\n${label[e.speaker] ? `[${label[e.speaker]}] ` : ''}${wrap(e.text)}\n`).join('\n');
const out = path.join(ROOT, 'documents/subtitles.srt');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, srt);
const vid = path.join(ROOT, 'output/video');
if (fs.existsSync(vid)) fs.writeFileSync(path.join(vid, 'di_kota_ini_skill_issue.srt'), srt);
console.log(`✓ ${ev.length} subtitle → ${path.relative(ROOT, out)}`);
