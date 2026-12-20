// Sistem subtitle Bahasa Indonesia — sinkron dengan cue voice-over.
// Dipakai oleh preview/render (burn-in opsional) dan scripts/export-srt.js.
import { VO_CUES } from '../timeline/timeline.js';

/** kata kunci yang di-highlight (selektif) */
export const KEYWORDS = ['jago', 'keberuntungan', 'noob', 'final turnamen', 'nol kill, nol death.', 'nol kill,', 'nol death.', 'Spike.', 'putus.', 'bergelinding.', 'skill.', 'juara.', 'Valo,', 'Discord!'];
const SPEAKER_LABEL = { MANAZI: ['MANAZI', '#ff6b5e'], MANABUD: ['MANABUD', '#6fd67c'], MANACENG: ['MANACENG', '#6aa8ff'], MANAMAS: ['MANAMAS', '#f3c12c'] };

export function buildSubtitleEvents() {
  const ev = [];
  for (const c of VO_CUES) {
    const words = c.text.split(/\s+/);
    if (c.split && c.splitTime) {
      ev.push({ start: c.start, end: c.splitTime, text: words.slice(0, c.split).join(' '), speaker: c.speaker });
      ev.push({ start: c.splitTime, end: c.end, text: words.slice(c.split).join(' '), speaker: c.speaker });
    } else ev.push({ start: c.start, end: c.end, text: c.text, speaker: c.speaker });
  }
  // keep each subtitle on screen a bit longer for readability (without overlapping next)
  for (const e of ev) e.start = +Math.max(0, e.start - 0.04).toFixed(3); // muncul sedikit sebelum suara
  for (let i = 0; i < ev.length; i++) {
    const next = ev[i + 1];
    const minDur = 0.9;
    let end = Math.max(ev[i].end + 0.25, ev[i].start + minDur);
    if (next) end = Math.min(end, next.start - 0.02);
    ev[i].end = +end.toFixed(3);
  }
  return ev;
}

/** pecah teks menjadi maksimal 2 baris dengan lebar maksimum */
export function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  if (lines.length > 2) { // rebalance into two lines
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  return lines;
}

const EVENTS = buildSubtitleEvents();

/** gambar subtitle aktif pada waktu t ke ctx (kanvas 1080x1920) */
export function drawSubtitles(ctx, t, W = 1080, H = 1920, { y = 0.725 } = {}) {
  const e = EVENTS.find((s) => t >= s.start && t < s.end);
  if (!e) return;
  const fs = 66;
  ctx.save();
  ctx.font = `${fs}px "Lilita One", "Rubik", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const lines = wrap(ctx, e.text, W * 0.84);
  const lh = fs * 1.16;
  const baseY = H * y - ((lines.length - 1) * lh) / 2;
  // pop-in kecil (tidak berlebihan)
  const k = Math.min(1, (t - e.start) / 0.12);
  const sc = 0.94 + 0.06 * k;
  ctx.translate(W / 2, baseY);
  ctx.scale(sc, sc);
  ctx.globalAlpha = Math.min(1, 0.4 + k);
  // speaker tag for dialogue
  const lab = SPEAKER_LABEL[e.speaker];
  if (lab) {
    ctx.font = `bold 34px Silkscreen, monospace`;
    const tw = ctx.measureText(lab[0]).width;
    ctx.fillStyle = 'rgba(10,12,24,0.78)';
    const bx = -tw / 2 - 16, by = -lh * 0.5 - 56;
    ctx.beginPath(); ctx.roundRect(bx, by, tw + 32, 46, 10); ctx.fill();
    ctx.fillStyle = lab[1];
    ctx.fillText(lab[0], -tw / 2, by + 24);
    ctx.font = `${fs}px "Lilita One", "Rubik", sans-serif`;
  }
  lines.forEach((ln, i) => {
    const words = ln.split(' ');
    const total = ctx.measureText(ln).width;
    let x = -total / 2;
    const yy = i * lh;
    for (let wi = 0; wi < words.length; wi++) {
      const w = words[wi] + (wi < words.length - 1 ? ' ' : '');
      const bare = words[wi];
      const hl = KEYWORDS.some((kw) => kw.split(' ').includes(bare) && (ln.includes(kw) || kw === bare));
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(12,10,20,0.95)';
      ctx.strokeText(w, x, yy);
      ctx.fillStyle = hl ? '#ffd23a' : '#ffffff';
      ctx.fillText(w, x, yy);
      x += ctx.measureText(w).width;
    }
  });
  ctx.restore();
}

export const SUBTITLE_EVENTS = EVENTS;
