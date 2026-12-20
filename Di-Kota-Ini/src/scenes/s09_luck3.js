// SCENE 09 — KEBERUNTUNGAN #3: "aku salah pencet tombol, malah berhasil menjinakkan Spike."
// A) ECU timer Spike 0:07 berkedip  B) IRL: Manamas panik di booth  C) ECU keyboard: salah pencet E
// D) in-game: progres menjinakkan  E) "SPIKE DIJINAKKAN"  F) arena meledak, Manamas bingung.
import * as THREE from 'three';
import { EV, SCENES } from '../timeline/timeline.js';
import { POSES, FACES, combine } from '../animations/poses.js';
import { clamp, outCubic, outBack, inOutCubic, pulse, snoise } from '../animations/easing.js';
import { blockText, sitAtDesk, project } from './helpers.js';
import { setupMap, soldier, gameFx, drawHUD } from './game.js';
import { arenaTeam, arenaMood } from './s06_tournament.js';
import { STAGE_Y } from '../environments/arena.js';

const PI = Math.PI;
const v = new THREE.Vector3();

const SPK = [-0.6, 0, -4.2], SR = 0.35;
const N = [Math.sin(SR), 0, Math.cos(SR)];        // arah layar spike
const T = [Math.cos(SR), 0, -Math.sin(SR)];       // tegak lurus
const at = (n, tt, y) => [SPK[0] + N[0] * n + T[0] * tt, y, SPK[2] + N[2] * n + T[2] * tt];

export function spikeSeconds(t, sc) { return Math.max(0, Math.ceil(7 - (t - sc.start) * 0.9)); }

