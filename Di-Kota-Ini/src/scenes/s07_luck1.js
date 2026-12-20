// SCENE 07 — KEBERUNTUNGAN #1: "Setiap kali aku mau nembak, musuhnya udah mati duluan"
// A) third-person jalan bareng tim  B) OTS: bidik super pelan → Manazi duluan
// C) lokasi kedua: Manaceng dari menara  D) close-up: Manamas menatap senjata, amunisi 30/30.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { FACES } from '../animations/poses.js';
import { clamp, invLerp, track, pulse, snoise, outCubic, inOutCubic } from '../animations/easing.js';
import { blockText } from './helpers.js';
import { setupMap, soldier, gameFx, muzzleOf, drawHUD, elimPop } from './game.js';

const PI = Math.PI;

export default function s07(t, W, sc) {
  setupMap(W, t);
  const FX = gameFx(W);
  const out = { exposure: 1.0, ambient: 0.55, ambientColor: '#fff4e0', bloom: { strength: 0.18, threshold: 0.95 }, grade: { vignette: 0.22, sat: 1.08 } };
  const cam = W.cam(0, 'gamemap');
  const feed = [];
  let cross = false, overlay2 = null;

  if (t < EV.s7_cut2) {
    // ---------------------------------------------------- A+B: corridor toward crates
    const walkEnd = EV.s7_aim1 - 0.1;
    const wk = clamp((t - sc.start) / (walkEnd - sc.start));
    const z = 3.2 - outCubic(wk) * 2.2; // stop at z=1.0
    const dist = (3.2 - z);
    const aimK = clamp((t - EV.s7_aim1) / (EV.s7_shot1 - EV.s7_aim1 + 0.6)); // sangat pelan
    const aim = t < EV.s7_aim1 ? 0 : inOutCubic(aimK) * 0.85;
    const faceM = t < EV.s7_aim1 ? FACES.focused : t < EV.s7_shot1 ? { ...FACES.focused, squint: 0.6, brAng: 0.6, mouthW: 0.7 } : { ...FACES.surprised, lookX: -0.5 };
    soldier(W, 'manamas', [1.9, 0, z], PI + 0.08, t, { aim, walk: wk < 1 ? { dist } : null, face: faceM, extra: { head: [0, 0, 0] } });
    // teammates behind
    soldier(W, 'manazi', [0.3, 0, z + 1.2], PI - 0.15, t, { aim: t > EV.s7_shot1 - 0.5 ? 1 : 0.2, walk: wk < 1 ? { dist: dist + 0.3 } : null, face: FACES.confident });
    soldier(W, 'manaceng', [3.3, 0, z + 1.9], PI + 0.2, t, { aim: 0.2, walk: wk < 1 ? { dist: dist + 0.6 } : null, face: FACES.serious });
    // enemy0 peeks out from behind the crate at (2.2, -2.5)
    const peek = outCubic(clamp((t - (EV.s7_aim1 + 0.25)) / 0.35));
    const e = soldier(W, 'enemy0', [3.6 - peek * 1.4, 0, -3.1], 0.0, t, { aim: peek, face: 'evil' });
    if (t < EV.s7_aim1) e.root.visible = false;
    // shot by Manazi
    const dt1 = t - EV.s7_shot1;
    if (dt1 >= 0) {
      const a = muzzleOf(W, 'manazi');
      const b = new THREE.Vector3(2.2, 1.1, -3.1);
      FX.tracer[0].userData.fire(a, b, dt1);
      if (dt1 > 0.05) FX.burst[0].userData.update(dt1 - 0.05, new THREE.Vector3(2.2, 0, -3.1));
      elimPop(e, dt1 - 0.02);
      feed.push({ k: 'MANAZI', v: 'MUSUH', a: 1 });
    }
    if (t < EV.s7_aim1) {
      // third-person wide, behind the team
      const k = clamp((t - sc.start) / (EV.s7_aim1 - sc.start));
      cam.set([2.1 + k * 0.1, 2.3 - k * 0.2, z + 4.6], [1.9, 1.0, z - 2.0], 50);
    } else {
      // OTS kanan Manamas → crate & enemy; push-in pelan saat membidik
      const k = inOutCubic(clamp((t - EV.s7_aim1) / (EV.s7_shot1 - EV.s7_aim1)));
      const sh = dt1 >= 0 && dt1 < 0.3 ? (0.3 - dt1) * 0.08 : 0;
      cam.set([2.45 - k * 0.08 + snoise(t * 30, 4) * sh, 1.62 + snoise(t * 28, 5) * sh, 1.95 - k * 0.3], [2.1, 1.05, -3.1], 46 - k * 10);
      cross = true;
    }
  } else if (t < EV.s7_react) {
    // ---------------------------------------------------- C: second location, sniper from tower
    const aim = inOutCubic(clamp((t - EV.s7_cut2) / 1.4)) * 0.9;
    const faceM = t < EV.s7_shot2 ? { ...FACES.focused, squint: 0.6 } : { ...FACES.surprised, lookX: 0.4, lookY: 0.4 };
    soldier(W, 'manamas', [5.0, 0, -1.2], PI - 0.12, t, { aim, face: faceM });
    soldier(W, 'manaceng', [-9.2, 7.0, -8.9], PI * 0.62, t, { aim: 1, face: FACES.serious });
    const e = soldier(W, 'enemy1', [5.6, 0, -7.6], 0.1, t, { aim: 0.6, face: 'evil', walk: { dist: t * 1.2 } });
    const dt2 = t - EV.s7_shot2;
    if (dt2 >= 0) {
      const a = muzzleOf(W, 'manaceng');
      FX.tracer[1].userData.fire(a, new THREE.Vector3(5.6, 1.1, -7.6), dt2);
      if (dt2 > 0.05) FX.burst[1].userData.update(dt2 - 0.05, new THREE.Vector3(5.6, 0, -7.6));
      elimPop(e, dt2 - 0.02);
    }
    feed.push({ k: 'MANAZI', v: 'MUSUH', a: 1 });
    if (dt2 >= 0) feed.push({ k: 'MANACENG', v: 'MUSUH', a: clamp(dt2 * 6) });
    // low side angle: Manamas foreground right, enemy far, tower tracer crossing
    const k = clamp((t - EV.s7_cut2) / (EV.s7_react - EV.s7_cut2));
    cam.set([6.4 - k * 0.15, 1.15, 0.9], [4.6, 1.5, -6.5], 52 - k * 4, -0.05);
  } else {
    // ---------------------------------------------------- D: close-up, looking at his gun (ammo 30/30)
    const k = clamp((t - EV.s7_react) / (sc.end - EV.s7_react));
    const c = soldier(W, 'manamas', [5.0, 0, -1.2], PI - 0.12, t, {
      aim: 0.0, face: { ...FACES.confused, lookY: -0.7, lookX: 0.25 },
      extra: { shR: [-55, 0, -10], elR: [-70, 30, 0], shL: [-45, 0, 25], elL: [-75, -40, 0], head: [16, -10, 6 + pulse(t, EV.s7_react + 0.2, 0.5) * 6] },
    });
    cam.set([4.45 + k * 0.05, 1.75, -4.1 + k * 0.2], [5.0, 1.15, -1.2], 40);
    overlay2 = (ctx) => {
      const a = clamp((t - EV.s7_react - 0.15) * 5);
      blockText(ctx, '30/30', 540, 1120, 120, '#7dfcf0', { alpha: a, scale: 0.85 + 0.15 * a, rot: -0.05 });
      blockText(ctx, 'belum nembak sekali pun', 540, 1235, 46, '#ffffff', { alpha: a });
    };
  }

  out.views = [{ camera: cam.cam, background: W.sky.game }];
  out.overlay = (ctx) => {
    drawHUD(ctx, { t, feed, cross, ammo: '30', timer: '1:' + String(Math.max(0, 32 - Math.floor(t - sc.start))).padStart(2, '0') });
    if (overlay2) overlay2(ctx);
  };
  W.scene.fog = new THREE.Fog('#f4e8d0', 30, 90);
  return out;
}
