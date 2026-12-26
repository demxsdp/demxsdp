// SCENE 10 — SERIBU MANGKUK
// "Baiklah." → montase makan super cepat, penghitung 1→10→100→500→1000,
// menara mangkuk menjulang → tubuh Manamas memancarkan energi kosmik warna-warni:
// ternyata dia bisa menampung SEMUA kekuatan.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine, walkCycle } from '../animations/poses.js';
import { clamp, outBack, outCubic, inOutSine, mulberry32 } from '../animations/easing.js';
import { holdBowl, offerBowl, blockText, powerIcon, headScreen, popText, project, shakeAt } from './helpers.js';
import { incursionMood } from './s08_incursion.js';
import { placeArmy, MPOS } from './s09_pasukan.js';
import { aura, powerBurst, dustPuffs } from '../effects/powers.js';

const v = new THREE.Vector3();
const _c = new THREE.Color();
const KEYS = [[0, 1], [0.22, 10], [0.5, 100], [0.78, 500], [1.0, 1000]];
/** penghitung mangkuk eksponensial terhadap waktu */
export function bowlCount(t) {
  const k = clamp((t - EV.s10_eat) / (EV.s10_done - EV.s10_eat));
  if (t < EV.s10_eat) return 0;
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [a, na] = KEYS[i], [b, nb] = KEYS[i + 1];
    if (k <= b) return Math.round(na * Math.pow(nb / na, (k - a) / (b - a)));
  }
  return 1000;
}
export const ALL_POWERS = ['speed', 'fly', 'tk', 'laser', 'stone', 'croc', 'invis', 'fire', 'gravity', 'space', 'time', 'cosmic'];

/** aura kosmik pelangi Manamas (dipakai S10–S12) */
export function cosmicAura(W, t, power, center) {
  aura(W.fx, center, t, { rainbow: true, power: power * 0.8, n: 60, radius: 0.8, height: 2.3, seed: 33 });
  W.glow('manamas', new THREE.Color().setHSL((t * 0.4) % 1, 0.9, 0.55), 0.12 * power);
  W.glows[0].userData.set(center.clone().add(v.set(0, 1.0, 0)), 2.6 * power + 0.01, new THREE.Color().setHSL((t * 0.4 + 0.5) % 1, 0.9, 0.6), 0.22 * power);
}

