// Properti voxel film "1000 Mangkuk Kekuatan":
// gerobak mie ayam, mangkuk ayam jago, motor, bangku, buaya (wujud Manazi),
// tiang listrik, teks piksel voxel.
import * as THREE from 'three';
import { VoxelBuilder, part, mat, VC_MAT } from '../core/voxel.js';

// ---------------------------------------------------------------- pixel font 5x7
const GLYPH = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};
/**
 * teks piksel voxel. axis 'x' = teks berjalan sepanjang +x (menghadap +z),
 * 'z' = sepanjang -z (menghadap +x), 'zr' = sepanjang +z (menghadap -x).
 * (x,y,z) = pusat teks; px = ukuran piksel; depth = tebal.
 */
export function pixelText(vb, text, x, y, z, px, color, { axis = 'x', depth = 0.02, emissive = false } = {}) {
  const glyphs = [...text].map((ch) => GLYPH[ch] || GLYPH[' ']);
  const totalW = glyphs.reduce((a, g) => a + g[0].length + 1, -1) * px;
  let cur = -totalW / 2;
  for (const g of glyphs) {
    const gw = g[0].length;
    for (let r = 0; r < 7; r++) for (let c = 0; c < gw; c++) {
      if (g[r][c] !== '1') continue;
      const u = cur + (c + 0.5) * px, vy = y + (3 - r) * px - px / 2;
      if (axis === 'x') vb.box(x + u, vy, z, px * 1.02, px * 1.02, depth, color, { ao: 0, emissive });
      else if (axis === 'z') vb.box(x, vy, z - u, depth, px * 1.02, px * 1.02, color, { ao: 0, emissive });
      else vb.box(x, vy, z + u, depth, px * 1.02, px * 1.02, color, { ao: 0, emissive });
    }
    cur += (gw + 1) * px;
  }
}

// ---------------------------------------------------------------- gerobak mie ayam
const CART_COLORS = ['#4fa3d1', '#e2553f', '#4cb35a', '#f2b632', '#8a63c9', '#2fb5a8'];
/**
 * Gerobak (panjang sepanjang z, depan = +z). Penjual berdiri di z ≈ -1.15.
 * detail=false → versi sederhana untuk instancing pasukan (tanpa kaca transparan).
 */
export function buildCart(vb, { color = CART_COLORS[0], detail = true, ox = 0, oz = 0 } = {}) {
  const X = (x) => x + ox, Z = (z) => z + oz;
  const wood = '#9a6a3f', trim = '#ffffff', dark = '#2a2a30';
  // roda sepeda (kiri/kanan)
  for (const s of [-1, 1]) {
    const wx = X(s * 0.47);
    const n = detail ? 12 : 8;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      vb.cbox(wx, 0.32 + Math.sin(a) * 0.28, Z(-0.15) + Math.cos(a) * 0.28, 0.05, 0.09, 0.09, dark, { ao: 0 });
    }
    vb.cbox(wx, 0.32, Z(-0.15), 0.07, 0.08, 0.08, '#c9c9c9', { ao: 0 });
    if (detail) { vb.cbox(wx, 0.32, Z(-0.15), 0.02, 0.5, 0.02, '#9a9a9a', { ao: 0 }); vb.cbox(wx, 0.32, Z(-0.15), 0.02, 0.02, 0.5, '#9a9a9a', { ao: 0 }); }
  }
  // kaki depan
  vb.box(X(0), 0, Z(0.58), 0.08, 0.46, 0.08, wood);
  // badan gerobak
  vb.box(X(0), 0.44, Z(0.05), 0.86, 0.06, 1.36, wood);
  vb.box(X(0), 0.5, Z(0.05), 0.82, 0.46, 1.3, color, { jitter: 0.03 });
  vb.box(X(0), 0.62, Z(0.05), 0.84, 0.05, 1.32, trim, { ao: 0 });
  vb.box(X(0), 0.95, Z(0.05), 0.88, 0.05, 1.38, wood);
  // tiang & atap kaca
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) vb.box(X(sx * 0.4), 1.0, Z(0.05 + sz * 0.62), 0.05, 0.44, 0.05, wood);
  vb.box(X(0), 1.44, Z(0.05), 0.88, 0.05, 1.36, wood);
  if (!detail) {
    // kaca disederhanakan: panel pucat
    vb.box(X(0), 1.0, Z(0.05), 0.78, 0.43, 1.2, '#bfe6f2', { ao: 0 });
  } else {
    // isi etalase: mie kuning, mangkuk bertumpuk, panci ayam
    for (let i = 0; i < 3; i++) vb.box(X(0.2 - i * 0.03), 1.0, Z(0.32 - i * 0.04), 0.3, 0.06, 0.3, i === 2 ? '#f6d775' : '#f2c94c', { jitter: 0.12 });
    for (let i = 0; i < 4; i++) vb.box(X(-0.2), 1.0 + i * 0.05, Z(0.35), 0.2, 0.045, 0.2, i % 2 ? '#e94a3a' : '#ffffff', { ao: 0.1 });
    vb.box(X(-0.15), 1.0, Z(-0.25), 0.3, 0.22, 0.3, '#b7bcc4');
    vb.box(X(-0.15), 1.22, Z(-0.25), 0.26, 0.03, 0.26, '#8c5a2b');
    vb.box(X(0.2), 1.0, Z(-0.3), 0.18, 0.08, 0.3, '#7cbf5a', { jitter: 0.2 }); // sawi
  }
  // atap kecil
  vb.box(X(0), 1.49, Z(0.05), 1.0, 0.06, 1.55, '#e2443a');
  vb.box(X(0), 1.55, Z(0.05), 0.8, 0.05, 1.35, '#ffffff');
  // papan nama depan & samping: "MIE AYAM"
  const signY = 1.2, sz = Z(0.73);
  vb.box(X(0), signY - 0.12, sz, 0.8, 0.24, 0.03, '#d8312a', { ao: 0 });
  pixelText(vb, 'MIE AYAM', X(0), signY, sz + 0.02, 0.018, '#ffffff', { axis: 'x', depth: 0.012 });
  for (const s of [-1, 1]) {
    vb.box(X(s * 0.425), 0.58, Z(0.05), 0.02, 0.3, 1.1, '#d8312a', { ao: 0 });
    pixelText(vb, 'MIE AYAM', X(s * 0.44), 0.74, Z(0.05), 0.03, '#ffffff', { axis: s > 0 ? 'z' : 'zr', depth: 0.012 });
  }
  // dandang (panci kukus) di samping kanan
  vb.box(X(0.6), 0.5, Z(-0.4), 0.26, 0.4, 0.26, '#c9ced6');
  vb.box(X(0.6), 0.9, Z(-0.4), 0.22, 0.05, 0.22, '#9aa0aa');
  // pegangan dorong
  for (const s of [-1, 1]) vb.box(X(s * 0.34), 0.88, Z(-0.85), 0.05, 0.05, 0.6, wood);
  vb.box(X(0), 0.88, Z(-1.12), 0.74, 0.05, 0.05, wood);
  return vb;
}

