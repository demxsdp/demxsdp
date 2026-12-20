#!/usr/bin/env python3
"""Opsional: alignment kata voice-over dengan faster-whisper (gratis, lokal).

    pip install faster-whisper
    python3 scripts/align_whisper.py assets/voiceover/voiceover_source.mp3

Menulis assets/voiceover/alignment.whisper.json yang dipakai scripts/conform-vo.js
untuk waktu per kata (subtitle split, highlight, event yang terkunci ke kata).
Audio didekode lewat ffmpeg ke float32 16 kHz (menghindari masalah decoder av).
Gunakan waktu kata ini untuk mengisi srcIn/srcOut di src/timeline/vo-edl.json.
"""
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

src = sys.argv[1] if len(sys.argv) > 1 else 'assets/voiceover/voiceover_source.mp3'
out = sys.argv[2] if len(sys.argv) > 2 else 'assets/voiceover/alignment.whisper.json'
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, dtype=np.float32)
model = WhisperModel('small', device='cpu', compute_type='int8')
segs, _ = model.transcribe(audio, language='id', word_timestamps=True, vad_filter=False)
data = [{'start': round(s.start, 3), 'end': round(s.end, 3), 'text': s.text,
         'words': [{'w': w.word, 's': round(w.start, 3), 'e': round(w.end, 3)} for w in s.words]} for s in segs]
json.dump(data, open(out, 'w'), ensure_ascii=False, indent=1)
for s in data:
    print(f"{s['start']:7.2f} – {s['end']:7.2f}  {s['text'].strip()}")
print('✓', out)
