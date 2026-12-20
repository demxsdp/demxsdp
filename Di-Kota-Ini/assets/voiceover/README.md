# Voice-over

* `voiceover_source.mp3` — rekaman sumber (satu pengisi suara, semua peran). Ganti file ini dengan hasil ElevenLabs.
* `alignment.whisper.json` — waktu per kata (faster-whisper) untuk file sumber di atas. Buat ulang dengan
  `python3 scripts/align_whisper.py` bila sumber diganti, atau hapus.
* `vo_conformed.wav` — hasil `npm run conform` (48 kHz mono, tepat 58,000 dtk) yang dipakai film.

Naskah lengkap & arahan: `documents/voiceover.txt`. Urutan & potongan: `src/timeline/vo-edl.json`.