/** gerobak detail sebagai Group (dengan kaca transparan) */
export function cart(color = CART_COLORS[0]) {
  const vb = new VoxelBuilder();
  buildCart(vb, { color, detail: true });
  const g = vb.build();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.42, 1.22), mat('#d9f3ff', { transparent: true, opacity: 0.22, roughness: 0.05 }));
  glass.position.set(0, 1.21, 0.05);
  glass.renderOrder = 2;
  g.add(glass);
  g.userData.steam = new THREE.Vector3(0.6, 1.0, -0.4);
  return g;
}
export { CART_COLORS };

// ---------------------------------------------------------------- mangkuk ayam jago
/** mangkuk mie ayam (diameter ±0.3). pusat alas di (0,0,0). full=true berisi mie. */
export function buildBowl(vb, { full = true, ox = 0, oy = 0, oz = 0, s = 1 } = {}) {
  const B = (x, y, z, w, h, d, c, o) => vb.box(ox + x * s, oy + y * s, oz + z * s, w * s, h * s, d * s, c, o);
  B(0, 0, 0, 0.13, 0.03, 0.13, '#e8e8e8');
  B(0, 0.03, 0, 0.21, 0.04, 0.21, '#ffffff');
  B(0, 0.07, 0, 0.27, 0.05, 0.27, '#ffffff');
  // pita ayam jago merah + hijau (motif klasik)
  B(0, 0.085, 0, 0.275, 0.022, 0.275, '#d8312a', { ao: 0 });
  B(0.1385, 0.075, 0.04, 0.004, 0.03, 0.05, '#2f9a4a', { ao: 0 });
  B(-0.1385, 0.075, -0.04, 0.004, 0.03, 0.05, '#2f9a4a', { ao: 0 });
  B(0, 0.12, 0, 0.3, 0.025, 0.3, '#ffffff');
  B(0, 0.142, 0, 0.305, 0.008, 0.305, '#2f5d9b', { ao: 0 }); // bibir biru
  if (full) {
    B(0, 0.12, 0, 0.25, 0.035, 0.25, '#f2c94c', { ao: 0, jitter: 0.18 });
    B(0.03, 0.15, -0.02, 0.15, 0.02, 0.13, '#f6d775', { ao: 0, jitter: 0.2 });
    for (const [x, z] of [[-0.05, 0.04], [0.02, 0.06], [-0.02, -0.04], [0.06, -0.01]]) B(x, 0.155, z, 0.045, 0.03, 0.045, '#8c4f22', { ao: 0 });
    B(0.07, 0.155, 0.06, 0.07, 0.015, 0.05, '#4caf50', { ao: 0 });
    B(-0.07, 0.155, -0.06, 0.06, 0.015, 0.06, '#5cc25f', { ao: 0 });
    B(-0.02, 0.17, 0.0, 0.02, 0.01, 0.02, '#7ed957', { ao: 0 });
    B(0.0, 0.17, 0.03, 0.02, 0.01, 0.02, '#7ed957', { ao: 0 });
  }
  return vb;
}
export function bowl(full = true) {
  const vb = new VoxelBuilder();
  buildBowl(vb, { full });
  const g = vb.build();
  // sumpit
  const ch = part(0.012, 0.012, 0.32, '#c99a5a', { x: 0.05, y: 0.2, z: 0.02, cast: false });
  ch.rotation.x = 0.35; ch.rotation.y = 0.4;
  g.add(ch);
  const ch2 = ch.clone(); ch2.position.x = 0.075; g.add(ch2);
  g.userData.chop = [ch, ch2];
  return g;
}
/** geometri mangkuk (untuk InstancedMesh tumpukan) */
export function bowlGeometry(full = false) {
  const vb = new VoxelBuilder();
  buildBowl(vb, { full });
  const g = vb.build();
  return g.children[0].geometry;
}

