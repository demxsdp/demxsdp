# DI KOTA INI: 1000 MANGKUK KEKUATAN

Film animasi pendek 3D bergaya **voxel/blocky**: komedi absurd, satir, kartun sinematik, edukatif, sci-fi —
dalam Bahasa Indonesia santai. Dibuat sepenuhnya dengan **Three.js** (tanpa bundler, tanpa aset berbayar,
tanpa manusia realistis) dan dirender menjadi video.

| Spesifikasi | Nilai |
|---|---|
| Resolusi | 1080 × 1920 (9:16 vertikal) |
| Frame rate | 30 fps |
| Durasi | **58,000 dtk = 1740 frame** (< 60 dtk, termasuk pembuka & penutup) |
| Video / audio | MP4 · H.264 (High, yuv420p) · AAC 192 kbps 48 kHz stereo |
| Bahasa | Bahasa Indonesia, satu pengisi suara laki-laki untuk semua peran |
| Musik | **Musik latar orisinal** per suasana (disintesis prosedural), otomatis di-duck di bawah VO |

Di sebuah kota fiktif, siapa pun yang ditraktir mie ayam mendapat kekuatan super. **Manamas** selalu menolak
karena menunggu janji **Manaput** untuk mentraktirnya pertama kali — sampai Incursion datang, dan 1000 tukang
mie ayam memintanya menerima traktiran mereka. Satir lembut tentang terpaku pada satu janji sampai mengabaikan
ketulusan banyak orang — tanpa mengatakan bahwa setia itu buruk, dan tanpa ceramah panjang.

**Karakter:** Manamas (narator, hoodie kuning) · Manabud (hijau, bisa jadi batu) · Manazi (merah, buaya /
tembus pandang / sembur api) · Manaput (teal, topi oranye terbalik — teman masa kecil, bukan antagonis) ·
Pemimpin tukang mie ayam (kumis, ikat kepala merah-putih, sendok sayur) · 1000 penjual + gerobak · warga voxel.

---

## 1. Instalasi

Butuh **Node.js ≥ 18**, **FFmpeg** (`ffmpeg`, `ffprobe` di PATH) dan — untuk render — **Playwright + Chromium**.

