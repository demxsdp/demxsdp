// SCENE 05 — MANAMAS TANPA KEKUATAN
// Manamas duduk di bangku memegang es teh, sementara warga lain pamer kekuatan.
// Meter kekuatan: 0. Semua orang menyodorkan mangkuk → "Enggak, makasih."
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine, walkCycle } from '../animations/poses.js';
import { clamp, outBack, outCubic, snoise } from '../animations/easing.js';
import { offerBowl, nameCard, blockText, popText, headScreen, gesture } from './helpers.js';
import { speedLines, dustPuffs } from '../effects/powers.js';
import { SIT_Y } from '../environments/props.js';

const M = [-4.8, 0.15, -2.0];
const v = new THREE.Vector3();

export function benchSit(W, key, t, face, { lean = 0, extra = {}, tea = true } = {}) {
  const b = W.SPOT.bench;
  W.put(key, [b.x + 0.12, b.y, b.z + (key === 'manamas' ? 0.35 : -0.45)], Math.PI / 2);
  W.act(key, combine(POSES.sit, { seatY: SIT_Y, spine: [lean, 0, 0], head: [-lean * 0.5, 0, 0], shR: [-40, 0, -30], elR: [-70, 30, 0], handR: 'grip', shL: [-12, 0, 10], elL: [-30, 0, 0] }, extra), face, t);
  if (key === 'manamas') W.tea.visible = tea;
}

