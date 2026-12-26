// SCENE 04 — KAPASITAS KEKUATAN
// Warga A ditraktir 3 orang berbeda → +3 kekuatan (meter kapasitas terisi).
// Warga B ditraktir → meter "1/1 PENUH" → cuma kenyang, perut membesar, sendawa.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine } from '../animations/poses.js';
import { clamp, outBack, outCubic, outElastic } from '../animations/easing.js';
import { holdBowl, offerBowl, popText, powerIcon, headScreen, blockText, bubble } from './helpers.js';
import { powerBurst, aura, dustPuffs } from '../effects/powers.js';

const A = [-4.2, 0.15, 1.3], B = [-4.5, 0.15, -1.6];
const v = new THREE.Vector3();

/** meter kapasitas: slot terisi */
function meter(ctx, x, y, filled, slots, label, col, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  const w = slots * 64 + 24;
  ctx.fillStyle = 'rgba(20,18,31,0.88)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 40, w, 80, 18); ctx.fill();
  for (let i = 0; i < slots; i++) {
    ctx.fillStyle = i < filled ? col : '#3a3850';
    ctx.fillRect(x - w / 2 + 16 + i * 64, y - 26, 52, 52);
  }
  ctx.restore();
  blockText(ctx, label, x, y - 74, 40, '#ffffff', { font: 'Silkscreen', shadow: 0, alpha: a });
}

