// SCENE 01 — KOTA KEKUATAN MIE AYAM
// aerial kota + judul → traktiran di gerobak → warga dapat kekuatan →
// montase cepat: kecepatan, terbang, telekinesis, laser mata.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine, walkCycle, mix } from '../animations/poses.js';
import { clamp, outBack, outCubic, inOutSine, snoise, invLerp } from '../animations/easing.js';
import { holdBowl, offerBowl, blockText, popText, headScreen, gesture, gw, shakeAt } from './helpers.js';
import { powerBurst, speedLines, tkRings, aura, dustPuffs } from '../effects/powers.js';

const v = new THREE.Vector3(), v2 = new THREE.Vector3();

/** judul film di atas */
export function titleCard(ctx, t, t0, t1) {
  const a = clamp((t - t0) / 0.25) * clamp((t1 - t) / 0.35);
  if (a <= 0) return;
  const k = outBack(clamp((t - t0) / 0.4));
  blockText(ctx, 'DI KOTA INI', 540, 300, 118, '#ffffff', { alpha: a, scale: k, rot: -0.03, shadow: 10 });
  blockText(ctx, '1000 MANGKUK', 540, 430, 104, '#ffd23a', { alpha: a, scale: k, rot: -0.03, shadow: 10 });
  blockText(ctx, 'KEKUATAN', 540, 540, 96, '#ff6b4a', { alpha: a, scale: k, rot: -0.03, shadow: 10 });
}