export default function s05(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.28 }, grade: { vignette: 0.3 }, exposure: 1.0 };
  W.scene.fog = new THREE.Fog('#cfe6f5', 70, 300);
  W.town.aimSun(-5.5, -2.5, 10);
  const cam = W.cam(0);
  const overlays = [];
  if (t < EV.s5_offers) {
    // ---------------------------------------------- A. duduk sendirian, tanpa kekuatan
    const sigh = clamp((t - sc.start) / 0.6);
    const slump = Math.sin(Math.PI * clamp((t - sc.start) / 1.4)) * 10;
    benchSit(W, 'manamas', t, t < EV.s5_zero ? { ...{ smile: -0.1, brL: 0.2, brR: 0.2, brAng: -0.4, eyeOpen: 0.75, mouthOpen: 0.15 * sigh } } : { smile: 0.25, brL: 0.4, brR: 0.4, brAng: -0.3, lookX: -0.4, lookY: 0.2 }, { lean: 6 + slump });
    // warga berkekuatan di latar: pelari lewat & penerbang di atas
    const rz = 18 - ((t - sc.start) * 30) % 45;
    W.put('cit2', [-1.2, 0.0, rz], Math.PI);
    W.act('cit2', combine(walkCycle(t * 6, 1, { run: true }), { spine: [30, 0, 0] }), 'confident', t);
    speedLines(W.fx, new THREE.Vector3(-1.2, 0, rz), new THREE.Vector3(0, 0, -1), t, '#7fd0ff', 12, 3);
    const fl = W.put('cit3', [-1 + (t - sc.start) * 3, 7.0, 4 - (t - sc.start) * 4], -2.4); // di atas spanduk jalan
    fl.root.rotation.x = 1.3;
    W.act('cit3', combine(POSES.stand, { shR: [-175, 0, -6], elR: [0, 0, 0], handR: 'fist', head: [-50, 0, 0] }), 'excited', t);
    cam.eval([{ t0: sc.start, t1: EV.s5_offers, from: { p: [-2.6, 1.5, -1.8], l: [-6.45, 1.05, -3.25], fov: 46 }, to: { p: [-3.1, 1.45, -2.1], l: [-6.45, 1.1, -3.25], fov: 44 } }], t);
    overlays.push((ctx) => {
      nameCard(ctx, t, EV.s5_name - 0.05, 'MANAMAS', 'TOKOH UTAMA KITA', '#f3c12c', { y: 320, dur: 1.9 });
      const z0 = EV.s5_zero;
      if (t > z0) {
        const k = outBack(clamp((t - z0) / 0.25));
        ctx.save(); ctx.translate(540, 580); ctx.scale(k, k);
        ctx.fillStyle = 'rgba(20,18,31,0.9)'; ctx.beginPath(); ctx.roundRect(-300, -70, 600, 140, 26); ctx.fill();
        ctx.restore();
        blockText(ctx, 'KEKUATAN: 0', 540, 580, 86, '#ff6b4a', { scale: k, shadow: 0 });
      }
    });
  } else {
    // ---------------------------------------------- B. semua menawarkan traktiran → menolak
    const refuse = t >= EV.s5_refuse;
    const droop = clamp((t - EV.s5_refuse - 0.45) / 0.3);
    W.put('manamas', M, Math.PI / 2);
    const ring = [
      ['manabud', [-3.45, 0.15, -1.15]], ['manazi', [-3.6, 0.15, -3.1]], ['sel0', [-4.05, 0.15, -0.05]],
      ['cit1', [-4.55, 0.15, -3.75]], ['cit4', [-5.62, 0.15, -2.72]], // sisi belakang dibatasi etalase & dinding warung
    ];
    const span = EV.s5_refuse - EV.s5_offers - 0.2;
    ring.forEach(([k, p], i) => {
      const r = Math.atan2(M[0] - p[0], M[2] - p[2]);
      W.put(k, p, r);
      const t0 = EV.s5_offers + (i / ring.length) * span;
      const kk = outBack(clamp((t - t0) / 0.22));
      W.act(k, POSES.stand, droop > 0 ? 'disappointed' : 'grin', t);
      if (t > t0) {
        const b = offerBowl(W, k, i, kk * (1 - droop * 0.6), { height: 0.42 - droop * 0.25, reach: Math.min(0.5, Math.hypot(M[0] - p[0], M[2] - p[2]) - 1.05) }); // sisakan ruang untuk lambaian tangan Manamas
        b.rotation.x += droop * 0.5;
      }
    });
    // Manamas: menoleh ke sana-sini → senyum sopan, tangan "enggak, makasih"
    const look = refuse ? 0 : snoise(t * 2.2, 8) * 0.9;
    const pose = combine(POSES.stand, { head: [0, look * 40, 0] });
    W.act('manamas', pose, refuse ? { smile: 0.75, squint: 0.75, eyeOpen: 0.35, brL: 0.4, brR: 0.4, brAng: -0.2 } : { smile: 0.2, brL: 0.6, brR: 0.6, lookX: look, pupil: 1.1 }, t);
    if (refuse) {
      const c = W.cast.manamas;
      const wav = Math.sin((t - EV.s5_refuse) * 14) * 12;
      gesture(c, { shR: [-20, 0, -75], elR: [-10, 0, -70 + wav * 1.5], haR: [0, -90, 0], handR: 'open', spine: [8, 0, 0], head: [10, 0, 8] }, clamp((t - EV.s5_refuse) / 0.15));
    }
    if (!refuse) cam.eval([{ t0: EV.s5_offers, t1: EV.s5_refuse, from: { p: [-0.2, 2.0, -2.0], l: [-4.8, 1.05, -2.0], fov: 50 }, to: { p: [-0.9, 1.9, -2.0], l: [-4.8, 1.1, -2.0], fov: 48 } }], t);
    else cam.eval([{ t0: EV.s5_refuse, t1: sc.end, from: { p: [-1.6, 1.65, -2.5], l: [-4.8, 1.35, -2.0], fov: 50 }, to: { p: [-1.8, 1.63, -2.5], l: [-4.8, 1.35, -2.0], fov: 50 } }], t);
    overlays.push((ctx) => {
      ring.forEach(([k], i) => {
        const t0 = EV.s5_offers + (i / ring.length) * span;
        if (!refuse) { const h = headScreen(W, k, cam.cam, 0.9); popText(ctx, t, t0 + 0.05, 'TRAKTIR!', h.x, h.y, 62, '#ffd23a', { dur: 0.7, rise: 30 }); }
      });
    });
  }
  out.views.push({ camera: cam.cam, background: W.sky.day });
  out.overlay = (ctx) => { for (const o of overlays) o(ctx); };
  return out;
}
