// SCENE 08 — INCURSION! (dua semesta bertabrakan)
// langit menggelap → retakan dimensi raksasa → kota terbalik turun dari langit,
// gravitasi kacau (motor/gerobak melayang) → pahlawan bertahan:
// Manabud (batu) jadi perisai warga, Manazi (buaya) menyelamatkan warga →
// Manamas cuma bisa menonton.
import * as THREE from 'three';
import { EV, SCENES } from '../timeline/timeline.js';
import { POSES, combine, walkCycle } from '../animations/poses.js';
import { clamp, outCubic, inOutSine, outBack, mulberry32, snoise } from '../animations/easing.js';
import { blockText, popText, shakeAt, headScreen } from './helpers.js';
import { dustPuffs, fireStream, powerBurst } from '../effects/powers.js';
import { benchSit } from './s05_manamas.js';
import { SIT_Y } from '../environments/props.js';

const v = new THREE.Vector3();
const _c = new THREE.Color();

/** suasana Incursion (dipakai juga S09–S11). dark 0..1, open = bukaan retakan */
export function incursionMood(W, t, dark, open, { otherY = 105, chaos = 1, floaters = true } = {}) {
  W.scene.fog = new THREE.Fog(new THREE.Color('#cfe6f5').lerp(_c.set('#3a1a5a'), dark), 60, 340);
  W.town.sun.intensity = 3.0 * (1 - dark * 0.75);
  W.town.sun.color.set('#fff0d6').lerp(_c.set('#c890ff'), dark);
  W.town.hemi.intensity = 1.15 - dark * 0.2;
  W.town.hemi.color.set('#d6ecff').lerp(_c.set('#9a6ad8'), dark);
  W.town.hemi.groundColor.set('#6a8a4a').lerp(_c.set('#3a2050'), dark);
  W.rift.userData.set(open, t);
  W.riftLight.intensity = open * 1.6e3;
  W.stars.visible = dark > 0.5;
  if (dark > 0.3) {
    W.other.visible = true;
    W.other.position.set(0, otherY + Math.sin(t * 0.7) * 1.5, -160);
    W.other.rotation.set(0.04 * Math.sin(t * 0.5), 0, 0.03 * Math.sin(t * 0.4));
  }
  if (floaters && chaos > 0) {
    // benda melayang: gravitasi tidak stabil
    const spots = [[-2.2, -12], [2.4, -18], [-1.5, -26], [3.0, -8], [-3.4, -30]];
    W.floaters.forEach((f, i) => {
      f.visible = true;
      const [x, z] = spots[i];
      // terangkat setinggi diagonal benda dulu, baru berputar → sudut benda tidak pernah masuk ke aspal
      if (f.userData.diag === undefined) { const bb = new THREE.Box3().setFromObject(f, true); f.userData.diag = bb.getSize(new THREE.Vector3()).length() + 0.1; }
      const up = clamp(chaos * 4), spin = clamp(chaos * 4 - 1);
      f.position.set(x + Math.sin(t * 0.8 + i) * 0.5 * spin, W.groundAt(x, z) + f.userData.diag * up + (1.5 + i * 1.1 + Math.sin(t * 1.3 + i) * 0.6) * chaos, z);
      f.rotation.set((t * 0.4 + i) * spin, t * 0.3 * (i % 2 ? 1 : -1) * spin, (t * 0.2 + i) * spin);
    });
    // bongkahan aspal/puing naik berputar menuju retakan
    const R = mulberry32(77);
    for (let i = 0; i < 160; i++) {
      const x = (R() - 0.5) * 30, z = -4 - R() * 60, sp = 0.6 + R() * 1.4, o = R() * 30, s = 0.1 + R() * 0.5;
      const y = ((t * sp * 2 + o) % 30) * chaos;
      W.debris.push(v.set(x + Math.sin(t * 0.5 + i) * y * 0.08, y, z - y * 0.4), s, [t * sp + i, t * 0.7 + i, 0], R() < 0.5 ? '#4b4e57' : R() < 0.5 ? '#7a6a5a' : '#9a8a7a');
    }
    // energi kosmik menyebar
    for (let i = 0; i < 140; i++) {
      const a = R() * Math.PI * 2, rr = 10 + R() * 70, sp = 0.2 + R() * 0.5;
      const k = (t * sp + R()) % 1;
      W.fx.push(v.set(Math.cos(a) * rr * (0.4 + k), 58 - k * 50 + R() * 10, -150 + Math.sin(a) * rr * 0.5 + k * 120), 0.3 + R() * 0.6, [t + i, i, 0], _c.setHSL(0.72 + R() * 0.2, 0.9, 0.6).multiplyScalar(1.6 * Math.sin(Math.PI * k)));
    }
  }
}

