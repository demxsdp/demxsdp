// Pasukan 1000 tukang mie ayam + gerobak (InstancedMesh, 2 tingkat detail).
// Formasi: 40 kolom × 25 baris di alun-alun, bergerak ke arah +z.
import * as THREE from 'three';
import { VoxelBuilder, VC_MAT } from '../core/voxel.js';
import { buildCart, CART_COLORS } from './props.js';
import { mulberry32 } from '../animations/easing.js';

const SHIRTS = ['#f4f1e6', '#7fb6e8', '#f2d06b', '#8fd18a', '#f08a6e', '#c6a6e6'];
const SKINS = ['#c88b5e', '#e0a679', '#b97f56', '#d39b6c', '#a86f48', '#e6b48b'];

/** penjual voxel sederhana berdiri di belakang gerobak (z≈-1.25), tangan ke pegangan */
function seller(vb, shirt, skin, hat, simple) {
  const z = -1.38;
  vb.box(-0.12, 0, z, 0.17, 0.62, 0.19, '#3b3b46');
  vb.box(0.12, 0, z, 0.17, 0.62, 0.19, '#3b3b46');
  vb.box(0, 0.6, z, 0.52, 0.6, 0.32, shirt);
  vb.box(0, 0.68, z + 0.17, 0.36, 0.36, 0.02, '#e9e4d6', { ao: 0 });
  // lengan maju ke pegangan
  for (const s of [-1, 1]) vb.box(s * 0.3, 0.95, z + 0.2, 0.14, 0.14, 0.42, shirt);
  vb.box(0, 1.24, z, 0.54, 0.52, 0.5, skin);
  if (!simple) {
    for (const s of [-1, 1]) { vb.box(s * 0.12, 1.5, z + 0.255, 0.09, 0.1, 0.02, '#ffffff', { ao: 0 }); vb.box(s * 0.12, 1.51, z + 0.262, 0.05, 0.07, 0.02, '#1b1b22', { ao: 0 }); }
    vb.box(0, 1.33, z + 0.255, 0.16, 0.04, 0.02, '#4a1f22', { ao: 0 });
    vb.box(-0.15, 0.92, z, 0.14, 0.26, 0.36, '#ffffff'); // handuk
  }
  vb.box(0, 1.76, z, 0.58, 0.1, 0.54, '#1b1714');
  if (hat) { vb.box(0, 1.8, z, 0.6, 0.16, 0.56, hat); vb.box(0, 1.8, z + 0.33, 0.56, 0.04, 0.16, hat); }
}

function unitGeometry(variant, simple) {
  const vb = new VoxelBuilder();
  const shirt = SHIRTS[variant % SHIRTS.length], skin = SKINS[(variant * 5) % SKINS.length];
  const hat = variant % 3 === 2 ? null : ['#2b2b33', '#6b4a2a', '#2f5d9b', '#8a2a2a'][variant % 4];
  if (simple) {
    const c = CART_COLORS[variant % CART_COLORS.length];
    vb.box(0, 0.08, -0.15, 0.95, 0.5, 0.5, '#2a2a30');
    vb.box(0, 0.45, 0.05, 0.86, 0.5, 1.36, c);
    vb.box(0, 0.95, 0.05, 0.8, 0.45, 1.25, '#bfe6f2');
    vb.box(0, 1.4, 0.05, 1.0, 0.08, 1.5, '#e2443a');
    vb.box(0, 1.08, 0.73, 0.8, 0.24, 0.03, '#d8312a', { ao: 0 });
    vb.box(0, 1.15, 0.75, 0.6, 0.06, 0.02, '#ffffff', { ao: 0 });
    seller(vb, shirt, skin, hat, true);
  } else {
    buildCart(vb, { color: CART_COLORS[variant % CART_COLORS.length], detail: false });
    seller(vb, shirt, skin, hat, false);
  }
  const m = vb.build().children[0];
  m.geometry.userData.boxes = m.userData.boxes; // kotak tabrakan untuk QA
  return m.geometry;
}

export const ARMY = { cols: 40, rows: 25, dx: 2.05, dz: 4.3, nearRows: 5 };

