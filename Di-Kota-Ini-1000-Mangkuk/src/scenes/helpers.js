// Helper bersama untuk scene: memegang mangkuk (IK), proyeksi 3D→2D,
// teks overlay bergaya voxel, kartu nama, gelembung bicara, ikon kekuatan.
import * as THREE from 'three';
import { walkCycle } from '../animations/poses.js';
import { clamp, outBack, outCubic } from '../animations/easing.js';

const v = new THREE.Vector3(), v2 = new THREE.Vector3();
const D2R = Math.PI / 180;

/**
 * pegang mangkuk dengan dua tangan di depan dada.
 * fwd/up dalam koordinat lokal karakter; lift = naik ke mulut (0..1).
 */
export function holdBowl(W, key, bowlIdx, { fwd = 0.42, up = null, side = 0, tilt = 0, lift = 0, oneHand = false } = {}) {
  const c = W.allChars[key];
  const b = W.bowls[bowlIdx];
  const hy = c.j.hips.position.y;
  const baseUp = up ?? hy + 0.32;
  const yy = baseUp + lift * 0.3;
  // jarak minimum dari badan/kepala agar mangkuk (Ø0.30) tidak menembus dada atau wajah
  const P = c.def.prop, neckY = hy + 0.08 + P.torsoH;
  c.root.updateWorldMatrix(true, true);
  // ikut memperhitungkan badan/kepala yang condong ke depan (posisi sendi aktual, koordinat lokal root)
  const s0 = c.root.scale.x || 1;
  const hl = c.root.worldToLocal(c.worldPos('head', new THREE.Vector3()));
  const nl = c.root.worldToLocal(c.worldPos('neck', new THREE.Vector3()));
  let minF = Math.max(0, nl.z) + P.torsoD / 2 + 0.19 / s0;
  if (yy + 0.17 / s0 > Math.min(neckY, nl.y) - 0.04) minF = Math.max(minF, hl.z + P.head[2] / 2 + 0.25 / s0);
  const fz = Math.max(fwd + lift * 0.04, minF);
  const pos = c.root.localToWorld(v.set(side, yy, fz));
  b.visible = true;
  b.position.copy(W.town.group.worldToLocal(pos.clone()));
  b.rotation.set(tilt, c.root.rotation.y, 0);
  b.scale.setScalar(c.root.scale.x);
  const s = c.root.scale.x;
  const q = c.root.getWorldQuaternion(new THREE.Quaternion());
  const hx = Math.max(0.23, P.torsoW * 0.5 + 0.02); // badan lebar → genggaman lebih lebar, siku tidak masuk badan
  c.reach('L', pos.clone().add(v2.set(hx * s, 0.08 * s, 0).applyQuaternion(q)), null, [0, -70, 0]);
  if (!oneHand) c.reach('R', pos.clone().add(v2.set(-hx * s, 0.08 * s, 0).applyQuaternion(q)), null, [0, 70, 0]);
  c.setHands(0.55, oneHand ? 0.3 : 0.55);
  return b;
}

/** sodorkan mangkuk ke arah target (lengan lurus ke depan) */
export function offerBowl(W, key, bowlIdx, k = 1, { height = 0.38, reach = 0.55 } = {}) {
  return holdBowl(W, key, bowlIdx, { fwd: 0.28 + reach * k, up: W.allChars[key].j.hips.position.y + height });
}

/** proyeksi posisi world → koordinat overlay (1080x1920) */
export function project(world, cam, rect = [0, 0, 1, 1], W = 1080, H = 1920) {
  cam.updateMatrixWorld();
  const p = v.copy(world).project(cam);
  const [rx, ry, rw, rh] = rect;
  return { x: (rx + (p.x * 0.5 + 0.5) * rw) * W, y: (1 - (ry + (p.y * 0.5 + 0.5) * rh)) * H, z: p.z, behind: p.z > 1 };
}
/** posisi kepala karakter di layar */
export function headScreen(W, key, cam, dy = 0.75) {
  const c = W.allChars[key];
  const p = c.worldPos('head', new THREE.Vector3());
  p.y += dy * c.root.scale.y;
  return project(p, cam);
}

