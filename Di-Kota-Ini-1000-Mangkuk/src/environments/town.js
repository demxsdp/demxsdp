// Kota fiktif Indonesia (voxel): jalan utama, rumah genteng, ruko berpapan nama,
// warung tenda, tiang listrik & kabel, pohon mangga/kelapa/pisang, motor,
// alun-alun luas di ujung jalan (tempat pasukan tukang mie ayam muncul),
// gunung di kejauhan, dan "kota terbalik" semesta lain (untuk Incursion).
import * as THREE from 'three';
import { VoxelBuilder, canvasTex, mat } from '../core/voxel.js';
import { mulberry32 } from '../animations/easing.js';
import { cart, bench, motor, powerPole, wire, CART_COLORS } from './props.js';

export const FONT_TITLE = '"Lilita One", "Rubik", sans-serif';
export const FONT_UI = 'Silkscreen, monospace';

/** lokasi penting (koordinat lokal kota) */
export const SPOT = {
  warung: new THREE.Vector3(-5.2, 0.15, 0),     // pojok warung (adegan utama)
  cart: new THREE.Vector3(-4.6, 0.15, 3.2),      // gerobak mie ayam di depan warung
  bench: new THREE.Vector3(-6.6, 0.0, -3.5),     // bangku menunggu (di luar dinding samping warung), kaki di tanah
  fieldEdge: new THREE.Vector3(0, 0.15, -62),    // ujung jalan → alun-alun
  rift: new THREE.Vector3(0, 58, -150),          // pusat tabrakan semesta (langit)
};
export const FIELD_Z0 = -66; // alun-alun mulai di sini ke arah -z