export default function s10(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.6, threshold: 0.68, radius: 0.6 }, grade: { vignette: 0.42, sat: 1.15 }, exposure: 1.05 };
  const cam = W.cam(0);
  incursionMood(W, t, 1, 1.15, { otherY: 105, chaos: 0.7 });
  W.town.aimSun(0, -62, 14);
  const n = bowlCount(t);
  const eating = t >= EV.s10_eat && t < EV.s10_done;
  const powered = t >= EV.s10_done;
  const pw = clamp((t - EV.s10_done) / 0.5);
  placeArmy(W, t, 0, { walk: 0, raise: 0, cheer: powered ? 1 : 0, leaderZ: eating || powered ? -64.5 : -61.9, leaderX: eating || powered ? -2.6 : 0 });
  W.act('leader', POSES.standProud, powered ? 'surprised' : 'happy', t);
  const M = W.put('manamas', MPOS, Math.PI);
  W.bowlStack.position.set(MPOS[0], 0, MPOS[2] + (powered ? 2.2 : 0));
  W.bowlStack.rotation.y = Math.PI;
  W.bowlStack.userData.setCount(n, t, powered ? 1 : 0.3);
  const overlays = [];
  if (t < EV.s10_eat) {
    // ---------------------------------------------- A. "Baiklah." menerima mangkuk dari pemimpin
    const nod = Math.sin(clamp((t - EV.s10_accept) / 0.4) * Math.PI) * 14;
    W.act('manamas', combine(POSES.stand, { head: [nod, 0, 0] }), { smile: 0.8, brL: 0.3, brR: 0.3, brAng: 0.25, squint: 0.35, mouthW: 1.05 }, t);
    holdBowl(W, 'manamas', 0, { fwd: 0.4 });
    cam.eval([{ t0: sc.start, t1: EV.s10_eat, from: { p: [0.45, 1.6, -61.3], l: [0, 1.45, -59.5], fov: 46 }, to: { p: [0.4, 1.6, -61.15], l: [0, 1.48, -59.5], fov: 44 } }], t);
  } else if (!powered) {
    // ---------------------------------------------- B. montase makan super cepat
    const ph = t * 26;
    W.act('manamas', combine(POSES.stand, { head: [10 + Math.sin(ph) * 8, Math.sin(ph * 0.5) * 8, 0], spine: [5, 0, 0], hy: -0.05 }), { smile: 0.3, squint: 0.85, eyeOpen: 0.3, mouthOpen: 0.35 + Math.abs(Math.sin(ph)) * 0.4, mouthW: 1.35, brL: 0.6, brR: 0.6 }, t);
    W.cast.manamas.chest.scale.set(1.04, 1, 1.08);
    holdBowl(W, 'manamas', 0, { fwd: 0.3, lift: 0.55 + Math.sin(ph) * 0.12 });
    // mangkuk kosong beterbangan ke menara
    const tw = W.bowlStack.userData.towers;
    for (let i = 1; i < 5; i++) {
      const k = ((t * 5 + i / 4) % 1);
      const target = tw[(i * 3 + Math.floor(t * 5)) % 10];
      const from = new THREE.Vector3(MPOS[0], 2.4, MPOS[2] - 0.55); // dilempar dari atas kepala
      const to = new THREE.Vector3(MPOS[0] - target[0], Math.min(n, 100) * 0.104 * (Math.min(n, 1000) / 1000) + 1.0, MPOS[2] - target[1]);
      const b = W.bowls[i];
      b.visible = true;
      b.position.copy(from).lerp(to, k);
      b.position.y += Math.sin(k * Math.PI) * 2.5;
      b.rotation.set(k * 12, k * 6, 0);
    }
    // barisan penjual di samping menyodorkan mangkuk bergantian (super cepat)
    for (let i = 0; i < 3; i++) {
      const key = 'sel' + i;
      W.put(key, [MPOS[0] + 1.25 + i * 0.85, 0, MPOS[2] - 0.5 - i * 0.55], -Math.PI / 2 - 0.6);
      W.act(key, POSES.stand, 'grin', t);
      const k = Math.abs(Math.sin(t * 14 + i * 1.3));
      offerBowl(W, key, 8 - 1 - i, k, { height: 0.42, reach: 0.55 });
    }
    dustPuffs(W.dust, new THREE.Vector3(MPOS[0], 1.6, MPOS[2] - 0.3), t, { n: 8, radius: 0.3, height: 0.8, color: '#ffffff', seed: 7, alpha: 0.25 });
    const k = clamp((t - EV.s10_eat) / (EV.s10_done - EV.s10_eat));
    const e = inOutSine(k);
    cam.set([0.9 - e * 0.5, 1.6 + e * 6.5, MPOS[2] - 2.6 - e * 9], [0, 1.4 + e * 4.5, MPOS[2]], 50 + e * 8);
    out.grade.flash = Math.max(0, 0.25 - ((t * 5) % 1)) * 0.6;
  } else {
    // ---------------------------------------------- C. menampung SEMUA kekuatan
    W.act('manamas', combine(POSES.stand, { shL: [-10, 0, 60 + 40 * pw], shR: [-10, 0, -60 - 40 * pw], elL: [-10, 0, 0], elR: [-10, 0, 0], handL: 'open', handR: 'open', spine: [-10 * pw, 0, 0], head: [-14 * pw, 0, 0], hy: 0.25 * pw + Math.sin(t * 3) * 0.04 * pw }),
      { smile: 0.7, brL: 0.6, brR: 0.6, eyeOpen: 1, pupil: 1.25, mouthOpen: 0.35 * pw, mouthW: 1.1 }, t);
    cosmicAura(W, t, pw, M.root.position);
    powerBurst(W.fx, M.root.position.clone().add(v.set(0, 0.2, 0)), t - EV.s10_done, '#ffffff', 71, 1.3);
    cam.eval([{ t0: EV.s10_done, t1: sc.end, from: { p: [1.3, 0.75, -65.2], l: [0, 1.35, -59.5], fov: 54 }, to: { p: [1.1, 0.8, -64.6], l: [0, 1.4, -59.5], fov: 52 }, shake: (tt) => shakeAt(tt, EV.s10_done, 0.5, 0.08) }], t);
    overlays.push((ctx) => {
      const c = project(M.root.position.clone().add(v.set(0, 1.2, 0)), cam.cam);
      ALL_POWERS.forEach((k, i) => {
        const ti = EV.s10_power + i * 0.06;
        if (t < ti) return;
        const a = (i / ALL_POWERS.length) * Math.PI * 2 + t * 1.2;
        const r = 330 + 30 * Math.sin(t * 2 + i);
        powerIcon(ctx, k, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.85, 0.75 * outBack(clamp((t - ti) / 0.2)), 1);
      });
      blockText(ctx, 'KAPASITAS: ∞', 540, 360, 104, '#ffffff', { scale: outBack(clamp((t - EV.s10_done - 0.2) / 0.25)), rot: -0.04 });
    });
  }
  out.views.push({ camera: cam.cam, background: W.sky.incursion });
  out.overlay = (ctx) => {
    if (n > 0) {
      const big = KEYS.some(([, x]) => x === n);
      const s = big ? 1.12 : 1;
      const Y = powered ? 120 : 1020, H = powered ? 0.7 : 1;
      ctx.save(); ctx.fillStyle = 'rgba(20,18,31,0.85)'; ctx.beginPath(); ctx.roundRect(540 - 380 * H, Y, 760 * H, 200 * H, 34); ctx.fill(); ctx.restore();
      blockText(ctx, 'MANGKUK KE-', 540, Y + 48 * H, 48 * H, '#ffffff', { font: 'Silkscreen', shadow: 0 });
      blockText(ctx, String(n), 540, Y + 140 * H, 120 * H, n >= 1000 ? '#ffd23a' : '#ffffff', { scale: s, shadow: 6 });
    }
    for (const o of overlays) o(ctx);
  };
  return out;
}