/** teks overlay "voxel": outline tebal + bayangan blok */
export function blockText(ctx, text, x, y, size, color = '#fff', { font = '"Lilita One"', align = 'center', outline = '#14121f', shadow = 8, alpha = 1, rot = 0, scale = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (shadow) { ctx.fillStyle = outline; ctx.fillText(text, shadow * 0.6, shadow); }
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** kartu nama karakter (pop-in dari samping) */
export function nameCard(ctx, t, t0, name, sub, color, { y = 300, dur = 2.2, side = -1 } = {}) {
  const d = t - t0;
  if (d < 0 || d > dur) return;
  const kin = outBack(clamp(d / 0.28));
  const kout = clamp((dur - d) / 0.25);
  const x = 540 + side * (1 - kin) * 900;
  ctx.save();
  ctx.globalAlpha = kout;
  ctx.translate(x, y);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#14121f';
  ctx.beginPath(); ctx.roundRect(-330 + 10, -78 + 12, 660, sub ? 200 : 140, 26); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(-330, -78, 660, sub ? 200 : 140, 26); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = '#14121f'; ctx.stroke();
  ctx.restore();
  blockText(ctx, name, x, y - 8, 104, '#ffffff', { alpha: kout, rot: -0.04, shadow: 6 });
  if (sub) blockText(ctx, sub, x, y + 78, 40, '#14121f', { font: 'Silkscreen', alpha: kout, rot: -0.04, shadow: 0, outline: '#ffffff' });
}

/** gelembung bicara komik di (x,y) dengan ekor ke (tx,ty) */
export function bubble(ctx, text, x, y, tx, ty, { alpha = 1, scale = 1, size = 54, color = '#ffffff', ink = '#14121f', maxW = 760 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.font = `${size}px "Lilita One"`;
  const words = text.split(' ');
  const lines = []; let cur = '';
  for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; }
  lines.push(cur);
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 70, lh = size * 1.12, h = lines.length * lh + 46;
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 34);
  ctx.moveTo(-30, h / 2 - 4); ctx.lineTo((tx - x) / scale, (ty - y) / scale); ctx.lineTo(30, h / 2 - 4);
  ctx.fill(); ctx.stroke();
  ctx.fillRect(-28, h / 2 - 14, 56, 14);
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, 0, -((lines.length - 1) * lh) / 2 + i * lh + 2));
  ctx.restore();
}