export default function s04(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.32 }, grade: { vignette: 0.3 }, exposure: 1.0 };
  W.scene.fog = new THREE.Fog('#cfe6f5', 70, 300);
  W.town.aimSun(-4.5, 0, 10);
  const cam = W.cam(0);
  const onB = t >= EV.s4_full;
  const times = [EV.s4_t1, EV.s4_t2, EV.s4_t3];
  const got = times.filter((x) => t >= x + 0.18).length;
  // ---------------------------------------------- Warga A (+3 kekuatan)
  const ca = W.put('cit1', A, Math.PI / 2 + 0.25);
  const last = times[Math.max(0, got - 1)];
  const dl = t - last - 0.18;
  const cheer = got > 0 && dl < 0.35;
  W.act('cit1', combine(POSES.stand, cheer ? POSES.fistPumpR : {}), got ? 'excited' : 'happy', t);
  if (got > 0) {
    W.glow('cit1', ['#7fd0ff', '#ffffff', '#ff8a1a'][got - 1], 0.12);
    aura(W.fx, ca.root.position, t, { color: ['#7fd0ff', '#ffffff', '#ff8a1a'][got - 1], power: 0.5 + got * 0.15, n: 12 * got });
    powerBurst(W.fx, ca.root.position.clone(), dl, ['#7fd0ff', '#ffffff', '#ff8a1a'][got - 1], 30 + got, 0.8);
  }
  // tiga pentraktir bergantian menyodorkan mangkuk
  // berdiri di depan etalase warung (x > −5.4) dan di luar bangku kecil; menghadap warga A
  const treaters = [['sel3', [-4.4, 0.15, 2.35]], ['cit4', [-5.05, 0.15, 1.55]], ['cit0', [-4.0, 0.15, -0.05]]];
  treaters.forEach(([k, p], i) => {
    const r = Math.atan2(A[0] - p[0], A[2] - p[2]);
    const dist = Math.hypot(A[0] - p[0], A[2] - p[2]);
    W.put(k, p, r);
    const t0 = times[i] - 0.35, t1 = times[i] + 0.18;
    const kk = clamp((t - t0) / 0.3) * (t < t1 ? 1 : clamp(1 - (t - t1) / 0.3));
    W.act(k, POSES.stand, t > t1 ? 'happy' : 'grin', t);
    if (t > t0 && t < t1 + 0.3 && !onB) offerBowl(W, k, 1 + i, kk, { height: 0.4, reach: Math.min(0.55, dist - 1.0) }); // mangkuk berhenti sebelum badan A
  });
  if (got > 0 && !onB) holdBowl(W, 'cit1', 0, { fwd: 0.34, lift: 0.45 + Math.abs(Math.sin(t * 16)) * 0.15 });
  // ---------------------------------------------- Warga B (cuma kenyang)
  const cb = W.put('cit3', B, Math.PI / 2 - 0.2);
  const full = clamp((t - EV.s4_full - 0.35) / 0.6);
  const belly = outElastic(full);
  cb.chest.scale.set(1 + belly * 0.35, 1 + belly * 0.05, 1 + belly * 0.9);
  const burp = t >= EV.s4_burp && t < EV.s4_burp + 0.6;
  W.act('cit3', combine(POSES.stand, full > 0 ? { spine: [-14 * full, 0, 0], shL: [0, 0, 25 * full], shR: [0, 0, -25 * full], elL: [-60 * full, 0, 0], elR: [-60 * full, 0, 0] } : {}),
    burp ? { mouthOpen: 0.8, eyeOpen: 0.3, squint: 0.6, brL: 0.6, brR: 0.6, mouthW: 1.2 } : full > 0 ? { smile: 0.3, eyeOpen: 0.55, squint: 0.4, brL: 0.2, brR: 0.2 } : 'happy', t);
  if (onB && full < 0.05) {
    const sp = [-5.05, 0.15, -2.35];
    W.put('sel4', sp, Math.atan2(B[0] - sp[0], B[2] - sp[2]));
    W.act('sel4', POSES.stand, 'grin', t);
    offerBowl(W, 'sel4', 4, clamp((t - EV.s4_full) / 0.25), { height: 0.4, reach: Math.min(0.55, Math.hypot(B[0] - sp[0], B[2] - sp[2]) - 1.0) });
  }
  if (onB && full > 0) { holdBowl(W, 'cit3', 5, { fwd: 0.5, up: 0.95, oneHand: true }); W.bowls[5].userData.chop.forEach((c) => (c.visible = false)); }
  if (burp) dustPuffs(W.dust, cb.worldPos('head', new THREE.Vector3()).add(v.set(0.45, 0.15, 0.25)), t, { n: 5, radius: 0.12, height: 0.25, color: '#e9f2c9', seed: 41, alpha: 0.28 });
  // kamera: A dulu, lalu geser ke B
  cam.eval([
    { t0: sc.start, t1: EV.s4_full, from: { p: [0.6, 1.65, 3.4], l: [-4.5, 1.25, 1.4], fov: 46 }, to: { p: [0.2, 1.6, 3.0], l: [-4.5, 1.3, 1.35], fov: 44 } },
    { t0: EV.s4_full, t1: EV.s4_full + 0.45, from: { p: [0.2, 1.6, 3.0], l: [-4.5, 1.3, 1.35], fov: 44 }, to: { p: [0.4, 1.55, -0.6], l: [-4.5, 1.25, -1.5], fov: 46 }, ease: 'inOutCubic' },
    { t0: EV.s4_full + 0.45, t1: sc.end, from: { p: [0.4, 1.55, -0.6], l: [-4.5, 1.25, -1.5], fov: 46 }, to: { p: [-0.6, 1.45, -0.8], l: [-4.5, 1.3, -1.55], fov: 42 }, shake: (tt) => (tt > EV.s4_burp && tt < EV.s4_burp + 0.3 ? 0.03 : 0) },
  ], t);
  out.views.push({ camera: cam.cam, background: W.sky.day });
  out.overlay = (ctx) => {
    if (!onB || t < EV.s4_full + 0.3) {
      const h = headScreen(W, 'cit1', cam.cam, 1.05);
      const a = onB ? clamp(1 - (t - EV.s4_full) / 0.3) : 1;
      meter(ctx, h.x, h.y - 30, got, 3, 'KAPASITAS', '#ffd23a', a);
      ['speed', 'fly', 'fire'].forEach((k, i) => { if (got > i) powerIcon(ctx, k, h.x - 110 + i * 110, h.y - 190, 0.8 * outBack(clamp((t - times[i] - 0.18) / 0.2)), a); });
      times.forEach((x, i) => popText(ctx, t, x + 0.18, '+1', h.x + 170, h.y + 40, 90, '#ffd23a', { dur: 0.5 }));
    }
    if (onB && t > EV.s4_full + 0.3) {
      const h = headScreen(W, 'cit3', cam.cam, 1.05);
      meter(ctx, h.x, h.y - 30, 1, 1, 'KAPASITAS 1/1', '#ff6b4a', clamp((t - EV.s4_full - 0.3) / 0.2));
      if (full > 0.3) blockText(ctx, 'PENUH!', h.x, h.y - 150, 70, '#ff6b4a', { scale: outBack(clamp((full - 0.3) / 0.2)), rot: 0.08 });
      if (t > EV.s4_burp) bubble(ctx, 'HEEEK!', h.x + 230, h.y + 120, h.x + 60, h.y + 220, { scale: outBack(clamp((t - EV.s4_burp) / 0.15)), size: 64 });
      popText(ctx, t, EV.s4_full + 0.9, 'CUMA KENYANG', 540, 1080, 84, '#ffffff', { dur: 1.4, rise: 10 });
    }
  };
  return out;
}
