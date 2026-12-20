// SCENE 03 — PESAN DARI MANAZI
// ECU ponsel bergetar → Manamas mengambil ponsel → OTS layar chat →
// lompat berdiri & lari ke komputer (whip pan / tracking).
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES, combine, mix, walkCycle } from '../animations/poses.js';
import { track, pulse, clamp, invLerp, snoise, outCubic, inOutCubic, spring } from '../animations/easing.js';
import { FLOOR, floorPose, setupFloor } from './s02_ball.js';

const v = new THREE.Vector3(), v2 = new THREE.Vector3();
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const PHONE_FLOOR = [-0.78, 0.034, 0.42];

export default function s03(t, W, sc) {
  const A = setupFloor(W, t);
  const g = W.env.room_manamas.group;
  const R = W.env.room_manamas;
  A.ballA.position.set(1.57, 0.13, 0.45); A.ballA.rotation.set(0, 0, -1.9 / 0.13 * 0.98);
  A.ballB.position.set(0.3, 0.13, 0.3); A.ballB.rotation.set(0, 0.4, 0);
  R.phoneTex.redraw({ mode: t >= EV.s3_buzz ? 'notif' : 'lock' });

  const tPick = EV.s3_pickup;
  const tRun = EV.s3_run;
  const c = W.allChars.manamas;
  // ------------------------------------------------ body
  let rootPos = [...FLOOR.me], rotY = 0.08;
  let pose;
  let face;
  if (t < tRun - 0.12) {
    pose = floorPose({ spine: [6, 0, 0] });
    const lookPhone = clamp(invLerp(EV.s3_buzz + 0.5, EV.s3_buzz + 0.75, t));
    pose.head = [8 + lookPhone * 6, -32 * lookPhone, -6 * lookPhone];
    if (t > tPick - 0.25) {
      const k = clamp(invLerp(tPick - 0.25, tPick + 0.15, t));
      pose.spine = [6 + k * 18 * (1 - clamp(invLerp(tPick + 0.15, tPick + 0.5, t))), -12 * k * (1 - clamp(invLerp(tPick + 0.15, tPick + 0.5, t))), 0];
    }
    if (t > tPick + 0.2) pose.head = [12, 0, 0];
    face = t < EV.s3_buzz + 0.5 ? FACES.disappointed : t < tPick + 0.3 ? FACES.surprised : t < C.c03c.s ? { ...FACES.surprised, mouthOpen: 0.2, lookY: -0.4 } : { ...FACES.excited, lookY: -0.4 };
  } else {
    // stand up (anticipation) and run toward the desk
    const k = t - (tRun - 0.12);
    const standK = clamp(k / 0.25);
    const runD = Math.max(0, k - 0.22) * 3.4;
    const dir = new THREE.Vector3(1, 0, -0.3).normalize();
    rootPos = [FLOOR.me[0] + dir.x * runD, 0, FLOOR.me[2] + dir.z * runD];
    rotY = THREE.MathUtils.lerp(0.08, Math.atan2(dir.x, dir.z), clamp(k / 0.2));
    const squat = combine(floorPose(), { spine: [25, 0, 0] });
    const run = walkCycle(runD / 1.1, 1, { run: true });
    pose = k < 0.08 ? squat : standK < 1 ? mix(squat, combine(POSES.stand, { sq: -0.08 }), standK) : combine(run, { handL: 'grip' });
    pose.sq = k < 0.1 ? 0.12 * (k / 0.1) : pose.sq || 0;
    face = { ...FACES.excited, mouthOpen: 0.3 };
  }
  W.put('manamas', 'room_manamas', rootPos, rotY);
  W.act('manamas', pose, face, t);

  // ------------------------------------------------ phone handling
  const ph = A.phone;
  if (t < tPick - 0.02) {
    const buzz = t >= EV.s3_buzz ? Math.sin(t * 95) * 0.0035 * (Math.sin(t * 7) > -0.2 ? 1 : 0) : 0;
    ph.position.set(PHONE_FLOOR[0] + buzz, PHONE_FLOOR[1] + Math.abs(buzz) * 0.5, PHONE_FLOOR[2]);
    ph.rotation.set(-Math.PI / 2, 0, 0.35 + buzz * 12);
    if (t > tPick - 0.3) {
      const kk = clamp(invLerp(tPick - 0.3, tPick, t));
      c.reach('R', g.localToWorld(v.set(PHONE_FLOOR[0], 0.06 + (1 - kk) * 0.12, PHONE_FLOOR[2] + 0.02)), null, [0, 60, 0]);
      c.setHands(0.4, 0.3);
    }
  } else {
    // hold position in front of face (root local), blend from floor
    const k = clamp(invLerp(tPick, tPick + 0.4, t));
    const hold = c.root.localToWorld(v.set(0.02, t < tRun ? 0.82 : 1.35, t < tRun ? 0.42 : 0.32));
    const floorW = g.localToWorld(v2.set(...PHONE_FLOOR));
    const pos = floorW.lerp(hold, inOutCubic(k));
    g.worldToLocal(pos);
    ph.position.copy(pos);
    ph.rotation.set(THREE.MathUtils.lerp(-Math.PI / 2, -1.05, k), THREE.MathUtils.lerp(0, Math.PI + rotY, k), THREE.MathUtils.lerp(0.35, 0, k));
    ph.rotation.order = 'YXZ';
    const pw = g.localToWorld(ph.position.clone());
    const side = new THREE.Vector3(0.055, 0, 0).applyQuaternion(c.root.quaternion);
    c.reach('R', pw.clone().sub(side), null, [0, 80, 0]);
    if (k > 0.5 && t < tRun) c.reach('L', pw.clone().add(side), null, [0, -80, 0]);
    c.setHands('grip', 'grip');
  }
  ph.rotation.order = t < tPick ? 'XYZ' : 'YXZ';

  // ------------------------------------------------ cameras
  const cam = W.cam(0, 'room_manamas');
  const shake = (tt) => (tt >= EV.s3_buzz && tt < EV.s3_buzz + 0.6 ? 0.006 : 0);
  cam.eval([
    { t0: sc.start, t1: EV.s3_buzz + 0.9, from: { p: [-0.74, 0.62, 0.98], l: [-0.78, 0.0, 0.38], fov: 40 }, to: { p: [-0.76, 0.55, 0.88], l: [-0.78, 0.0, 0.4], fov: 33 }, shake, ease: 'outCubic' },
    { t0: EV.s3_buzz + 0.9, t1: EV.s3_toPhoneECU, from: { p: [-0.75, 1.35, 1.95], l: [-0.3, 0.6, -0.1], fov: 50 }, to: { p: [-0.7, 1.3, 1.8], l: [-0.3, 0.65, -0.1], fov: 48 } },
    { t0: EV.s3_toPhoneECU, t1: tRun - 0.15, from: { p: [0.4, 1.4, 1.85], l: [-0.04, 0.95, -0.1], fov: 50 }, to: { p: [0.32, 1.35, 1.6], l: [-0.04, 1.0, -0.12], fov: 46 }, ease: 'outCubic' },
    // whip pan / tracking the run
    { t0: tRun - 0.15, t1: sc.end, from: { p: [-0.7, 1.35, 1.9], l: [-0.05, 0.8, -0.25], fov: 52 }, to: { p: [-0.2, 1.4, 1.85], l: [1.9, 0.9, -1.0], fov: 52 }, ease: 'inOutQuad' },
  ], t);
  const out = { views: [{ camera: cam.cam }], exposure: 1.08, ambient: 1.25, bloom: { strength: 0.22, threshold: 0.9 }, grade: { vignette: 0.34, tint: [1.04, 1.0, 0.95] } };
  return out;
}
