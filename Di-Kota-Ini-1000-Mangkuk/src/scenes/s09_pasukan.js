// SCENE 09 — SERIBU TUKANG MIE AYAM
// tanah bergetar → dari debu & cahaya, 1000 penjual mie ayam + gerobak muncul (low angle) →
// pemimpin bicara: "Manamas, dari dulu kami ingin mentraktirmu..." →
// semua mengangkat mangkuk → Manamas tersadar, mata berkaca-kaca.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine, walkCycle } from '../animations/poses.js';
import { clamp, outCubic, inOutSine, mulberry32, outBack } from '../animations/easing.js';
import { holdBowl, offerBowl, shakeAt, headScreen, popText } from './helpers.js';
import { incursionMood } from './s08_incursion.js';
import { ARMY } from '../environments/army.js';

const v = new THREE.Vector3();
const _c = new THREE.Color();
const _hb = new THREE.Box3();
export const MPOS = [0, 0.0, -59.5];   // Manamas berdiri di ujung jalan
export const ARMY_Z = -71;             // baris depan pasukan (setelah tiba)
const FRONT = [17, 18, 19, 20, 21, 22]; // kolom baris depan yang diganti rig penuh

/** pasukan + penjual depan (rig) + pemimpin. adv = jarak maju (0 = sudah tiba) */
export function placeArmy(W, t, adv, { walk = 1, raise = 0, leaderZ = -63.2, leaderX = 0, cheer = 0 } = {}) {
  W.army.visible = true;
  W.army.position.set(0, 0, ARMY_Z);
  W.army.userData.update(t, adv, { walk, hide: (u) => u.r === 0 && FRONT.includes(u.c) });
  W.town.heroCart.visible = false;
  FRONT.forEach((c, i) => {
    const x = (c - (ARMY.cols - 1) / 2) * ARMY.dx;
    const z = ARMY_Z + adv;
    const cart = W.carts[i];
    cart.visible = true;
    cart.position.set(x, Math.abs(Math.sin((t + i) * 6)) * 0.04 * walk, z);
    const key = 'sel' + i;
    W.put(key, [x, 0, z - 1.75], 0); // di belakang gagang gerobak, siku tidak menembus gagang
    const k = clamp(raise);
    const ch = cheer > 0 ? Math.abs(Math.sin(t * 9 + i)) : 0;
    W.act(key, combine(walk > 0.1 ? walkCycle(t * 1.6 + i * 0.3, walk, { arm: 0 }) : POSES.stand, { shL: [-55 - k * 115 - ch * 35, 0, 8 + ch * 30], shR: [-55 - k * 115 - ch * 35, 0, -8 - ch * 30], elL: [-20 + k * 20, 0, 0], elR: [-20 + k * 20, 0, 0], handL: 'grip', handR: 'grip' }), cheer > 0 ? 'excited' : k > 0 ? 'grin' : 'serious', t);
    if (k > 0.05) { // mangkuk diangkat tinggi
      const b = W.bowls[1 + (i % 6)];
      if (i < 6) { b.visible = true; const c = W.allChars[key]; const p = c.worldPos('haL', new THREE.Vector3()).lerp(c.worldPos('haR', new THREE.Vector3()), 0.5); b.position.copy(p).add(v.set(0, 0.1, 0.06)); _hb.setFromObject(c.j.head); b.position.y = Math.max(b.position.y, _hb.max.y + 0.02); } // di atas kepala, tidak menembus
    }
  });
  // pemimpin berjalan di depan gerobaknya
  const L = W.put('leader', [leaderX, 0, leaderZ + adv], leaderX ? 0.5 : 0);
  W.ladle.visible = true;
  return L;
}

/** dinding debu bercahaya + sinar dari retakan (di belakang pasukan) */
export function dustWall(W, t, amt, z0 = -80) {
  if (amt <= 0) return;
  const R = mulberry32(55);
  for (let i = 0; i < 260; i++) {
    const x = (R() - 0.5) * 110, z = z0 - R() * 30, s = (1.4 + R() * 2.6) * amt, ph = R() * 6;
    W.dust.push(v.set(x + Math.sin(t * 0.3 + ph) * 1.5, R() * 5 * amt + 0.5, z), s, [t * 0.1 + ph, ph, 0], _c.set(R() < 0.5 ? '#d9c6a0' : '#c8a8d8').multiplyScalar(0.8 + R() * 0.25));
  }
  for (let i = 0; i < 14; i++) { // god rays
    const x = (i - 7) * 7 + Math.sin(i * 3) * 2;
    W.fx.push(v.set(x, 18, z0 - 6), new THREE.Vector3(1.6, 42, 0.3), [0, 0, 0.18 * Math.sin(i)], _c.set('#e9c8ff').multiplyScalar(0.03 * amt * (0.6 + 0.4 * Math.sin(t * 2 + i))));
  }
}

