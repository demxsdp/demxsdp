// Kamar para karakter. Tata letak seragam (meja di depan, karakter menghadap +Z,
// dinding belakang penuh dekorasi), tetapi properti, warna, dan cahaya
// mencerminkan kepribadian masing-masing.
import * as THREE from 'three';
import { VoxelBuilder, part, canvasTex } from '../core/voxel.js';
import * as P from './props.js';
import { drawMonitor, drawPhone, FONT_TITLE, FONT_UI } from '../effects/screens.js';

const RW = 2.6, RD = 2.2, RH = 2.9;
export const ROOM = { RW, RD, RH, deskZ: -0.95, chairZ: -1.62, deskX: 0.55 };

function shell(vb, { wall, wall2, floor, floor2, trim, window: win = true, door = true }) {
  // floor planks
  for (let i = 0; i < 26; i++) {
    const x = -RW + 0.1 + i * 0.2;
    vb.box(x, -0.05, 0, 0.2, 0.05, RD * 2, i % 2 ? floor : floor2, { jitter: 0.07, ao: 0 });
  }
  // walls (two-tone with wainscot)
  vb.box(0, 0, -RD - 0.05, RW * 2 + 0.2, RH, 0.1, wall, { ao: 0.35 });
  vb.box(0, 0, RD + 0.05, RW * 2 + 0.2, RH, 0.1, wall, { ao: 0.35 });
  vb.box(-RW - 0.05, 0, 0, 0.1, RH, RD * 2, wall2, { ao: 0.35 });
  vb.box(RW + 0.05, 0, 0, 0.1, RH, RD * 2, wall2, { ao: 0.35 });
  vb.box(0, 0, -RD + 0.01, RW * 2, 0.9, 0.04, wall2, { ao: 0.3 });
  vb.box(0, 0.88, -RD + 0.03, RW * 2, 0.05, 0.05, trim);
  vb.box(-RW + 0.02, 0, 0, 0.04, 0.12, RD * 2, trim); vb.box(RW - 0.02, 0, 0, 0.04, 0.12, RD * 2, trim);
  vb.box(0, 0, RD - 0.02, RW * 2, 0.12, 0.04, trim);
  // ceiling
  vb.box(0, RH, 0, RW * 2 + 0.2, 0.1, RD * 2 + 0.2, '#e8e2d6');
  if (door) {
    vb.box(1.6, 0, RD - 0.03, 0.9, 2.05, 0.05, '#9a6b47', { jitter: 0.04 });
    vb.box(1.6, 2.05, RD - 0.04, 1.02, 0.07, 0.07, trim);
    vb.box(1.25, 0.95, RD - 0.07, 0.08, 0.05, 0.04, '#d9c26a');
  }
}

