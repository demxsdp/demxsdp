// SCENE 11 — PENUTUP: "Kata orang, keberuntungan bukanlah skill. Ya, aku setuju.
// Makanya sampai sekarang aku masih ngajarin bola bergelinding."
// A) MATCH CUT ke komposisi S02 (trofi tergeletak di pojok)  B) "Ya, aku setuju" — angguk + pasang tanjakan
// C) menunjuk bola biru  D) INSERT: bola menggelinding NAIK tanjakan sendiri  E) angguk bangga → jeda → hitam.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES, combine } from '../animations/poses.js';
import { track, pulse, clamp, invLerp, snoise, outCubic, inOutCubic, inOutSine } from '../animations/easing.js';
import { FLOOR, floorPose, setupFloor } from './s02_ball.js';

const v = new THREE.Vector3();
const RAMP = [0.56, 0, 0.42];         // posisi akhir tanjakan (ujung rendah dekat bola biru)
const BALL0 = [0.08, 0.13, 0.42];     // bola biru di kaki tanjakan

/** posisi bola di sepanjang tanjakan, s = 0..1 (lokal ruang) */
function ballOnRamp(ramp, s) {
  const { angle: ang, len, h } = ramp.userData;
  const r = 0.13;
  // pusat papan (lokal tanjakan): (0, h/2 + 0.008); permukaan atas + normal * r
  const n = [-Math.sin(ang), Math.cos(ang)];
  const along = -len / 2 + 0.05 + s * (len - 0.12);
  const top = [along * Math.cos(ang) + n[0] * (0.0125 + r), h / 2 + 0.008 + along * Math.sin(ang) + n[1] * (0.0125 + r)];
  return [RAMP[0] + top[0], top[1], RAMP[2]];
}

