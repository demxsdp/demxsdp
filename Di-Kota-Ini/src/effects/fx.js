// Efek visual deterministik: ledakan kubus kartun (eliminasi tanpa darah),
// tracer tembakan, muzzle flash, ikon "koneksi terputus", debu.
import * as THREE from 'three';
import { mulberry32, clamp, outCubic } from '../animations/easing.js';

/** Kumpulan kubus yang pecah ke segala arah (eliminasi kartun) */
export function makeBurst(colors = ['#7a3b3b', '#3b3f4a', '#ff7a1a', '#c08a62', '#ffffff'], n = 46, seed = 1) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
  mesh.castShadow = true;
  const R = mulberry32(seed);
  const c = new THREE.Color();
  const parts = [];
  for (let i = 0; i < n; i++) {
    c.set(colors[i % colors.length]); mesh.setColorAt(i, c);
    const a = R() * Math.PI * 2, up = 0.4 + R() * 0.9;
    parts.push({ dir: new THREE.Vector3(Math.cos(a) * (0.5 + R()), up * 2.2, Math.sin(a) * (0.5 + R())), off: new THREE.Vector3((R() - 0.5) * 0.4, R() * 1.5, (R() - 0.5) * 0.3), s: 0.08 + R() * 0.1, spin: (R() - 0.5) * 14 });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  mesh.visible = false;
  /** dt = waktu sejak pecah; origin = kaki target (lokal parent) */
  mesh.userData.update = (dt, origin) => {
    mesh.visible = dt >= 0 && dt < 1.6;
    if (!mesh.visible) return;
    for (let i = 0; i < n; i++) {
      const pr = parts[i];
      p.copy(origin).add(pr.off);
      p.x += pr.dir.x * dt * 1.4; p.z += pr.dir.z * dt * 1.4;
      p.y += pr.dir.y * dt - 4.9 * dt * dt;
      if (p.y < pr.s / 2) p.y = pr.s / 2;
      e.set(pr.spin * dt, pr.spin * dt * 0.6, 0); q.setFromEuler(e);
      const k = pr.s * (1 - clamp((dt - 0.9) / 0.7));
      s.set(k, k, k);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

/** tracer: balok tipis bercahaya dari a ke b */
export function makeTracer(color = '#7dfcf0') {
  const g = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), toneMapped: false, transparent: true }));
  g.visible = false;
  const flash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6c8').multiplyScalar(3), toneMapped: false, transparent: true }));
  flash.visible = false;
  const grp = new THREE.Group();
  grp.add(g, flash);
  const mid = new THREE.Vector3();
  grp.userData.fire = (a, b, dt) => {
    const vis = dt >= 0 && dt < 0.14;
    g.visible = vis; flash.visible = dt >= 0 && dt < 0.08;
    if (!vis) return;
    mid.copy(a).lerp(b, 0.5);
    g.position.copy(mid);
    g.lookAt(b);
    g.scale.set(1, 1, a.distanceTo(b));
    g.material.opacity = 1 - dt / 0.14;
    flash.position.copy(a);
    flash.rotation.set(dt * 20, dt * 13, 0);
    flash.scale.setScalar(1 + dt * 6);
    flash.material.opacity = 1 - dt / 0.08;
  };
  return grp;
}

/** ikon koneksi terputus (voxel wifi + tanda silang) di atas kepala */
export function makeDisconnectIcon() {
  const g = new THREE.Group();
  const mk = (w, h, x, y, col, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), toneMapped: false })); m.position.set(x, y, z); g.add(m); return m; };
  // background plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.04), new THREE.MeshBasicMaterial({ color: '#1a1c26', toneMapped: false }));
  plate.position.z = -0.04; g.add(plate);
  // wifi arcs (stepped voxels)
  const grey = '#8a8fa3';
  mk(0.1, 0.1, 0, -0.22, grey);
  [[0.3, -0.08], [0.5, 0.04], [0.7, 0.16]].forEach(([w, y]) => { mk(w, 0.08, 0, y, grey); mk(0.08, 0.1, -w / 2, y - 0.06, grey); mk(0.08, 0.1, w / 2, y - 0.06, grey); });
  // red X
  const x1 = mk(0.55, 0.11, 0.18, -0.16, '#ff3344', 0.05); x1.rotation.z = Math.PI / 4;
  const x2 = mk(0.55, 0.11, 0.18, -0.16, '#ff3344', 0.05); x2.rotation.z = -Math.PI / 4;
  x1.scale.set(0.55, 1, 1); x2.scale.set(0.55, 1, 1);
  g.visible = false;
  return g;
}