/** ikon kekuatan voxel-ish (digambar di kanvas) */
export const POWER_ICONS = {
  speed: ['#7fd0ff', 'CEPAT'], fly: ['#ffffff', 'TERBANG'], tk: ['#c77dff', 'TELEKINESIS'], laser: ['#ff4a4a', 'LASER'],
  stone: ['#b8b6b0', 'BATU'], croc: ['#4fb04a', 'BUAYA'], invis: ['#bfe6ff', 'GAIB'], fire: ['#ff8a1a', 'API'],
  gravity: ['#8a63c9', 'GRAVITASI'], space: ['#2fb5a8', 'RUANG'], time: ['#ffd23a', 'WAKTU'], cosmic: ['#ff3b8a', 'KOSMIK'],
};
export function powerIcon(ctx, kind, x, y, s = 1, alpha = 1) {
  const [col] = POWER_ICONS[kind];
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#14121f'; ctx.beginPath(); ctx.roundRect(-46, -46, 100, 100, 22); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-50, -50, 100, 100, 22); ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = '#14121f'; ctx.stroke();
  ctx.fillStyle = '#14121f';
  const px = (cells) => { for (const [cx, cy, w = 1, h = 1] of cells) ctx.fillRect(-35 + cx * 10, -35 + cy * 10, w * 10, h * 10); };
  switch (kind) {
    case 'speed': px([[1, 2, 3], [0, 4, 4], [1, 6, 3], [4, 1, 1, 6], [5, 2, 1, 4], [6, 3, 1, 2]]); break;
    case 'fly': px([[0, 2, 2], [1, 3, 2], [2, 4, 3], [5, 3, 2], [6, 2, 1], [3, 1, 1, 3]]); break;
    case 'tk': px([[2, 0, 3], [1, 1, 1, 2], [5, 1, 1, 2], [2, 3, 3], [3, 4, 1, 2], [0, 6, 7]]); break;
    case 'laser': px([[1, 2, 2, 2], [4, 2, 2, 2], [3, 4, 1, 3], [0, 5, 1, 2], [6, 5, 1, 2]]); break;
    case 'stone': px([[1, 2, 5, 4], [2, 1, 3, 1], [0, 3, 1, 2], [6, 3, 1, 2]]); ctx.fillStyle = col; ctx.fillRect(-15, -5, 10, 10); break;
    case 'croc': px([[0, 3, 7, 2], [0, 2, 3, 1], [1, 5, 1, 1], [5, 5, 1, 1], [1, 1, 1, 1]]); break;
    case 'invis': ctx.globalAlpha *= 0.5; px([[2, 0, 3, 2], [1, 2, 5, 3], [1, 5, 2, 2], [4, 5, 2, 2]]); break;
    case 'fire': px([[3, 0, 1, 1], [2, 1, 3, 2], [1, 3, 5, 3], [2, 6, 3, 1]]); break;
    case 'gravity': px([[3, 0, 1, 5], [1, 3, 5, 1], [2, 4, 3, 1], [0, 6, 7, 1]]); break;
    case 'space': px([[3, 0, 1, 7], [0, 3, 7, 1], [1, 1, 1, 1], [5, 5, 1, 1], [5, 1, 1, 1], [1, 5, 1, 1]]); break;
    case 'time': px([[1, 0, 5, 1], [1, 6, 5, 1], [2, 1, 3, 1], [2, 5, 3, 1], [3, 2, 1, 3]]); break;
    case 'cosmic': px([[3, 0, 1, 7], [0, 3, 7, 1], [1, 1, 5, 5]]); ctx.fillStyle = col; ctx.fillRect(-15, -15, 30, 30); break;
  }
  ctx.restore();
}

/** teks "pop" yang memantul (mis. +1 KEKUATAN!) */
export function popText(ctx, t, t0, text, x, y, size, color, { dur = 1.0, rot = -0.06, rise = 60 } = {}) {
  const d = t - t0;
  if (d < 0 || d > dur) return;
  const k = outBack(clamp(d / 0.2), 2.4);
  const a = clamp((dur - d) / 0.25);
  ctx.font = `${size}px "Lilita One"`;
  const hw = ctx.measureText(text).width / 2 + 30;
  x = clamp(x, hw, 1080 - hw);
  y = clamp(y, 120, 1800);
  blockText(ctx, text, x, y - outCubic(clamp(d / dur)) * rise, size, color, { scale: k, alpha: a, rot });
}

/** walk/run root motion helper: phase from distance */
export function walkPose(dist, stride = 1.0, opts = {}) {
  return walkCycle(dist / stride, 1, opts);
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion();
/** blend joint saat ini (mis. hasil IK) menuju pose gestur dengan bobot k */
export function gesture(c, pose, k = 1) {
  if (k <= 0) return;
  for (const [j, r] of Object.entries(pose)) {
    if (!c.j[j] || !Array.isArray(r)) continue;
    _e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R);
    _q.setFromEuler(_e);
    c.j[j].quaternion.slerp(_q, Math.min(1, k));
  }
  if (k > 0.5) {
    if (pose.handL !== undefined) c._hand('L', pose.handL);
    if (pose.handR !== undefined) c._hand('R', pose.handR);
  }
}
/** bobot gestur: naik di t0, turun di t1 (durasi transisi d) */
export const gw = (t, t0, t1, d = 0.22) => Math.min(Math.min(1, Math.max(0, (t - t0) / d)), Math.min(1, Math.max(0, (t1 - t) / d)));

/** guncangan kamera sederhana (dipakai sebagai shake) */
export const shakeAt = (t, t0, dur, amp) => (t >= t0 && t < t0 + dur ? amp * (1 - (t - t0) / dur) : 0);
