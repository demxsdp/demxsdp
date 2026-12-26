// SCENE 02 — MANABUD SI BATU
// pose heroik (low angle) → berubah jadi batu dari kaki ke kepala →
// mata panik → tumbang ke depan → BRUK! debu. "Haha" di atas batu yang tumbang.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine } from '../animations/poses.js';
import { clamp, inQuad, outCubic, outBack, snoise } from '../animations/easing.js';
import { nameCard, blockText, popText, shakeAt, headScreen } from './helpers.js';
import { dustPuffs, powerBurst } from '../effects/powers.js';

const POS = [1.0, 0.0, -10];

export default function s02(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.28 }, grade: { vignette: 0.3 }, exposure: 1.0 };
  W.scene.fog = new THREE.Fog('#cfe6f5', 70, 300);
  W.town.aimSun(POS[0], POS[2], 10);
  const cam = W.cam(0);
  const c = W.put('manabud', POS, 0);
  const sk = clamp((t - EV.s2_stone) / (EV.s2_full - EV.s2_stone));
  const fall = clamp((t - EV.s2_tip) / (EV.s2_thud - EV.s2_tip));
  const hero = combine(POSES.standProud, POSES.handsHips, { hipL: [0, 0, 9], hipR: [0, 0, -9], spine: [-8, 0, 0], head: [-10, 0, 0] });
  // ekspresi: bangga → kaget (batu merambat) → mata panik bergerak
  let face = { ...{ smile: 0.85, brL: 0.35, brR: 0.35, eyeOpen: 0.6, squint: 0.5, mouthW: 1.1 } };
  if (sk > 0) face = { smile: 0.6 * (1 - sk), brL: 0.5 + sk * 0.4, brR: 0.5 + sk * 0.4, pupil: 1 - sk * 0.35, eyeOpen: 1, mouthOpen: sk < 0.8 ? 0.3 : 0, mouthW: 0.8, lookX: sk >= 1 ? snoise(t * 3, 4) : 0, lookY: sk >= 1 ? -0.4 : 0 };
  // sedikit tegang sebelum tumbang (bergoyang)
  const wob = t > EV.s2_full && t < EV.s2_tip ? Math.sin((t - EV.s2_full) * 30) * 0.03 : 0;
  c.root.rotation.x = inQuad(fall) * (Math.PI / 2 - 0.12) + wob;
  W.act('manabud', hero, face, t, { breathe: sk > 0 ? 0 : 1, blink: sk < 1 }); // act → groundFix: tumbang di atas aspal, tidak masuk
  if (sk > 0) {
    W.stone('manabud', sk);
    // serpihan batu di garis transformasi
    if (sk < 1) for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + t * 5, y = sk * 2.1;
      W.debris.push(new THREE.Vector3(POS[0] + Math.cos(a) * 0.45, y + Math.sin(t * 20 + i) * 0.05, POS[2] + Math.sin(a) * 0.3), 0.04 + (i % 3) * 0.015, [t * 9 + i, i, 0], '#9a9a96');
    }
  }
  const dThud = t - EV.s2_thud;
  if (dThud >= 0) {
    dustPuffs(W.dust, new THREE.Vector3(POS[0], 0.1, POS[2] + 1.2), t, { n: 22, radius: 1.8 + clamp(dThud * 2) * 1.2, height: 0.3 + clamp(dThud) * 0.4, color: '#d9c6a0', seed: 17, alpha: 0.55 * clamp(1.1 - dThud * 0.9), spreadX: 1.3 });
    for (let i = 0; i < 18; i++) { // kerikil terpental
      const a = i * 0.9, k = dThud;
      W.debris.push(new THREE.Vector3(POS[0] + Math.cos(a) * k * 1.6, Math.max(0.03, 0.03 + k * 2.2 - k * k * 6), POS[2] + 1.1 + Math.sin(a) * k * 1.2), 0.06, [k * 10, i, 0], '#7a7a76');
    }
  }
  // kamera
  if (t < EV.s2_tip - 0.06) {
    cam.eval([{ t0: sc.start, t1: EV.s2_tip, from: { p: [0.7, 0.55, -5.9], l: [1.0, 1.45, -10], fov: 52 }, to: { p: [0.75, 0.7, -6.6], l: [1.0, 1.35, -10], fov: 48 }, ease: 'outCubic', shake: (tt) => (tt > EV.s2_full && tt < EV.s2_tip ? 0.01 : 0) }], t);
  } else {
    cam.eval([{ t0: EV.s2_tip - 0.06, t1: sc.end, from: { p: [4.4, 1.25, -6.6], l: [1.2, 0.65, -9.1], fov: 46 }, to: { p: [4.2, 1.2, -6.8], l: [1.2, 0.55, -9.0], fov: 45 }, shake: (tt) => shakeAt(tt, EV.s2_thud, 0.45, 0.12) }], t);
  }
  out.views.push({ camera: cam.cam, background: W.sky.day });
  out.overlay = (ctx) => {
    nameCard(ctx, t, sc.start + 0.08, 'MANABUD', 'KEKUATAN: BATU', '#4cb35a', { y: 330, dur: 1.95 });
    if (t > EV.s2_full && t < EV.s2_tip) { const h = headScreen(W, 'manabud', cam.cam, 0.85); popText(ctx, t, EV.s2_full + 0.05, '...eh?', h.x + 160, h.y, 60, '#ffffff', { dur: 0.5, rise: 10 }); }
    popText(ctx, t, EV.s2_thud, 'BRUK!', 560, 760, 170, '#ffd23a', { dur: 0.75, rot: -0.12, rise: 30 });
  };
  return out;
}
