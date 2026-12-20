// SCENE 02 — MENGAJARI BOLA
// Manamas duduk bersila, mendemonstrasikan cara bergelinding dengan bola oranye
// kepada bola biru yang tetap diam. Insert low-angle, reaction close-up.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES, combine, mix, poseTrack } from '../animations/poses.js';
import { track, pulse, clamp, invLerp, snoise, outCubic } from '../animations/easing.js';

const v = new THREE.Vector3();
export const FLOOR = { me: [-0.05, 0, -0.25], ballA0: [-0.32, 0.13, 0.45], ballB: [0.3, 0.13, 0.3] };

/** posisi bola A yang menggelinding (deterministik): kembali x, sudut */
export function ballRoll(t, t0, x0, dist = 1.9, dur = 1.25) {
  if (t < t0) return { x: x0, ang: 0, speed: 0 };
  const k = clamp((t - t0) / dur);
  const e = outCubic(k);
  return { x: x0 + dist * e, ang: -(dist * e) / 0.13, speed: (1 - k) * (1 - k) };
}

/** pose Manamas duduk bersila di lantai */
export function floorPose(extra = {}) {
  return combine(POSES.floorSit, { seatY: 0.16 }, extra);
}

export function setupFloor(W, t, { trophy = false, ramp = false } = {}) {
  W.show('room_manamas');
  const R = W.env.room_manamas;
  const A = R.anchors;
  A.trophy.visible = trophy;
  A.ramp.visible = ramp;
  A.phone.position.set(-0.78, 0.034, 0.42); A.phone.rotation.set(-Math.PI / 2, 0, 0.5);
  A.mouse.position.set(0.17, 0.74, -1.15); A.mouse.rotation.set(0, Math.PI, 0);
  R.monTex.redraw({ mode: 'desktop' });
  A.headphones.visible = true;
  return A;
}

export default function s02(t, W, sc) {
  const A = setupFloor(W, t);
  const x0 = FLOOR.ballA0[0];
  const roll = ballRoll(t, EV.s2_roll, x0);
  A.ballA.position.set(roll.x, 0.13, FLOOR.ballA0[2]);
  A.ballA.rotation.set(0, 0, roll.ang);
  A.ballB.position.set(...FLOOR.ballB);
  A.ballB.rotation.set(0, 0.4, 0);

  const c = W.put('manamas', 'room_manamas', FLOOR.me, 0.08);
  // pose timeline
  const tPush = EV.s2_roll;
  const base = floorPose();
  const lookBall = { head: [12, -18, 0] };
  const pointing = EV.s2_point;
  let pose = combine(base, lookBall);
  // demonstration: lean forward, push ball A with right hand
  const lean = track([[sc.start, 4], [tPush - 0.35, 14, 'inOutSine'], [tPush - 0.12, 8, 'outQuad'], [tPush + 0.15, 22, 'outCubic'], [tPush + 0.7, 10, 'inOutCubic']], t);
  pose.spine = [lean, 0, 0];
  // head follows the rolling ball, then turns to student ball
  const followX = roll.x;
  const headYaw = t < tPush ? -18 : (t < tPush + 1.0 ? -18 - (followX - x0) * 22 : track([[tPush + 1.0, -18 - 1.9 * 22 * 0.92], [tPush + 1.4, 12]], t));
  pose.head = [12, clamp(headYaw, -60, 40), 0];
  // head tilt (disappointed) during reaction
  if (t > EV.s2_toReact) pose.head = [8 + pulse(t, EV.s2_toReact + 0.1, 0.5) * 4, 10, track([[EV.s2_toReact, 0], [EV.s2_toReact + 0.35, 14, 'outBack']], t)];
  let face = t < tPush ? FACES.innocent : t < EV.s2_point ? { ...FACES.happy, lookX: -0.3, lookY: -0.6 } : t < EV.s2_toReact ? { ...FACES.focused, lookY: -0.7, lookX: 0.2 } : FACES.disappointed;
  if (t > EV.s2_toReact + 0.9) face = { ...FACES.disappointed, eyeOpen: 0.55 };
  W.act('manamas', pose, face, t);
  // right hand: on ball A until push, follows briefly, then back to knee
  const g = W.env.room_manamas.group;
  if (t < tPush + 0.25) {
    const bx = t < tPush ? x0 - 0.12 + track([[tPush - 0.35, -0.06], [tPush - 0.12, -0.12], [tPush, 0]], t) : roll.x - 0.12;
    c.reach('R', g.localToWorld(v.set(bx, 0.18, FLOOR.ballA0[2] - 0.02)), new THREE.Vector3(-0.5, 0.3, -1), [0, 80, -30]);
    c.setHands(0.3, 0.2);
  }
  // pointing at the student ball, then along the path (teacher)
  if (t >= EV.s2_point - 0.2) {
    const k = clamp(invLerp(EV.s2_point - 0.2, EV.s2_point + 0.1, t));
    const sweep = Math.sin(clamp((t - EV.s2_point) / 0.9) * Math.PI) * 0.45;
    const tgt = g.localToWorld(v.set(FLOOR.ballB[0] - 0.15 + sweep, 0.45, FLOOR.ballB[2] + 0.05));
    if (t < EV.s2_toReact + 0.3) {
      c.reach('L', tgt, new THREE.Vector3(0.5, -0.4, -1), [0, 0, 0]);
      c.setHands('point', 0.25);
    }
  }
  if (t > EV.s2_toReact + 0.3) {
    // hand drops to knee, small sigh
    c.reach('L', g.localToWorld(v.set(FLOOR.me[0] + 0.25, 0.32, FLOOR.me[2] + 0.35)), null, [0, -60, 0]);
    c.reach('R', g.localToWorld(v.set(FLOOR.me[0] - 0.25, 0.32, FLOOR.me[2] + 0.35)), null, [0, 60, 0]);
    c.setHands(0.4, 0.4);
  }

  const cam = W.cam(0, 'room_manamas');
  cam.eval([
    // medium: Manamas + both balls (establish geography)
    { t0: sc.start, t1: EV.s2_toInsert, from: { p: [0.25, 1.5, 2.15], l: [0.1, 0.55, -0.05], fov: 52 }, to: { p: [0.4, 1.42, 2.05], l: [0.25, 0.52, 0.0], fov: 50 } },
    // insert: low angle behind the student ball, Manamas pointing
    { t0: EV.s2_toInsert, t1: EV.s2_toReact, from: { p: [0.5, 0.42, 1.25], l: [0.1, 0.62, -0.25], fov: 54 }, to: { p: [0.48, 0.42, 1.18], l: [0.08, 0.64, -0.25], fov: 52 } },
    // reaction close-up (comedic silence)
    { t0: EV.s2_toReact, t1: sc.end, from: { p: [0.1, 1.05, 1.35], l: [-0.05, 0.85, -0.2], fov: 46 }, to: { p: [0.1, 1.02, 1.2], l: [-0.05, 0.85, -0.2], fov: 42 }, ease: 'outCubic' },
  ], t);
  return { views: [{ camera: cam.cam }], exposure: 1.08, ambient: 1.25, bloom: { strength: 0.22, threshold: 0.9 }, grade: { vignette: 0.34, tint: [1.04, 1.0, 0.95] } };
}