export default function s09(t, W, sc) {
  const out = { exposure: 1.0, ambient: 0.55, ambientColor: '#fff4e0', bloom: { strength: 0.25, threshold: 0.9 }, grade: { vignette: 0.3, sat: 1.08 } };
  const beep = (t * 2.2) % 1 < 0.18; // ~2.2 beeps/s, deterministik
  const defused = t >= EV.s9_done;
  const secs = defused ? Math.max(0, Math.ceil(7 - (EV.s9_done - sc.start) * 0.9)) : spikeSeconds(t, sc);
  let overlay = null;

  // ------------------------------------------------ IRL (arena) shots: panic + keys, and final eruption
  if ((t >= EV.s9_panic && t < EV.s9_defuse) || t >= EV.s9_arena) {
    W.show('arena');
    const A = W.env.arena;
    const erupt = t >= EV.s9_arena;
    arenaMood(W, t, erupt ? 1.0 : 0.55, erupt ? 'win' : 'final');
    if (erupt) A.confetti.update(t - EV.s9_arena);
    const pressK = clamp((t - EV.s9_keys - 0.25) / 0.12);
    const faceM = erupt ? { ...FACES.confused, lookX: 0.5 } : t < EV.s9_keys ? FACES.panic : { ...FACES.panic, eyeOpen: 1.1, mouthOpen: 0.5 };
    const tense = { ...FACES.worried, brAng: -0.6 };
    arenaTeam(W, t, { manamas: faceM, manazi: erupt ? FACES.excited : tense, manabud: erupt ? FACES.excited : tense, manaceng: erupt ? FACES.surprised : FACES.focused, manandra: erupt ? FACES.happy : FACES.focused },
      { manamas: { typing: erupt ? 0 : 0.9, lean: erupt ? 0 : 20, handL: 'free', head: erupt ? [-4, 18, 8] : [-6 + snoise(t * 8, 1) * 6, snoise(t * 6, 2) * 14, 0] } });
    const c = W.allChars.manamas;
    // left hand: flail (panic) → index finger on "E"
    const kb = A.booths.manamas.keyboard;
    const key = A.keyE;
    const keyMat = key.material;
    const press = t >= EV.s9_keys && !erupt;
    keyMat.emissive.set(press && pressK > 0.5 ? '#7dfcf0' : '#f3c12c');
    keyMat.emissiveIntensity = press && pressK > 0.5 ? 2.2 : 0.25;
    key.position.y = 0.03 - (press ? pressK * 0.008 : 0);
    const kp = key.getWorldPosition(v.clone());
    if (erupt) {
      c.reach('L', W.env.arena.group.localToWorld(v.set(0.22, STAGE_Y + 1.15, -0.25)), new THREE.Vector3(1, -1, 0), [0, 0, 0]);
      c.setHands('open', 0.5);
    } else if (t < EV.s9_keys) {
      const fl = W.env.arena.group.localToWorld(v.set(0.28 + Math.sin(t * 19) * 0.07, STAGE_Y + 1.02 + Math.sin(t * 23) * 0.06, -0.2));
      c.reach('L', fl, new THREE.Vector3(1, -1, -0.5), [0, -50, 0]);
      c.setHands('open', 0.5);
    } else {
      const hover = 1 - pressK;
      c.reach('L', kp.clone().add(v.set(0.03, 0.06 + hover * 0.06, -0.1)), new THREE.Vector3(0.6, -1, -0.6), [-20, -70, -10]);
      c.setHands('point', 0.5);
    }
    const cam = W.cam(0, 'arena');
    if (erupt) {
      const k = clamp((t - EV.s9_arena) / 0.6);
      cam.set([2.2, 5.6 - k * 0.3, 14.5 - k * 0.8], [0, 2.9, -3], 58, 0);
      out.grade = { vignette: 0.25, sat: 1.15, flash: Math.max(0, 0.5 - (t - EV.s9_arena) * 2.5) };
      out.bloom = { strength: 0.42, threshold: 0.82, radius: 0.5 };
      out.ambient = 0.4; out.ambientColor = '#8aa0ff';
      } else if (t < EV.s9_keys) {
      // panic close-up, monitor bathing his face red
      const sh = 0.01;
      cam.set([0.05 + snoise(t * 25, 3) * sh, STAGE_Y + 1.95, 1.95], [0, STAGE_Y + 1.3, -0.56], 40, snoise(t * 3, 5) * 0.04);
      out.grade = { vignette: 0.45, tint: beep ? [1.25, 0.85, 0.85] : [1.08, 0.95, 0.95], sat: 1.1 };
      out.ambient = 0.35; out.ambientColor = '#ff8a8a';
    } else {
      // keyboard ECU from his left side: finger hovering then pressing E
      const g = W.env.arena.group;
      const kl = g.worldToLocal(kp.clone());
      const k = clamp((t - EV.s9_keys) / (EV.s9_defuse - EV.s9_keys));
      cam.set([kl.x + 0.5 - k * 0.04, kl.y + 0.42, kl.z + 0.5], [kl.x, kl.y - 0.04, kl.z - 0.04], 30 - k * 4);
      out.grade = { vignette: 0.45, tint: beep ? [1.2, 0.9, 0.9] : [1.05, 0.97, 0.97] };
      out.ambient = 0.3; out.ambientColor = '#ffb0b0';
      out.exposure = 0.8; out.bloom = { strength: 0.2, threshold: 0.97, radius: 0.3 };
      const kpos = kp.clone();
      overlay = (ctx) => {
        const P = project(kpos, cam.cam);
        const a = clamp((t - EV.s9_keys - 0.2) * 6);
        const pop = outBack(clamp((t - EV.s9_keys - 0.2) * 4));
        ctx.save(); ctx.globalAlpha = a;
        ctx.strokeStyle = '#7dfcf0'; ctx.lineWidth = 10; ctx.shadowColor = '#7dfcf0'; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.arc(P.x, P.y, 70 * pop, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(P.x + 50, P.y - 50); ctx.lineTo(P.x + 150, P.y - 260); ctx.stroke();
        ctx.restore();
        blockText(ctx, 'TOMBOL E', Math.min(860, P.x + 150), P.y - 320, 78, '#7dfcf0', { alpha: a, scale: pop });
        blockText(ctx, '(maksudnya mau lompat)', 540, 1170, 46, '#ffffff', { alpha: clamp((t - EV.s9_keys - 0.45) * 6) });
      };
    }
    out.views = [{ camera: cam.cam, background: W.sky.night }];
    out.overlay = overlay;
    W.scene.fog = new THREE.FogExp2('#120c2a', 0.012);
    return out;
  }

  // ------------------------------------------------ in-game shots
  const M = setupMap(W, t);
  gameFx(W);
  const coreM = M.spike.userData.core.material;
  if (defused) { coreM.emissive.set('#22ff77'); coreM.color.set('#3dff8a'); M.spikeLight.color.set('#3dff8a'); }
  else { coreM.emissiveIntensity = beep ? 1.6 : 0.7; }
  M.spikeLight.intensity = defused ? 2 : (beep ? 3 : 1.2);
  M.spikeTex.redraw({ s: secs, state: defused ? 'defused' : 'armed', blink: beep ? 1 : 0 });
  const cam = W.cam(0, 'gamemap');
  let prog = null;
  if (t < EV.s9_panic) {
    // ECU of the spike screen, slow push-in
    const k = clamp((t - sc.start) / (EV.s9_panic - sc.start));
    cam.set(at(1.0 - k * 0.15, 0.06, 0.42 - k * 0.03), at(0.2, 0, 0.21), 30 - k * 4);
    out.bloom = { strength: 0.22, threshold: 0.95, radius: 0.4 };
  } else {
    // Manamas kneels at the spike; hand on it while the defuse bar fills
    const kneel = combine(POSES.stand, { hy: -0.36, hipR: [-95, 0, 0], knR: [95, 0, 0], ftR: [0, 0, 0], hipL: [15, 0, 0], knL: [100, 0, 0], ftL: [-20, 0, 0], spine: [18, 0, 0], head: [12, 0, 0] });
    const c = soldier(W, 'manamas', at(0.62, 0.0, 0), PI + SR, t, { aim: 0, face: defused ? { ...FACES.surprised, lookY: -0.5 } : { ...FACES.panic, lookY: -0.6 }, extra: kneel, gun: false });
    c.reach('R', W.env.gamemap.group.localToWorld(v.set(...at(0.12, 0.05, 0.5))), new THREE.Vector3(-1, -1, 0), [0, 0, 0]);
    c.reach('L', W.env.gamemap.group.localToWorld(v.set(...at(0.15, -0.1, 0.48))), new THREE.Vector3(1, -1, 0), [0, 0, 0]);
    c.setHands('open', 'open');
    prog = clamp((t - EV.s9_defuse) / (EV.s9_done - EV.s9_defuse - 0.05));
    const k = clamp((t - EV.s9_defuse) / (EV.s9_arena - EV.s9_defuse));
    cam.set(at(0.2, 2.4 - k * 0.15, 1.05), at(0.35, 0, 0.55), 44 - k * 4);
    out.bloom = { strength: 0.2, threshold: 0.95, radius: 0.4 };
    if (defused) {
      out.grade = { vignette: 0.25, flash: Math.max(0, 0.6 - (t - EV.s9_done) * 3), sat: 1.15 };
      overlay = (ctx) => {
        const a = clamp((t - EV.s9_done) * 8);
        blockText(ctx, 'SPIKE', 540, 520, 120, '#46ff8a', { alpha: a, scale: 0.7 + 0.3 * outBack(clamp((t - EV.s9_done) * 4)) });
        blockText(ctx, 'DIJINAKKAN', 540, 640, 100, '#ffffff', { alpha: a, scale: 0.7 + 0.3 * outBack(clamp((t - EV.s9_done) * 4 - 0.2)) });
      };
    }
  }
  out.views = [{ camera: cam.cam, background: W.sky.game }];
  out.overlay = (ctx) => {
    drawHUD(ctx, { t, feed: [{ k: 'MANAZI', v: 'MUSUH' }, { k: 'MANACENG', v: 'MUSUH' }], cross: false, spike: !defused, timer: 'AMAN', prog: prog === null ? null : prog, score: defused ? ['13', '12'] : ['12', '12'] });
    if (overlay) overlay(ctx);
  };
  W.scene.fog = new THREE.Fog('#f4e8d0', 30, 90);
  return out;
}
