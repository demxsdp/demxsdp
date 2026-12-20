// SCENE 06 — TURNAMEN MENDADAK
// party santai → montage 5 kemenangan cepat (dengan PiP wajah datar Manamas)
// → MATCH CUT monitor kamar → monitor arena → dramatic reveal arena → reaction.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES } from '../animations/poses.js';
import { clamp, invLerp, outCubic, outBack, pulse, snoise, spring, inOutCubic } from '../animations/easing.js';
import { sitAtDesk, blockText, gesture, gw } from './helpers.js';
import { partyMembers, partyViews } from './s05_party.js';
import { drawStripUI, webcam } from './voice.js';
import { ROOM } from '../environments/rooms.js';
import { BOOTH_ORDER, STAGE_Y } from '../environments/arena.js';

const MONTAGE = ['manamas', 'manazi', 'manabud', 'manaceng', 'manamas'];

/** semua anggota duduk di booth arena (dipakai S06, S09) */
export function arenaTeam(W, t, faces = {}, opts = {}) {
  const A = W.env.arena;
  for (const who of BOOTH_ORDER) {
    const isM = who === 'manamas';
    const face = faces[who] || (isM ? FACES.confused : FACES.focused);
    const { c } = sitAtDesk(W, who, 'arena', t, face, { typing: isM ? 0.15 : 1.0, lean: isM ? 6 : 16, mouseFlip: isM, ...(opts[who] || {}) });
    c.setHeadset(true);
  }
  return A;
}

export function arenaMood(W, t, excite = 0.3, led = 'final', { cone = 0.07, spot = 1 } = {}) {
  const A = W.env.arena;
  A.cones.forEach((c) => { c.material.opacity = cone; });
  A.spots.forEach((s) => { if (s.userData.base === undefined) s.userData.base = s.intensity; s.intensity = s.userData.base * spot; });
  A.crowd.update(t, excite);
  A.ledTex.redraw({ mode: led });
  // slow sweeping spotlights
  A.spots.forEach((s, i) => {
    const a = t * (0.5 + i * 0.13) + i * 1.7;
    s.target.position.set(Math.sin(a) * 4, STAGE_Y, Math.cos(a * 0.7) * 2);
    A.cones[i].lookAt(A.group.localToWorld(s.target.position.clone()));
    A.cones[i].rotateX(-Math.PI / 2);
  });
  for (const who of BOOTH_ORDER) A.booths[who].tex.redraw({ mode: 'game', score: '12 - 12' });
}

