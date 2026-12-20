// SCENE 04 — AJAKAN BERMAIN
// Manamas memakai headset → split-screen sinematik dengan Manazi di kamarnya.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES } from '../animations/poses.js';
import { clamp, invLerp, outCubic, pulse, track, snoise } from '../animations/easing.js';
import { sitAtDesk, gesture, gw } from './helpers.js';
import { webcam, drawStripUI } from './voice.js';

export function manamasAtDesk(W, t, extra = {}) {
  const A = W.env.room_manamas.anchors;
  A.headphones.visible = false; A.trophy.visible = false; A.ramp.visible = false;
  A.ballA.position.set(1.57, 0.13, 0.45); A.ballB.position.set(0.3, 0.13, 0.3);
  A.phone.position.set(-0.2, 0.745, -0.7); A.phone.rotation.set(-Math.PI / 2, 0, 0.3);
  return A;
}

export default function s04(t, W, sc) {
  W.show('room_manamas', 'room_manazi');
  manamasAtDesk(W, t);
  W.env.room_manamas.monTex.redraw({ mode: 'voice', members: ['manazi', 'manamas'], speaking: null });
  W.env.room_manazi.monTex.redraw({ mode: 'voice', members: ['manazi', 'manamas'] });

  // ---------------- Manamas
  const hs = clamp(invLerp(sc.start, sc.start + 0.4, t));
  const noob = gw(t, C.c04c.s - 0.05, C.c04c.e + 0.25);
  let faceM = t < C.c04b.s ? FACES.innocent : t < C.c04c.s ? { ...FACES.surprised, mouthOpen: 0 } : t < C.c04d.s ? FACES.worried : t < C.c04d.s + 0.8 ? { ...FACES.confused, smile: 0 } : { ...FACES.innocent, smile: 0.35 };
  const slide = 1 - outCubic(clamp((t - sc.start) / 0.3));
  const nodM = t > C.c04d.s + 0.9 ? pulse(t, C.c04d.s + 0.9, 0.4) * 9 + pulse(t, C.c04d.s + 1.3, 0.4) * 7 : 0;
  const { c: m } = sitAtDesk(W, 'manamas', 'room', t, faceM, { typing: 0.2, head: [-2 + nodM, 0, noob * 10], hands: hs < 1 ? 'free' : undefined, handR: noob > 0 ? 'free' : undefined });
  m.root.position.x += slide * 0.45;
  W.env.room_manamas.anchors.chair.position.x = 0.55 + slide * 0.45;
  m.setHeadset(t > sc.start + 0.2);
  if (hs < 1) gesture(m, POSES.headphonesOn, 1 - hs);
  if (noob > 0) gesture(m, POSES.pointSelfR, noob);

  // ---------------- Manazi (energetic, confident)
  const pump = gw(t, C.c04b.s - 0.08, C.c04b.e + 0.2, 0.15);
  const relax = gw(t, C.c04d.s - 0.1, sc.end + 1);
  const faceZ = t < C.c04b.s ? FACES.confident : t < C.c04c.s ? FACES.excited : t < C.c04d.s ? { ...FACES.confident, brL: 0.6, smirk: 0.3 } : FACES.confident;
  const { c: z } = sitAtDesk(W, 'manazi', 'room', t, faceZ, { typing: 0.9, lean: 14 - relax * 22, head: [-6 - relax * 4, 0, 0], handR: pump > 0 || relax > 0 ? 'free' : undefined, handL: relax > 0 ? 'free' : undefined });
  z.setHeadset(true);
  if (pump > 0) gesture(z, { ...POSES.fistPumpR, elR: [-125 + Math.sin(t * 18) * 15, 0, 0] }, pump);
  if (relax > 0) {
    gesture(z, POSES.thumbUpR, relax);
    gesture(z, { shL: [-40, 0, 30], elL: [-70, -30, 0], haL: [0, -60, 0], handL: 'open' }, relax);
    z.j.haL.rotation.z += Math.sin(t * 6) * 0.25 * relax; // calm "santai" wave
  }

  // ---------------- views
  const k = outCubic(clamp((t - EV.s4_split) / 0.35));
  const views = [];
  const camM = W.cam(0, 'room_manamas');
  if (t < EV.s4_split + 0.4) {
    camM.eval([{ t0: sc.start, t1: EV.s4_split, from: { p: [-0.45, 1.62, 0.7], l: [0.5, 1.32, -1.45], fov: 48 }, to: { p: [-0.3, 1.6, 0.45], l: [0.5, 1.35, -1.45], fov: 46 } }], t);
  }
  if (t >= EV.s4_split) {
    const camZ = webcam(W, 1, 'manazi', t, { fov: 50, side: -0.75 });
    const cm = webcam(W, 0, 'manamas', t, { fov: 50, side: 0.75 });
    views.push({ camera: camZ, rect: [0, 0.5 + 0.5 * (1 - k), 1, 0.5] });
    views.push({ camera: cm, rect: [0, 0, 1, 1 - 0.5 * k] });
  } else views.push({ camera: camM.cam });
  const rects = { manazi: [0, 0.5 + 0.5 * (1 - k), 1, 0.5], manamas: [0, 0, 1, 1 - 0.5 * k] };
  return {
    views, exposure: 1.0, ambient: 0.75, bloom: { strength: 0.22, threshold: 0.95 }, grade: { vignette: 0.3 },
    overlay: t >= EV.s4_split ? (ctx) => drawStripUI(ctx, t, rects, { joins: { manazi: EV.s4_split }, toastFrom: 999 }) : null,
  };
}
