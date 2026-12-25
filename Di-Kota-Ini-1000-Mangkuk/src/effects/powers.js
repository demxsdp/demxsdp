// Efek kekuatan super (deterministik, dievaluasi dari waktu):
// partikel instanced generik, aura, laser mata, semburan api, jejak kecepatan,
// telekinesis, transformasi batu, tembus pandang, retakan dimensi, debu.
import * as THREE from 'three';
import { mulberry32, clamp, outCubic } from '../animations/easing.js';
import { canvasTex } from '../core/voxel.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const _c = new THREE.Color();

/** InstancedMesh kubus emissive/aditif dengan fungsi set(i, pos, scale, rot, color) */
export function cubes(n, { additive = true, lit = false, opacity = 1 } = {}) {
  const m = lit
    ? new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: opacity < 1, opacity })
    : new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, n);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set('#ffffff'));
  mesh.count = 0;
  mesh.userData.begin = () => { mesh.count = 0; };
  mesh.userData.push = (pos, sc, rot, col) => {
    if (mesh.count >= n) return;
    _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0); _q.setFromEuler(_e);
    if (typeof sc === 'number') _s.set(sc, sc, sc); else _s.copy(sc);
    _m.compose(pos, _q, _s);
    mesh.setMatrixAt(mesh.count, _m);
    mesh.setColorAt(mesh.count, col.isColor ? col : _c.set(col));
    mesh.count++;
  };
  mesh.push = mesh.userData.push;
  mesh.userData.end = () => { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.visible = mesh.count > 0; };
  return mesh;
}

/** kilau "dapat kekuatan": cincin + percikan kubus. dt = waktu sejak picu. */
export function powerBurst(P, origin, dt, color = '#ffd23a', seed = 1, scale = 1) {
  if (dt < 0 || dt > 0.9) return;
  const R = mulberry32(seed);
  const k = outCubic(clamp(dt / 0.6));
  const fade = 1 - clamp((dt - 0.35) / 0.55);
  const col = _c.set(color).multiplyScalar(1.6 * fade + 0.01);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    _p.set(origin.x + Math.cos(a) * k * 1.1 * scale, origin.y + 0.1, origin.z + Math.sin(a) * k * 1.1 * scale);
    P.push(_p, 0.09 * scale * fade + 0.001, [0, a, 0], col);
  }
  for (let i = 0; i < 22; i++) {
    const a = R() * Math.PI * 2, up = 0.6 + R() * 1.6, sp = 0.6 + R() * 1.2;
    _p.set(origin.x + Math.cos(a) * sp * k * scale, origin.y + up * k * scale - dt * dt * 1.5, origin.z + Math.sin(a) * sp * k * scale);
    P.push(_p, (0.05 + R() * 0.06) * scale * fade + 0.001, [dt * 8 + i, dt * 5, 0], _c.set(i % 3 ? color : '#ffffff').multiplyScalar(1.5 * fade + 0.01));
  }
}

/** sinar laser dari a ke b (mesh balok tipis aditif) */
export function makeBeam(color = '#ff2a2a') {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(2), toneMapped: false }));
  const glow = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(core, glow);
  g.visible = false;
  const mid = new THREE.Vector3();
  g.userData.set = (a, b, w = 0.05, on = true) => {
    g.visible = on;
    if (!on) return;
    mid.copy(a).lerp(b, 0.5);
    g.position.copy(mid);
    g.lookAt(b);
    const L = a.distanceTo(b);
    core.scale.set(w * 0.45, w * 0.45, L);
    glow.scale.set(w * 1.6, w * 1.6, L);
  };
  return g;
}

