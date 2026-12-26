// SCENE 11 — MENYELAMATKAN DUA SEMESTA
// meluncur ke langit → di pusat tabrakan, merentangkan tangan:
// gravitasi, ruang, waktu, telekinesis, energi kosmik → kota terbalik terdorong pergi,
// retakan menutup (kilatan putih) → langit cerah, kota kembali normal.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine } from '../animations/poses.js';
import { clamp, outCubic, inOutSine, inQuad, outBack, mulberry32 } from '../animations/easing.js';
import { blockText, powerIcon, project, shakeAt } from './helpers.js';
import { incursionMood } from './s08_incursion.js';
import { placeArmy, MPOS } from './s09_pasukan.js';
import { cosmicAura } from './s10_mangkuk.js';
import { tkRings, dustPuffs } from '../effects/powers.js';

const v = new THREE.Vector3();
const _c = new THREE.Color();
const CENTER = new THREE.Vector3(0, 58, -146);
const WORDS = [['gravity', 'GRAVITASI'], ['space', 'RUANG'], ['time', 'WAKTU'], ['tk', 'TELEKINESIS'], ['cosmic', 'ENERGI KOSMIK']];

export default function s11(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.65, threshold: 0.65, radius: 0.65 }, grade: { vignette: 0.4, sat: 1.15 }, exposure: 1.05 };
  const cam = W.cam(0);
  const tLaunch = sc.start, tArrive = EV.s11_push - 0.25;
  const push = clamp((t - EV.s11_push) / (EV.s11_seal - EV.s11_push));
  const sealed = t >= EV.s11_seal;
  const clearK = clamp((t - EV.s11_seal - 0.1) / 0.6);
  const open = sealed ? 0 : 1.15 * (1 - inOutSine(push) * 0.85);
  const otherY = 105 + inOutSine(push) * 70 + (sealed ? 200 : 0);
  if (!sealed) incursionMood(W, t, 1, open, { otherY, chaos: 0.7 * (1 - push) });
  else { W.scene.fog = new THREE.Fog('#cfe6f5', 80, 330); }
  const overlays = [];
  let bg = sealed ? W.sky.day : W.sky.incursion;
  if (t < tArrive) {
    // ---------------------------------------------- A. meluncur dari alun-alun
    placeArmy(W, t, 0, { walk: 0, cheer: 1, leaderZ: -63.8 });
    W.act('leader', POSES.standProud, 'surprised', t);
    W.town.aimSun(0, -62, 14);
    const k = clamp((t - tLaunch - 0.12) / (tArrive - tLaunch - 0.12));
    const y = inQuad(k) * 40;
    const zk = k * k * k * 20; // naik dulu, baru melaju → tidak menabrak kepala pemimpin
    const M = W.put('manamas', [MPOS[0], y, MPOS[2] - zk], Math.PI);
    W.act('manamas', combine(POSES.stand, k > 0 ? { shR: [-172, 0, -16], elR: [0, 0, 0], handR: 'fist', shL: [-20, 0, 25], elL: [-30, 0, 0], hipR: [10, 0, 0], knR: [30, 0, 0] } : { hy: -0.25, knL: [50, 0, 0], knR: [50, 0, 0], hipL: [-50, 0, 0], hipR: [-50, 0, 0], spine: [20, 0, 0] }), { brAng: 0.6, smile: 0.5, brL: 0.2, brR: 0.2, squint: 0.2 }, t);
    cosmicAura(W, t, 1, M.root.position);
    // jejak pelangi
    for (let i = 0; i < 60; i++) { const kk = i / 60; W.fx.push(v.set(MPOS[0] + Math.sin(i) * 0.2, y * (1 - kk) + 0.6, MPOS[2] - zk * (1 - kk)), 0.25 * (1 - kk) + 0.02, [i, t, 0], _c.setHSL((kk + t) % 1, 0.9, 0.6).multiplyScalar(1.8)); }
    if (t - tLaunch < 0.6) dustPuffs(W.dust, new THREE.Vector3(MPOS[0], 0.1, MPOS[2]), t, { n: 40, radius: 1 + (t - tLaunch) * 10, height: 0.4, color: '#d9c6a0', seed: 91, alpha: clamp(1 - (t - tLaunch) / 0.6) });
    cam.eval([{ t0: tLaunch, t1: tArrive, from: { p: [2.2, 0.6, -55.5], l: [0, 2.0, -60], fov: 56 }, to: { p: [2.2, 0.6, -55.5], l: [0, 14, -66], fov: 60 }, ease: 'inQuad', shake: (tt) => shakeAt(tt, tLaunch + 0.12, 0.5, 0.15) }], t);
  } else if (!sealed || t < EV.s11_seal + 0.12) {
    // ---------------------------------------------- B. di pusat tabrakan: mendorong dua semesta
    const M = W.put('manamas', CENTER.toArray(), 0);
    M.root.position.y -= 1.0;
    const strain = Math.sin(t * 30) * 3;
    W.act('manamas', combine(POSES.stand, { shL: [-5, 0, 88 + strain], shR: [-5, 0, -88 - strain], elL: [0, 0, 0], elR: [0, 0, 0], haL: [0, 0, -80], haR: [0, 0, 80], handL: 'open', handR: 'open', hipL: [0, 0, 12], hipR: [0, 0, -12], head: [-6, 0, 0] }),
      { brAng: 0.9, brL: -0.1, brR: -0.1, smile: -0.3, mouthOpen: 0.5, mouthW: 1.3, squint: 0.4 }, t);
    cosmicAura(W, t, 0.55, M.root.position);
    W.riftLight.intensity = 250;
    out.exposure = 0.8;
    out.bloom = { strength: 0.45, threshold: 0.82, radius: 0.5 };
    tkRings(W.fx, M.root.position.clone().add(v.set(0, 1.0, 0)), t, '#ffd23a', 2.4 + push * 3);
    // gelombang energi ke atas (dorong kota terbalik) & ke bawah (lindungi kota)
    const hp = M.root.position.clone().add(v.set(0, 1.2, 0));
    W.beams[2].userData.set(hp.clone().add(new THREE.Vector3(0, 1.2, 0)), hp.clone().add(new THREE.Vector3(0, 40, -10)), 0.5 + Math.sin(t * 20) * 0.06);
    W.beams[3].userData.set(hp.clone().add(new THREE.Vector3(0, -1.6, 0)), hp.clone().add(new THREE.Vector3(0, -60, 30)), 0.35 + Math.sin(t * 22) * 0.05);
    const wide = t > EV.s11_push + 0.55;
    if (!wide) cam.eval([{ t0: tArrive, t1: EV.s11_push + 0.55, from: { p: [0.6, 57.6, -141.2], l: [0, 58.0, -146], fov: 52 }, to: { p: [0.5, 57.7, -141.8], l: [0, 58.1, -146], fov: 50 }, shake: 0.02 }], t);
    else cam.eval([{ t0: EV.s11_push + 0.55, t1: EV.s11_seal + 0.12, from: { p: [10, 48, -100], l: [0, 64, -146], fov: 64 }, to: { p: [9, 47, -104], l: [0, 66, -146], fov: 64 }, shake: (tt) => 0.05 + shakeAt(tt, EV.s11_seal, 0.3, 0.4) }], t);
    out.grade.flash = sealed ? 1 - (t - EV.s11_seal) / 0.12 : 0;
    overlays.push((ctx) => {
      WORDS.forEach(([k, w], i) => {
        const ti = EV.s11_push - 0.15 + i * 0.3;
        if (t < ti) return;
        const a = outBack(clamp((t - ti) / 0.18));
        const y = 250 + i * 128;
        powerIcon(ctx, k, 170, y, 0.8 * a, 1);
        blockText(ctx, w + '!', 250, y, 70, ['#c9a6ff', '#7ff6ff', '#ffd23a', '#d9a6ff', '#ff8ac8'][i], { align: 'left', scale: a });
      });
    });
  } else {
    // ---------------------------------------------- C. langit cerah: kota selamat
    W.town.aimSun(0, -20, 30);
    const d = t - EV.s11_seal - 0.12;
    out.grade.flash = Math.max(0, 0.6 - d * 1.5);
    const sy = 50 - d * 18;
    const M = W.put('manamas', [0, Math.max(8, sy), -100 + d * 8], Math.PI);
    W.act('manamas', combine(POSES.stand, { shL: [-10, 0, 30], shR: [-10, 0, -30] }), 'happy', t);
    cosmicAura(W, t, 0.6, M.root.position);
    W.glows[1].userData.set(M.root.position.clone().add(v.set(0, 1, 0)), 5, '#ffffff', 0.45);
    // burung-burung kembali
    for (let i = 0; i < 12; i++) { const a = t * 0.8 + i; W.debris.push(v.set(-20 + i * 3 + Math.sin(a) * 2, 20 + Math.sin(i * 2) * 4 + Math.sin(t * 6 + i) * 0.3, -40 - i * 2), new THREE.Vector3(0.6, 0.08, 0.25), [0, 0, Math.sin(t * 12 + i) * 0.5], '#2a2a30'); }
    cam.eval([{ t0: EV.s11_seal + 0.12, t1: sc.end, from: { p: [8, 24, 34], l: [0, 10, -60], fov: 54 }, to: { p: [7, 20, 28], l: [0, 9, -60], fov: 54 } }], t);
    bg = W.sky.day;
  }
  out.views.push({ camera: cam.cam, background: bg });
  out.overlay = (ctx) => { for (const o of overlays) o(ctx); };
  return out;
}
