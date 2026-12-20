// Tata letak "voice channel": split-screen / strip vertikal per anggota,
// dengan nameplate, indikator bicara, dan toast "bergabung" (UI orisinal "NGUMPUL").
import * as THREE from 'three';
import { ROOM } from '../environments/rooms.js';
import { clamp, invLerp, outCubic, outBack } from '../animations/easing.js';
import { speakerAt } from '../core/world.js';
import { COLORS } from '../effects/screens.js';
import { blockText } from './helpers.js';

export const ORDER = ['manazi', 'manabud', 'manaceng', 'manandra', 'manamas'];
const SPK = { MANAMAS: 'manamas', MANAZI: 'manazi', MANABUD: 'manabud', MANACENG: 'manaceng' };

/** camera "webcam" di atas monitor untuk karakter di kamarnya */
export function webcam(W, i, who, t, { dist = 1.6, side = -0.75, h = 1.78, fov = 34, look = 1.3 } = {}) {
  const cam = W.cam(i, 'room_' + who);
  const x = ROOM.deskX, z = ROOM.chairZ;
  const drift = Math.sin(t * 0.6 + i) * 0.02;
  cam.set([x + side + drift, h, z + 0.25 + dist], [x + side * 0.1, look, z + 0.15], fov);
  return cam.cam;
}

/**
 * hitung rect strip. joins = {who: tJoin}; anggota tampil bila t >= tJoin.
 * Transisi tinggi strip halus (0.35 dtk).
 */
export function stripRects(t, joins, order = ORDER) {
  const present = order.filter((w) => joins[w] !== undefined && t >= joins[w]);
  // weights animate in
  const wts = present.map((w) => outCubic(clamp((t - joins[w]) / 0.35)));
  const total = wts.reduce((a, b) => a + b, 0) || 1;
  const rects = {};
  let y = 1; // from top
  present.forEach((w, i) => {
    const h = wts[i] / total;
    rects[w] = [0, y - h, 1, h]; // GL rect: y from bottom
    y -= h;
  });
  return rects;
}

/** gambar UI voice channel di atas strip */
export function drawStripUI(ctx, t, rects, { joins = {}, toastFrom = 0, W = 1080, H = 1920 } = {}) {
  const sp = SPK[speakerAt(t)];
  for (const [who, r] of Object.entries(rects)) {
    const x = r[0] * W, y = (1 - r[1] - r[3]) * H, w = r[2] * W, h = r[3] * H;
    if (h < 30) continue;
    // divider
    ctx.fillStyle = '#0d0f18';
    ctx.fillRect(0, y - 4, W, 8);
    // speaking border
    if (sp === who) {
      ctx.strokeStyle = COLORS[who];
      ctx.lineWidth = 12;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
    }
    // nameplate
    ctx.font = 'bold 36px Silkscreen, monospace';
    const label = who.toUpperCase();
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(10,12,22,0.78)';
    ctx.beginPath(); ctx.roundRect(x + 24, y + h - 74, tw + 84, 54, 12); ctx.fill();
    ctx.fillStyle = COLORS[who];
    ctx.fillRect(x + 38, y + h - 60, 26, 26);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 76, y + h - 46);
    // mic icon when speaking
    if (sp === who) { ctx.fillStyle = '#7dfc9b'; ctx.fillRect(x + tw + 120, y + h - 62, 14, 26); ctx.fillRect(x + tw + 114, y + h - 40, 26, 6); }
  }
  // join toasts
  for (const [who, tj] of Object.entries(joins)) {
    if (tj <= toastFrom) continue;
    const d = t - tj;
    if (d < 0 || d > 1.4) continue;
    const k = outBack(clamp(d / 0.25));
    const a = clamp((1.4 - d) / 0.3);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(W / 2, 150);
    ctx.scale(k, k);
    ctx.fillStyle = 'rgba(12,14,26,0.9)';
    ctx.beginPath(); ctx.roundRect(-330, -52, 660, 104, 22); ctx.fill();
    ctx.strokeStyle = COLORS[who]; ctx.lineWidth = 6; ctx.stroke();
    ctx.restore();
    blockText(ctx, `+ ${who.toUpperCase()} BERGABUNG`, W / 2, 150, 46, COLORS[who], { font: 'Silkscreen', shadow: 0, alpha: a, scale: k });
  }
}

/** vfov adaptif terhadap aspek strip (menjaga lebar horizontal ~62°) */
export function stripFov(rect, hfov = 62) {
  const a = (rect[2] * 1080) / (rect[3] * 1920);
  const v = 2 * Math.atan(Math.tan((hfov * Math.PI) / 360) / a) * (180 / Math.PI);
  return Math.min(52, Math.max(24, v));
}

/** skala semua lampu dalam kamar (untuk efek lampu menyala) */
export function roomLights(W, who, f) {
  W.env['room_' + who].group.traverse((o) => {
    if (!o.isLight) return;
    if (o.userData.base === undefined) o.userData.base = o.intensity;
    o.intensity = o.userData.base * f;
  });
}
