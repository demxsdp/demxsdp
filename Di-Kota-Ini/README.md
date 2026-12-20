# DI KOTA INI — SKILL ISSUE

Film animasi pendek 3D bergaya **voxel/blocky**: komedi absurd-satir-edukatif dalam Bahasa Indonesia.
Dibuat sepenuhnya dengan **Three.js** (tanpa bundler, tanpa aset berbayar) dan dirender menjadi video.

| Spesifikasi | Nilai |
|---|---|
| Resolusi | 1080 × 1920 (9:16 vertikal) |
| Frame rate | 30 fps |
| Durasi | **58,000 dtk = 1740 frame** (< 60 dtk) |
| Video / audio | MP4 · H.264 (High, yuv420p) · AAC 192 kbps 48 kHz stereo |
| Bahasa | Bahasa Indonesia, satu pengisi suara untuk semua peran |
| Musik | **Tidak ada.** Tidak ada BGM / soundtrack / instrumental / jingle / fanfare |

Pesan film: memenangkan game tim bukan cuma soal skill individu — tanpa diceramahkan.

---

## 1. Instalasi

Butuh **Node.js ≥ 18**, **FFmpeg** (`ffmpeg`, `ffprobe` di PATH) dan — untuk render — **Playwright + Chromium**.

```bash
cd Di-Kota-Ini
npm install                       # three + font (@fontsource) — semuanya gratis/open-source
# untuk render video (sekali saja, bila belum ada):
npm i -D playwright && npx playwright install chromium
```

## 2. Preview di browser

```bash
npm run preview                   # → http://localhost:5173/
```

Panel kontrol: **Play/Pause**, **Restart**, **scene sebelumnya/berikutnya**, **pemilih scene**, **scrubber**,
waktu & nomor frame, **audio on/off**, **subtitle on/off**, **fullscreen**, **kecepatan** (0.25–2×),
**kualitas** (cepat / preview / penuh 1080p), tombol **Mode Render (bersih)** (membuka `?render=1` tanpa UI)
dan **PNG frame ini**.

Pintasan: `Spasi` play/pause · `←/→` 1 frame · `Shift+←/→` 1 detik · `[`/`]` atau `PgUp/PgDn` scene · `S` subtitle · `M` audio · `F` fullscreen.

URL berguna: `/?t=31.2` (lompat ke waktu), `/?render=1&t=31.2` (frame bersih), `/?subs=0`, `/?q=1` (kualitas penuh).

Audio preview memakai `assets/mix/film_mix.wav` (fallback: `assets/voiceover/vo_conformed.wav`).
Jam preview mengikuti audio, lalu dibulatkan ke grid 30 fps — semua animasi adalah fungsi murni dari waktu,
jadi preview, scrub, dan render selalu identik.

## 3. Render & ekspor video

```bash
npm run prepare-media             # conform VO → mix audio → subtitles.srt   (±5 dtk)
npm run render                    # PNG sequence + encode MP4 (lanjut otomatis bila terputus)
npm run check                     # QA otomatis (durasi, frame, codec, kebijakan tanpa musik)
```

`npm run render` membuka Chromium headless, merender setiap frame dalam **mode render bersih** (tanpa UI)
ke `output/frames/clean/f_00000.png …`, plus lapisan subtitle transparan `output/frames/subs/s_*.png`,
lalu memanggil `npm run export`:

* `output/video/di_kota_ini_skill_issue.mp4` — versi bersih (tanpa subtitle, untuk subtitle platform)
* `output/video/di_kota_ini_skill_issue_subtitled.mp4` — subtitle **burn-in**
* `output/video/di_kota_ini_skill_issue.srt` — subtitle terpisah

Opsi render: `--workers 3` (tab paralel), `--from 0 --to 300` (sebagian), `--force` (render ulang), `--no-encode`.
Progres + ETA ditampilkan; frame yang gagal dicoba ulang 3×, dan render yang terhenti bisa dilanjutkan.
Opsi ekspor: `npm run export -- --crf 18`, `--no-subs`. Loudness dinormalisasi ke −14 LUFS (true-peak −1,5 dB).