/** opts: {key, wall, wall2, floor, floor2, trim, accent, lightColor, rgb, props(fn)} */
export function makeGamerRoom(opts) {
  const g = new THREE.Group();
  g.name = 'room_' + opts.key;
  const vb = new VoxelBuilder();
  shell(vb, opts);
  const { deskZ, chairZ, deskX } = ROOM;
  // monitor texture
  const monTex = canvasTex(512, 300, drawMonitor);
  const anchors = {};

  const d = P.desk({ w: 1.7, d: 0.72, top: opts.deskTop || '#6b4a35' });
  d.position.set(deskX, 0, deskZ);
  g.add(d);
  const mon = P.monitor(monTex, { w: 0.66, h: 0.38 });
  mon.position.set(deskX, 0.74, deskZ + 0.12);
  mon.rotation.y = Math.PI; // facing the gamer (-Z)
  g.add(mon);
  anchors.monitor = mon;
  if (opts.dual) {
    const m2 = P.monitor(canvasTex(256, 150, drawMonitor), { w: 0.5, h: 0.3 });
    m2.position.set(deskX - 0.62, 0.74, deskZ + 0.05); m2.rotation.y = Math.PI - 0.35; g.add(m2);
  }
  const kb = P.keyboard({ rgb: opts.rgb, labels: opts.labels });
  kb.position.set(deskX - 0.02, 0.74, deskZ - 0.17);
  kb.rotation.y = Math.PI;
  g.add(kb);
  anchors.keyboard = kb;
  const ms = P.mouse('#24252c', opts.accent);
  ms.position.set(deskX - 0.38, 0.74, deskZ - 0.18);
  ms.rotation.y = Math.PI;
  g.add(ms);
  anchors.mouse = ms;
  const tower = P.pcTower(opts.accent);
  tower.position.set(deskX + 0.62, 0.74, deskZ + 0.06);
  g.add(tower);
  const ch = P.gamingChair(opts.chair1 || '#2b2b33', opts.chair2 || opts.accent);
  ch.position.set(deskX, 0, chairZ);
  g.add(ch);
  anchors.chair = ch;
  anchors.seat = new THREE.Vector3(deskX, 0, chairZ);

  // back wall decor (behind the gamer)
  if (opts.rgb) {
    const strip = new VoxelBuilder();
    opts.rgb.forEach((c, i) => strip.box(-RW + 0.4 + i * (RW * 2 - 0.8) / opts.rgb.length, RH - 0.25, -RD + 0.04, (RW * 2 - 0.8) / opts.rgb.length, 0.04, 0.03, c, { emissive: true }));
    g.add(strip.build());
  }
  const lights = [];
  // key light: spot from ceiling (with shadow)
  const key = new THREE.SpotLight(opts.lightColor || '#ffe2b8', opts.keyIntensity ?? 13, 9, 0.95, 0.6, 1.6);
  key.position.set(0.4, RH - 0.1, 1.3);
  key.target.position.set(0.3, 0.6, -1.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  g.add(key, key.target);
  lights.push(key);
  // accent light
  const acc = new THREE.PointLight(opts.accent, opts.accentIntensity ?? 5, 4.5, 1.8);
  acc.position.set(-0.6, 2.1, -1.8);
  g.add(acc);
  // monitor glow onto face
  const glow = new THREE.PointLight(opts.screenGlow || '#9fc4ff', opts.glowIntensity ?? 0.9, 1.6, 2);
  glow.position.set(deskX, 1.05, deskZ - 0.15);
  g.add(glow);
  // fill (bounce)
  const fill = new THREE.PointLight(opts.fill || '#ffe9d0', opts.fillIntensity ?? 2.2, 7, 1.5);
  fill.position.set(0.2, 1.9, 1.6);
  g.add(fill);

  if (opts.props) opts.props(g, vb, anchors);
  g.add(vb.build());
  return { group: g, anchors, monTex, lights, glow };
}

// ============================================================== per-character rooms
const posterArt = (bg, fg, text, sub) => (ctx, W, H) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = fg; ctx.font = `${W * 0.2}px ${FONT_TITLE}`; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H * 0.5);
  if (sub) { ctx.font = `${W * 0.08}px ${FONT_UI}`; ctx.fillText(sub, W / 2, H * 0.68); }
  ctx.strokeStyle = fg; ctx.lineWidth = W * 0.03; ctx.strokeRect(W * 0.05, H * 0.04, W * 0.9, H * 0.92);
};

