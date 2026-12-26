// Utilitas voxel: material reusable, cache geometri, dan VoxelBuilder
// yang menggabungkan ribuan kotak statis menjadi satu mesh (1 draw call)
// dengan vertex color + "baked" ambient occlusion sederhana.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------- materials
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.0,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0),
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    flatShading: false,
  });
  matCache.set(key, m);
  return m;
}
export const VC_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
export const VC_EMISSIVE = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

// ---------------------------------------------------------------- geometry
const geoCache = new Map();
/** kotak ber-bevel lembut (untuk karakter & properti hero) */
export function rbox(w, h, d, r = null) {
  const rr = r ?? Math.min(w, h, d) * 0.16;
  const key = `r${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${rr.toFixed(3)}`;
  if (!geoCache.has(key)) geoCache.set(key, new RoundedBoxGeometry(w, h, d, 2, rr));
  return geoCache.get(key);
}
export function box(w, h, d) {
  const key = `b${w}_${h}_${d}`;
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(key);
}

/** Mesh kotak bevel dengan pivot di (ox,oy,oz) relatif terhadap pusat. */
export function part(w, h, d, color, { r = null, x = 0, y = 0, z = 0, cast = true, receive = true, matOpts } = {}) {
  const m = new THREE.Mesh(rbox(w, h, d, r), mat(color, matOpts));
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

// ---------------------------------------------------------------- builder
const _c = new THREE.Color();
const FACE_SHADE = [0.93, 0.93, 1.0, 0.72, 0.97, 0.9]; // +x -x +y -y +z -z (sedikit variasi agar voxel terbaca)

/**
 * VoxelBuilder: kumpulkan kotak lalu build() → satu Mesh.
 * box(x,y,z,w,h,d,color, {ao, emissive, jitter})
 *  - (x,y,z) = pusat bawah (y = alas) agar mudah menumpuk.
 */
export class VoxelBuilder {
  constructor() {
    this.std = { pos: [], col: [], nor: [], idx: [] };
    this.emi = { pos: [], col: [], nor: [], idx: [] };
    this.std.boxes = []; this.emi.boxes = [];
  }
  box(x, y, z, w, h, d, color, o = {}) {
    const L = o.emissive ? this.emi : this.std;
    _c.set(color);
    if (o.jitter) {
      const j = (Math.sin(x * 12.9898 + z * 78.233 + y * 37.719) * 43758.5453) % 1;
      const k = 1 + (Math.abs(j) - 0.5) * o.jitter;
      _c.multiplyScalar(k);
    }
    const ao = o.ao ?? 0.22; // gelapkan vertex bawah (kontak)
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    L.boxes.push(x0, y0, z0, x1, y1, z1); // kotak tabrakan (dipakai alat QA dev/collide.cjs)
    const faces = [
      [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]],
      [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]],
      [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
      [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
      [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]],
    ];
    faces.forEach((f, fi) => {
      if (o.skip && o.skip.includes(fi)) return;
      const base = L.pos.length / 3;
      for (let v = 0; v < 4; v++) {
        const p = f[v];
        L.pos.push(p[0], p[1], p[2]);
        L.nor.push(f[4][0], f[4][1], f[4][2]);
        const isBottom = p[1] === y0 && fi !== 3;
        const s = (o.emissive ? 1 : FACE_SHADE[fi]) * (isBottom && !o.emissive ? 1 - ao : 1);
        L.col.push(_c.r * s, _c.g * s, _c.b * s);
      }
      L.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return this;
  }
  /** kotak dengan pusat geometris (bukan alas) */
  cbox(x, y, z, w, h, d, color, o) { return this.box(x, y - h / 2, z, w, h, d, color, o); }

  _geo(L) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(L.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(L.col, 3));
    g.setIndex(L.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(L.idx, 1) : new THREE.Uint16BufferAttribute(L.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
  build({ cast = true, receive = true, material = VC_MAT } = {}) {
    const grp = new THREE.Group();
    if (this.std.pos.length) {
      const m = new THREE.Mesh(this._geo(this.std), material);
      m.castShadow = cast; m.receiveShadow = receive;
      m.userData.boxes = this.std.boxes;
      grp.add(m);
    }
    if (this.emi.pos.length) {
      const m = new THREE.Mesh(this._geo(this.emi), VC_EMISSIVE);
      m.userData.boxes = this.emi.boxes;
      grp.add(m);
    }
    return grp;
  }
}

// ---------------------------------------------------------------- canvas textures
export function canvasTex(w, h, draw, { pixel = false } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (pixel) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; }
  tex.userData = { cv, ctx, last: null };
  tex.redraw = (state) => {
    const k = JSON.stringify(state ?? null);
    if (k === tex.userData.last) return;
    tex.userData.last = k;
    ctx.save();
    draw(ctx, w, h, state);
    ctx.restore();
    tex.needsUpdate = true;
  };
  tex.redraw(undefined);
  return tex;
}

/** Layar (plane) yang memancarkan cahaya sendiri dengan CanvasTexture */
export function screenMesh(w, h, tex, { glow = 1.0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(glow, glow, glow) }));
  return m;
}

/** Bola voxel (kumpulan kubus yang membentuk bola) — dipakai untuk "murid" bola */
export function voxelBall(radius, n, colorA, colorB) {
  const vb = new VoxelBuilder();
  const s = (radius * 2) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    const x = -radius + s * (i + 0.5), y = -radius + s * (j + 0.5), z = -radius + s * (k + 0.5);
    const r = Math.hypot(x, y, z);
    if (r > radius || r < radius - s * 1.8) continue;
    const stripe = Math.abs(y) < s * 1.1 || Math.abs(x) < s * 0.6;
    vb.box(x, y - s / 2, z, s * 1.001, s * 1.001, s * 1.001, stripe ? colorB : colorA, { ao: 0, jitter: 0.08 });
  }
  return vb.build();
}
