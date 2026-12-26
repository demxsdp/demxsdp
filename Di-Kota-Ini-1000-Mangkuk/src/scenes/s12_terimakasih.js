// SCENE 12 — TERIMA KASIH
// Manamas mendarat di depan para penjual → membungkuk "Makasih, semuanya!" →
// sorak-sorai → makan mie ayam bersama (Manabud & Manazi ikut) →
// kamera mundur perlahan memperlihatkan kota yang selamat → TAMAT.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine } from '../animations/poses.js';
import { clamp, outCubic, inOutSine, outBack } from '../animations/easing.js';
import { holdBowl, bubble, headScreen, blockText, gesture } from './helpers.js';
import { placeArmy, MPOS } from './s09_pasukan.js';
import { cosmicAura } from './s10_mangkuk.js';
import { dustPuffs } from '../effects/powers.js';
import { SIT_Y } from '../environments/props.js';

const v = new THREE.Vector3();
const _c = new THREE.Color();

export default function s12(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.38, threshold: 0.75 }, grade: { vignette: 0.32, sat: 1.1, tint: [1.06, 1.0, 0.92] }, exposure: 1.02 };
  const cam = W.cam(0);
  // cahaya sore yang hangat
  W.scene.fog = new THREE.Fog('#f3d9b8', 90, 360);
  W.town.sun.color.set('#ffd2a0');
  W.town.sun.intensity = 2.8;
  W.town.hemi.color.set('#ffe6cc');
  W.town.aimSun(0, -64, 18);
  const landK = clamp((t - EV.s12_land) / 0.55);
  const feast = t >= EV.s12_feast - 0.1;
  const cheer = t > EV.s12_thanks + 0.35 ? 1 : 0;
  placeArmy(W, t, 0, { walk: 0, cheer: feast ? 0 : cheer, leaderZ: -62.4 });
  const overlays = [];
  if (!feast) {
    // ---------------------------------------------- A/B. mendarat lalu membungkuk berterima kasih
    const y = (1 - outCubic(landK)) * 6;
    const M = W.put('manamas', [MPOS[0], y, MPOS[2]], Math.PI);
    const bow = clamp((t - EV.s12_thanks) / 0.3) * clamp((EV.s12_thanks + 1.0 - t) / 0.3);
    W.act('manamas', combine(POSES.stand, { spine: [42 * bow, 0, 0], head: [10 * bow, 0, 0], shL: [0, 0, 8 - 10 * bow], shR: [0, 0, -8 + 10 * bow] }, landK < 1 ? { knL: [30 * (1 - landK), 0, 0], knR: [30 * (1 - landK), 0, 0] } : {}),
      { smile: 0.95, squint: 0.6, eyeOpen: 0.45, brL: 0.4, brR: 0.4, mouthW: 1.15, mouthOpen: bow > 0.2 ? 0.25 : 0 }, t);
    cosmicAura(W, t, 0.5 * (1 - landK * 0.7), M.root.position);
    if (landK > 0.8 && landK < 1) dustPuffs(W.dust, new THREE.Vector3(MPOS[0], 0.05, MPOS[2]), t, { n: 24, radius: 1.4, height: 0.3, color: '#d9c6a0', seed: 12, alpha: 0.6 });
    W.act('leader', combine(POSES.standProud, cheer ? { shR: [-150, 0, -20], elR: [-20, 0, 0] } : {}), cheer ? 'excited' : 'happy', t);
    cam.eval([{ t0: sc.start, t1: EV.s12_feast, from: { p: [3.6, 1.6, -56.4], l: [0, 1.3, -60.9], fov: 50 }, to: { p: [3.4, 1.6, -56.8], l: [0, 1.35, -60.9], fov: 48 } }], t);
    overlays.push((ctx) => {
      if (t > EV.s12_thanks - 0.05) {
        const h = headScreen(W, 'manamas', cam.cam, 0.9);
        bubble(ctx, 'MAKASIH, SEMUANYA!', 540, 520, h.x, h.y - 40, { scale: outBack(clamp((t - EV.s12_thanks + 0.05) / 0.2)), size: 74 });
      }
    });
  } else {
    // ---------------------------------------------- C/D. makan bersama → kamera mundur
    const b = new THREE.Vector3(MPOS[0], 0, MPOS[2] - 1.2);
    W.kidBench.visible = true;
    W.kidBench.position.copy(b);
    W.kidBench.position.y = W.groundAt(b.x, b.z, 1.2);
    W.kidBench.rotation.y = 0;
    W.kidBench.scale.set(1.75, 1, 1); // bangku panjang: tiga orang duduk tanpa saling tembus
    const seat = (key, dx, i) => {
      W.put(key, [b.x + dx, 0, b.z + 0.12], 0);
      const laugh = Math.abs(Math.sin(t * 7 + i * 1.7));
      W.act(key, combine(POSES.sit, { seatY: SIT_Y, head: [8 - laugh * 14, 0, 0], spine: [6, 0, 0] }), { smile: 1, squint: 0.5, eyeOpen: 0.5 + laugh * 0.2, mouthOpen: 0.2 + laugh * 0.35, brL: 0.4, brR: 0.4, mouthW: 1.15 }, t);
      holdBowl(W, key, i, { fwd: 0.5, lift: 0.2 + laugh * 0.12 });
    };
    seat('manabud', -1.04, 1);
    seat('manamas', 0, 0);
    seat('manazi', 1.04, 2);
    cosmicAura(W, t, 0.15, W.cast.manamas.root.position);
    // pemimpin & penjual berdiri di sekitar, ikut makan
    W.put('leader', [b.x - 2.0, 0, b.z + 1.05], 0.7);
    W.act('leader', POSES.standProud, { smile: 1, squint: 0.5, mouthOpen: 0.3 + Math.abs(Math.sin(t * 6)) * 0.3, brL: 0.4, brR: 0.4 }, t);
    holdBowl(W, 'leader', 3, { fwd: 0.38, lift: 0.2 });
    W.put('sel1', [b.x + 2.0, 0, b.z + 0.95], -0.7);
    W.act('sel1', POSES.stand, 'grin', t);
    holdBowl(W, 'sel1', 4, { fwd: 0.38, lift: 0.3 });
    W.put('cit0', [b.x + 2.85, 0, b.z - 0.2], -1.2); W.act('cit0', POSES.clap, 'excited', t);
    W.put('cit4', [b.x - 2.85, 0, b.z - 0.1], 1.1); W.act('cit4', POSES.waveR, 'happy', t);
    const pull = inOutSine(clamp((t - EV.s12_pull) / (sc.end - 0.6 - EV.s12_pull)));
    const p0 = [0.5, 1.55, b.z + 4.0], p1 = [20, 42, b.z + 52];
    const l0 = [0, 1.05, b.z], l1 = [0, 2, b.z - 40];
    const lp = (a, c, k) => a.map((x, i) => x + (c[i] - x) * k);
    cam.set(lp(p0, p1, pull), lp(l0, l1, pull), 46 + pull * 12);
    // akhir: kartu TAMAT lalu hitam
    overlays.push((ctx) => {
      const a = clamp((t - EV.s12_end) / 0.35);
      if (a > 0) {
        blockText(ctx, 'TAMAT', 540, 700, 170, '#ffd23a', { alpha: a, scale: 0.9 + 0.1 * outBack(a), rot: -0.03 });
        blockText(ctx, 'DI KOTA INI: 1000 MANGKUK KEKUATAN', 540, 830, 44, '#ffffff', { alpha: a, font: 'Silkscreen', shadow: 0 });
      }
    });
    out.grade.fade = clamp((t - (sc.end - 0.35)) / 0.3);
  }
  out.views.push({ camera: cam.cam, background: W.sky.dusk });
  out.overlay = (ctx) => { for (const o of overlays) o(ctx); };
  return out;
}