export default function s09(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.55, threshold: 0.7, radius: 0.6 }, grade: { vignette: 0.45, sat: 1.12 }, exposure: 1.05 };
  const cam = W.cam(0);
  incursionMood(W, t, 1, 1.15, { otherY: 105, chaos: 0.7 });
  W.town.aimSun(0, -64, 16);
  const arrive = inOutSine(clamp((t - EV.s9_emerge + 0.4) / (EV.s9_leader - EV.s9_emerge + 0.2)));
  const adv = -26 * (1 - arrive);
  const walk = 1 - clamp((t - EV.s9_leader + 0.3) / 0.4);
  const raise = clamp((t - EV.s9_plea - 0.25) / 0.35);
  const L = placeArmy(W, t, adv, { walk, raise });
  dustWall(W, t, 1 - clamp((t - EV.s9_leader) / 2.5) * 0.6);
  // Manamas
  const M = W.put('manamas', MPOS, Math.PI);
  const tear = t > EV.s9_plea + 0.7;
  W.act('manamas', combine(POSES.stand, { head: [t < EV.s9_emerge ? 10 : -8, 0, 0] }), tear ? { brL: 0.6, brR: 0.6, brAng: -0.7, smile: 0.35, eyeOpen: 0.95, pupil: 1.35, mouthW: 0.8 } : { brL: 0.8, brR: 0.8, pupil: 0.75, mouthOpen: 0.35, mouthW: 0.7, smile: 0 }, t);
  // pemimpin: bicara heroik, sendok sayur diangkat, lalu sodorkan mangkuk
  const offer = clamp((t - EV.s9_plea) / 0.35);
  W.act('leader', combine(walk > 0.1 ? walkCycle(t * 1.6, walk, { arm: 0.5 }) : POSES.standProud, t > EV.s9_leader && t < EV.s9_plea ? { shR: [-150, 0, -20], elR: [-20, 0, 0], handR: 'grip' } : {}), offer > 0 ? { smile: 0.8, brL: 0.5, brR: 0.5, squint: 0.3, mouthW: 1.1 } : { brAng: 0.4, smile: 0.4, brL: 0.2, brR: 0.2 }, t);
  if (offer > 0) offerBowl(W, 'leader', 0, offer, { height: 0.45, reach: 0.6 });
  const overlays = [];
  if (t < EV.s9_emerge) {
    // ---------------------------------------------- A. tanah bergetar: kerikil melompat di kaki Manamas
    const R = mulberry32(3);
    for (let i = 0; i < 40; i++) {
      const x = MPOS[0] + (R() - 0.3) * 2.4, z = MPOS[2] - 1.6 + (R() - 0.5) * 1.6;
      const hop = Math.abs(Math.sin(t * (18 + R() * 8) + i)) * 0.06;
      W.debris.push(v.set(x, 0.04 + hop, z), 0.03 + R() * 0.04, [i, t * 3 * R(), 0], '#6a6a72');
    }
    cam.eval([{ t0: sc.start, t1: EV.s9_emerge, from: { p: [1.5, 0.3, -62.4], l: [0.0, 1.2, -59.5], fov: 52 }, to: { p: [1.4, 0.32, -62.2], l: [0.0, 1.25, -59.5], fov: 50 }, shake: 0.035 }], t);
  } else if (t < EV.s9_leader) {
    // ---------------------------------------------- B. pasukan muncul dari debu (low angle, di belakang Manamas)
    cam.eval([{ t0: EV.s9_emerge, t1: EV.s9_leader, from: { p: [1.3, 0.5, -55.0], l: [0, 6.0, -95], fov: 56 }, to: { p: [1.2, 0.45, -56.2], l: [0, 5.0, -95], fov: 54 }, shake: (tt) => 0.02 }], t);
  } else if (t < EV.s9_plea) {
    // ---------------------------------------------- C. pemimpin bicara (low angle, pasukan di belakang)
    cam.eval([{ t0: EV.s9_leader, t1: EV.s9_plea, from: { p: [0.8, 0.85, -59.6], l: [0, 1.75, -63.2], fov: 50 }, to: { p: [0.7, 0.8, -60.1], l: [0, 1.8, -63.2], fov: 48 } }], t);
  } else if (t < EV.s9_plea + 0.75) {
    // ---------------------------------------------- D. semua mengangkat mangkuk (wide dari samping)
    cam.eval([{ t0: EV.s9_plea, t1: EV.s9_plea + 0.75, from: { p: [0.6, 4.6, -54.6], l: [0, 1.3, -67.5], fov: 54 }, to: { p: [0.5, 4.8, -54.2], l: [0, 1.3, -67.5], fov: 54 } }], t);
  } else {
    // ---------------------------------------------- E. Manamas tersadar, mata berkaca-kaca
    cam.eval([{ t0: EV.s9_plea + 0.75, t1: sc.end, from: { p: [0.25, 1.75, -61.6], l: [0, 1.75, -59.5], fov: 42 }, to: { p: [0.2, 1.75, -61.4], l: [0, 1.75, -59.5], fov: 40 } }], t);
    const eyes = W.cast.manamas.face.eyes;
    eyes.forEach((e, i) => {
      const p = e.g.getWorldPosition(new THREE.Vector3());
      W.fx.push(p.clone().add(v.set(0, -0.02, 0.03)), 0.05, [0, 0, 0], _c.set('#bfe6ff').multiplyScalar(1.4 + Math.sin(t * 8 + i) * 0.3));
      const k = ((t * 1.2 + i * 0.4) % 1);
      if (t > EV.s9_plea + 1.0) W.fx.push(p.clone().add(v.set(i ? -0.06 : 0.06, -0.08 - k * 0.3, 0.04)), 0.035, [0, 0, 0], _c.set('#7fc8ff').multiplyScalar(1.2 * (1 - k)));
    });
  }
  out.views.push({ camera: cam.cam, background: W.sky.incursion });
  out.overlay = (ctx) => { for (const o of overlays) o(ctx); };
  return out;
}