Waktu render di mesin uji (4 core, tanpa GPU — WebGL lewat SwiftShader): ±1 frame/dtk dengan 3 worker
→ ±30 menit untuk 1740 frame. Dengan GPU jauh lebih cepat.

## 4. Mengganti voice-over (ElevenLabs) & sinkronisasi

1. Rekam/generate naskah di `documents/voiceover.txt` (satu suara, tanpa musik/efek).
2. Simpan sebagai `assets/voiceover/voiceover_source.mp3` (atau ubah `source` di `src/timeline/vo-edl.json`).
3. Buat alignment kata (opsional tapi disarankan, gratis & lokal):
   `pip install faster-whisper && python3 scripts/align_whisper.py assets/voiceover/voiceover_source.mp3`
   → `assets/voiceover/alignment.whisper.json` (daftar kata + waktu). **Jika VO diganti tanpa menjalankan ini,
   hapus file alignment lama** (atau set `"alignment": null` di EDL) — waktu kata lalu diperkirakan proporsional.
4. Perbarui `srcIn` / `srcOut` setiap cue di **`src/timeline/vo-edl.json`** (detik pada file sumber; lihat
   waktu kata dari langkah 3). Teks subtitle = kolom `text`; `split` = indeks kata tempat subtitle dipecah.
5. `npm run prepare-media` lalu periksa di `npm run preview`.

`scripts/conform-vo.js` memotong tiap cue, menerapkan `tempo` (default 1.10, pitch tetap), menyusun cue dengan
jeda yang **diskalakan otomatis** agar total tepat `targetDuration` (58 dtk), lalu menulis:
`assets/voiceover/vo_conformed.wav` dan `src/timeline/vo-timing.generated.js` (waktu cue, waktu kata,
envelope amplitudo per frame untuk lip-sync). **Batas scene dan semua event animasi diturunkan dari cue ini**,
jadi seluruh film ikut menyesuaikan VO baru tanpa mengedit scene.
Jika VO baru terlalu panjang, skrip berhenti dengan pesan — persingkat teks, jangan mempercepat suara berlebihan.

## 5. Subtitle

* Gaya: Lilita One tebal, putih dengan outline gelap, maks. 2 baris, di dalam safe area (±72% tinggi layar),
  **highlight kata kunci selektif** (kuning), label pembicara untuk dialog.
* Toggle di preview (tombol CC / tombol `S`); render menyimpan lapisan subtitle terpisah sehingga tersedia
  versi bersih **dan** burn-in.
* Ekspor `.srt` terpisah: `npm run subs` → `documents/subtitles.srt`.
* Sumber teks: kolom `text` di `vo-edl.json` (kata kunci: `KEYWORDS` di `src/subtitles/subtitles.js`).

## 6. Audio (kebijakan TANPA MUSIK)

`scripts/build-audio.js` membangun mix **deterministik** dari VO + bunyi non-musikal yang disintesis prosedural
(noise yang difilter, klik, benturan):
ambience kota, room tone, angin peta game, kerumunan arena, tepuk tangan; foley langkah kaki, keyboard, klik
mouse, getar HP, pop notifikasi, kursi, bola menggelinding, papan kayu; SFX tembakan kartun, "poof" eliminasi
kubus, glitch, bip timer satu nada, desis penjinakan, confetti, stempel papan skor, whoosh transisi; jangkrik
pada jeda canggung. Ambience & SFX otomatis **ducking** saat ada suara. Setelah potong ke hitam: hening total.

Output: `assets/sfx/*.wav` (sampel tunggal), `assets/sfx/sfx_cues.json` (daftar cue), `assets/ambience/*_bed.wav`,
`assets/mix/film_mix.wav`. **Tidak ada folder BGM/Music/Soundtrack** — `npm run check` memverifikasinya.

