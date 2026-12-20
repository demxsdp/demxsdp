// SCENE 01 — KOTA PARA GAMER
// aerial establishing → tracking warga gamer → dolly-in ke jendela →
// Manamas memegang mouse terbalik → close-up → menang secara ajaib.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES, combine, add, walkCycle, mix } from '../animations/poses.js';
import { track, pulse, spring, snoise, clamp, outBack, invLerp } from '../animations/easing.js';
import { sitAtDesk, project, blockText } from './helpers.js';

const v = new THREE.Vector3();

function citizenHold(W, i, envG, t, pose, face, chestFwd = 0.32) {
  const c = W.citizens[i];
  W.act('cit' + i, pose, face, t);
  // both hands to a point in front of chest → handheld
  c.root.updateWorldMatrix(true, true);
  const base = c.root.localToWorld(v.set(0, (pose.seatY ?? c.legLen) + 0.48, chestFwd));
  const thumbs = Math.sin(t * 23 + i) * 0.012;
  c.reach('L', base.clone().add(new THREE.Vector3(0, thumbs, 0).applyQuaternion(c.root.quaternion)).add(new THREE.Vector3(0.09, 0, 0).applyQuaternion(c.root.quaternion)), null, [0, -80, 0]);
  c.reach('R', base.clone().add(new THREE.Vector3(-0.09, -thumbs, 0).applyQuaternion(c.root.quaternion)), null, [0, 80, 0]);
  c.setHands(0.7, 0.7);
  const h = W.handhelds[i];
  h.visible = true;
  h.position.copy(base);
  h.quaternion.copy(c.root.getWorldQuaternion(new THREE.Quaternion()));
  h.rotateX(-0.9);
  return c;
}