// ---------------------------------------------------------------- motor bebek
export function motor(color = '#e2443a') {
  const vb = new VoxelBuilder();
  const dark = '#26262c';
  for (const z of [-0.55, 0.55]) {
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; vb.cbox(0, 0.26 + Math.sin(a) * 0.22, z + Math.cos(a) * 0.22, 0.1, 0.09, 0.09, dark, { ao: 0 }); }
    vb.cbox(0, 0.26, z, 0.12, 0.1, 0.1, '#bbbbbb');
  }
  vb.box(0, 0.3, 0, 0.26, 0.22, 0.9, color);
  vb.box(0, 0.52, -0.2, 0.3, 0.14, 0.6, '#1c1c22'); // jok
  vb.box(0, 0.3, 0.45, 0.24, 0.55, 0.16, color);
  vb.box(0, 0.85, 0.48, 0.6, 0.06, 0.08, '#2a2a30'); // stang
  vb.box(0, 0.75, 0.56, 0.18, 0.14, 0.06, '#fff4c8', { emissive: true });
  vb.box(0, 0.44, -0.62, 0.22, 0.08, 0.1, '#ff4433', { emissive: true });
  return vb.build();
}

// ---------------------------------------------------------------- bangku kayu
/** tinggi permukaan dudukan bangku (setinggi lutut karakter) */
export const BENCH_SEAT = 0.34;
/** seatY pose duduk agar paha (tebal 0.2) tepat di atas dudukan, bukan menembus */
export const SIT_Y = BENCH_SEAT + 0.105;
export function bench() {
  const vb = new VoxelBuilder();
  const h = BENCH_SEAT - 0.05;
  for (const x of [-0.75, 0.75]) for (const z of [-0.18, 0.18]) vb.box(x, 0, z, 0.08, h, 0.08, '#6b4a2a');
  for (let i = 0; i < 3; i++) vb.box(0, h, -0.16 + i * 0.16, 1.8, 0.05, 0.13, '#b07a45', { jitter: 0.08 });
  for (let i = 0; i < 2; i++) vb.box(0, h + 0.2 + i * 0.16, -0.3, 1.8, 0.1, 0.04, '#b07a45', { jitter: 0.08 });
  for (const x of [-0.75, 0.75]) vb.box(x, h, -0.3, 0.06, 0.5, 0.05, '#6b4a2a');
  return vb.build();
}

// ---------------------------------------------------------------- buaya (wujud Manazi)
/**
 * Buaya voxel berhoodie merah Manazi + jambul rambutnya → identitas tetap terbaca.
 * Kepala menghadap +z. userData: jawU (rahang atas), tail[] (segmen ekor), legs[].
 */