## 7. Struktur proyek

```
Di-Kota-Ini/
├─ index.html                 preview + mode render (import map, tanpa bundler)
├─ package.json
├─ scripts/
│  ├─ conform-vo.js           VO sumber → VO final 58 dtk + timing + envelope lip-sync
│  ├─ build-audio.js          ambience + foley + SFX prosedural + mix (tanpa musik)
│  ├─ export-srt.js           subtitle .srt
│  ├─ render.js               Playwright → PNG sequence (paralel, bisa dilanjutkan)
│  ├─ export.js               FFmpeg → MP4 H.264/AAC (bersih + burn-in)
│  ├─ check.js                QA otomatis
│  ├─ align_whisper.py        (opsional) alignment kata VO dengan faster-whisper
│  └─ serve.js                server statis tanpa dependensi
├─ src/
│  ├─ main.js                 boot, renderAt(t), API window.FILM untuk render
│  ├─ timeline/               timeline absolut deterministik (scene & event dari cue VO), EDL VO
│  ├─ characters/             CharacterRig hierarkis (+ IK lengan, wajah, jari), desain 5 karakter + musuh
│  ├─ animations/             easing, noise deterministik, pustaka pose, siklus jalan/lari, ekspresi
│  ├─ environments/           kota, 5 kamar, arena e-sports, peta game orisinal, props voxel
│  ├─ cameras/                ShotCamera (keyframe, shake, handheld drift)
│  ├─ renderer/               EffectComposer: split-screen multi-view, bloom, ACES, grade (vignette/glitch/grain)
│  ├─ effects/                layar canvas (monitor, HP, LED, papan statistik, timer), tracer, ledakan kubus
│  ├─ scenes/                 s01 … s11 + helper (meja/IK keyboard-mouse, webcam strip, HUD game)
│  ├─ subtitles/              subtitle bergaya + highlight
│  └─ ui/                     panel kontrol preview
├─ assets/  voiceover/ sfx/ ambience/ mix/ textures/ models/
├─ documents/  storyboard.md · voiceover.txt · subtitles.srt
├─ dev/                       alat bantu QA (contact sheet, probe)
└─ output/  frames/ video/    (hasil render; tidak di-commit kecuali MP4 final)
```

## 8. Catatan teknis

* **Rig karakter** (`src/characters/rig.js`): hips → spine → chest/neck/head; bahu → siku → tangan (4 jari + jempol);
  pinggul → lutut → kaki; mata (kelopak atas/bawah, pupil), alis, mulut 3 bagian + gigi/lidah; headset.
  IK lengan 2-tulang analitik untuk keyboard/mouse/HP/trofi. Kedip & napas deterministik.
* **Lip-sync** berbasis amplitudo VO per frame (bukan fonem). Dengan VO pengganti, jalankan `npm run conform`
  agar envelope dihitung ulang.
* **Determinisme**: tidak ada `Math.random()`/jam dinding dalam animasi — semua dari `t` dan seed tetap;
  kerumunan & confetti dievaluasi analitik.
* **Pencahayaan per lokasi**: siang kota (matahari + hemisfer + bayangan), kamar hangat (lampu meja, cahaya monitor),
  kamar teman berwarna khas (RGB merah, hijau ceria, biru dingin, ungu redup), arena malam (spotlight berwarna + kerucut
  cahaya + LED wall), peta game terang.
* Game, aplikasi voice ("NGUMPUL"), dan peta ("TAKTIKA") di layar adalah desain orisinal; nama di dialog
  mengikuti naskah.

## 9. Dependensi

| Paket | Lisensi | Fungsi |
|---|---|---|
| three 0.187 | MIT | rendering 3D + postprocessing |
| @fontsource/lilita-one, silkscreen, rubik | OFL | font judul, UI piksel, subtitle |
| playwright (dev, opsional) | Apache-2.0 | render headless |
| FFmpeg (sistem) | LGPL/GPL | encode video, conform VO |