export function roomManamas() {
  const phoneTex = canvasTex(150, 290, drawPhone);
  let refs = {};
  const r = makeGamerRoom({
    key: 'manamas', wall: '#f1e3c6', wall2: '#d9b98a', floor: '#b98352', floor2: '#a9744a', trim: '#8a5a3a', accent: '#f3c12c',
    lightColor: '#ffe0b0', keyIntensity: 11, glowIntensity: 0.5, labels: false,
    props(g, vb, anchors) {
      // window on back wall with daylight
      vb.box(-1.35, 1.1, -RD + 0.02, 1.2, 1.1, 0.04, '#cfeaff', { emissive: true });
      vb.box(-1.35, 1.05, -RD + 0.06, 1.32, 0.08, 0.08, '#ffffff');
      vb.box(-1.35, 2.2, -RD + 0.06, 1.32, 0.08, 0.08, '#ffffff');
      vb.box(-1.97, 1.05, -RD + 0.06, 0.08, 1.23, 0.08, '#ffffff');
      vb.box(-0.73, 1.05, -RD + 0.06, 0.08, 1.23, 0.08, '#ffffff');
      vb.box(-1.35, 1.05, -RD + 0.06, 0.05, 1.2, 0.06, '#ffffff');
      // curtains
      vb.box(-2.12, 0.9, -RD + 0.12, 0.22, 1.5, 0.06, '#f3c12c', { jitter: 0.05 });
      vb.box(-0.58, 0.9, -RD + 0.12, 0.22, 1.5, 0.06, '#f3c12c', { jitter: 0.05 });
      // bed along left wall
      vb.box(-1.95, 0, 0.45, 1.1, 0.32, 1.9, '#7a5236');
      vb.box(-1.95, 0.32, 0.45, 1.04, 0.16, 1.84, '#f6f2ea');
      vb.box(-1.95, 0.48, 0.75, 1.06, 0.08, 1.3, '#5b8fd4', { jitter: 0.04 });
      vb.box(-1.95, 0.48, -0.25, 0.7, 0.14, 0.36, '#ffffff');
      vb.box(-2.45, 0, 0.45, 0.1, 0.9, 1.9, '#6a4630');
      // rug
      vb.box(0.0, 0.0, 0.75, 2.2, 0.02, 1.5, '#e27d5a', { ao: 0 });
      vb.box(0.0, 0.0, 0.75, 1.9, 0.025, 1.2, '#f0b35c', { ao: 0 });
      // shelf on right wall
      for (const y of [1.2, 1.7]) {
        vb.box(RW - 0.2, y, 0.3, 0.36, 0.05, 1.2, '#8a5a3a');
        const cols = ['#c0392b', '#2e86c1', '#27ae60', '#f39c12', '#8e44ad', '#16a085'];
        for (let i = 0; i < 6; i++) vb.box(RW - 0.2, y + 0.05, -0.2 + i * 0.17, 0.26, 0.24 + (i % 3) * 0.04, 0.12, cols[(i + (y > 1.5 ? 2 : 0)) % 6], { jitter: 0.05 });
      }
      // laundry basket + sneakers + snacks (rich details)
      vb.box(2.15, 0, -1.6, 0.5, 0.45, 0.4, '#c9b48a', { jitter: 0.05 });
      vb.box(2.15, 0.45, -1.6, 0.4, 0.1, 0.3, '#f3c12c');
      vb.box(-0.9, 0, 1.75, 0.22, 0.1, 0.32, '#e8e8e8'); vb.box(-0.62, 0, 1.8, 0.22, 0.1, 0.32, '#e8e8e8');
      // posters
      const p1 = P.poster(0.7, 0.95, posterArt('#2b3550', '#f3c12c', 'GG', 'MAIN SANTAI'));
      p1.position.set(0.25, 1.75, -RD + 0.08); g.add(p1);
      const p2 = P.poster(0.55, 0.7, posterArt('#e27d5a', '#fff', 'BOLA', 'GURU TERBAIK'));
      p2.position.set(1.35, 1.75, -RD + 0.08); g.add(p2);
      const p3 = P.poster(0.8, 0.6, posterArt('#4cb35a', '#fff', 'SEMANGAT!', ''));
      p3.position.set(0.0, 1.7, RD - 0.08); p3.rotation.y = Math.PI; g.add(p3);
      const pl = P.plant(0.7); pl.position.set(-2.25, 0, -1.75); g.add(pl);
      const lp = P.lamp('#ffd59a'); lp.position.set(1.25, 0.74, -1.12); g.add(lp);
      const hp = P.headphonesProp('#2c2f3a', '#f3c12c'); hp.position.set(-0.05, 0.76, -0.8); hp.rotation.set(-Math.PI / 2, 0, 0.3); hp.scale.setScalar(0.9); g.add(hp);
      anchors.headphones = hp;
      // window sunlight (spot from outside)
      const sun = new THREE.SpotLight('#fff1d0', 20, 9, 0.5, 0.5, 1.2);
      sun.position.set(-1.6, 3.4, -3.6);
      sun.target.position.set(-0.4, 0, 0.6);
      sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
      g.add(sun, sun.target);
      // phone
      const ph = P.phone({ caseColor: '#f3c12c', tex: phoneTex });
      g.add(ph);
      anchors.phone = ph;
      // balls + ramp + trophy
      const bA = P.ball(0.13, '#e8613c', '#fff1d6');
      const bB = P.ball(0.13, '#3d7fd8', '#e8f1ff');
      g.add(bA, bB);
      anchors.ballA = bA; anchors.ballB = bB;
      const rp = P.ramp({ len: 0.72, h: 0.2, w: 0.3 });
      g.add(rp);
      anchors.ramp = rp;
      const tr = P.trophy(1.0);
      g.add(tr);
      anchors.trophy = tr;
      refs = anchors;
    },
  });
  r.phoneTex = phoneTex;
  return r;
}