export default function s08(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.55, threshold: 0.7, radius: 0.6 }, grade: { vignette: 0.45, sat: 1.1 }, exposure: 1.0 };
  const cam = W.cam(0);
  const dark = clamp((t - sc.start) / 0.9);
  const open = outCubic(clamp((t - EV.s8_crack) / 0.7)) * (1 + 0.15 * clamp((t - EV.s8_collide) / 1.0));
  const sinceCol = t - EV.s8_collide;
  const otherY = 150 - 45 * inOutSine(clamp((t - EV.s8_crack) / 3.5));
  incursionMood(W, t, dark, open, { otherY, chaos: clamp((t - EV.s8_crack - 0.4) / 1.2), floaters: t > EV.s8_crack });
  let bg = dark > 0.5 ? W.sky.incursion : W.sky.day;
  const overlays = [];
  if (t < EV.s8_crack - 0.12) {
    // ---------------------------------------------- A. bangku: langit menggelap, Manamas menoleh ke atas
    const up = clamp((t - sc.start - 0.3) / 0.4);
    benchSit(W, 'manamas', t, { brL: 0.7 * up, brR: 0.7 * up, lookY: up, pupil: 1 - up * 0.3, smile: 0.1 - up * 0.4, mouthOpen: up * 0.3 }, { extra: { head: [-30 * up, 0, 0] } });
    W.waitSign.visible = true;
    cam.eval([{ t0: sc.start, t1: EV.s8_crack, from: { p: [-2.95, 1.42, -3.45], l: [-6.4, 1.05, -3.45], fov: 45 }, to: { p: [-3.3, 1.3, -3.4], l: [-6.4, 1.2, -3.45], fov: 44 }, shake: 0.008 }], t);
  } else if (t < EV.s8_heroes) {
    // ---------------------------------------------- B. retakan + kota terbalik turun (wide)
    const wide = t > EV.s8_collide - 0.25;
    if (!wide) cam.eval([{ t0: EV.s8_crack - 0.12, t1: EV.s8_collide, from: { p: [1.2, 1.4, 14], l: [0, 30, -120], fov: 62 }, to: { p: [1.0, 1.3, 12.5], l: [0, 33, -120], fov: 60 }, shake: (tt) => shakeAt(tt, EV.s8_crack, 0.8, 0.12) + 0.01 }], t);
    else cam.eval([{ t0: EV.s8_collide - 0.25, t1: EV.s8_heroes, from: { p: [7, 16, 10], l: [0, 24, -110], fov: 62 }, to: { p: [6, 13, 4], l: [0, 26, -110], fov: 62 }, shake: (tt) => shakeAt(tt, EV.s8_collide, 1.2, 0.2) + 0.02 }], t);
    out.grade.flash = Math.max(0, 1 - (t - EV.s8_crack) / 0.25) * (t >= EV.s8_crack ? 0.8 : 0);
    overlays.push((ctx) => {
      const d = t - EV.s8_crack;
      if (d > 0 && d < 2.2) {
        const g = d < 0.5 ? 1 : 0.2;
        for (let i = 0; i < 3; i++) blockText(ctx, 'INCURSION!', 540 + (i - 1) * 8 * g * Math.sin(t * 50 + i), 420 + (i - 1) * 4 * g, 140, ['#ff3b8a', '#7ff6ff', '#ffffff'][i], { alpha: i === 2 ? 1 : 0.6, scale: outBack(clamp(d / 0.2)), shadow: i === 2 ? 10 : 0, rot: -0.04 });
      }
    });
  } else if (t < EV.s8_heroes + 0.68) {
    // ---------------------------------------------- C. Manabud batu melindungi warga
    const P = [0.8, 0, -16];
    const c = W.put('manabud', P, 0);
    W.act('manabud', combine(POSES.stand, { shL: [-10, 0, 85], shR: [-10, 0, -85], elL: [0, 0, 0], elR: [0, 0, 0], hipL: [0, 0, 10], hipR: [0, 0, -10], handL: 'open', handR: 'open' }), { brAng: 0.6, brL: 0.1, brR: 0.1, smile: -0.2, eyeOpen: 1, lookY: 0.6 }, t, { blink: false });
    W.stone('manabud', 1);
    [['cit0', [-0.05, 0, -17.0], 0.1], ['cit4', [1.65, 0, -17.0], -0.1], ['cit2', [0.8, 0, -17.8], 0]].forEach(([k, p, r]) => {
      W.put(k, p, r);
      W.act(k, combine(POSES.panic, { spine: [25, 0, 0], head: [-10, 0, 0], hy: -0.25, knL: [40, 0, 0], knR: [40, 0, 0], hipL: [-30, 0, 0], hipR: [-30, 0, 0] }), 'panic', t);
    });
    // bongkahan jatuh memantul dari kepala batu Manabud
    const d = t - EV.s8_heroes;
    const hitT = 0.3;
    const hd = c.worldPos('head', new THREE.Vector3()).add(v.set(0, 0.62, 0));
    const pos = d < hitT ? hd.clone().add(new THREE.Vector3(0, (hitT - d) * 14, 0)) : hd.clone().add(new THREE.Vector3((d - hitT) * 3, 0.2 + (d - hitT) * 4 - (d - hitT) * (d - hitT) * 14, (d - hitT) * 2));
    W.debris.push(pos, 0.7, [d * 6, d * 4, 0], '#6a5a4a');
    if (d > hitT) dustPuffs(W.dust, hd, t, { n: 6, radius: 0.35, height: 0.3, color: '#bfb5a6', seed: 81, alpha: clamp(1 - (d - hitT) * 3) * 0.35 });
    cam.eval([{ t0: EV.s8_heroes, t1: EV.s8_heroes + 0.7, from: { p: [1.6, 0.8, -11.2], l: [0.8, 1.5, -16.2], fov: 52 }, to: { p: [1.5, 0.85, -11.5], l: [0.8, 1.55, -16.2], fov: 52 }, shake: (tt) => shakeAt(tt, EV.s8_heroes + hitT, 0.35, 0.08) }], t);
    overlays.push((ctx) => { popText(ctx, t, EV.s8_heroes + hitT, 'TONG!', 640, 560, 130, '#d9d9d9', { dur: 0.45, rot: 0.1 }); });
  } else if (t < EV.s8_watch) {
    // ---------------------------------------------- D. Manazi buaya menggendong warga + sembur api ke puing
    const d = t - EV.s8_heroes - 0.68;
    const cr = W.croc;
    cr.visible = true;
    const z = -20 + d * 7;
    cr.position.set(-1.2, 0.05, z); // kaki yang berayun tidak masuk ke aspal
    cr.rotation.set(0, 0.25, 0);
    const ud = cr.userData;
    ud.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 18 + i * 1.6) * 0.38; });
    ud.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 12 - i * 0.7) * 0.3; });
    ud.jawU.rotation.x = -0.7;
    cr.updateWorldMatrix(true, true);
    // duduk menyamping di punggung buaya, kaki menjuntai di sisi kanan (tidak menembus badan buaya)
    [['cit1', [0.24, 0.66 + 0.105 - SIT_Y, 0.05]], ['cit5', [0.24, 0.66 + 0.105 - SIT_Y, -0.72]]].forEach(([k, lp]) => {
      const p = cr.localToWorld(new THREE.Vector3(...lp));
      W.put(k, p.toArray(), 0.25 + Math.PI / 2);
      W.act(k, combine(POSES.sit, { seatY: SIT_Y, spine: [6, 0, 0], shL: [-10, 0, 120], shR: [-10, 0, -120], elL: [-20, 0, 0], elR: [-20, 0, 0], handL: 'open', handR: 'open' }), k === 'cit1' ? 'excited' : 'panic', t);
    });
    const mouth = cr.localToWorld(new THREE.Vector3(0, 0.6, 1.75));
    fireStream(W.fx, mouth, new THREE.Vector3(0.15, 0.85, 0.5).normalize(), d + 0.3, 0.55, 7, 4.0);
    cam.eval([{ t0: EV.s8_heroes + 0.68, t1: EV.s8_watch, from: { p: [4.4, 1.6, -13.4], l: [-1.0, 1.2, -17.2], fov: 52 }, to: { p: [4.2, 1.6, -12.6], l: [-1.0, 1.3, -15.4], fov: 52 }, shake: 0.03 }], t);
  } else {
    // ---------------------------------------------- E. Manamas cuma bisa menonton
    W.put('manamas', [-4.2, 0.15, -6.0], Math.PI / 2 + 0.5);
    const tr = Math.sin(t * 30) * 2;
    W.act('manamas', combine(POSES.stand, { head: [-28, 0, tr], shR: [-40, 0, -8], elR: [-70, 30, 0], handR: 'grip' }), { brL: 0.7, brR: 0.7, brAng: -0.8, lookY: 0.9, pupil: 0.75, smile: -0.5, mouthOpen: 0.15, mouthW: 0.7 }, t);
    W.tea.visible = true;
    W.tea.rotation.z = Math.sin(t * 40) * 0.05;
    const d = t - EV.s8_watch;
    cam.eval([{ t0: EV.s8_watch, t1: sc.end, from: { p: [-2.5, 1.2, -6.9], l: [-4.2, 1.85, -6.0], fov: 48 }, to: { p: [-2.6, 1.22, -6.95], l: [-4.2, 1.9, -6.0], fov: 46 }, shake: 0.012 }], t);
    overlays.push((ctx) => popText(ctx, t, EV.s8_watch + 0.15, '(cuma bisa nonton)', 540, 520, 66, '#e9d9ff', { dur: 1.2, rise: 6 }));
    // kilatan ungu di wajah
    out.grade.tint = [1 + 0.08 * Math.max(0, Math.sin(t * 9)), 0.97, 1.1];
  }
  out.views.push({ camera: cam.cam, background: bg });
  out.overlay = (ctx) => { for (const o of overlays) o(ctx); };
  return out;
}
