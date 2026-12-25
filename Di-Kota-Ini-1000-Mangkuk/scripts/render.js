#!/usr/bin/env node
// Render film menjadi urutan PNG lewat Chromium headless (Playwright), lalu encode.
//
//   npm run render                       → semua frame + encode MP4 (bersih & dengan subtitle)
//   npm run render -- --workers 3        → jumlah tab render paralel (default 3)
//   npm run render -- --from 0 --to 300  → sebagian frame (to eksklusif)
//   npm run render -- --no-encode        → hanya PNG
//   npm run render -- --force            → render ulang walau PNG sudah ada (default: lanjutkan)
//
// Output:
//   output/frames/clean/f_00000.png …  frame tanpa subtitle (tanpa UI)
//   output/frames/subs/s_00000.png …   lapisan subtitle transparan (untuk burn-in)
//   output/video/*.mp4                  (lewat scripts/export.js)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  console.error('✗ Playwright tidak ditemukan. Pasang dengan: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}
const { startServer } = await import('./serve.js');
const { TOTAL_FRAMES, FPS } = await import(path.join(ROOT, 'src/timeline/timeline.js'));

const from = +arg('from', 0), to = Math.min(+arg('to', TOTAL_FRAMES), TOTAL_FRAMES);
const workers = Math.max(1, +arg('workers', 3));
const force = !!arg('force', false);
const port = +arg('port', 5199);
const dirClean = path.join(ROOT, 'output/frames/clean'), dirSubs = path.join(ROOT, 'output/frames/subs');
fs.mkdirSync(dirClean, { recursive: true }); fs.mkdirSync(dirSubs, { recursive: true });
const fName = (f) => path.join(dirClean, `f_${String(f).padStart(5, '0')}.png`);
const sName = (f) => path.join(dirSubs, `s_${String(f).padStart(5, '0')}.png`);

const todo = [];
for (let f = from; f < to; f++) if (force || !fs.existsSync(fName(f)) || !fs.existsSync(sName(f))) todo.push(f);
console.log(`[render] frame ${from}–${to - 1} (${to - from}), perlu dirender: ${todo.length}, worker: ${workers}`);

const srv = await startServer(port, true);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let done = 0, failed = 0;
const t0 = Date.now();
const chunks = Array.from({ length: workers }, (_, w) => todo.slice(Math.floor((todo.length * w) / workers), Math.floor((todo.length * (w + 1)) / workers)));

async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/index.html?render=1&subs=0`);
  await page.waitForFunction('window.FILM && (window.FILM.ready || window.FILM.error)', null, { timeout: 600000 });
  const err = await page.evaluate('window.FILM.error');
  if (err) throw new Error('Inisialisasi film gagal: ' + err);
  await page.evaluate('window.FILM.setSubtitles(false)');
  return page;
}

function progress() {
  const el = (Date.now() - t0) / 1000, rate = done / Math.max(el, 1e-3);
  const eta = (todo.length - done) / Math.max(rate, 1e-6);
  process.stdout.write(`\r[render] ${done}/${todo.length}  ${(100 * done / Math.max(1, todo.length)).toFixed(1)}%  ${rate.toFixed(2)} fps  ETA ${Math.floor(eta / 60)}m${String(Math.round(eta % 60)).padStart(2, '0')}s   `);
}

async function runWorker(list, w) {
  if (!list.length) return;
  let page = await openPage();
  for (const f of list) {
    let ok = false;
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        const png = await page.evaluate((fr) => window.FILM.capture(fr), f);
        fs.writeFileSync(fName(f), Buffer.from(png, 'base64'));
        const sub = await page.evaluate((fr) => window.FILM.captureSubs(fr), f);
        fs.writeFileSync(sName(f), Buffer.from(sub, 'base64'));
        ok = true;
      } catch (e) {
        console.error(`\n[render] worker ${w} frame ${f} gagal (percobaan ${attempt + 1}): ${e.message}`);
        try { await page.close(); } catch {}
        page = await openPage();
      }
    }
    if (!ok) failed++;
    done++;
    if (done % 5 === 0 || done === todo.length) progress();
  }
  await page.close();
}

try {
  await Promise.all(chunks.map((c, w) => runWorker(c, w)));
} finally {
  await browser.close();
  srv.close();
}
console.log(`\n[render] selesai dalam ${((Date.now() - t0) / 60000).toFixed(1)} menit; gagal: ${failed}`);
if (failed) { console.error('✗ Ada frame gagal. Jalankan ulang `npm run render` untuk melanjutkan.'); process.exit(2); }

if (!arg('no-encode', false) && from === 0 && to === TOTAL_FRAMES) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/export.js')], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
