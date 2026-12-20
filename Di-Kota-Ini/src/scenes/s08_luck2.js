// SCENE 08 — KEBERUNTUNGAN #2: "Pas musuh mau nembak aku, tiba-tiba internetnya putus."
// A) Manamas melamun, musuh mengendap di belakang  B) CU seringai jahat
// C) FREEZE: musuh membeku T-pose + ikon putus koneksi + glitch
// D) wide statis, hening: Manamas lewat begitu saja di samping "patung" musuh.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { FACES } from '../animations/poses.js';
import { clamp, outCubic, inOutCubic, snoise, pulse, track } from '../animations/easing.js';
import { blockText } from './helpers.js';
import { setupMap, soldier, gameFx, drawHUD } from './game.js';

const PI = Math.PI;
const ME = [0.0, 0, -0.9];
const E0 = [-1.7, 0, -5.4], E1 = [-0.8, 0, -2.2];
const TPOSE = { shL: [0, 0, 88], shR: [0, 0, -88], elL: [0, 0, 0], elR: [0, 0, 0], haL: [0, 0, 0], haR: [0, 0, 0], hipL: [0, 0, 0], hipR: [0, 0, 0], knL: [0, 0, 0], knR: [0, 0, 0], ftL: [0, 0, 0], ftR: [0, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], hips: [0, 0, 0], handL: 'open', handR: 'open' };

export default function s08(t, W, sc) {
  setupMap(W, t);
  const FX = gameFx(W);
  const g = W.env.gamemap.group;
  const out = { exposure: 1.0, ambient: 0.55, ambientColor: '#fff4e0', bloom: { strength: 0.18, threshold: 0.95 }, grade: { vignette: 0.28, sat: 1.05 } };
  const cam = W.cam(0, 'gamemap');
  const frozen = t >= EV.s8_freeze;
  let overlay2 = null;

  // ---------------- Manamas: idle oblivious → later walks past
  if (t < EV.s8_static + 0.25) {
    const sway = Math.sin(t * 2.2) * 4;
    soldier(W, 'manamas', ME, 0.25, t, {
      aim: 0, face: { ...FACES.innocent, lookX: 0.6 + snoise(t, 3) * 0.2, lookY: 0.5 },
      extra: { head: [-14, 22 + sway, 6], spine: [0, sway * 0.5, 0] },
    });
  } else {
    const k = clamp((t - EV.s8_static - 0.25) / (sc.end - EV.s8_static - 0.25));
    const x = ME[0] - k * 3.4;
    soldier(W, 'manamas', [x, 0, ME[2] - 0.3 * k], -PI / 2 + 0.1, t, { aim: 0, walk: { dist: k * 3.4 }, face: { ...FACES.innocent, smile: 0.7, lookX: 0.3 }, extra: { head: [-4, 14, 0] } });
  }

  // ---------------- enemy2 sneaks, raises gun, then freezes in T-pose
  const tf = Math.min(t, EV.s8_freeze);
  const sneakK = clamp((tf - EV.s8_enemy) / (EV.s8_closeup - 0.15 - EV.s8_enemy));
  const ep = [E0[0] + (E1[0] - E0[0]) * sneakK, 0, E0[2] + (E1[2] - E0[2]) * sneakK];
  const raise = outCubic(clamp((tf - EV.s8_closeup) / 0.35));
  const step = sneakK < 1 ? { dist: sneakK * 3.0, stride: 0.6 } : null;
  const e = soldier(W, 'enemy2', ep, 0.12, tf, {
    aim: raise, walk: step, face: { ...FACES.evil, smile: 0.6 + raise * 0.4, mouthOpen: 0.15 + raise * 0.25 },
    extra: { spine: [18 - raise * 14, 0, 0], head: [-10, 0, 0] },
  });
  if (frozen) {
    // T-pose "lag" — sedikit melayang & miring, seluruh animasi berhenti
    e.setPose({ ...TPOSE });
    e.root.position.y = 0.06;
    e.root.rotation.z = 0.06;
    e.setFace({ ...e.faceState, mouthOpen: 0.4, eyeOpen: 1 });
    // gun floats where the hand was
    const icon = FX.disc;
    icon.visible = true;
    const bob = Math.sin((t - EV.s8_freeze) * 3) * 0.04;
    icon.position.set(ep[0], 2.45 + bob, ep[2]);
    icon.scale.setScalar(0.9 * outCubic(clamp((t - EV.s8_freeze) / 0.18)) + 0.001);
  }

  // ---------------- camera
  if (t < EV.s8_closeup) {
    // front medium-wide: Manamas oblivious foreground, enemy creeping in background
    const k = clamp((t - sc.start) / (EV.s8_closeup - sc.start));
    cam.set([1.5 - k * 0.1, 1.85, 3.2 - k * 0.3], [-0.6, 1.05, -2.6], 48 - k * 4);
  } else if (t < EV.s8_static) {
    // CU enemy face (slow push) → freeze: hard snap a bit wider to show T-pose + icon
    if (!frozen) {
      const k = clamp((t - EV.s8_closeup) / (EV.s8_freeze - EV.s8_closeup));
      cam.set([-2.3 + k * 0.1, 1.65, -0.5 - k * 0.1], [ep[0], 1.35, ep[2]], 42 - k * 4);
    } else {
      cam.set([-2.0, 1.8, 0.5], [E1[0], 1.55, E1[2]], 54);
      out.grade = { vignette: 0.35, glitch: 0.35 * (1 - clamp((t - EV.s8_freeze) / 0.35)) + 0.06, sat: 0.6 + 0.4 * clamp((t - EV.s8_freeze) / 0.3), flash: Math.max(0, 0.25 - (t - EV.s8_freeze) * 2) };
      overlay2 = (ctx) => {
        const a = clamp((t - EV.s8_freeze - 0.05) * 8);
        blockText(ctx, 'KONEKSI TERPUTUS', 540, 1180, 74, '#ff4455', { alpha: a, rot: -0.03 + snoise(t * 20, 2) * 0.01 });
      };
    }
  } else {
    // static wide, silence — no camera move at all
    cam.set([-0.7, 1.6, 3.6], [-0.6, 1.45, -2.2], 46);
    cam.cam.position.y += 0; // locked-off
    out.grade = { vignette: 0.3, glitch: 0.03, sat: 0.95 };
    overlay2 = (ctx) => blockText(ctx, '(hening)', 540, 1200, 44, '#ffffff', { alpha: 0.75 * clamp((t - EV.s8_static - 0.1) * 4) });
  }
  if (frozen) {
    // icon always faces the active camera
    FX.disc.quaternion.copy(cam.cam.quaternion);
  }

  out.views = [{ camera: cam.cam, background: W.sky.game }];
  out.overlay = (ctx) => {
    const feed = [{ k: 'MANAZI', v: 'MUSUH' }, { k: 'MANACENG', v: 'MUSUH' }];
    drawHUD(ctx, { t, feed, cross: false, timer: '0:' + String(Math.max(0, 58 - Math.floor(t - sc.start))).padStart(2, '0') });
    if (frozen) {
      ctx.save(); ctx.font = '700 28px Silkscreen'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(14,16,28,0.75)';
      ctx.fillRect(560, 424 - 26, 440, 52); ctx.fillStyle = '#ff6677'; ctx.fillText('MUSUH  ✕  TERPUTUS', 980, 425); ctx.restore();
    }
    if (overlay2) overlay2(ctx);
  };
  W.scene.fog = new THREE.Fog('#f4e8d0', 30, 90);
  return out;
}
