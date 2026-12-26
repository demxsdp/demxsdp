// SCENE 06 — JANJI MANAPUT (kilas balik, sepia)
// Manamas kecil duduk di bangku yang sama. Manaput kecil menunjuk gerobak:
// "Nanti AKU yang pertama traktir kamu mie ayam!" → janji kelingking.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine } from '../animations/poses.js';
import { clamp, outBack, outCubic } from '../animations/easing.js';
import { bubble, headScreen, blockText, nameCard, gesture } from './helpers.js';
import { powerBurst } from '../effects/powers.js';
import { SIT_Y } from '../environments/props.js';

const KID = 0.72;
const v = new THREE.Vector3();

/** bingkai kilas balik + label */
export function flashbackFrame(ctx, t, label = 'DULU...') {
  ctx.save();
  ctx.strokeStyle = 'rgba(40,24,8,0.85)';
  ctx.lineWidth = 40;
  ctx.strokeRect(20, 20, 1040, 1880);
  // goresan film
  for (let i = 0; i < 3; i++) {
    const x = (Math.sin(t * 37 + i * 9) * 0.5 + 0.5) * 1080;
    ctx.fillStyle = 'rgba(60,40,20,0.18)';
    ctx.fillRect(x, 0, 3, 1920);
  }
  ctx.restore();
  blockText(ctx, label, 220, 150, 72, '#fff3d6', { rot: -0.05, outline: '#3a2410', shadow: 6 });
}

export default function s06(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.25 }, exposure: 1.0,
    grade: { vignette: 0.7, sat: 0.32, tint: [1.13, 0.98, 0.76], contrast: 1.06, grain: 0.07 } };
  W.scene.fog = new THREE.Fog('#e9d6ae', 40, 200);
  W.town.aimSun(-6, -2, 8);
  W.town.sun.color.set('#ffe2b0');
  const cam = W.cam(0);
  const b = W.SPOT.bench;
  // Manamas kecil duduk di bangku
  W.put('manamas', [b.x + 0.12, b.y, b.z + 0.3], Math.PI / 2, KID);
  const pinky = clamp((t - EV.s6_pinky) / 0.35);
  const excited = t > EV.s6_promise + 0.2;
  W.act('manamas', combine(POSES.sit, { seatY: SIT_Y / KID, hipL: [-86, 0, 8], hipR: [-86, 0, -8], shL: [-12, 0, 10], elL: [-30, 0, 0], head: [-4, -20, 0] }),
    excited ? { smile: 1, mouthOpen: 0.4, brL: 0.7, brR: 0.7, pupil: 1.3, squint: 0.1, lookX: -0.4 } : { smile: 0.5, brL: 0.3, brR: 0.3, pupil: 1.2, lookX: -0.6 }, t);
  // Manaput kecil berdiri di depan bangku
  const mp = W.put('manaput', [b.x + 0.95, b.y, b.z - 0.05], -1.15, KID); // kepala di luar atap samping warung
  const pointCart = t < EV.s6_promise + 0.35;
  const pointMe = !pointCart && t < EV.s6_pinky - 0.1;
  W.act('manaput', combine(POSES.standProud, pointCart ? { shR: [-80, -55, -5], elR: [-5, 0, 0], handR: 'point', head: [0, -30, 0] } : pointMe ? POSES.pointFwdR : {}, { hipL: [0, 0, 5], hipR: [0, 0, -5] }),
    { smile: 0.9, mouthW: 1.15, brL: 0.5, brR: 0.5, squint: 0.2, mouthOpen: t > EV.s6_promise - 0.6 && t < EV.s6_pinky ? 0.25 + Math.abs(Math.sin(t * 13)) * 0.3 : 0 }, t);
  // janji kelingking: dua tangan kanan bertemu
  if (pinky > 0) {
    const a = W.cast.manamas.worldPos('spine', new THREE.Vector3()), c = W.cast.manaput.worldPos('spine', new THREE.Vector3());
    const mid = a.clone().lerp(c, 0.5).add(v.set(0, 0.32, 0));
    W.cast.manaput.reach('R', mid.clone().add(v.set(0.03, 0, 0)), null, [0, 0, 0]);
    W.cast.manamas.reach('R', mid.clone().add(v.set(-0.03, 0, 0)), null, [0, 0, 0]);
    W.cast.manaput.setHands(0.3, { count: 0 });
    W.cast.manamas.setHands(0.3, { count: 0 });
    powerBurst(W.fx, mid, t - EV.s6_pinky - 0.2, '#ffe9a8', 61, 0.35);
  }
  // kamera
  if (t < EV.s6_pinky - 0.05) {
    cam.eval([{ t0: sc.start, t1: EV.s6_pinky, from: { p: [-4.25, 1.15, -0.5], l: [-6.07, 0.75, -3.38], fov: 46 }, to: { p: [-4.35, 1.1, -0.75], l: [-6.07, 0.8, -3.38], fov: 44 } }], t); // dari sisi jalan: dinding warung tidak menghalangi
  } else {
    cam.eval([{ t0: EV.s6_pinky - 0.05, t1: sc.end, from: { p: [-5.05, 1.0, -1.6], l: [-6.07, 0.88, -3.38], fov: 44 }, to: { p: [-5.12, 0.98, -1.75], l: [-6.07, 0.9, -3.38], fov: 42 } }], t);
  }
  out.views.push({ camera: cam.cam, background: W.sky.sepia });
  out.overlay = (ctx) => {
    flashbackFrame(ctx, t);
    nameCard(ctx, t, sc.start + 0.45, 'MANAPUT', 'TEMAN MASA KECIL', '#2fb5a8', { y: 1130, dur: 1.4, side: 1 });
    if (t > EV.s6_promise - 0.55 && t < EV.s6_pinky + 0.2) {
      const h = headScreen(W, 'manaput', cam.cam, 0.6);
      bubble(ctx, 'NANTI AKU YANG PERTAMA TRAKTIR KAMU MIE AYAM!', 540, Math.max(560, h.y - 260), h.x, h.y - 40, { scale: outBack(clamp((t - EV.s6_promise + 0.55) / 0.2)), size: 56, color: '#fff7e6', maxW: 720 });
    }
    if (pinky > 0) blockText(ctx, 'JANJI!', 540, 560, 150, '#ffe9a8', { scale: outBack(clamp((t - EV.s6_pinky) / 0.25)), rot: -0.06, outline: '#3a2410' });
  };
  return out;
}