export default function s06(t, W, sc) {
  const views = [];
  let overlay = null;
  const out = { exposure: 1.0, ambient: 0.7, bloom: { strength: 0.22, threshold: 0.95 }, grade: { vignette: 0.25 } };

  // ---------------------------------------------------------------- 1. casual 5 strips
  if (t < EV.s6_montage) {
    W.show('room_manamas', 'room_manazi', 'room_manabud', 'room_manaceng', 'room_manandra');
    const joins = { manazi: -1, manamas: -1, manabud: -1, manaceng: -1, manandra: -1 };
    partyMembers(W, t, { ...joins, manandra: EV.s5_andraIn }, { relaxed: true });
    const pv = partyViews(W, t, joins);
    out.views = pv.views;
    out.overlay = (ctx) => drawStripUI(ctx, t, pv.rects, { joins: {} });
    return out;
  }

  // ---------------------------------------------------------------- 2. montage of wins
  if (t < EV.s6_matchCut) {
    const seg = (EV.s6_matchCut - EV.s6_montage) / 5;
    const i = Math.min(4, Math.floor((t - EV.s6_montage) / seg));
    const lt = t - (EV.s6_montage + i * seg);
    const who = MONTAGE[i];
    W.show('room_' + who, 'room_manamas');
    partyMembers(W, t, { manazi: -1, manamas: -1, manabud: -1, manaceng: -1, manandra: -1 }, { relaxed: true });
    const won = lt > seg * 0.25;
    W.env['room_' + who].monTex.redraw({ mode: won ? 'win' : 'game', n: i + 1, score: `${12 + i} - ${3 + i}`, down: won });
    if (who !== 'manamas') W.env.room_manamas.monTex.redraw({ mode: won ? 'win' : 'game', n: i + 1, score: `${12 + i} - ${3 + i}` });
    // teammate celebrates harder each win
    if (who !== 'manamas' && won) {
      const c = W.allChars[who];
      gesture(c, i % 2 ? POSES.fistPumpR : { ...POSES.armsUp, shL: [-10, 0, 140 + Math.sin(t * 20) * 15], shR: [-10, 0, -140 - Math.sin(t * 20) * 15] }, 1);
      c.setFace({ ...FACES.excited });
    }
    // ECU monitor from the side (no occlusion), dutch angle alternating
    const cam = W.cam(0, 'room_' + who);
    const side = i % 2 ? -1 : 1;
    const push = outCubic(clamp(lt / seg));
    const scrY = 1.11, scrZ = ROOM.deskZ + 0.1;
    cam.set([ROOM.deskX + side * (0.55 - push * 0.08), scrY + 0.05, scrZ - 0.62 + push * 0.08], [ROOM.deskX + side * 0.04, scrY, scrZ], 40 - push * 6, side * 0.12);
    views.push({ camera: cam.cam });
    // PiP: Manamas' blank face (same every time)
    const pip = webcam(W, 1, 'manamas', t, { fov: 30, side: 0.5, h: 1.7, look: 1.5, dist: 1.2 });
    const pipRect = [0.58, 0.025, 0.38, 0.17];
    views.push({ camera: pip, rect: pipRect });
    out.overlay = (ctx) => {
      // PiP frame
      ctx.strokeStyle = '#f3c12c'; ctx.lineWidth = 8;
      ctx.strokeRect(pipRect[0] * 1080, (1 - pipRect[1] - pipRect[3]) * 1920, pipRect[2] * 1080, pipRect[3] * 1920);
      blockText(ctx, 'MANAMAS', (pipRect[0] + 0.2) * 1080, (1 - pipRect[1] - pipRect[3]) * 1920 - 26, 34, '#f3c12c', { font: 'Silkscreen', shadow: 0 });
      if (won) {
        const k = outBack(clamp((lt - seg * 0.25) / 0.18), 2.5);
        blockText(ctx, 'MENANG', 540, 470, 150, '#7dfc9b', { scale: k, rot: side * -0.08 });
        blockText(ctx, `${i + 1}/5`, 540, 640, 110, '#ffffff', { scale: k, rot: side * -0.08 });
      }
      // progress pips
      for (let j = 0; j < 5; j++) {
        ctx.fillStyle = j <= i && (j < i || won) ? '#f3c12c' : 'rgba(255,255,255,0.25)';
        ctx.fillRect(330 + j * 90, 120, 70, 22);
      }
    };
    out.views = views;
    out.grade = { vignette: 0.3, sat: 1.15 };
    out.bloom = { strength: 0.3, threshold: 0.9 };
    return out;
  }

  // ---------------------------------------------------------------- 3. match cut → arena reveal
  W.show('arena');
  const A = W.env.arena;
  const tReveal = EV.s6_matchCut;
  const excite = t < EV.s6_react ? 0.6 : 0.45;
  arenaMood(W, t, excite, 'final');
  arenaTeam(W, t, { manamas: { ...FACES.confused, lookX: snoise(t * 2, 2) * 0.6 } });
  const cam = W.cam(0, 'arena');
  const scr = [0, STAGE_Y + 1.11, 0.13];
  if (t < EV.s6_react) {
    // starts with exact framing of the montage monitor (match cut), then crane out
    const k = clamp((t - tReveal) / (EV.s6_react - tReveal));
    const hold = 0.22;
    const kk = k < hold ? 0 : inOutCubic((k - hold) / (1 - hold));
    const p0 = [scr[0] + 0.47, scr[1] + 0.05, scr[2] - 0.54], l0 = [scr[0] + 0.04, scr[1], scr[2]];
    const p1 = [2.5, 6.5, 17], l1 = [0, 3.2, -3];
    const lerp3 = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x);
    cam.set(lerp3(p0, p1, kk), lerp3(l0, l1, kk), 34 + kk * 24, 0.12 * (1 - kk));
    out.grade = { vignette: 0.35, sat: 1.1 };
    out.bloom = { strength: 0.35 + kk * 0.2, threshold: 0.85, radius: 0.5 };
    if (k > hold) overlay = (ctx) => { const a = clamp((k - hold) * 3) * clamp((1 - k) * 6); blockText(ctx, 'GRAND FINAL', 540, 300, 110, '#f3c12c', { alpha: a, scale: 0.9 + 0.1 * a }); };
  } else {
    // reaction: dolly across the serious teammates, ending on confused Manamas
    const k = inOutCubic(clamp((t - EV.s6_react) / (sc.end - EV.s6_react)));
    cam.set([-2.6 + k * 2.6, STAGE_Y + 2.1, 2.5 - k * 0.2], [-1.9 + k * 1.9, STAGE_Y + 1.15, -0.56], 50);
    out.bloom = { strength: 0.3, threshold: 0.9 };
    out.grade = { vignette: 0.32 };
  }
  out.views = [{ camera: cam.cam, background: W.sky.night }];
  out.ambient = 0.35; out.ambientColor = '#8aa0ff';
  out.exposure = 1.05;
  out.overlay = overlay;
  W.scene.fog = new THREE.FogExp2('#120c2a', 0.012);
  return out;
}