export default function s11(t, W, sc) {
  const A = setupFloor(W, t, { trophy: true, ramp: true });
  const g = W.env.room_manamas.group;
  // trofi dilempar ke pojok, tergeletak miring
  A.trophy.position.set(-0.4, 0.14, -0.66);
  A.trophy.rotation.set(0.25, 0.9, Math.PI / 2 - 0.08);
  A.ballA.position.set(-1.1, 0.13, 0.95); A.ballA.rotation.set(0, 0, 0.6);

  // ---------------- tanjakan: diletakkan di "Ya, aku setuju"
  const tPlace0 = EV.s11_ramp + 0.35, tPlace1 = tPlace0 + 0.7;
  const pk = inOutCubic(clamp((t - tPlace0) / (tPlace1 - tPlace0)));
  A.ramp.position.set(RAMP[0] - (1 - pk) * 0.45, (1 - pk) * 0.3 + Math.sin(pk * Math.PI) * 0.06, RAMP[2] - (1 - pk) * 0.25);
  A.ramp.rotation.set(0, (1 - pk) * 0.6, 0);
  A.ramp.visible = t >= tPlace0 - 0.05;

  // ---------------- bola biru: diam … lalu menggelinding naik sendiri
  const tUp0 = EV.s11_climb, tUp1 = EV.s11_climb + 1.35;
  const roll = clamp((t - tUp0) / (tUp1 - tUp0));
  const ru = inOutSine(roll);
  let bp;
  if (t < tUp0) bp = BALL0;
  else {
    // fase 1: maju di lantai sampai menyentuh papan, fase 2: naik papan
    const s0 = ballOnRamp(A.ramp, 0);
    if (ru < 0.15) { const k = ru / 0.15; bp = [BALL0[0] + (s0[0] - BALL0[0]) * k, BALL0[1] + (s0[1] - BALL0[1]) * k, BALL0[2]]; }
    else bp = ballOnRamp(A.ramp, (ru - 0.15) / 0.85);
  }
  // wobble kecil di puncak (berhenti tepat di ujung atas)
  const settle = t > tUp1 ? Math.sin((t - tUp1) * 18) * Math.exp(-(t - tUp1) * 6) * 0.006 : 0;
  A.ballB.position.set(bp[0] + settle, bp[1], bp[2]);
  A.ballB.rotation.set(0, 0.4, -(bp[0] - BALL0[0]) / 0.13);

  // ---------------- Manamas
  const c = W.put('manamas', 'room_manamas', FLOOR.me, 0.08);
  let pose = combine(floorPose(), { head: [8, -10, 0] });
  let face = { ...FACES.neutral, lookX: 0.3, lookY: -0.3 };
  // A: mendengar "kata orang" — kepala miring berpikir
  if (t < EV.s11_ramp) {
    const k = clamp((t - sc.start) / 0.8);
    pose.head = [4, -6, k * 9];
    face = { ...FACES.focused, lookY: 0.2, lookX: -0.2, brAng: 0.2 };
  } else if (t < EV.s11_point) {
    // B: "Ya, aku setuju" — angguk tulus
    const nod = pulse(t, C.c11b.s + 0.25, 0.32) * 12 + pulse(t, C.c11b.s + 0.62, 0.3) * 9;
    pose.head = [6 + nod, 0, 0];
    pose.spine = [14 * Math.sin(pk * Math.PI) + 8, 0, 0];
    face = { ...FACES.serious, smile: 0.2, eyeOpen: 0.75 };
  } else if (t < EV.s11_react) {
    // C/D: menunjuk & mengawasi muridnya
    pose.head = [14, 14, 0];
    face = t < EV.s11_climb ? { ...FACES.focused, lookY: -0.5, lookX: 0.4 } : { ...FACES.surprised, lookY: -0.4, lookX: 0.5, mouthOpen: 0.25 };
  } else {
    // E: angguk bangga, lalu diam (jeda komedi)
    const n1 = pulse(t, EV.s11_react + 0.2, 0.45) * 10 + pulse(t, EV.s11_react + 0.75, 0.45) * 8;
    pose.head = [2 + n1, 0, 0];
    pose.spine = [-4, 0, 0];
    face = { ...FACES.proud };
  }
  W.act('manamas', pose, face, t);
  // hands
  if (t >= EV.s11_ramp && t < tPlace1 + 0.15) {
    // carry & place the ramp
    const rp = A.ramp.position;
    c.reach('L', g.localToWorld(v.set(rp.x + 0.25, rp.y + 0.16, rp.z - 0.12)), new THREE.Vector3(0.5, -1, -0.5), [0, -60, 0]);
    c.reach('R', g.localToWorld(v.set(rp.x - 0.3, rp.y + 0.1, rp.z - 0.12)), new THREE.Vector3(-0.5, -1, -0.5), [0, 60, 0]);
    c.setHands('grip', 'grip');
  } else if (t >= EV.s11_point - 0.15 && t < EV.s11_react) {
    // teacher pointing along the ramp ("ayo, naik!")
    const sw = Math.sin(clamp((t - EV.s11_point) / 0.7) * Math.PI) * 0.25;
    c.reach('L', g.localToWorld(v.set(0.25 + sw, 0.45, 0.5)), new THREE.Vector3(0.5, -0.4, -1), [0, 0, 0]);
    c.setHands('point', 0.3);
  } else {
    c.reach('L', g.localToWorld(v.set(FLOOR.me[0] + 0.25, 0.32, FLOOR.me[2] + 0.35)), null, [0, -60, 0]);
    c.reach('R', g.localToWorld(v.set(FLOOR.me[0] - 0.25, 0.32, FLOOR.me[2] + 0.35)), null, [0, 60, 0]);
    c.setHands(0.4, 0.4);
  }

  // ---------------- cameras
  const cam = W.cam(0, 'room_manamas');
  cam.eval([
    // A: MATCH CUT — komposisi persis S02 pembuka, lalu dolly pelan; trofi terlihat di pojok kiri
    { t0: sc.start, t1: EV.s11_ramp, from: { p: [0.25, 1.5, 2.15], l: [0.1, 0.55, -0.05], fov: 52 }, to: { p: [0.15, 1.4, 1.95], l: [0.0, 0.55, -0.1], fov: 50 } },
    // B: medium depan saat setuju & memasang tanjakan
    { t0: EV.s11_ramp, t1: EV.s11_point, from: { p: [0.75, 1.3, 2.25], l: [0.32, 0.5, 0.0], fov: 52 }, to: { p: [0.72, 1.25, 2.15], l: [0.32, 0.5, 0.0], fov: 50 } },
    // C: menunjuk — sudut rendah dari belakang bola (callback insert S02)
    { t0: EV.s11_point, t1: EV.s11_insert, from: { p: [1.25, 0.95, 2.05], l: [0.35, 0.45, 0.05], fov: 50 }, to: { p: [1.2, 0.9, 1.95], l: [0.35, 0.45, 0.05], fov: 48 } },
    // D: INSERT — samping rendah, bola naik tanjakan sendiri
    { t0: EV.s11_insert, t1: EV.s11_react, from: { p: [1.45, 0.62, 2.1], l: [0.5, 0.1, 0.3], fov: 38 }, to: { p: [1.4, 0.6, 2.0], l: [0.55, 0.12, 0.3], fov: 36 }, handheld: 0.001 },
    // E: close-up angguk bangga (callback reaction S02), statis untuk jeda komedi
    { t0: EV.s11_react, t1: sc.end, from: { p: [0.1, 1.05, 1.6], l: [-0.05, 0.85, -0.2], fov: 46 }, handheld: 0.0015 },
  ], t);
  const out = { views: [{ camera: cam.cam }], exposure: 1.08, ambient: 1.25, bloom: { strength: 0.22, threshold: 0.9 }, grade: { vignette: 0.34, tint: [1.04, 1.0, 0.95] } };
  if (t >= EV.s11_black) out.blackout = true;
  return out;
}