/** semburan api: kubus dari origin ke arah dir. tSince = waktu sejak mulai, intensity 0..1 */
export function fireStream(P, origin, dir, tSince, intensity = 1, seed = 3, len = 3.2) {
  if (tSince < 0 || intensity <= 0) return;
  const R = mulberry32(seed);
  const life = 0.55, rate = 70;
  const n = Math.min(90, Math.floor(tSince * rate));
  const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  for (let i = 0; i < 90; i++) {
    const r1 = R(), r2 = R(), r3 = R(), r4 = R();
    if (i >= n) continue;
    const birth = (i / rate) + Math.floor((tSince - i / rate) / life) * life;
    const age = (tSince - birth);
    if (age < 0 || age > life) continue;
    const k = age / life;
    const spread = k * 0.9;
    _p.copy(origin).addScaledVector(dir, k * len)
      .addScaledVector(side, (r1 - 0.5) * spread)
      .add(_s.set(0, (r2 - 0.5) * spread + k * k * 0.6, 0));
    const col = k < 0.2 ? _c.set('#fff6c0') : k < 0.5 ? _c.set('#ffb21a') : k < 0.8 ? _c.set('#ff5a14') : _c.set('#6a3a2a');
    col.multiplyScalar((k < 0.8 ? 2.2 : 0.6) * intensity);
    P.push(_p, (0.08 + k * 0.42) * (0.7 + r3 * 0.6) * intensity, [r4 * 6 + age * 4, age * 3, 0], col);
  }
}

/** jejak kecepatan: garis-garis memanjang di belakang pelari (arah gerak dir) */
export function speedLines(P, center, dir, t, color = '#7fd0ff', n = 14, seed = 5) {
  const R = mulberry32(seed);
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  for (let i = 0; i < n; i++) {
    const off = (R() - 0.5) * 1.0, h = 0.2 + R() * 1.4, L = 1.2 + R() * 2.5;
    const ph = (t * 3 + R()) % 1;
    _p.copy(center).addScaledVector(side, off).addScaledVector(dir, -L * 0.5 - ph * 1.5).add(_s.set(0, h, 0));
    const len = L * (1 - ph * 0.5);
    _s.set(0.03, 0.03, len);
    const rotY = Math.atan2(dir.x, dir.z);
    P.push(_p, _s.clone(), [0, rotY, 0], _c.set(color).multiplyScalar(1.4 * (1 - ph)));
  }
}

/** cincin gelombang telekinesis di sekitar titik */
export function tkRings(P, center, t, color = '#c77dff', radius = 1.0, seed = 7) {
  for (let r = 0; r < 3; r++) {
    const ph = (t * 1.2 + r / 3) % 1;
    const rad = radius * (0.6 + ph * 0.8);
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 2;
      _p.set(center.x + Math.cos(a) * rad, center.y + Math.sin(t * 3 + i) * 0.08 + (r - 1) * 0.3, center.z + Math.sin(a) * rad);
      P.push(_p, 0.06 * (1 - ph) + 0.01, [0, a, 0], _c.set(color).multiplyScalar(1.8 * (1 - ph)));
    }
  }
}

/** aura: kubus-kubus energi naik di sekitar karakter (hue opsional berputar = kosmik) */
export function aura(P, center, t, { color = '#ffd23a', rainbow = false, power = 1, radius = 0.6, height = 1.9, n = 40, seed = 9 } = {}) {
  const R = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, rr = radius * (0.7 + R() * 0.6), sp = 0.6 + R() * 0.8, off = R();
    const ph = (t * sp + off) % 1;
    _p.set(center.x + Math.cos(a + t * 0.8) * rr, center.y + ph * height, center.z + Math.sin(a + t * 0.8) * rr);
    if (rainbow) _c.setHSL((i / n + t * 0.35) % 1, 0.95, 0.6); else _c.set(color);
    _c.multiplyScalar(2.0 * power * Math.sin(Math.PI * ph));
    P.push(_p, (0.05 + R() * 0.07) * power, [t * 3 + i, t * 2, 0], _c);
  }
}