export function crocodile() {
  const g = new THREE.Group();
  const G = '#3f9a4a', Gd = '#2f7a38', belly = '#cfe39a';
  const body = new VoxelBuilder();
  body.box(0, 0.2, 0, 0.7, 0.42, 1.1, G, { jitter: 0.06 });
  body.box(0, 0.16, 0, 0.6, 0.06, 1.0, belly, { ao: 0 });
  for (let i = 0; i < 5; i++) body.box(0, 0.62, -0.45 + i * 0.22, 0.14, 0.08, 0.12, Gd);
  // hoodie merah Manazi
  body.box(0, 0.24, 0.12, 0.76, 0.4, 0.56, '#e2443a');
  body.box(0, 0.62, -0.06, 0.5, 0.1, 0.18, '#b22f28');
  body.box(-0.16, 0.36, 0.41, 0.1, 0.1, 0.02, '#1d1d1d', { ao: 0 });
  const bm = body.build();
  g.add(bm);
  // kepala + rahang
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.55);
  g.add(head);
  const hv = new VoxelBuilder();
  hv.box(0, -0.18, 0.15, 0.56, 0.32, 0.42, G);
  hv.box(0, -0.08, 0.55, 0.4, 0.12, 0.5, Gd); // moncong bawah (rahang bawah)
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) hv.box(s * 0.17, 0.04, 0.38 + i * 0.12, 0.04, 0.05, 0.04, '#ffffff', { ao: 0 });
  head.add(hv.build());
  const jawU = new THREE.Group();
  jawU.position.set(0, 0.04, 0.3);
  head.add(jawU);
  const jv = new VoxelBuilder();
  jv.box(0, 0, 0.3, 0.42, 0.14, 0.62, G, { jitter: 0.05 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) jv.box(s * 0.18, -0.05, 0.12 + i * 0.13, 0.04, 0.06, 0.04, '#ffffff', { ao: 0 });
  jv.box(0.08, 0.14, 0.56, 0.05, 0.04, 0.05, '#1a1a1a'); jv.box(-0.08, 0.14, 0.56, 0.05, 0.04, 0.05, '#1a1a1a');
  jawU.add(jv.build());
  // mata besar kartun + jambul rambut Manazi
  for (const s of [-1, 1]) {
    head.add(part(0.16, 0.18, 0.16, '#fbfbf6', { x: s * 0.17, y: 0.18, z: 0.18, r: 0.04 }));
    head.add(part(0.08, 0.1, 0.04, '#1b1b22', { x: s * 0.17, y: 0.19, z: 0.265, r: 0.015, cast: false }));
    head.add(part(0.18, 0.05, 0.12, '#2a170f', { x: s * 0.17, y: 0.3, z: 0.2, r: 0.02, cast: false }));
  }
  head.add(part(0.22, 0.14, 0.2, '#3a2318', { y: 0.16, z: 0.02, r: 0.05 }));
  head.add(part(0.14, 0.1, 0.14, '#3a2318', { y: 0.26, z: 0.06, r: 0.04 }));
  // kaki pendek
  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(sx * 0.38, 0.22, sz * 0.32);
    l.add(part(0.16, 0.24, 0.2, Gd, { y: -0.1 }));
    l.add(part(0.2, 0.05, 0.26, Gd, { y: -0.2, z: 0.04 }));
    g.add(l); legs.push(l);
  }
  // ekor bersegmen
  const tail = [];
  let parent = g, z0 = -0.55;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i === 0 ? 0.36 : 0, i === 0 ? z0 : -0.26);
    const w = 0.5 - i * 0.08;
    seg.add(part(w, 0.3 - i * 0.04, 0.28, i % 2 ? Gd : G, { y: -0.04, z: -0.13 }));
    seg.add(part(0.08, 0.07, 0.12, Gd, { y: 0.13 - i * 0.02, z: -0.13 }));
    parent.add(seg); tail.push(seg); parent = seg;
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { jawU, head, tail, legs };
  return g;
}

// ---------------------------------------------------------------- tiang listrik + kabel
export function powerPole(vb, x, z, h = 6.5) {
  vb.box(x, 0, z, 0.22, h, 0.22, '#8d8f96');
  vb.box(x, h - 0.6, z, 1.4, 0.1, 0.12, '#6b6d74');
  for (const s of [-1, 0, 1]) vb.box(x + s * 0.55, h - 0.5, z, 0.08, 0.12, 0.08, '#e8e8e8');
}

/** kabel menggantung (catenary) antara dua titik → mesh tabung tipis */
export function wire(a, b, sag = 0.5, color = '#1d1d22') {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const k = i / 16;
    const p = new THREE.Vector3().lerpVectors(a, b, k);
    p.y -= Math.sin(Math.PI * k) * sag;
    pts.push(p);
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 4, false);
  return new THREE.Mesh(geo, mat(color, { roughness: 0.6 }));
}

/** sendok sayur (dipegang pemimpin tukang mie ayam) */
export function ladle() {
  const g = new THREE.Group();
  g.add(part(0.03, 0.42, 0.03, '#b7bcc4', { y: -0.18, cast: false }));
  g.add(part(0.14, 0.06, 0.14, '#c9ced6', { y: -0.4, z: 0.04 }));
  return g;
}
export { VC_MAT };