export function roomManazi() {
  return makeGamerRoom({
    key: 'manazi', wall: '#2a2230', wall2: '#3a2a36', floor: '#4a3a3a', floor2: '#433434', trim: '#e2443a', accent: '#ff3b30',
    lightColor: '#ffb0a0', keyIntensity: 12, accentIntensity: 7, rgb: ['#ff3b30', '#ff6a3d', '#ff3b8a', '#ff3b30'], dual: true,
    chair1: '#1a1a1f', chair2: '#e2443a', screenGlow: '#ffb3a8', fill: '#ffd0c8',
    props(g, vb) {
      // trophy shelf + medals (competitive)
      vb.box(-1.4, 1.5, -RD + 0.15, 1.4, 0.05, 0.3, '#151519');
      for (let i = 0; i < 4; i++) { const t = P.trophy(0.45); t.position.set(-1.95 + i * 0.36, 1.55, -RD + 0.15); g.add(t); }
      const p1 = P.poster(0.75, 1.0, posterArt('#e2443a', '#fff', 'NO 1', 'JANGAN MENYERAH'));
      p1.position.set(1.2, 1.7, -RD + 0.08); g.add(p1);
      const p2 = P.poster(0.6, 0.6, posterArt('#111', '#ff3b30', 'GAS!', ''));
      p2.position.set(0.15, 1.95, -RD + 0.08); g.add(p2);
      // mic arm
      const mic = P.micArm(); mic.position.set(-0.15, 0.74, -0.95); mic.rotation.y = Math.PI; g.add(mic);
      // punching bag (energetic)
      vb.box(-2.0, 0.6, -1.2, 0.4, 1.2, 0.4, '#b22f28', { jitter: 0.05 });
      vb.box(-2.0, 1.8, -1.2, 0.06, 1.1, 0.06, '#333');
      const pl = P.plant(0.5); pl.position.set(2.2, 0, -1.8); g.add(pl);
    },
  });
}

export function roomManabud() {
  return makeGamerRoom({
    key: 'manabud', wall: '#dff5d8', wall2: '#a8dba0', floor: '#c99a62', floor2: '#bd8d57', trim: '#4cb35a', accent: '#4cb35a',
    lightColor: '#fff0c8', keyIntensity: 14, chair1: '#3b7a43', chair2: '#ffe066', screenGlow: '#c8ffd0',
    props(g, vb) {
      // messy snacks, plushie, beanbag, stickers
      const cols = ['#e74c3c', '#f1c40f', '#3498db', '#e67e22'];
      for (let i = 0; i < 5; i++) { const s = P.snack(cols[i % 4]); s.position.set(-0.1 + i * 0.12, 0.74, -0.72 + (i % 2) * 0.05); s.rotation.set(-1.2 + i * 0.3, i, 0.2); g.add(s); }
      vb.box(-1.8, 0, -1.3, 1.0, 0.5, 0.9, '#f39c12', { jitter: 0.06 });
      vb.box(-1.8, 0.5, -1.5, 0.9, 0.4, 0.3, '#e67e22');
      // plush bear
      vb.box(-1.75, 0.5, -1.15, 0.3, 0.32, 0.22, '#c68642'); vb.box(-1.75, 0.82, -1.15, 0.26, 0.22, 0.2, '#c68642');
      vb.box(-1.85, 1.02, -1.15, 0.07, 0.07, 0.07, '#c68642'); vb.box(-1.65, 1.02, -1.15, 0.07, 0.07, 0.07, '#c68642');
      const p1 = P.poster(0.7, 0.9, posterArt('#ffe066', '#2f8a3a', 'WADUH!', 'IKUT TERUS'));
      p1.position.set(1.15, 1.75, -RD + 0.08); g.add(p1);
      const p2 = P.poster(0.55, 0.55, posterArt('#4cb35a', '#fff', ':D', ''));
      p2.position.set(0.0, 2.0, -RD + 0.08); g.add(p2);
      // string lights (green)
      for (let i = 0; i < 12; i++) vb.box(-2.2 + i * 0.4, 2.45 - Math.sin(i * 0.8) * 0.06, -RD + 0.08, 0.06, 0.06, 0.06, i % 2 ? '#b8ff9a' : '#fff4a0', { emissive: true });
    },
  });
}