```bash
cd Di-Kota-Ini-1000-Mangkuk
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

URL berguna: `/?t=33.5` (lompat ke waktu), `/?render=1&t=33.5` (frame bersih), `/?subs=0`, `/?q=1` (kualitas penuh).

Audio preview memakai `assets/mix/film_mix.wav` (fallback: `assets/voiceover/vo_conformed.wav`).
Jam preview mengikuti audio, lalu dibulatkan ke grid 30 fps — semua animasi adalah fungsi murni dari waktu,
jadi preview, scrub, dan render selalu identik.

## 3. Render & ekspor video

```bash
npm run prepare-media             # conform VO → mix audio → subtitles.srt   (±5 dtk)
npm run render                    # PNG sequence + encode MP4 (lanjut otomatis bila terputus)
npm run check                     # QA otomatis (durasi, frame, codec, aset audio, nama lengkap)
```

`npm run render` membuka Chromium headless, merender setiap frame dalam **mode render bersih** (tanpa UI)
ke `output/frames/clean/f_00000.png …`, plus lapisan subtitle transparan `output/frames/subs/s_*.png`,
lalu memanggil `npm run export`:

* `output/video/di_kota_ini_1000_mangkuk.mp4` — versi bersih (tanpa subtitle, untuk subtitle platform)
* `output/video/di_kota_ini_1000_mangkuk_subtitled.mp4` — subtitle **burn-in**
* `output/video/di_kota_ini_1000_mangkuk.srt` — subtitle terpisah

Opsi render: `--workers 3` (tab paralel), `--from 0 --to 300` (sebagian), `--force` (render ulang), `--no-encode`.
Progres + ETA ditampilkan; frame yang gagal dicoba ulang 3×, dan render yang terhenti bisa dilanjutkan.
Opsi ekspor: `npm run export -- --crf 18`, `--no-subs`. Loudness dinormalisasi ke −14 LUFS (true-peak −1,5 dB).

Waktu render di mesin uji (4 core, tanpa GPU — WebGL lewat SwiftShader): ±1 frame/dtk dengan 3 worker
→ ±25 menit untuk 1740 frame. Dengan GPU jauh lebih cepat.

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

`scripts/conform-vo.js` memotong tiap cue, menerapkan `tempo` (film ini 1.13, pitch tetap), menyusun cue dengan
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

## 6. Audio: musik orisinal + SFX kartun

`scripts/build-audio.js` membangun mix **deterministik** (±3 dtk) dari VO + musik + SFX + ambience,
semuanya disintesis di file itu (tanpa sampel/loop pihak ketiga):

| Bagian | Suasana | Instrumen & bentuk |
|---|---|---|
| S01 | ceria | ukulele Karplus-Strong (strum), glockenspiel, bass, kick/clap — 120 BPM, C–G–Am–F |
| S02–S04 | jenaka | marimba oom-pah, tuba, melodi staccato, "trombon jatuh" saat Manabud tumbang — 132 BPM |
| S05 | ringan | gitar petik + pad lembut, "bwomp" saat menolak — 100 BPM |
| S06–S07 | lembut / menunggu | kotak musik + pad, A minor — 80 BPM |
| S08 | dramatis | drone rendah, ostinato senar, taiko, brass stab di retakan & tabrakan — D minor |
| S09 | heroik | gulungan snare → mars: taiko, timpani, fanfare brass — Bb mayor |
| S10–S11 | epik | ostinato naik saat montase mangkuk, paduan suara sintetis, brass, taiko; resolusi Eb mayor saat semesta disegel |
| S12 | hangat & emosional | gitar arpeggio, pad, bel, akord akhir F mayor |

SFX kartun: roda gerobak, seruput mie, denting mangkuk, power-up, whoosh kecepatan/terbang, dengung telekinesis,
zap laser, retakan batu + BRUK, *poof* transformasi, geraman & patukan buaya, semburan api, perut keroncongan,
sendawa, buzzer "0", kertas kalender, detak jam, hujan, gemuruh, sobekan dimensi, ledakan, "TONG!" logam,
ledakan energi kosmik, sorak-sorai, kicau burung. Ambience kota (dengan kicau) ↔ angin Incursion.

**VO selalu jelas:** musik di-duck mengikuti envelope VO (±−11 dB), lalu sebuah *sidechain* dinamis menjaga
seluruh latar ≥ 10 dB di bawah VO setiap kali narator berbicara; hantaman besar diletakkan di jeda.

Output: `assets/music/music_bus.wav` (bus musik saja), `assets/sfx/*.wav` + `assets/sfx/sfx_cues.json`,
`assets/ambience/*_bed.wav`, `assets/mix/film_mix.wav`.

## 7. Struktur proyek

```
Di-Kota-Ini-1000-Mangkuk/
├─ index.html                 preview + mode render (import map, tanpa bundler)
├─ package.json
├─ scripts/
│  ├─ conform-vo.js           VO sumber → VO final 58 dtk + timing + envelope lip-sync
│  ├─ build-audio.js          musik orisinal + SFX + ambience prosedural + mix + ducking
│  ├─ export-srt.js           subtitle .srt
│  ├─ render.js               Playwright → PNG sequence (paralel, bisa dilanjutkan)
│  ├─ export.js               FFmpeg → MP4 H.264/AAC (bersih + burn-in)
│  ├─ check.js                QA otomatis
│  ├─ align_whisper.py        (opsional) alignment kata VO dengan faster-whisper
│  └─ serve.js                server statis tanpa dependensi
├─ src/
│  ├─ main.js                 boot, renderAt(t), API window.FILM untuk render
│  ├─ timeline/               timeline absolut deterministik (scene & event dari cue VO), EDL VO
│  ├─ characters/             CharacterRig hierarkis (+ IK lengan, wajah, jari), Manamas/Manabud/Manazi/Manaput, penjual, warga
│  ├─ animations/             easing, noise deterministik, pustaka pose, siklus jalan/lari, ekspresi
│  ├─ environments/           kota Indonesia voxel, gerobak/mangkuk/buaya/motor, pasukan 1000 gerobak, kota terbalik
│  ├─ cameras/                ShotCamera (keyframe, shake, handheld drift)
│  ├─ renderer/               EffectComposer: split-screen multi-view, bloom, ACES, grade (vignette/glitch/grain)
│  ├─ effects/                partikel kubus, aura, api, sinar laser, retakan dimensi, material batu/transparan/glow
│  ├─ scenes/                 s01 … s12 + helper (pegang/sodorkan mangkuk, gelembung teks, ikon kekuatan)
│  ├─ subtitles/              subtitle bergaya + highlight
│  └─ ui/                     panel kontrol preview
├─ assets/  voiceover/ music/ sfx/ ambience/ mix/ textures/ models/
├─ documents/  storyboard.md · voiceover.txt · subtitles.srt
├─ dev/                       alat bantu QA (contact sheet, probe)
└─ output/  frames/ video/    (hasil render; tidak di-commit kecuali MP4 final)
```

## 8. Catatan teknis

* **Rig karakter** (`src/characters/rig.js`): hips → spine → chest/neck/head; bahu → siku → tangan (jari);
  pinggul → lutut → kaki; mata, alis, mulut; aksesori per karakter (topi, handuk, celemek, kumis, ikat kepala).
  IK lengan 2-tulang untuk memegang/menyodorkan mangkuk. Kedip & napas deterministik.
* **Kekuatan**: batu = pertukaran material bertahap dari kaki ke kepala (mata tetap hidup); tembus pandang =
  klon material transparan + kilau; api/aura/debu = partikel kubus instanced (aditif/normal/lit).
* **Pasukan 1000 gerobak**: `InstancedMesh` 40 × 25 (6 varian warna, 2 tingkat detail); 6 penjual terdepan
  adalah rig penuh. Menara mangkuk: 1000 instans dalam 10 menara.
* **Lip-sync** berbasis amplitudo VO per frame, hanya untuk dialog di adegan (MANAMAS, PEMIMPIN); narasi tidak.
* **Determinisme**: tidak ada `Math.random()`/jam dinding dalam animasi — semua fungsi dari `t` dan seed tetap.
* **Pencahayaan**: siang kota (matahari + hemisfer + bayangan lembut, AO lewat vertex color), sepia kilas balik,
  siklus siang/malam time-lapse, ungu Incursion (fog, cahaya retakan), sore keemasan di akhir; bloom + ACES +
  vignette/grain; sinar volumetrik palsu (god rays) di debu pasukan.
* Kota, gerobak, kota terbalik, dan semua desain adalah orisinal.

## 9. Dependensi

| Paket | Lisensi | Fungsi |
|---|---|---|
| three 0.187 | MIT | rendering 3D + postprocessing |
| @fontsource/lilita-one, silkscreen, rubik | OFL | font judul, UI piksel, subtitle |
| playwright (dev, opsional) | Apache-2.0 | render headless |
| FFmpeg (sistem) | LGPL/GPL | encode video, conform VO |