export default function s01(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.3, threshold: 0.8 }, grade: { vignette: 0.25 }, exposure: 1.0 };
  const cam = W.cam(0);
  const T = W.town.group;
  W.scene.fog = new THREE.Fog('#cfe6f5', 80, 330);
  const overlays = [];

  if (t < EV.s1_toCart) {
    // ------------------------------------------- A. aerial kota
    cam.eval([{ t0: 0, t1: EV.s1_toCart, from: { p: [9, 26, 40], l: [0, 2, -22], fov: 52 }, to: { p: [6, 16, 28], l: [-1, 1.5, -10], fov: 50 }, ease: 'outCubic' }], t);
    // penerbang melintas jauh
    W.put('cit3', [-14 + t * 9, 12 + Math.sin(t * 2) * 0.3, -6], Math.PI / 2);
    W.act('cit3', combine(POSES.stand, { shL: [-170, 0, 8], shR: [-170, 0, -8], elL: [0, 0, 0], elR: [0, 0, 0], hipL: [8, 0, 0], hipR: [12, 0, 0] }), 'excited', t);
    W.cast.manamas; // (tidak tampil di aerial)
    W.citizens[3].root.rotation.x = Math.PI / 2;
  } else if (t < EV.s1_speed) {
    // ------------------------------------------- B. traktiran di gerobak
    W.town.aimSun(-4.5, 2, 10);
    const cartRot = W.town.heroCart.rotation.y;
    // penjual di samping gerobak (menghadap jalan), cit0 menerima, cit1 mentraktir
    W.put('sel0', [-4.75, 0.15, 2.2], Math.PI - 0.75);
    const hand = clamp((t - EV.s1_toCart - 0.1) / 0.45);
    const given = t > EV.s1_toCart + 0.75;
    W.act('sel0', POSES.stand, given ? 'happy' : 'grin', t);
    const c0 = W.put('cit0', [-4.35, 0.15, 1.05], 0.55);
    const powered = t >= EV.s1_power;
    const pk = clamp((t - EV.s1_power) / 0.35);
    const lift = powered ? outBack(pk) * 0.28 + Math.sin((t - EV.s1_power) * 5) * 0.03 * pk : 0;
    c0.root.position.y = 0.15 + lift;
    c0.root.rotation.y = 0.55 + (powered ? outCubic(pk) * 0.9 : 0); // berbalik ke kamera saat dapat kekuatan
    if (!given) {
      W.act('cit0', POSES.stand, 'excited', t);
      offerBowl(W, 'sel0', 0, hand, { height: 0.42, reach: 0.5 });
      if (hand > 0.85) { const c = W.citizens[0]; c.reach('L', W.bowls[0].getWorldPosition(v).add(v2.set(0.0, 0.07, -0.12)), null, [0, -70, 0]); }
    } else if (!powered) {
      const eat = (t - EV.s1_toCart - 0.75);
      W.act('cit0', combine(POSES.stand, { head: [14 + Math.abs(Math.sin(eat * 14)) * 10, 0, 0], spine: [6, 0, 0] }), { smile: 0.4, squint: 0.7, eyeOpen: 0.5, mouthOpen: 0.25 + Math.abs(Math.sin(eat * 14)) * 0.3, brL: 0.3, brR: 0.3 }, t);
      holdBowl(W, 'cit0', 0, { fwd: 0.34, lift: 0.55 });
      dustPuffs(W.dust, W.bowls[0].getWorldPosition(v).add(v2.set(0, 0.25, 0)), t, { n: 5, radius: 0.08, height: 0.4, color: '#ffffff', seed: 3, alpha: 0.15 });
    } else {
      W.act('cit0', combine(POSES.stand, POSES.fistPumpR, { shL: [-20, 0, 40], elL: [-110, 0, 0], handL: 'fist', spine: [-8, 0, 0], head: [-10, 0, 0] }), { ...{ smile: 1, mouthOpen: 0.7, brL: 0.8, brR: 0.8, mouthW: 1.2 }, pupil: 1.2 }, t);
      W.glow('cit0', '#ffb21a', 0.16 * pk + Math.sin(t * 20) * 0.04 * pk);
      powerBurst(W.fx, c0.root.position.clone(), t - EV.s1_power, '#ffd23a', 4, 0.9);
      aura(W.fx, c0.root.position, t, { color: '#ffd23a', power: pk * 0.8, n: 26 });
      W.bowls[0].visible = true;
      W.bowls[0].position.set(-4.3, 1.76, 3.45); // ditaruh di atas atap gerobak
    }
    // cit1: menunjuk diri sendiri "aku yang traktir!" lalu tepuk tangan
    W.put('cit1', [-4.98, 0.15, -0.05], 0.9); // di antara etalase dan bangku kecil, kepala di luar papan warung
    const clapK = gw(t, EV.s1_power + 0.1, 9);
    W.act('cit1', combine(POSES.stand, clapK > 0 ? POSES.clap : POSES.pointSelfR), clapK > 0 ? 'excited' : 'proud', t);
    if (clapK > 0) { const c = W.citizens[1]; c.j.shL.rotation.z += Math.sin(t * 22) * 0.1; c.j.shR.rotation.z -= Math.sin(t * 22) * 0.1; }
    // kamera
    cam.eval([
      { t0: EV.s1_toCart, t1: EV.s1_power, from: { p: [1.4, 1.75, 0.9], l: [-4.6, 1.05, 1.25], fov: 46 }, to: { p: [0.9, 1.7, 1.0], l: [-4.6, 1.1, 1.3], fov: 44 } },
      { t0: EV.s1_power, t1: EV.s1_speed, from: { p: [-0.9, 1.3, 1.0], l: [-4.35, 1.5, 1.05], fov: 50 }, to: { p: [-1.3, 1.3, 1.05], l: [-4.35, 1.55, 1.05], fov: 46 }, ease: 'outCubic', shake: (tt) => shakeAt(tt, EV.s1_power, 0.4, 0.05) },
    ], t);
    overlays.push((ctx) => {
      if (powered) { const h = headScreen(W, 'cit0', cam.cam, 0.95); popText(ctx, t, EV.s1_power + 0.05, '+1 KEKUATAN!', h.x, h.y - 40, 76, '#ffd23a', { dur: 0.95 }); }
      if (t < EV.s1_power - 0.1 && t > EV.s1_toCart + 0.2) {
        const h = headScreen(W, 'cit1', cam.cam, 0.9);
        popText(ctx, t, EV.s1_toCart + 0.35, 'AKU YANG TRAKTIR!', h.x, h.y - 20, 50, '#ffffff', { dur: 1.6, rise: 20 });
      }
    });
  } else if (t < EV.s1_fly) {
    // ------------------------------------------- C. kecepatan super
    const d = t - EV.s1_speed;
    const dur = EV.s1_fly - EV.s1_speed;
    const z = 14 - d * 34;
    const stop = d > dur - 0.18;
    const runner = W.put('cit2', [-1.6, 0.0, z], Math.PI);
    W.act('cit2', combine(walkCycle(d * 6, 1, { run: true }), { spine: [30, 0, 0], head: [-18, 0, 0] }), 'confident', t);
    speedLines(W.fx, runner.root.position, new THREE.Vector3(0, 0, -1), t, '#7fd0ff', 18, 7);
    dustPuffs(W.dust, new THREE.Vector3(-1.6, 0.05, z + 2.5), t, { n: 18, radius: 1.4, height: 0.5, color: '#d9c6a0', seed: 5, alpha: 0.9, spreadX: 0.5 });
    // penonton: noodles terbang dari mangkuknya
    const by = W.put('sel1', [-4.1, 0.15, 1.0], Math.PI / 2 + 0.4);
    const passed = z < 1.0;
    W.act('sel1', combine(POSES.stand, passed ? { head: [0, -40, 0], spine: [-8, -10, 0] } : {}), passed ? 'surprised' : 'neutral', t);
    holdBowl(W, 'sel1', 1, { fwd: 0.36 });
    if (passed) { const k = clamp((1.0 - z) / 8); for (let i = 0; i < 10; i++) W.debris.userData.push(W.bowls[1].getWorldPosition(v).add(v2.set(Math.sin(i) * 0.1 * k * 3, 0.2 + k * (0.6 + (i % 3) * 0.2) - k * k * 0.5, -k * (i % 4) * 0.25)), 0.05, [i, k * 8, 0], '#f2c94c'); }
    const cz = Math.max(z, -8);
    cam.set([2.6, 1.0, cz + 3.2 + d * 2], [-1.6, 1.0, cz - 0.4], 48);
    overlays.push((ctx) => blockText(ctx, 'KECEPATAN!', 540, 360, 112, '#7fd0ff', { scale: outBack(clamp(d / 0.18)), rot: -0.05 }));
  } else if (t < EV.s1_tk) {
    // ------------------------------------------- D. terbang
    const d = t - EV.s1_fly;
    const fp = [-3.6 + d * 12, 2.3 + d * 0.4 + Math.max(0, d - 0.5) * 4, 2.0 - d * 6]; // mulai di luar atap warung, lewat di bawah spanduk jalan
    const fl = W.put('cit3', fp, Math.PI * 0.72);
    fl.root.rotation.x = Math.PI / 2 * 0.85;
    W.act('cit3', combine(POSES.stand, { shR: [-175, 0, -6], elR: [0, 0, 0], handR: 'fist', shL: [-20, 0, 30], elL: [-60, 0, 0], hipL: [6, 0, 0], hipR: [20, 0, 0], knR: [30, 0, 0], head: [-50, 0, 0] }), 'excited', t);
    speedLines(W.fx, fl.root.position.clone().add(v.set(0, -0.6, 0)), v2.set(0.85, 0.15, -0.45).normalize(), t, '#ffffff', 10, 11);
    fl.updateWorldMatrix?.(true, true); fl.root.updateWorldMatrix(true, true);
    const bc = W.citizens[3].worldPos('spine', new THREE.Vector3());
    cam.set([1.2, 1.3, 4.0], [bc.x, bc.y, bc.z], 50);
    out.bloom.strength = 0.35;
    overlays.push((ctx) => blockText(ctx, 'TERBANG!', 540, 1180, 112, '#ffffff', { scale: outBack(clamp(d / 0.18)), rot: 0.05 }));
  } else if (t < EV.s1_laser) {
    // ------------------------------------------- E. telekinesis: angkat motor + pemiliknya
    const d = t - EV.s1_tk;
    W.town.aimSun(-1, 6, 10);
    const lift = outCubic(clamp(d / 0.5)) * 1.25 + Math.sin(d * 4) * 0.05;
    const m = W.floaters[0];
    m.visible = true;
    m.position.set(-1.7, lift, 3.8);
    m.rotation.set(Math.sin(d * 3) * 0.08, 0.3, Math.sin(d * 2.4) * 0.1);
    const own = W.put('sel2', [0, 0, 0], 0);
    m.updateWorldMatrix(true, false);
    own.root.position.copy(m.localToWorld(v.set(0, 0.38, -0.22))); // paha tepat di atas jok (0.66)
    own.root.position.y -= 0; own.root.rotation.copy(m.rotation);
    W.act('sel2', combine(POSES.sit, { seatY: 0.42, hipL: [-80, 0, 24], hipR: [-80, 0, -24], knL: [70, 0, -6], knR: [70, 0, 6], shL: [-60, 0, 10], shR: [-60, 0, -10], elL: [-30, 0, 0], elR: [-30, 0, 0], head: [0, -20, 0] }), 'panic', t);
    W.put('cit4', [-4.3, 0.15, 5.6], Math.PI * 0.5 + 0.55);
    W.act('cit4', combine(POSES.stand, { shR: [-80, 10, -10], elR: [-10, 0, 0], handR: 'open', shL: [-10, 0, 60], elL: [-40, 0, 0], handL: 'open', head: [-8, 0, 0] }), 'focused', t);
    W.glow('cit4', '#c77dff', 0.25);
    tkRings(W.fx, m.position.clone().add(v.set(0, 0.5, 0)), t, '#c77dff', 1.0);
    const hp = W.citizens[4].worldPos('haR', new THREE.Vector3());
    for (let i = 0; i < 8; i++) { const k = ((t * 2 + i / 8) % 1); W.fx.userData.push(hp.clone().lerp(m.position.clone().add(v.set(0, 0.5, 0)), k).add(v2.set(0, Math.sin(k * 9 + t * 5) * 0.12, 0)), 0.06, [t, i, 0], '#c77dff'); }
    cam.eval([{ t0: EV.s1_tk, t1: EV.s1_laser, from: { p: [2.6, 1.2, 11.0], l: [-3.1, 1.5, 4.7], fov: 48 }, to: { p: [2.3, 1.1, 10.6], l: [-3.0, 1.6, 4.7], fov: 46 } }], t);
    overlays.push((ctx) => blockText(ctx, 'TELEKINESIS!', 540, 360, 100, '#d9a6ff', { scale: outBack(clamp(d / 0.18)), rot: -0.04 }));
  } else {
    // ------------------------------------------- F. laser mata: memanaskan mie yang dingin
    const d = t - EV.s1_laser;
    W.town.aimSun(-4.5, 0, 8);
    const c = W.put('cit5', [-4.0, 0.15, -0.5], Math.PI / 2 + 0.2); // di depan bangku kecil warung, bukan di atasnya
    const on = d > 0.3;
    W.act('cit5', combine(POSES.stand, { head: [26, 0, 0], spine: [6, 0, 0] }), on ? { brAng: 0.8, squint: 0.2, smile: 0.4, smirk: 0.5, eyeOpen: 0.9 } : 'confident', t);
    holdBowl(W, 'cit5', 0, { fwd: 0.4 });
    if (on) {
      const tgt = W.bowls[0].getWorldPosition(new THREE.Vector3()).add(v.set(0, 0.12, 0));
      c.face.eyes.forEach((e, i) => { const ep = e.g.getWorldPosition(new THREE.Vector3()); W.beams[i].userData.set(ep, tgt, 0.06 + Math.sin(t * 40 + i) * 0.01); });
      powerBurst(W.fx, tgt, (d - 0.3) % 0.25, '#ff6a3a', 9, 0.25);
      if (d > 0.55) dustPuffs(W.dust, tgt.clone().add(v.set(0, 0.2, 0)), t, { n: 12, radius: 0.15, height: 0.9, color: '#ffffff', seed: 13, alpha: 0.35 });
    }
    cam.eval([{ t0: EV.s1_laser, t1: sc.end, from: { p: [-0.4, 1.65, 0.25], l: [-3.9, 1.4, -0.45], fov: 48 }, to: { p: [-0.85, 1.6, 0.15], l: [-3.9, 1.45, -0.5], fov: 46 } }], t);
    out.bloom.strength = 0.5;
    overlays.push((ctx) => blockText(ctx, 'LASER MATA!', 540, 360, 108, '#ff6a5a', { scale: outBack(clamp(d / 0.18)), rot: 0.04 }));
  }

  out.views.push({ camera: cam.cam, background: W.sky.day });
  out.overlay = (ctx) => {
    titleCard(ctx, t, 0.15, 2.4);
    for (const o of overlays) o(ctx);
  };
  return out;
}