export default function s01(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.28 }, grade: { vignette: 0.28 } };
  // ------------------------------------------------ CITY (aerial + street)
  if (t < EV.s1_toRoom) {
    W.show('city');
    W.scene.fog = new THREE.Fog('#cfe6f5', 70, 260);
    const g = W.env.city.group;
    // citizens (always posed – visible in aerial too)
    const sit = { ...POSES.sit, seatY: 0.72, spine: [14, 0, 0], head: [22, 0, 0] };
    W.put('cit0', 'city', [-5.0, 0.15, -4.2], Math.PI / 2); citizenHold(W, 0, g, t, sit, 'focused');
    W.put('cit2', 'city', [-5.0, 0.15, 10.3], Math.PI / 2); citizenHold(W, 2, g, t, { ...sit, hy: Math.abs(Math.sin(t * 5)) * 0.03 }, 'grin');
    // kiosk typist
    W.put('cit1', 'city', [-4.35, 0.15, 3], -Math.PI / 2);
    W.act('cit1', combine(POSES.stand, { spine: [10, 0, 0], head: [12, 0, 0] }), 'focused', t);
    const c1 = W.citizens[1];
    for (const [s, dz] of [['L', -0.18], ['R', 0.18]]) c1.reach(s, g.localToWorld(v.set(-4.82, 1.19 + Math.max(0, Math.sin(t * 20 + dz * 9)) * 0.03, 3 + dz)), null, [0, s === 'L' ? -80 : 80, 0]);
    c1.setHands(0.5, 0.5);
    // kids at shop TV (jumping, excited)
    W.put('cit3', 'city', [-6.2, 0.15, 13.4], -Math.PI / 2 + 0.2);
    citizenHold(W, 3, g, t, { ...POSES.stand, hy: Math.max(0, Math.sin(t * 7)) * 0.06, head: [-5, 0, 0] }, 'excited');
    W.put('cit4', 'city', [-6.2, 0.15, 14.7], -Math.PI / 2 - 0.2);
    citizenHold(W, 4, g, t, { ...POSES.stand, spine: [6, 0, 0], head: [-4, 0, 0] }, 'focused');
    // walker gaming while walking
    const wz = -14 + t * 1.25;
    W.put('cit5', 'city', [-4.6, 0.15, wz], 0);
    citizenHold(W, 5, g, t, combine(walkCycle(wz / 1.1, 0.9, { arm: 0 }), { head: [18, 0, 0] }), 'happy');

    const cam = W.cam(0, 'city');
    if (t < EV.s1_toStreet) {
      // aerial establishing: high crane, slow dolly forward & down
      cam.eval([{ t0: 0, t1: EV.s1_toStreet, from: { p: [-3, 46, -78], l: [0, 0, -14], fov: 50 }, to: { p: [-2, 26, -40], l: [1, 0, 4], fov: 50 }, ease: 'inOutSine' }], t);
    } else if (t < EV.s1_toWindow) {
      // street-level tracking past the gamers
      cam.eval([{ t0: EV.s1_toStreet, t1: EV.s1_toWindow, from: { p: [-1.3, 1.75, -9.8], l: [-5.0, 1.1, -4.2], fov: 50 }, to: { p: [-1.5, 1.8, 6.8], l: [-6.3, 1.3, 13.6], fov: 50 }, ease: 'inOutSine' }], t);
    } else {
      // whip toward the house window, dolly-in
      cam.eval([{ t0: EV.s1_toWindow, t1: EV.s1_toRoom, from: { p: [-2.0, 2.6, 4.6], l: [6.4, 4.2, 4.6], fov: 50 }, to: { p: [5.0, 4.15, 4.6], l: [6.45, 4.2, 4.6], fov: 38 }, ease: 'inQuad' }], t);
    }
    out.views.push({ camera: cam.cam, background: W.sky.day });
    out.exposure = 1.0;
    out.grade = { vignette: 0.22, sat: 1.12 };
    out.bloom = { strength: 0.2, threshold: 0.9 };
    if (t >= EV.s1_toWindow) out.grade.flash = clamp(1 - (EV.s1_toRoom - t) / 0.08) * 0.0;
    // "skill" pop bubbles over gamers during street shot
    if (t >= EV.s1_toStreet && t < EV.s1_toWindow) {
      out.overlay = (ctx) => {
        const items = [['GG!', 'cit0', 0.1, '#7dfc9b'], ['MENANG', 'cit1', 0.35, '#f3c12c'], ['x99 COMBO', 'cit3', 0.6, '#ff6bd5'], ['RANK 1', 'cit2', 0.85, '#6aa8ff']];
        for (const [txt, key, d, col] of items) {
          const t0 = EV.s1_toStreet + d;
          if (t < t0) continue;
          const c = W.allChars[key];
          const p = project(c.worldPos('head', v).add(new THREE.Vector3(0, 0.75, 0)), cam.cam);
          if (p.behind || p.x < -100 || p.x > 1180) continue;
          const k = outBack(clamp((t - t0) / 0.25));
          blockText(ctx, txt, p.x, p.y - (t - t0) * 40, 64, col, { scale: k, alpha: clamp(1.6 - (t - t0)) });
        }
      };
    }
    return out;
  }

  // ------------------------------------------------ ROOM: Manamas, mouse upside down
  W.show('room_manamas');
  const R = W.env.room_manamas;
  const A = R.anchors;
  A.ballA.position.set(-0.4, 0.13, 0.55); A.ballB.position.set(0.05, 0.13, 0.75);
  A.ramp.visible = false; A.trophy.visible = false;
  A.phone.position.set(-0.78, 0.034, 0.42); A.phone.rotation.set(-Math.PI / 2, 0, 0.4);
  R.monTex.redraw({ mode: t >= EV.s1_win ? 'win' : 'game', score: t >= EV.s1_win ? '13 - 0' : '12 - 0', down: t >= EV.s1_win - 0.25 });
  // confident nod during "Kecuali aku", innocent smile
  const nod = pulse(t, C.c01b.s + 0.1, 0.45) * 10 + pulse(t, C.c01b.s + 0.5, 0.35) * 6;
  const thumb = clamp(invLerp(EV.s1_win + 0.5, EV.s1_win + 0.8, t));
  const face = t < EV.s1_toFace ? FACES.innocent : (t < EV.s1_win ? { ...FACES.innocent, lookX: snoise(t * 3, 4) * 0.2, eyeOpen: 1, pupil: 1.15 } : { ...FACES.proud, mouthOpen: 0.15 });
  const headTurn = t > EV.s1_win + 0.5 ? -22 * clamp(invLerp(EV.s1_win + 0.5, EV.s1_win + 0.75, t)) : 0;
  const { c } = sitAtDesk(W, 'manamas', 'room', t, face, {
    typing: 0.35, mouseFlip: true, click: true, lean: 10,
    head: [nod - 4, headTurn, 0],
    handL: thumb > 0 ? 'free' : undefined,
  });
  if (thumb > 0) {
    const p = mix(c.j.shL.rotation ? { shL: [-20, 0, 10], elL: [-60, 0, 0] } : {}, { shL: [-60, 0, 40], elL: [-95, 0, 0], haL: [0, 0, 0] }, thumb);
    for (const k of ['shL', 'elL', 'haL']) if (p[k]) c.j[k].rotation.set(p[k][0] * Math.PI / 180, p[k][1] * Math.PI / 180, p[k][2] * Math.PI / 180);
    c.setHands('thumb', 0.6);
  }
  const cam = W.cam(1, 'room_manamas');
  cam.eval([
    { t0: EV.s1_toRoom, t1: EV.s1_toHand, from: { p: [-0.9, 1.55, 1.2], l: [0.4, 1.15, -1.4], fov: 52 }, to: { p: [-0.75, 1.5, 0.9], l: [0.4, 1.15, -1.4], fov: 50 } },
    { t0: EV.s1_toHand, t1: EV.s1_toFace, from: { p: [-0.5, 1.22, -0.4], l: [0.17, 0.8, -1.16], fov: 42 }, to: { p: [-0.42, 1.15, -0.52], l: [0.17, 0.8, -1.16], fov: 32 }, ease: 'outCubic' },
    { t0: EV.s1_toFace, t1: EV.s1_win, from: { p: [0.2, 1.66, 0.45], l: [0.55, 1.5, -1.3], fov: 40 }, to: { p: [0.24, 1.64, 0.3], l: [0.55, 1.52, -1.3], fov: 37 } },
    // POV: monitor shows MENANG
    { t0: EV.s1_win, t1: EV.s1_win + 0.5, from: { p: [0.5, 1.55, -1.3], l: [0.55, 1.12, -0.83], fov: 50 }, to: { p: [0.52, 1.5, -1.22], l: [0.55, 1.12, -0.83], fov: 46 } },
    // front medium: thumbs up to camera
    { t0: EV.s1_win + 0.5, t1: sc.end, from: { p: [-0.6, 1.62, 0.95], l: [0.45, 1.3, -1.4], fov: 46 }, to: { p: [-0.5, 1.6, 0.75], l: [0.45, 1.3, -1.4], fov: 44 }, ease: 'outCubic' },
  ], t);
  out.views.push({ camera: cam.cam });
  out.exposure = 1.08;
  out.ambient = 1.25;
  out.grade = { vignette: 0.34, tint: [1.04, 1.0, 0.95] };
  out.bloom = { strength: 0.25, threshold: 0.9 };
  // comedic label on the upside-down mouse insert
  if (t >= EV.s1_toHand + 0.35 && t < EV.s1_toFace) {
    out.overlay = (ctx) => {
      const k = outBack(clamp((t - EV.s1_toHand - 0.35) / 0.2));
      blockText(ctx, 'TERBALIK?!', 540, 520, 92, '#ff5a5a', { scale: k, rot: -0.06 });
    };
  }
  return out;
}
