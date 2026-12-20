// Properti voxel reusable. Setiap fungsi mengembalikan THREE.Group
// (pivot di alas, menghadap +Z kecuali disebutkan).
import * as THREE from 'three';
import { VoxelBuilder, part, mat, canvasTex, screenMesh, voxelBall } from '../core/voxel.js';

// ---------------------------------------------------------------- desk + PC
export function desk({ w = 1.5, d = 0.7, h = 0.74, top = '#8a5a3c', leg = '#3a3a44' } = {}) {
  const vb = new VoxelBuilder();
  vb.box(0, h - 0.05, 0, w, 0.05, d, top, { jitter: 0.05 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) vb.box(sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), 0.06, h - 0.05, 0.06, leg);
  vb.box(0, h - 0.2, -d / 2 + 0.05, w - 0.1, 0.15, 0.03, leg);
  return vb.build();
}

/** monitor dengan layar CanvasTexture; return {group, screen, tex} */
export function monitor(tex, { w = 0.62, h = 0.36, frame = '#1c1d22', standH = 0.18 } = {}) {
  const g = new THREE.Group();
  g.add(part(0.22, 0.02, 0.16, frame, { y: 0.01 }));
  g.add(part(0.05, standH, 0.04, frame, { y: standH / 2, z: -0.02 }));
  const body = part(w + 0.04, h + 0.04, 0.04, frame, { y: standH + h / 2, r: 0.01 });
  g.add(body);
  const scr = screenMesh(w, h, tex, { glow: 0.78 });
  scr.position.set(0, standH + h / 2, 0.021);
  g.add(scr);
  g.userData.screen = scr;
  g.userData.screenCenterY = standH + h / 2;
  return g;
}