export function makeArmy() {
  const g = new THREE.Group();
  g.name = 'army';
  const V = 6;
  const near = [], far = [];
  const R = mulberry32(1000);
  const units = [];
  for (let r = 0; r < ARMY.rows; r++) for (let c = 0; c < ARMY.cols; c++) {
    units.push({
      r, c,
      x: (c - (ARMY.cols - 1) / 2) * ARMY.dx + (R() - 0.5) * 0.5,
      z: -r * ARMY.dz + (R() - 0.5) * 0.8,
      v: Math.floor(R() * V), ph: R() * 10, rot: (R() - 0.5) * 0.12, delay: r * 0.05 + R() * 0.2,
    });
  }
  const meshes = [];
  for (let v = 0; v < V; v++) {
    for (const simple of [false, true]) {
      const list = units.filter((u) => u.v === v && (simple ? u.r >= ARMY.nearRows : u.r < ARMY.nearRows));
      const m = new THREE.InstancedMesh(unitGeometry(v, simple), VC_MAT, list.length);
      m.castShadow = !simple;
      m.receiveShadow = !simple;
      m.frustumCulled = false;
      m.userData.list = list;
      g.add(m);
      meshes.push(m);
      (simple ? far : near).push(m);
    }
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  /**
   * update(t, advance, {skipCenter}) — advance = jarak maju (m); bob = goyangan jalan.
   * hide = fungsi(u) → true untuk menyembunyikan unit tertentu (mis. pusat, ditempati rig).
   */
  g.userData.update = (t, advance, { walk = 1, hide = null, spreadIn = 1 } = {}) => {
    for (const m of meshes) {
      const list = m.userData.list;
      let n = 0;
      for (const u of list) {
        if (hide && hide(u)) continue;
        const bob = Math.abs(Math.sin((t + u.ph) * 6)) * 0.05 * walk;
        // advance ≤ 0 = masih di belakang; baris belakang sedikit tertinggal (selisih antar-baris < celah antar-gerobak)
        const lag = u.delay * 0.12 * Math.max(0, -advance);
        _p.set(u.x * spreadIn, bob, u.z + advance - lag);
        _e.set(0, u.rot + Math.sin((t + u.ph) * 6) * 0.03 * walk, Math.sin((t + u.ph) * 3) * 0.02 * walk);
        _q.setFromEuler(_e);
        _m.compose(_p, _q, _s);
        m.setMatrixAt(n++, _m);
      }
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    }
  };
  g.userData.units = units;
  return g;
}

/** tumpukan mangkuk (InstancedMesh). setCount(n) → n mangkuk tersusun di menara-menara */
export function makeBowlStack(geo, n = 1000) {
  const m = new THREE.InstancedMesh(geo, VC_MAT, n);
  m.castShadow = true;
  m.frustumCulled = false;
  m.count = 0;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1.25, 1.25, 1.25);
  // menara: urutan pengisian (menara 0 dekat Manamas dulu)
  const towers = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * (0.15 + (i / 9) * 0.7) + Math.PI; // busur di belakang
    const rr = 1.15 + (i % 2) * 0.55;
    towers.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  m.userData.setCount = (count, t = 0, wobble = 1) => {
    const c = Math.min(n, Math.floor(count));
    // 1 → menara pertama; isi merata tiap 100
    let k = 0;
    for (let i = 0; i < c; i++) {
      const tw = Math.floor(i / 100), h = i % 100;
      const [x, z] = towers[tw];
      const sway = Math.sin(t * 2.2 + tw) * 0.0009 * h * h * 0.05 * wobble;
      _p.set(x + sway, h * 0.083 * 1.25, z);
      _e.set(0, (i * 0.37) % 6.28, sway * 0.2);
      _q.setFromEuler(_e);
      _m.compose(_p, _q, _s);
      m.setMatrixAt(k++, _m);
    }
    m.count = k;
    m.instanceMatrix.needsUpdate = true;
    m.visible = k > 0;
  };
  m.userData.towers = towers;
  return m;
}