function signTex(text, bg, fg, sub) {
  return canvasTex(512, 128, (ctx, W, H) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${sub ? 54 : 64}px ${FONT_TITLE}`;
    ctx.fillText(text, W / 2, sub ? H * 0.4 : H / 2);
    if (sub) { ctx.font = `26px ${FONT_UI}`; ctx.fillText(sub, W / 2, H * 0.8); }
  });
}

export function makeTown() {
  const g = new THREE.Group();
  g.name = 'town';
  const vb = new VoxelBuilder();
  const R = mulberry32(1945);
  // ------------------------------------------------ tanah, jalan, trotoar
  vb.box(0, -0.25, -60, 400, 0.25, 360, '#86b85c', { ao: 0 });
  vb.box(0, -0.05, -10, 7, 0.06, 100, '#4b4e57', { ao: 0 });
  for (let z = -58; z < 40; z += 4) vb.box(0, 0.01, z, 0.22, 0.02, 2, '#f2f2f2', { ao: 0 });
  for (const s of [-1, 1]) {
    vb.box(s * 4.6, 0, -10, 2.2, 0.15, 100, '#cfc6b6', { ao: 0, jitter: 0.03 });
    vb.box(s * 3.55, 0, -10, 0.12, 0.17, 100, '#9a9488', { ao: 0 }); // kanstin
  }
  // polisi tidur kuning-hitam
  for (let i = 0; i < 7; i++) vb.box(-3 + i * 1, -0.02, 9, 1, 0.12, 0.5, i % 2 ? '#1d1d1d' : '#f2c32c', { ao: 0 });

  // ------------------------------------------------ bangunan
  const pastel = ['#f4e3b1', '#f2c38b', '#bfe0c8', '#f0b8b0', '#c9d8f2', '#efe6d6', '#e8c6e8', '#fff1c9'];
  const roof = (x, z, w, d, y, col = '#c4562f') => {
    for (let i = 0; i < 4; i++) vb.box(x, y + i * 0.38, z, w + 0.5 - i * (w * 0.22), 0.38, d + 0.5 - i * (d * 0.22), i % 2 ? col : '#b34a28', { jitter: 0.05 });
  };
  const house = (x, z, w, d, col, face) => {
    // face: +1 → menghadap +x, -1 → menghadap -x
    const h = 3.2;
    vb.box(x, 0.15, z, w, h, d, col, { jitter: 0.04, ao: 0.3 });
    roof(x, z, w, d, 0.15 + h);
    const fx = x + face * (w / 2 + 0.02);
    vb.box(fx, 0.15, z - d * 0.22, 0.06, 2.1, 1.0, '#7a4e2c');                // pintu
    vb.box(fx, 1.2, z + d * 0.2, 0.06, 1.1, 1.4, '#9fd2ee');                  // jendela
    vb.box(fx + face * 0.02, 1.15, z + d * 0.2, 0.08, 0.1, 1.6, '#ffffff');
    vb.box(fx + face * 0.02, 2.3, z + d * 0.2, 0.08, 0.1, 1.6, '#ffffff');
    // teras & pagar rendah
    vb.box(x + face * (w / 2 + 0.7), 0.15, z, 1.4, 0.12, d, '#d9cbb3', { ao: 0 });
    for (let k = -d / 2; k <= d / 2 + 0.01; k += 0.5) vb.box(x + face * (w / 2 + 1.5), 0.15, z + k, 0.1, 0.8, 0.1, '#ffffff');
    vb.box(x + face * (w / 2 + 1.5), 0.85, z, 0.06, 0.1, d, '#ffffff');
    // pot tanaman
    vb.box(x + face * (w / 2 + 1.1), 0.27, z + d * 0.42, 0.35, 0.3, 0.35, '#b5533c');
    vb.box(x + face * (w / 2 + 1.1), 0.57, z + d * 0.42, 0.45, 0.4, 0.45, '#4f9a4a', { jitter: 0.1 });
  };
  const ruko = (x, z, w, d, floors, col, face) => {
    const fh = 3.0, h = floors * fh;
    vb.box(x, 0.15, z, w, h, d, col, { jitter: 0.03, ao: 0.3 });
    vb.box(x, 0.15 + h, z, w + 0.2, 0.3, d + 0.2, '#8a8f99');
    const fx = x + face * (w / 2 + 0.02);
    // rolling door lantai 1
    vb.box(fx, 0.15, z, 0.06, 2.4, d * 0.8, '#b9bec7');
    for (let k = 0; k < 8; k++) vb.box(fx + face * 0.02, 0.3 + k * 0.28, z, 0.04, 0.04, d * 0.8, '#9aa0ab', { ao: 0 });
    // kanopi
    vb.box(x + face * (w / 2 + 0.6), 2.75, z, 1.2, 0.12, d, ['#e2443a', '#2f80ed', '#4cb35a', '#f2b632'][Math.floor(R() * 4)]);
    for (let f = 1; f < floors; f++) for (const k of [-1, 1]) {
      vb.box(fx, 0.15 + f * fh + 0.8, z + k * d * 0.22, 0.06, 1.3, 1.2, R() < 0.3 ? '#ffe6a6' : '#9fd2ee');
      vb.box(fx + face * 0.03, 0.15 + f * fh + 0.75, z + k * d * 0.22, 0.08, 0.08, 1.4, '#ffffff');
    }
    return { fx, signY: 3.4, z };
  };
  // sisi kiri (x<0) & kanan (x>0) sepanjang jalan
  const signs = [
    ['WARUNG BU SRI', '#2f80ed', '#ffffff', 'KOPI • GORENGAN • PULSA'], ['TOKO MAKMUR', '#f2b632', '#3a1c0a', 'SEMBAKO MURAH'], ['BENGKEL JAYA', '#e2443a', '#ffffff', 'TAMBAL BAN 24 JAM'],
    ['FOTOKOPI', '#4cb35a', '#ffffff', 'JILID • LAMINATING'], ['APOTEK SEHAT', '#ffffff', '#1f8a4c', 'BUKA SETIAP HARI'], ['MIE AYAM', '#d8312a', '#ffffff', 'PAK KUMIS • BAKSO'],
  ];
  let si = 0;
  const signMeshes = [];
  const addSign = (x, y, z, face, k) => {
    const [t, bg, fg, sub] = signs[k % signs.length];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: signTex(t, bg, fg, sub), roughness: 0.6 }));
    m.position.set(x + face * 0.05, y, z);
    m.rotation.y = face * Math.PI / 2;
    g.add(m); signMeshes.push(m);
  };
  for (const side of [-1, 1]) {
    for (let z = -54; z < 36; z += 8.5) {
      if (side === -1 && z > -6 && z < 8) continue; // ruang warung
      const face = -side;
      const isRuko = R() < 0.55;
      const x = side * (9.6 + R() * 0.6);
      if (isRuko) {
        const r = ruko(x, z, 7, 7.2, 2 + Math.floor(R() * 2), pastel[Math.floor(R() * pastel.length)], face);
        addSign(r.fx, r.signY, z, face, si++);
      } else house(x, z, 6.4, 6.6, pastel[Math.floor(R() * pastel.length)], face);
    }
  }
  // gedung-gedung tinggi di belakang (skyline)
  const skyline = (vbx, n, rad, seed, tint = 1) => {
    const r = mulberry32(seed);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = rad + r() * 40;
      const x = Math.cos(a) * d, z = -40 + Math.sin(a) * d;
      if (z < -60 && Math.abs(x) < 80) continue; // biarkan alun-alun lapang
      const h = 10 + r() * 28, w = 6 + r() * 6;
      vbx.box(x, 0, z, w, h, w, new THREE.Color(pastel[Math.floor(r() * pastel.length)]).multiplyScalar(0.9 * tint).getStyle(), { ao: 0.2, jitter: 0.05 });
      vbx.box(x, h, z, w * 0.6, 1.5, w * 0.6, '#9aa0ab');
      for (let f = 2; f < h - 1; f += 2.4) vbx.box(x, f, z, w + 0.04, 0.7, w + 0.04, '#7fa6c8', { ao: 0 });
    }
  };
  skyline(vb, 46, 60, 77);
  // gunung di kejauhan
  for (const [x, z, s, c] of [[-110, -260, 1, '#5f8f7a'], [70, -300, 1.3, '#6b9a86'], [180, -230, 0.8, '#77a690']]) {
    for (let i = 0; i < 9; i++) vb.box(x, i * 6 * s, z, (120 - i * 13) * s, 6 * s, (90 - i * 9.5) * s, i > 6 ? '#e6efe9' : c, { ao: 0 });
  }

  // ------------------------------------------------ warung pojok (adegan utama)
  {
    const wx = -8.2, wz = 0.5;
    vb.box(wx, 0.15, wz, 4.2, 3.2, 6, '#e8d6b0', { ao: 0.3 });
    roof(wx, wz, 4.2, 6, 3.35, '#9b4a2a');
    // meja etalase depan + rak renceng jajanan
    vb.box(wx + 2.4, 0.15, wz, 0.8, 1.0, 4.2, '#9a6a3f');
    vb.box(wx + 2.4, 1.15, wz, 0.85, 0.06, 4.3, '#7a5233');
    for (let i = 0; i < 9; i++) vb.box(wx + 2.75, 1.7 + (i % 3) * 0.25, wz - 1.8 + Math.floor(i / 3) * 1.6 + (i % 3) * 0.1, 0.04, 0.22, 0.9, ['#e2443a', '#f2b632', '#2f80ed', '#4cb35a', '#ff3b8a'][i % 5], { ao: 0, jitter: 0.2 });
    // tenda belang
    for (let i = 0; i < 8; i++) vb.box(wx + 2.85, 2.75, wz - 3 + i * 0.75 + 0.375, 1.7, 0.1, 0.75, i % 2 ? '#2f80ed' : '#ffffff', { ao: 0 });
    vb.box(wx + 3.68, 2.55, wz, 0.08, 0.3, 6.0, '#2f80ed', { ao: 0 });
    // galon & kursi plastik
    vb.box(wx + 1.6, 0.15, wz + 2.4, 0.4, 0.55, 0.4, '#7fd0ff');
    for (const k of [0, 1]) vb.box(wx + 3.6, 0.15, wz - 1 + k * 0.9, 0.45, 0.45, 0.45, '#e2443a');
  }

  // ------------------------------------------------ pohon
  const mango = (x, z, s = 1) => {
    vb.box(x, 0.15, z, 0.45 * s, 2.0 * s, 0.45 * s, '#7a5236');
    vb.box(x, 1.8 * s, z, 2.6 * s, 1.6 * s, 2.6 * s, '#3f8a3e', { jitter: 0.1 });
    vb.box(x + 0.3 * s, 3.2 * s, z - 0.2 * s, 1.8 * s, 1.1 * s, 1.8 * s, '#4f9e48', { jitter: 0.1 });
  };
  const palm = (x, z, s = 1, lean = 0.3) => {
    let px = x, y = 0.15;
    for (let i = 0; i < 9; i++) { vb.box(px, y, z, 0.32 * s, 0.7 * s, 0.32 * s, i % 2 ? '#8a6a46' : '#7a5c3c'); y += 0.7 * s; px += lean * 0.08 * i * s; }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      for (let j = 1; j <= 4; j++) vb.box(px + Math.cos(a) * j * 0.45 * s, y + 0.2 * s - j * j * 0.06 * s, z + Math.sin(a) * j * 0.45 * s, 0.5 * s, 0.12 * s, 0.5 * s, j % 2 ? '#3f9a3e' : '#4fb04a', { ao: 0 });
    }
    vb.box(px, y - 0.2 * s, z, 0.5 * s, 0.4 * s, 0.5 * s, '#6b8a2a');
  };
  const banana = (x, z) => {
    vb.box(x, 0.15, z, 0.25, 1.4, 0.25, '#7a9a4a');
    for (let k = 0; k < 5; k++) { const a = k * 1.3; vb.box(x + Math.cos(a) * 0.55, 1.3 + (k % 2) * 0.2, z + Math.sin(a) * 0.55, 0.9, 0.08, 0.4, '#5cb04f', { ao: 0 }); }
  };
  for (let z = -52; z < 34; z += 11) { mango(-6.6, z + 3, 0.85 + R() * 0.3); if (z < -8 || z > 10) mango(6.6, z + 7, 0.85 + R() * 0.3); }
  palm(6.4, 2, 1, 0.4); palm(-13.5, -8, 1.1, -0.3); palm(13.8, 14, 1.0, 0.2); banana(-11.2, 4.5); banana(-10.8, -3.2);

  // ------------------------------------------------ tiang listrik + kabel
  const poleZ = [];
  for (let z = -56; z < 38; z += 14) { powerPole(vb, 5.7, z); poleZ.push(z); }
  for (let i = 0; i < poleZ.length - 1; i++) for (const s of [-1, 0, 1]) g.add(wire(new THREE.Vector3(5.7 + s * 0.55, 6.0, poleZ[i]), new THREE.Vector3(5.7 + s * 0.55, 6.0, poleZ[i + 1]), 0.45 + s * 0.05));
  // kabel menyeberang ke warung
  g.add(wire(new THREE.Vector3(5.7, 6.0, 0 + -0), new THREE.Vector3(-6.2, 3.6, 0.5), 0.6));

  // ------------------------------------------------ alun-alun
  vb.box(0, -0.06, FIELD_Z0 - 70, 150, 0.08, 140, '#7ab055', { ao: 0, jitter: 0.04 });
  for (let x = -70; x <= 70; x += 10) vb.box(x, -0.02, FIELD_Z0 - 70, 0.2, 0.04, 140, '#8cc466', { ao: 0 });
  // beringin besar di tepi alun-alun
  {
    const bx = -34, bz = FIELD_Z0 - 18;
    vb.box(bx, 0, bz, 1.8, 6, 1.8, '#6b4a2a');
    for (const [dx, dy, dz, s] of [[0, 6, 0, 9], [-3, 8, 2, 6], [3, 8.5, -2, 6.5], [0, 10, 0, 5]]) vb.box(bx + dx, dy, bz + dz, s, 3, s, '#2f7a38', { jitter: 0.12 });
  }
  // pagar besi rendah di tepi alun-alun
  for (let x = -60; x <= 60; x += 1.2) if (Math.abs(x) > 4.5) vb.box(x, 0, FIELD_Z0 + 0.5, 0.08, 0.9, 0.08, '#2f5d4a');
  vb.box(-32.25, 0.8, FIELD_Z0 + 0.5, 55.5, 0.08, 0.08, '#2f5d4a'); vb.box(32.25, 0.8, FIELD_Z0 + 0.5, 55.5, 0.08, 0.08, '#2f5d4a');
  // ------------------------------------------------ kendaraan parkir (statis)
  const motors = [];
  for (const [x, z, c, r] of [[3.2, -6, '#e2443a', 0.1], [3.1, 14, '#2f80ed', -0.15], [-3.0, -20, '#f2b632', 0.2], [3.3, -32, '#ffffff', 0]]) {
    const m = motor(c); m.position.set(x, 0, z); m.rotation.y = r; g.add(m); motors.push(m);
  }
  // angkot (mobil biru muda)
  const angkot = (x, z, c) => {
    vb.box(x, 0.3, z, 1.7, 1.5, 3.8, c);
    vb.box(x, 1.3, z + 0.2, 1.72, 0.5, 3.0, '#9fd0f0', { ao: 0 });
    vb.box(x, 1.8, z, 1.75, 0.12, 3.85, '#ffffff');
    for (const a of [-1, 1]) for (const b of [-1, 1]) vb.box(x + a * 0.7, 0.0, z + b * 1.25, 0.4, 0.55, 0.55, '#1d1d22');
  };
  angkot(-1.7, -40, '#7fd0ff'); angkot(1.7, 22, '#ffd23a');

  const base = vb.build();
  g.add(base);

  // ------------------------------------------------ properti hero
  const heroCart = cart(CART_COLORS[0]);
  heroCart.position.copy(SPOT.cart);
  heroCart.rotation.y = Math.PI / 2; // depan menghadap jalan (+x)
  g.add(heroCart);
  const heroBench = bench();
  heroBench.position.copy(SPOT.bench);
  heroBench.rotation.y = Math.PI / 2;
  g.add(heroBench);

  // ------------------------------------------------ cahaya
  const hemi = new THREE.HemisphereLight('#d6ecff', '#6a8a4a', 1.15);
  g.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d6', 3.0);
  sun.position.set(30, 44, 26);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  g.add(sun, sun.target);
  const sunOff = sun.position.clone();
  /** arahkan frustum bayangan matahari ke titik fokus (x,z) */
  const aimSun = (x, z, spread = 26) => {
    sun.target.position.set(x, 0, z);
    sun.position.set(x + sunOff.x, sunOff.y, z + sunOff.z);
    const c = sun.shadow.camera;
    if (c.right !== spread) { Object.assign(c, { left: -spread, right: spread, top: spread, bottom: -spread }); c.updateProjectionMatrix(); }
  };

  return { group: g, base, hemi, sun, aimSun, heroCart, heroBench, motors, signMeshes };
}

/** Kota terbalik dari semesta lain (dipasang di langit saat Incursion) */
export function makeOtherCity() {
  const vb = new VoxelBuilder();
  const r = mulberry32(4242);
  const cols = ['#8e6ad8', '#5bc0d8', '#d86aa8', '#6a7ed8', '#c8a0f0'];
  vb.box(0, -1.2, 0, 160, 1.2, 120, '#3a2a5e', { ao: 0 });
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 150, z = (r() - 0.5) * 110;
    const h = 6 + r() * 26, w = 4 + r() * 7;
    vb.box(x, 0, z, w, h, w, cols[Math.floor(r() * cols.length)], { ao: 0.25, jitter: 0.06 });
    for (let f = 2; f < h - 1; f += 2.2) vb.box(x, f, z, w + 0.05, 0.6, w + 0.05, '#ffe6ff', { ao: 0, emissive: r() < 0.5 });
  }
  const g = vb.build({ cast: false, receive: false });
  g.scale.y = -1; // terbalik: gedung menggantung ke bawah
  return g;
}

export { mat };
