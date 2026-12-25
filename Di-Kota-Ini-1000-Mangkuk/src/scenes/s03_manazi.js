// SCENE 03 — MANAZI TIGA KEKUATAN
// pamer percaya diri → POOF jadi buaya (berhoodie merah) → tembus pandang →
// semburan api dari "udara kosong" → warga lewat kaget, rambut berasap.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine } from '../animations/poses.js';
import { clamp, outBack, outCubic, snoise } from '../animations/easing.js';
import { nameCard, popText, powerIcon, headScreen, project } from './helpers.js';
import { dustPuffs, fireStream, powerBurst } from '../effects/powers.js';

const POS = new THREE.Vector3(4.3, 0.15, -14.2);
const ROT = Math.PI + 0.55; // menghadap kamera & kiri layar
const v = new THREE.Vector3();

export default function s03(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.32 }, grade: { vignette: 0.3 }, exposure: 1.0 };
  W.scene.fog = new THREE.Fog('#cfe6f5', 70, 300);
  W.town.aimSun(POS.x, POS.z, 10);
  const cam = W.cam(0);
  const croc = t >= EV.s3_croc + 0.12;
  if (!croc) {
    const c = W.put('manazi', POS.toArray(), ROT + 0.5);
    const k = clamp((t - sc.start) / 0.4);
    // gaya pamer: jempol + alis naik, lalu "pistol jari" ke kamera
    W.act('manazi', combine(POSES.standProud, t < sc.start + 0.7 ? POSES.thumbUpR : POSES.pointFwdR, { hipL: [0, 0, 6], hipR: [0, 0, -6], head: [-6, -10 * k, 0] }), { ...{ smile: 0.6, smirk: 0.8, brL: 0.45, brR: -0.2, brAng: 0.2, squint: 0.3 }, eyeOpen: t > sc.start + 0.9 && t < sc.start + 1.15 ? 0.05 : 1 }, t);
  }
  const dC = t - EV.s3_croc;
  if (dC >= -0.05 && dC < 0.6) dustPuffs(W.dust, POS.clone().add(v.set(0, 0.2, 0)), t, { n: 26, radius: 1.0 + clamp(dC * 3) * 0.8, height: 1.6, color: '#ffffff', seed: 23, alpha: clamp(1 - dC / 0.45) * 0.9 });
  if (croc) {
    const cr = W.croc;
    cr.visible = true;
    cr.position.copy(POS);
    cr.rotation.set(0, ROT, 0);
    const pop = outBack(clamp(dC / 0.25));
    cr.scale.setScalar(0.85 + 0.15 * pop);
    const ud = cr.userData;
    const snapping = t < EV.s3_invis;
    ud.jawU.rotation.x = snapping ? -Math.abs(Math.sin(t * 10)) * 0.55 : t >= EV.s3_fire ? -0.75 : -0.1;
    ud.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 6 - i * 0.7) * 0.25; });
    ud.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 8 + i * 1.6) * 0.2; });
    // tembus pandang
    const inv = clamp((t - EV.s3_invis) / 0.35);
    if (inv > 0) {
      const shimmer = 0.16 + 0.06 * Math.sin(t * 25);
      W.ghostObj(cr, 1 - inv * (1 - shimmer));
      for (let i = 0; i < 26; i++) { const a = i * 2.39 + t * 2; const r = 0.6 + (i % 5) * 0.25; W.fx.push(cr.localToWorld(v.set(Math.cos(a) * 0.45, 0.3 + (i % 4) * 0.15, Math.sin(a) * r * 1.2)), 0.035 * inv, [t * 4, i, 0], '#bfe6ff'); }
    }
    // semburan api dari mulut (dunia)
    const dF = t - EV.s3_fire;
    if (dF >= 0) {
      cr.updateWorldMatrix(true, true);
      const mouth = cr.localToWorld(new THREE.Vector3(0, 0.55, 1.75));
      const dir = new THREE.Vector3(Math.sin(ROT), 0.05, Math.cos(ROT)).normalize();
      fireStream(W.fx, mouth, dir, dF, clamp(dF / 0.1), 5, 3.4);
      // korban lucu: warga lewat, kepala berasap
      const vic = W.put('cit2', [POS.x - 2.6, 0.15, POS.z - 2.4], 0.9);
      const hit = dF > 0.25;
      vic.root.position.y = 0.15 + (hit ? Math.max(0, Math.sin((dF - 0.25) * 8)) * 0.35 : 0);
      W.act('cit2', combine(POSES.stand, hit ? POSES.panic : {}), hit ? 'panic' : 'surprised', t);
      if (hit) dustPuffs(W.dust, vic.worldPos('head', new THREE.Vector3()).add(v.set(0, 0.7, 0)), t, { n: 10, radius: 0.25, height: 0.8, color: '#3a3a3a', seed: 29, alpha: 0.6 });
    }
  }
  // kamera
  cam.eval([
    { t0: sc.start, t1: EV.s3_croc, from: { p: [1.4, 1.45, -10.2], l: [4.2, 1.25, -14.1], fov: 46 }, to: { p: [1.55, 1.4, -10.6], l: [4.2, 1.3, -14.1], fov: 44 } },
    { t0: EV.s3_croc, t1: EV.s3_fire, from: { p: [0.4, 1.4, -10.0], l: [3.7, 0.7, -14.5], fov: 48 }, to: { p: [0.5, 1.35, -10.3], l: [3.7, 0.7, -14.5], fov: 47 }, shake: (tt) => (tt - EV.s3_croc < 0.3 ? 0.04 : 0) },
    { t0: EV.s3_fire, t1: sc.end, from: { p: [0.2, 1.3, -10.2], l: [2.6, 0.9, -15.4], fov: 50 }, to: { p: [0.1, 1.3, -10.4], l: [2.5, 0.9, -15.5], fov: 50 }, shake: 0.03 },
  ], t);
  out.views.push({ camera: cam.cam, background: W.sky.day });
  out.overlay = (ctx) => {
    nameCard(ctx, t, sc.start + 0.05, 'MANAZI', '3 KEKUATAN SEKALIGUS', '#e2443a', { y: 330, dur: 1.45, side: 1 });
    // 3 ikon kekuatan muncul satu per satu
    const icons = [['croc', EV.s3_croc], ['invis', EV.s3_invis], ['fire', EV.s3_fire]];
    icons.forEach(([k, t0], i) => { if (t >= t0) powerIcon(ctx, k, 300 + i * 240, 300, outBack(clamp((t - t0) / 0.2)), 1); });
    popText(ctx, t, EV.s3_croc + 0.05, 'BUAYA!', 540, 520, 120, '#6fd67c', { dur: 0.65 });
    popText(ctx, t, EV.s3_invis + 0.05, 'TEMBUS PANDANG!', 540, 520, 96, '#bfe6ff', { dur: 0.9 });
    popText(ctx, t, EV.s3_fire + 0.05, 'SEMBUR API!', 540, 520, 116, '#ff8a1a', { dur: 0.85 });
  };
  return out;
}