/** cangkang cahaya aditif (glow lembut menyelimuti karakter) */
export function makeGlowShell() {
  const tex = canvasTex(128, 128, (ctx, W, H) => {
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ffd23a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  m.visible = false;
  m.userData.set = (pos, size, color, op = 1) => { m.visible = op > 0.01; m.position.copy(pos); m.scale.set(size, size * 1.4, 1); m.material.color.set(color).multiplyScalar(op * 1.6); };
  return m;
}

// ---------------------------------------------------------------- material swaps
const STONE_TEX = (() => {
  let t = null;
  return () => t || (t = canvasTex(128, 128, (ctx, W, H) => {
    const r = mulberry32(99);
    ctx.fillStyle = '#9a9a96'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const v = 120 + Math.floor(r() * 70); ctx.fillStyle = `rgb(${v},${v},${v - 6})`; ctx.fillRect(Math.floor(r() * 16) * 8, Math.floor(r() * 16) * 8, 8, 8); }
    ctx.strokeStyle = '#5a5a58'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); let x = r() * W, y = r() * H; ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 50; y += r() * 30; ctx.lineTo(x, y); } ctx.stroke(); }
  }, { pixel: true }));
})();
let STONE_MAT = null;
const stoneMat = () => STONE_MAT || (STONE_MAT = new THREE.MeshStandardMaterial({ color: '#b8b6b0', map: STONE_TEX(), roughness: 0.95 }));

function meshesOf(root) {
  if (root.userData._meshes) return root.userData._meshes;
  const list = [];
  root.updateWorldMatrix(true, true);
  root.traverse((o) => { if (o.isMesh) { o.userData.origMat = o.material; list.push(o); } });
  root.userData._meshes = list;
  return list;
}
/**
 * Transformasi batu dari kaki ke kepala. k 0..1. Mata tetap terlihat (ekspresi panik).
 * heightOf(mesh) diambil dari posisi world saat pertama dipanggil (pose netral).
 */
export function setStone(rig, k) {
  const list = meshesOf(rig.root);
  if (!rig._stoneH) {
    rig._stoneH = new Map();
    const v = new THREE.Vector3();
    const base = rig.root.getWorldPosition(new THREE.Vector3()).y;
    for (const m of list) rig._stoneH.set(m, (m.getWorldPosition(v).y - base) / (rig.legLen + rig.def.prop.torsoH + rig.def.prop.head[1] + 0.3));
  }
  const eyes = new Set();
  for (const e of rig.face.eyes) e.g.traverse((o) => { if (o.isMesh) eyes.add(o); });
  for (const m of list) {
    const h = rig._stoneH.get(m) ?? 0;
    const stone = k > 0 && h <= k * 1.08 && !eyes.has(m);
    m.material = stone ? stoneMat() : m.userData.origMat;
  }
}

/** tembus pandang: opacity per karakter/objek (material dikloning sekali) */
export function setOpacity(root, a, tint = null) {
  const list = meshesOf(root);
  for (const m of list) {
    if (a >= 0.999) { m.material = m.userData.origMat; m.castShadow = true; continue; }
    if (!m.userData.ghostMat) {
      const gm = m.userData.origMat.clone();
      gm.transparent = true; gm.depthWrite = false;
      m.userData.ghostMat = gm;
    }
    const gm = m.userData.ghostMat;
    gm.opacity = a;
    if (tint && gm.emissive) { gm.emissive.set(tint); gm.emissiveIntensity = 0.6 * (1 - a); }
    m.material = gm;
    m.castShadow = a > 0.5;
  }
}

/** pancaran warna (emissive) pada semua mesh karakter — untuk kilau kekuatan */
export function setGlow(root, color, k) {
  const list = meshesOf(root);
  for (const m of list) {
    if (k <= 0.001) { if (m.material === m.userData.glowMat) m.material = m.userData.origMat; continue; }
    if (m.material !== m.userData.origMat && m.material !== m.userData.glowMat) continue; // batu/ghost didahulukan
    if (!m.userData.glowMat) { m.userData.glowMat = m.userData.origMat.clone(); }
    const gm = m.userData.glowMat;
    if (gm.emissive) { gm.emissive.set(color); gm.emissiveIntensity = k; }
    m.material = gm;
  }
}