export function roomManaceng() {
  return makeGamerRoom({
    key: 'manaceng', wall: '#e6eef8', wall2: '#bcd0ea', floor: '#9aa6b5', floor2: '#929eae', trim: '#2a5fa8', accent: '#4aa3ff',
    lightColor: '#e8f2ff', keyIntensity: 14, chair1: '#20242c', chair2: '#3d7fd8', screenGlow: '#bfe0ff',
    props(g, vb) {
      // whiteboard with strategy
      const wb = P.poster(1.2, 0.8, (ctx, W, H) => {
        ctx.fillStyle = '#fbfdff'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#2a5fa8'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, W - 20, H - 20);
        ctx.strokeStyle = '#e2443a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(W * 0.15, H * 0.7); ctx.lineTo(W * 0.45, H * 0.35); ctx.lineTo(W * 0.8, H * 0.3); ctx.stroke();
        ctx.fillStyle = '#2a5fa8'; ctx.font = `${H * 0.14}px ${FONT_UI}`; ctx.fillText('RENCANA A', W * 0.08, H * 0.2);
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W * (0.15 + i * 0.05), H * 0.75, 12, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#e2443a'; ctx.font = `${H * 0.2}px ${FONT_UI}`; ctx.fillText('X', W * 0.78, H * 0.38);
      });
      wb.position.set(-0.9, 1.7, -RD + 0.08); g.add(wb);
      // tidy bookshelf
      vb.box(1.6, 0, -RD + 0.22, 0.9, 2.0, 0.36, '#2a5fa8');
      for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) vb.box(1.25 + i * 0.11, 0.08 + s * 0.48, -RD + 0.24, 0.09, 0.36, 0.26, ['#1f3b66', '#2e5c99', '#4a7fc0', '#6fa0d8'][(i + s) % 4]);
      const pl = P.plant(0.6); pl.position.set(-2.2, 0, -1.8); g.add(pl);
      // analog clock (impatient)
      vb.box(0.3, 2.2, -RD + 0.06, 0.4, 0.4, 0.05, '#ffffff'); vb.box(0.3, 2.38, -RD + 0.09, 0.03, 0.17, 0.02, '#111'); vb.box(0.37, 2.38, -RD + 0.09, 0.14, 0.03, 0.02, '#111');
    },
  });
}

export function roomManandra() {
  return makeGamerRoom({
    key: 'manandra', wall: '#2a2340', wall2: '#352b52', floor: '#3a3048', floor2: '#352c42', trim: '#8a56c8', accent: '#b98cff',
    lightColor: '#d7c0ff', keyIntensity: 8, accentIntensity: 6, fillIntensity: 1.2, chair1: '#2a2438', chair2: '#8a56c8', screenGlow: '#d0b8ff',
    props(g, vb) {
      // fairy lights, cat, tea, moon poster: calm vibe
      for (let i = 0; i < 16; i++) vb.box(-2.4 + i * 0.32, 2.3 - Math.abs(Math.sin(i * 0.6)) * 0.12, -RD + 0.08, 0.05, 0.05, 0.05, '#ffd9a0', { emissive: true });
      const p1 = P.poster(0.8, 0.8, (ctx, W, H) => { ctx.fillStyle = '#141032'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#f5e6b8'; ctx.beginPath(); ctx.arc(W * 0.55, H * 0.45, W * 0.22, 0, 7); ctx.fill(); ctx.fillStyle = '#141032'; ctx.beginPath(); ctx.arc(W * 0.65, H * 0.4, W * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#b98cff'; ctx.font = `${W * 0.09}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.fillText('SANTAI', W / 2, H * 0.88); });
      p1.position.set(1.1, 1.75, -RD + 0.08); g.add(p1);
      const c = P.cat('#f0a050'); c.position.set(1.05, 0.74, -0.75); c.rotation.y = 0.4; g.add(c);
      vb.box(-1.9, 0, -1.4, 1.2, 0.45, 1.2, '#4a3a6a', { jitter: 0.05 });
      vb.box(-1.9, 0.45, -1.4, 1.0, 0.1, 1.0, '#6a4f99');
      const pl = P.plant(0.8); pl.position.set(-2.2, 0, 1.6); g.add(pl);
    },
  });
}