/** keyboard dengan tombol; key(label) → mesh tombol (untuk highlight) */
export function keyboard({ w = 0.46, d = 0.15, color = '#22242b', keyColor = '#3a3d47', rgb = null, labels = false } = {}) {
  const g = new THREE.Group();
  g.add(part(w, 0.025, d, color, { y: 0.0125, r: 0.008 }));
  const keys = {};
  const rows = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const kw = (w - 0.03) / 11;
  rows.forEach((row, ri) => {
    [...row].forEach((ch, ci) => {
      const x = -w / 2 + 0.02 + kw * (ci + 0.5 + ri * 0.3);
      const z = -d / 2 + 0.025 + ri * ((d - 0.04) / 4);
      const m = part(kw * 0.86, 0.016, kw * 0.86, keyColor, { x, y: 0.03, z: z + 0.004, r: 0.003, cast: false });
      if (rgb) m.material = mat(keyColor, { emissive: rgb[(ri + ci) % rgb.length], emissiveIntensity: 0.25 });
      g.add(m);
      keys[ch] = m;
    });
  });
  const sp = part(kw * 5, 0.016, kw * 0.86, keyColor, { x: 0.01, y: 0.03, z: d / 2 - 0.022, r: 0.003, cast: false });
  g.add(sp);
  keys[' '] = sp;
  if (labels) {
    // big readable legends for close-up (texture on each key top)
    for (const [ch, m] of Object.entries(keys)) {
      if (ch === ' ') continue;
      const t = canvasTex(64, 64, (ctx, W, H) => { ctx.fillStyle = '#3a3d47'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#e8e8f0'; ctx.font = 'bold 40px Silkscreen, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, W / 2, H / 2 + 2); });
      const top = new THREE.Mesh(new THREE.PlaneGeometry(kw * 0.7, kw * 0.7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
      top.rotation.x = -Math.PI / 2;
      top.position.set(0, 0.0085, 0);
      m.add(top);
      m.userData.legend = top;
    }
  }
  g.userData.keys = keys;
  return g;
}

export function mouse(color = '#26272e', accent = '#f3c12c') {
  const g = new THREE.Group();
  g.add(part(0.065, 0.035, 0.1, color, { y: 0.0175, r: 0.016 }));
  g.add(part(0.012, 0.008, 0.03, accent, { y: 0.036, z: 0.025, r: 0.003, cast: false, matOpts: { emissive: accent, emissiveIntensity: 0.6 } }));
  // cable toward the back
  g.add(part(0.008, 0.008, 0.18, '#111', { y: 0.008, z: -0.13, cast: false }));
  return g;
}

export function pcTower(accent = '#f3c12c') {
  const vb = new VoxelBuilder();
  vb.box(0, 0, 0, 0.22, 0.46, 0.44, '#202229');
  vb.box(0.111, 0.04, 0, 0.005, 0.38, 0.36, '#2d3340');
  vb.box(0.114, 0.08, 0.05, 0.004, 0.05, 0.05, accent, { emissive: true });
  vb.box(0.114, 0.18, 0.05, 0.004, 0.05, 0.05, accent, { emissive: true });
  vb.box(0.114, 0.28, 0.05, 0.004, 0.05, 0.05, accent, { emissive: true });
  vb.box(0, 0.44, 0.2, 0.06, 0.008, 0.02, '#6cf', { emissive: true });
  return vb.build();
}

/** kursi gaming beroda; pivot di bawah tengah. kursi menghadap +Z (sandaran di -Z) */
export function gamingChair(c1 = '#2b2b33', c2 = '#f3c12c') {
  const g = new THREE.Group();
  const base = new VoxelBuilder();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    base.box(Math.sin(a) * 0.2, 0.03, Math.cos(a) * 0.2, 0.07, 0.04, 0.07, '#18181c');
  }
  base.box(0, 0.06, 0, 0.44, 0.04, 0.08, '#22222a');
  base.box(0, 0.06, 0, 0.08, 0.04, 0.44, '#22222a');
  base.box(0, 0.08, 0, 0.06, 0.32, 0.06, '#4a4a55');
  g.add(base.build());
  const seat = new THREE.Group();
  seat.position.y = 0.4;
  seat.add(part(0.52, 0.1, 0.5, c1, { y: 0.05, r: 0.04 }));
  seat.add(part(0.3, 0.02, 0.4, c2, { y: 0.1, r: 0.01, cast: false }));
  seat.add(part(0.52, 0.78, 0.12, c1, { y: 0.5, z: -0.24, r: 0.05 }));
  seat.add(part(0.2, 0.6, 0.02, c2, { y: 0.48, z: -0.175, r: 0.01, cast: false }));
  seat.add(part(0.32, 0.14, 0.1, c1, { y: 0.98, z: -0.22, r: 0.04 }));
  for (const s of [-1, 1]) {
    seat.add(part(0.05, 0.22, 0.05, '#22222a', { x: s * 0.28, y: 0.18, z: -0.02 }));
    seat.add(part(0.09, 0.04, 0.3, c1, { x: s * 0.28, y: 0.3, z: 0.0, r: 0.015 }));
  }
  g.add(seat);
  g.userData.seat = seat;
  g.userData.seatY = 0.5;
  return g;
}

export function phone({ caseColor = '#f3c12c', tex } = {}) {
  const g = new THREE.Group();
  g.add(part(0.085, 0.16, 0.014, caseColor, { r: 0.008 }));
  if (tex) {
    const s = screenMesh(0.074, 0.145, tex);
    s.position.z = 0.0075;
    g.add(s);
    g.userData.screen = s;
  }
  return g;
}

export function trophy(scale = 1) {
  const g = new THREE.Group();
  const gold = mat('#f5c542', { metalness: 0.75, roughness: 0.28, emissive: '#5a3c00', emissiveIntensity: 0.25 });
  const add = (w, h, d, y, m = gold, x = 0) => { const p = part(w, h, d, '#fff', { y, x, r: Math.min(w, h, d) * 0.2 }); p.material = m; g.add(p); return p; };
  const dark = mat('#2b2230', { roughness: 0.5 });
  add(0.26, 0.08, 0.26, 0.04, dark);
  add(0.2, 0.06, 0.2, 0.11, dark);
  add(0.06, 0.14, 0.06, 0.21);
  add(0.14, 0.04, 0.14, 0.3);
  add(0.26, 0.2, 0.26, 0.42);
  add(0.3, 0.04, 0.3, 0.53);
  for (const s of [-1, 1]) { add(0.04, 0.14, 0.04, 0.44, gold, s * 0.17); add(0.06, 0.04, 0.04, 0.5, gold, s * 0.15); }
  const star = part(0.08, 0.08, 0.02, '#fff7cc', { y: 0.42, z: 0.135, r: 0.01, matOpts: { emissive: '#ffd860', emissiveIntensity: 0.7 } });
  g.add(star);
  g.scale.setScalar(scale);
  return g;
}

/** bola voxel; return group dengan pivot di pusat bola */
export function ball(radius = 0.14, a = '#e8613c', b = '#fff1d6') {
  const g = new THREE.Group();
  const v = voxelBall(radius, 9, a, b);
  g.add(v);
  g.userData.radius = radius;
  return g;
}

/** tanjakan kecil dari papan di atas tumpukan buku */
export function ramp({ len = 0.7, h = 0.16, w = 0.26 } = {}) {
  const g = new THREE.Group();
  const books = new VoxelBuilder();
  const cols = ['#c0392b', '#2e86c1', '#27ae60', '#f1c40f'];
  let y = 0;
  for (let i = 0; i < 3; i++) { books.box(len / 2 - 0.02, y, (i % 2) * 0.01, 0.2, h / 3 - 0.005, 0.28, cols[i], { jitter: 0.04 }); y += h / 3; }
  g.add(books.build());
  const plank = part(len + 0.04, 0.025, w, '#c79a5e', { r: 0.006 });
  const ang = Math.atan2(h, len - 0.04);
  plank.position.set(0.0, h / 2 + 0.008, 0);
  plank.rotation.z = ang;
  g.add(plank);
  g.userData.angle = ang;
  g.userData.len = len;
  g.userData.h = h;
  return g;
}

/** senjata blaster kartun (orisinal). pivot di pegangan, laras ke -Y lokal tangan */
export function blaster(team = 'ally') {
  const c = team === 'ally' ? ['#e9edf2', '#2ec4b6', '#30343f'] : ['#3a3d46', '#ff7a1a', '#22242b'];
  const g = new THREE.Group();
  // built so barrel points along +Z (forward); attach with rotation to hand
  g.add(part(0.06, 0.12, 0.06, c[2], { y: -0.04, z: 0.0 }));              // grip
  g.add(part(0.09, 0.1, 0.42, c[0], { y: 0.05, z: 0.12, r: 0.025 }));     // body
  g.add(part(0.05, 0.05, 0.22, c[2], { y: 0.05, z: 0.42, r: 0.015 }));    // barrel
  g.add(part(0.095, 0.03, 0.2, c[1], { y: 0.1, z: 0.1, r: 0.01, matOpts: { emissive: c[1], emissiveIntensity: 0.8 } }));
  g.add(part(0.07, 0.06, 0.1, c[1], { y: 0.0, z: 0.26, r: 0.015, matOpts: { emissive: c[1], emissiveIntensity: 0.5 } }));
  g.add(part(0.06, 0.05, 0.14, c[2], { y: 0.11, z: -0.08, r: 0.015 }));   // stock top
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.05, 0.55);
  g.add(muzzle);
  g.userData.muzzle = muzzle;
  return g;
}

/** perangkat "Spike" orisinal: inti heksagonal bercahaya + timer */
export function spikeDevice(tex) {
  const g = new THREE.Group();
  const vb = new VoxelBuilder();
  vb.box(0, 0, 0, 0.5, 0.08, 0.5, '#2a2d36');
  vb.box(0, 0.08, 0, 0.42, 0.06, 0.42, '#3a3f4b');
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; vb.box(Math.cos(a) * 0.17, 0.14, Math.sin(a) * 0.17, 0.1, 0.22, 0.1, '#4a505e'); }
  g.add(vb.build());
  const core = part(0.16, 0.3, 0.16, '#ff3355', { y: 0.29, r: 0.04, matOpts: { emissive: '#ff2244', emissiveIntensity: 2.2 } });
  g.add(core);
  g.add(part(0.22, 0.04, 0.22, '#2a2d36', { y: 0.45, r: 0.01 }));
  g.userData.core = core;
  if (tex) {
    const s = screenMesh(0.24, 0.12, tex);
    s.position.set(0, 0.2, 0.236);
    g.add(s);
    g.add(part(0.28, 0.16, 0.02, '#1a1c22', { y: 0.2, z: 0.222 }));
    g.userData.screen = s;
  }
  return g;
}

export function crate(s = 0.9, c = '#b07a45') {
  const vb = new VoxelBuilder();
  vb.box(0, 0, 0, s, s, s, c, { jitter: 0.06 });
  const dark = '#7a5230';
  for (const y of [0, s - 0.08]) { vb.box(0, y, s / 2 + 0.005, s + 0.01, 0.08, 0.02, dark); vb.box(0, y, -s / 2 - 0.005, s + 0.01, 0.08, 0.02, dark); }
  vb.box(-s / 2 + 0.04, 0, s / 2 + 0.006, 0.08, s, 0.02, dark); vb.box(s / 2 - 0.04, 0, s / 2 + 0.006, 0.08, s, 0.02, dark);
  return vb.build();
}

export function plant(h = 0.6) {
  const vb = new VoxelBuilder();
  vb.box(0, 0, 0, 0.24, 0.22, 0.24, '#c96f4a');
  vb.box(0, 0.22, 0, 0.26, 0.04, 0.26, '#a8583a');
  const L = [[0, 0.26, 0, 0.18, h * 0.5], [0.08, 0.4, 0.04, 0.14, h * 0.35], [-0.07, 0.42, -0.03, 0.15, h * 0.3], [0.0, 0.5, -0.07, 0.12, h * 0.3]];
  L.forEach(([x, y, z, s, hh], i) => vb.box(x, y, z, s, hh, s, i % 2 ? '#3f9a4a' : '#57b35c', { jitter: 0.08 }));
  return vb.build();
}

export function poster(w, h, draw) {
  const tex = canvasTex(Math.round(w * 400), Math.round(h * 400), draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  m.receiveShadow = true;
  return m;
}

export function lamp(col = '#ffd59a') {
  const g = new THREE.Group();
  g.add(part(0.16, 0.03, 0.16, '#30303a', { y: 0.015 }));
  g.add(part(0.03, 0.4, 0.03, '#30303a', { y: 0.2 }));
  g.add(part(0.2, 0.12, 0.2, col, { y: 0.44, matOpts: { emissive: col, emissiveIntensity: 1.4 } }));
  return g;
}

export function headphonesProp(color = '#2c2f3a', accent = '#f3c12c') {
  const g = new THREE.Group();
  g.add(part(0.34, 0.05, 0.08, color, { y: 0.2, r: 0.02 }));
  for (const s of [-1, 1]) {
    g.add(part(0.04, 0.16, 0.06, color, { x: s * 0.16, y: 0.11, r: 0.015 }));
    g.add(part(0.09, 0.15, 0.14, color, { x: s * 0.16, y: 0.02, r: 0.035 }));
    g.add(part(0.02, 0.1, 0.1, accent, { x: s * 0.21, y: 0.02, r: 0.01, cast: false, matOpts: { emissive: accent, emissiveIntensity: 0.6 } }));
  }
  return g;
}

export function cup(color = '#f4f0e6') {
  const g = new THREE.Group();
  g.add(part(0.09, 0.11, 0.09, color, { y: 0.055, r: 0.015 }));
  g.add(part(0.03, 0.06, 0.02, color, { x: 0.06, y: 0.06, r: 0.008 }));
  g.add(part(0.07, 0.01, 0.07, '#6b3e26', { y: 0.105, cast: false }));
  return g;
}

/** kucing voxel tidur (properti kamar Manandra) */
export function cat(c = '#f0a050') {
  const vb = new VoxelBuilder();
  vb.box(0, 0, 0, 0.36, 0.16, 0.24, c);
  vb.box(0.2, 0, 0.02, 0.16, 0.15, 0.17, c);
  vb.box(0.16, 0.15, 0.08, 0.04, 0.05, 0.03, c); vb.box(0.24, 0.15, 0.08, 0.04, 0.05, 0.03, c);
  vb.box(-0.12, 0, 0.14, 0.26, 0.06, 0.06, c);
  vb.box(0.2, 0.06, 0.11, 0.1, 0.01, 0.01, '#3a2a20');
  vb.box(-0.05, 0.16, 0, 0.12, 0.005, 0.18, '#d98a3c');
  return vb.build();
}

export function snack(c = '#e74c3c') {
  const vb = new VoxelBuilder();
  vb.box(0, 0, 0, 0.16, 0.22, 0.06, c);
  vb.box(0, 0.08, 0.031, 0.1, 0.06, 0.002, '#fff3b0');
  return vb.build();
}

export function micArm(color = '#1d1d22') {
  const g = new THREE.Group();
  g.add(part(0.03, 0.4, 0.03, color, { y: 0.2 }));
  const arm = part(0.03, 0.03, 0.4, color, { y: 0.4, z: 0.18 });
  g.add(arm);
  g.add(part(0.08, 0.16, 0.08, '#30303a', { y: 0.34, z: 0.38, r: 0.03 }));
  return g;
}
