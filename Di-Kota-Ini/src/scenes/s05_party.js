// SCENE 05 — FULL PARTY
// Voice channel bertambah: Manabud (lompat masuk + kursi berputar),
// Manaceng (kursi meluncur, dorong kacamata, hitung jari), Manandra (lampu menyala,
// sudah duduk diam memegang cangkir). Lima strip vertikal.
import * as THREE from 'three';
import { EV, C } from '../timeline/timeline.js';
import { POSES, FACES } from '../animations/poses.js';
import { clamp, invLerp, outCubic, outBack, pulse, track, spring, snoise } from '../animations/easing.js';
import { sitAtDesk, gesture, gw } from './helpers.js';
import { webcam, stripRects, drawStripUI, stripFov, roomLights, ORDER } from './voice.js';
import { manamasAtDesk } from './s04_invite.js';
import { ROOM } from '../environments/rooms.js';
import * as P from '../environments/props.js';

const cups = {};
function cupFor(W) {
  if (!cups.andra) { cups.andra = P.cup('#f4f0e6'); W.env.room_manandra.group.add(cups.andra); }
  return cups.andra;
}

/** pose & animasi tiap anggota (dipakai juga di awal Scene 06) */
export function partyMembers(W, t, joins, { relaxed = false } = {}) {
  manamasAtDesk(W, t);
  const members = ORDER.filter((w) => t >= joins[w]);
  for (const w of ORDER) W.env['room_' + w].monTex.redraw({ mode: relaxed ? 'game' : 'voice', members, speaking: null, score: '3 - 1' });

  // Manazi
  if (t >= joins.manazi) {
    const { c } = sitAtDesk(W, 'manazi', 'room', t, relaxed ? FACES.focused : FACES.confident, { typing: 0.9, lean: 12 });
    c.setHeadset(true);
  }
  // Manamas (innocent, slightly lost)
  {
    const { c } = sitAtDesk(W, 'manamas', 'room', t, relaxed ? { ...FACES.innocent, lookX: snoise(t, 3) * 0.4 } : FACES.innocent, { typing: 0.25, head: [-2, Math.sin(t * 0.8) * 6, 0] });
    c.setHeadset(true);
  }
  // Manabud: jump-in entrance with chair spin
  if (t >= joins.manabud) {
    const d = t - joins.manabud;
    const waduh = gw(t, C.c05b.s - 0.05, C.c05b.s + 0.75, 0.12);
    const ikut = gw(t, C.c05b.s + 0.75, C.c05b.e + 0.3, 0.12);
    const face = relaxed ? { ...FACES.happy, mouthOpen: 0.2 } : d < 0.4 ? FACES.surprised : waduh > 0 ? FACES.excited : FACES.grin;
    const { c } = sitAtDesk(W, 'manabud', 'room', t, face, { typing: 0.8, lean: 6, hands: waduh > 0 || ikut > 0 || d < 0.5 ? 'free' : undefined });
    c.setHeadset(true);
    const rise = outBack(clamp(d / 0.4), 2.2);
    c.root.position.y = (1 - rise) * -1.4;
    const spin = (1 - outCubic(clamp(d / 0.6))) * Math.PI * 2;
    c.root.rotation.y = spin;
    W.env.room_manabud.anchors.chair.rotation.y = spin;
    c.j.scaleRoot.scale.set(1 + pulse(t, joins.manabud + 0.38, 0.25) * 0.08, 1 - pulse(t, joins.manabud + 0.38, 0.25) * 0.12, 1 + pulse(t, joins.manabud + 0.38, 0.25) * 0.08);
    if (d < 0.5) gesture(c, POSES.armsUp, 1);
    if (waduh > 0) gesture(c, { ...POSES.armsUp, shL: [-10, 0, 150 + Math.sin(t * 16) * 18], shR: [-10, 0, -150 - Math.sin(t * 16) * 18] }, waduh);
    if (ikut > 0) gesture(c, { ...POSES.fistPumpR, shL: [-20, 0, 40], elL: [-125, 0, 0], handL: 'fist', elR: [-125 + Math.sin(t * 20) * 12, 0, 0] }, ikut);
  }
  // Manaceng: chair slides in, push glasses, count fingers, point
  if (t >= joins.manaceng) {
    const d = t - joins.manaceng;
    const glasses = gw(t, joins.manaceng + 0.42, joins.manaceng + 0.95, 0.15);
    const count = gw(t, C.c05d.s - 0.1, C.c05d.s + 0.95, 0.15);
    const point = gw(t, C.c05d.s + 1.0, C.c05d.e + 0.6, 0.15);
    const face = relaxed ? FACES.focused : d < 0.5 ? FACES.serious : count > 0 ? { ...FACES.serious, brL: 0.3 } : FACES.serious;
    const { c } = sitAtDesk(W, 'manaceng', 'room', t, face, { typing: 0.7, lean: 14, handR: glasses > 0 || count > 0 || point > 0 ? 'free' : undefined });
    c.setHeadset(true);
    const slide = (1 - outCubic(clamp(d / 0.45))) * 1.3;
    c.root.position.x += slide;
    W.env.room_manaceng.anchors.chair.position.x = ROOM.deskX + slide;
    if (glasses > 0) gesture(c, { shR: [-35, 0, -5], elR: [-145, 55, 0], haR: [-20, 0, 0], handR: 'point' }, glasses);
    if (count > 0) { gesture(c, { shR: [-70, 0, -28], elR: [-85, 60, 0], haR: [0, 0, 0] }, count); if (count > 0.5) c._hand('R', { count: 4 }); }
    if (point > 0) gesture(c, { shR: [-80, 0, -45], elR: [-25, 0, 0], haR: [0, 0, 0], handR: 'point' }, point);
  }
  // Manandra: lights flick on, already sitting with a cup, minimal reaction
  const cup = cupFor(W);
  cup.visible = false;
  if (t >= joins.manandra - 1.0) {
    const d = t - joins.manandra;
    const flick = d < 0 ? 0.04 : d < 0.06 ? 1 : d < 0.12 ? 0.2 : 1;
    roomLights(W, 'manandra', flick);
    const sip = gw(t, joins.manandra + 0.35, joins.manandra + 1.2, 0.2);
    const face = { ...FACES.sleepy, eyeOpen: d > 0.15 && d < 0.55 ? 0.35 : 0.85 };
    const { c } = sitAtDesk(W, 'manandra', 'room', t, face, { typing: 0.3, lean: 4, head: [0, 0, 4], handL: 'free' });
    c.setHeadset(true);
    gesture(c, { shL: [-28, 0, 12], elL: [-108 - sip * 18, -55, 0], haL: [0, 0, 0], handL: 'grip' }, 1);
    c.root.updateWorldMatrix(true, true);
    const hp = c.j.haL.getWorldPosition(new THREE.Vector3());
    W.env.room_manandra.group.worldToLocal(hp);
    cup.position.set(hp.x - 0.04, hp.y - 0.13, hp.z + 0.02);
    cup.visible = true;
  }
}

export function partyViews(W, t, joins) {
  const rects = stripRects(t, joins);
  const views = [];
  ORDER.forEach((w, i) => {
    const r = rects[w];
    if (!r) return;
    const side = [-0.75, 0.75, -0.7, 0.7, 0.75][i];
    const cam = webcam(W, i, w, t, { fov: stripFov(r), side, h: 1.72, look: 1.38 });
    views.push({ camera: cam, rect: r });
  });
  return { views, rects };
}

export default function s05(t, W, sc) {
  W.show('room_manamas', 'room_manazi', 'room_manabud', 'room_manaceng', 'room_manandra');
  const joins = { manazi: -1, manamas: -1, manabud: EV.s5_budIn, manaceng: EV.s5_cengIn, manandra: EV.s5_andraIn };
  partyMembers(W, t, joins);
  const { views, rects } = partyViews(W, t, joins);
  return {
    views, exposure: 1.0, ambient: 0.7, bloom: { strength: 0.22, threshold: 0.95 }, grade: { vignette: 0.25 },
    overlay: (ctx) => drawStripUI(ctx, t, rects, { joins }),
  };
}