// ---------------------------------------------------------------- retakan dimensi
/** retakan petir zig-zag besar di langit (mesh pipih aditif) */
export function makeRift() {
  const g = new THREE.Group();
  const R = mulberry32(31);
  const pts = [];
  // jalur zig-zag vertikal-diagonal
  let x = -0.1, y = 1;
  pts.push([x, y]);
  while (y > -1) { y -= 0.12 + R() * 0.12; x += (R() - 0.5) * 0.5; x = clamp(x, -0.45, 0.45); pts.push([x, Math.max(-1, y)]); }
  const mkShape = (w) => {
    const sh = new THREE.Shape();
    const left = pts.map(([px, py], i) => [px - w * (0.4 + 0.6 * Math.sin(Math.PI * i / (pts.length - 1))), py]);
    const right = pts.map(([px, py], i) => [px + w * (0.4 + 0.6 * Math.sin(Math.PI * i / (pts.length - 1))), py]).reverse();
    sh.moveTo(...left[0]);
    for (const p of left.slice(1)) sh.lineTo(...p);
    for (const p of right) sh.lineTo(...p);
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  };
  const layers = [
    [0.14, '#5a1aa8', 0.55], [0.08, '#b05cff', 0.9], [0.04, '#7ff6ff', 1.0], [0.015, '#ffffff', 1.0],
  ].map(([w, c, op]) => {
    const m = new THREE.Mesh(mkShape(w), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2), toneMapped: false, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    g.add(m);
    return m;
  });
  // cabang-cabang retak kecil
  const branchMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#c890ff').multiplyScalar(2), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const branches = [];
  for (let i = 1; i < pts.length - 1; i++) {
    if (R() < 0.35) continue;
    const [px, py] = pts[i];
    const L = 0.15 + R() * 0.3, a = (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 1.2;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.012), branchMat);
    b.position.set(px + Math.cos(a) * L / 2, py + Math.sin(a) * L / 2, 0.001);
    b.rotation.z = a;
    g.add(b); branches.push(b);
  }
  g.userData = {
    layers, branches,
    /** open 0..1 (lebar), glow pulse t */
    set(open, t, alpha = 1) {
      g.visible = open > 0.001 && alpha > 0.01;
      layers.forEach((m, i) => { m.scale.set(0.3 + open * 1.4 * (1 + Math.sin(t * 9 + i) * 0.05), 1, 1); m.material.opacity = [0.55, 0.9, 1, 1][i] * alpha; });
      g.scale.y = 0.4 + 0.6 * clamp(open * 3);
      for (const b of branches) b.material.opacity = clamp(open * 2) * alpha;
    },
  };
  return g;
}

/** latar "semesta lain": langit ungu berbintang (canvas) */
export function cosmicSkyTex() {
  return canvasTex(8, 512, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12061f'); g.addColorStop(0.45, '#3a1460'); g.addColorStop(0.75, '#a0408a'); g.addColorStop(1, '#f08a5a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
}

/** bintang-bintang/partikel kosmik melayang di langit (Points) */
export function makeStars(n = 900, radius = 220, seed = 17) {
  const R = mulberry32(seed);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, el = 0.15 + R() * 1.2;
    pos[i * 3] = Math.cos(a) * Math.cos(el) * radius; pos[i * 3 + 1] = Math.sin(el) * radius; pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * radius;
    _c.setHSL(0.6 + R() * 0.35, 0.8, 0.75); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 1, toneMapped: false, depthWrite: false }));
  p.frustumCulled = false;
  return p;
}

/** debu/awan voxel lembut (normal blending, lit=false) */
export function dustPuffs(P, center, t, { n = 30, radius = 3, height = 1.5, color = '#d9c6a0', seed = 21, alpha = 1, spreadX = 1 } = {}) {
  const R = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, rr = R() * radius, sz = 0.4 + R() * 1.1, sp = 0.15 + R() * 0.3;
    _p.set(center.x + Math.cos(a) * rr * spreadX + Math.sin(t * sp + i) * 0.3, center.y + R() * height + Math.sin(t * 0.7 + i) * 0.1, center.z + Math.sin(a) * rr);
    P.push(_p, sz * (1 + 0.15 * Math.sin(t + i)) * alpha + 0.001, [t * 0.2 + i, t * 0.13 + i * 2, 0], _c.set(color).multiplyScalar(0.55 + R() * 0.25));
  }
}
