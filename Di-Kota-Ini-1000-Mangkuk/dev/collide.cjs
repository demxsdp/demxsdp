// QA tabrakan / clipping: evaluasi setiap frame (tanpa render GL), lalu uji tumpang-tindih
// OBB (Separating Axis Theorem, dengan kedalaman penetrasi) antara:
//   • bagian tubuh karakter ↔ karakter lain, properti, gerobak pasukan, dan kota (bangunan, trotoar, tanah)
//   • lengan bawah/tangan ↔ badan/kepala/kaki sendiri, kaki kiri ↔ kaki kanan
//   • properti bergerak (gerobak, mangkuk, buaya, motor melayang, bangku) ↔ kota & satu sama lain
// usage: node dev/collide.cjs [step=1] [from=0] [to=1740] [out.json]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [step = '1', from = '0', to = '1740', out = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 540, height: 960 } });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.goto('http://localhost:5173/index.html?render=1');
  await p.waitForFunction('window.FILM && (window.FILM.ready||window.FILM.error)', { timeout: 300000 });
  const res = await p.evaluate(async ({ step, from, to }) => {
    const F = window.FILM, W = F.world, D = F.director, FPS = F.FPS;
    const THREE = await import('three');
    const JOINTS = new Set(['scaleRoot', 'hips', 'spine', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hipL', 'hipR', 'knL', 'knR', 'ftL', 'ftR']);
    const BODY = new Set(['spine', 'neck', 'head', 'hips', 'hipL', 'hipR', 'knL', 'knR', 'ftL', 'ftR']);
    const FORE = new Set(['elL', 'elR', 'haL', 'haR']);
    const HAND = new Set(['haL', 'haR']);
    // ---- label pemilik objek
    const charOf = new Map(); for (const [k, c] of Object.entries(W.allChars)) charOf.set(c.root, k);
    const label = new Map();
    const lab = (o, n) => { if (o && o.isObject3D) label.set(o, n); };
    for (const [k, v] of Object.entries(W)) {
      if (k === 'scene') continue;
      if (v && v.isObject3D) lab(v, k);
      else if (Array.isArray(v)) v.forEach((o, i) => lab(o, k + i));
    }
    lab(W.town.heroCart, 'heroCart'); lab(W.town.heroBench, 'heroBench'); (W.town.motors || []).forEach((m, i) => lab(m, 'parkMotor' + i));
    lab(W.town.base, 'town');
    const SKIP = new Set(['fx', 'dust', 'debris', 'stars', 'rift', 'riftHolder', 'other', 'bowlStack', 'beams', 'glows']);
    // ---- OBB
    const obb = (min, max, M) => {
      const e = M.elements;
      const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2, cz = (min[2] + max[2]) / 2;
      const c = [e[0] * cx + e[4] * cy + e[8] * cz + e[12], e[1] * cx + e[5] * cy + e[9] * cz + e[13], e[2] * cx + e[6] * cy + e[10] * cz + e[14]];
      const ax = [], h = [];
      for (let k = 0; k < 3; k++) {
        const v = [e[k * 4], e[k * 4 + 1], e[k * 4 + 2]], l = Math.hypot(...v) || 1;
        ax.push([v[0] / l, v[1] / l, v[2] / l]); h.push(((max[k] - min[k]) / 2) * l);
      }
      // AABB dunia untuk broadphase
      const r = [0, 1, 2].map((i) => Math.abs(ax[0][i]) * h[0] + Math.abs(ax[1][i]) * h[1] + Math.abs(ax[2][i]) * h[2]);
      return { c, ax, h, lo: [c[0] - r[0], c[1] - r[1], c[2] - r[2]], hi: [c[0] + r[0], c[1] + r[1], c[2] + r[2]] };
    };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const aabbHit = (A, B) => A.lo[0] < B.hi[0] && A.hi[0] > B.lo[0] && A.lo[1] < B.hi[1] && A.hi[1] > B.lo[1] && A.lo[2] < B.hi[2] && A.hi[2] > B.lo[2];
    /** kedalaman penetrasi minimum (m), ≤0 = tidak bersentuhan */
    const depth = (A, B) => {
      const T = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]];
      let best = Infinity;
      const test = (L) => {
        const l = Math.hypot(...L); if (l < 1e-6) return true;
        const n = [L[0] / l, L[1] / l, L[2] / l];
        const ra = A.h[0] * Math.abs(dot(A.ax[0], n)) + A.h[1] * Math.abs(dot(A.ax[1], n)) + A.h[2] * Math.abs(dot(A.ax[2], n));
        const rb = B.h[0] * Math.abs(dot(B.ax[0], n)) + B.h[1] * Math.abs(dot(B.ax[1], n)) + B.h[2] * Math.abs(dot(B.ax[2], n));
        const o = ra + rb - Math.abs(dot(T, n));
        if (o < best) best = o;
        return o > 0;
      };
      for (let i = 0; i < 3; i++) if (!test(A.ax[i])) return best;
      for (let i = 0; i < 3; i++) if (!test(B.ax[i])) return best;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!test(cross(A.ax[i], B.ax[j]))) return best;
      return best;
    };
    // ---- grid statis untuk kota (base) — dihitung sekali
    W.scene.updateMatrixWorld(true);
    const townMeshes = W.town.base.children;
    const GRID = 2, grid = new Map();
    const key = (i, k) => i * 100003 + k;
    for (const m of townMeshes) {
      const bx = m.userData.boxes; if (!bx) continue;
      for (let i = 0; i < bx.length; i += 6) {
        const o = obb([bx[i], bx[i + 1], bx[i + 2]], [bx[i + 3], bx[i + 4], bx[i + 5]], m.matrixWorld);
        o.owner = 'town'; o.part = 'town';
        for (let gx = Math.floor(o.lo[0] / GRID); gx <= Math.floor(o.hi[0] / GRID); gx++)
          for (let gz = Math.floor(o.lo[2] / GRID); gz <= Math.floor(o.hi[2] / GRID); gz++) {
            const k = key(gx, gz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o);
          }
      }
    }
    const townNear = (A) => {
      const s = new Set();
      for (let gx = Math.floor(A.lo[0] / GRID); gx <= Math.floor(A.hi[0] / GRID); gx++)
        for (let gz = Math.floor(A.lo[2] / GRID); gz <= Math.floor(A.hi[2] / GRID); gz++) for (const o of grid.get(key(gx, gz)) || []) s.add(o);
      return s;
    };
    const visible = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const issues = [];
    for (let f = from; f < to; f += step) {
      const t = f / FPS;
      const fr = D.evaluate(t);
      const camv = fr.views && fr.views[0] && fr.views[0].camera;
      if (camv) { camv.updateMatrixWorld(true); camv.updateProjectionMatrix && 0; }
      W.scene.updateMatrixWorld(true);
      const cols = []; // dinamis: {obb.., owner, part, isChar}
      const charRoots = [];
      const walk = (o, owner, part, isChar, dyn) => {
        if (!o.visible) return;
        if (charOf.has(o)) { owner = charOf.get(o); isChar = true; part = 'root'; charRoots.push(o); }
        else if (!isChar && label.has(o)) { owner = label.get(o); if (SKIP.has(owner.replace(/\d+$/, ''))) return; dyn = owner !== 'town'; }
        else if (!isChar && !owner && o.parent && (o.parent === W.scene || o.parent === W.town.group)) { owner = 'decor:' + (o.name || o.type) + '#' + o.id; dyn = false; }
        if (isChar && JOINTS.has(o.name)) part = o.name;
        if (o === W.town.base) return; // grid statis
        if (o.isSprite || o.isPoints || o.isLine) return;
        if (o.isInstancedMesh) {
          if (owner !== 'army') return;
          const bx = o.geometry.userData.boxes; if (!bx) return;
          const IM = new THREE.Matrix4(), M = new THREE.Matrix4();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, IM); M.multiplyMatrices(o.matrixWorld, IM);
            const px = M.elements[12], pz = M.elements[14];
            if (!charRoots.length && !cols.length) { /* ditangani nanti */ }
            for (let j = 0; j < bx.length; j += 6) { const B = obb([bx[j], bx[j + 1], bx[j + 2]], [bx[j + 3], bx[j + 4], bx[j + 5]], M); B.owner = 'armyUnit' + i + '@' + o.id; B.part = 'army'; B.dyn = true; B.px = px; B.pz = pz; cols.push(B); }
          }
          return;
        }
        if (o.isMesh && (dyn || isChar || (owner && owner.startsWith('decor:')))) {
          const m = o.material; if (m && (m.blending === THREE.AdditiveBlending || m.depthWrite === false || (m.transparent && m.opacity < 0.3))) return;
          const bx = o.userData.boxes;
          if (bx) for (let j = 0; j < bx.length; j += 6) { const B = obb([bx[j], bx[j + 1], bx[j + 2]], [bx[j + 3], bx[j + 4], bx[j + 5]], o.matrixWorld); Object.assign(B, { owner, part, isChar, dyn: !!dyn || isChar }); cols.push(B); }
          else {
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const bb = o.geometry.boundingBox; if (!bb || bb.isEmpty()) return;
            const B = obb(bb.min.toArray(), bb.max.toArray(), o.matrixWorld); Object.assign(B, { owner, part, isChar, dyn: !!dyn || isChar }); cols.push(B);
          }
        }
        for (const c of o.children) walk(c, owner, part, isChar, dyn);
      };
      walk(W.scene, null, null, false, false);
      // hanya unit pasukan yang dekat karakter/properti lain
      const others = cols.filter((c) => c.part !== 'army');
      const near = (c) => others.some((o) => Math.abs(o.c[0] - c.px) < 3 && Math.abs(o.c[2] - c.pz) < 4);
      const all = cols.filter((c) => c.part !== 'army' || near(c));
      const P = new THREE.Vector3();
      const inView = (A, B) => { if (!camv) return false; P.set((A.c[0] + B.c[0]) / 2, (A.c[1] + B.c[1]) / 2, (A.c[2] + B.c[2]) / 2).project(camv); return Math.abs(P.x) <= 1.05 && Math.abs(P.y) <= 1.05 && P.z < 1 && P.z > -1; };
      const add = (A, B, d) => issues.push({ f, a: A.owner + '.' + A.part, b: B.owner + '.' + B.part, d: +d.toFixed(3), v: inView(A, B), at: [A, B].map((X) => X.c.map((q) => +q.toFixed(2)) + '/' + X.h.map((q) => +(q * 2).toFixed(2))).join(' | ') });
      for (let i = 0; i < all.length; i++) {
        const A = all[i];
        if (A.isChar) for (const B of townNear(A)) {
          if (!aabbHit(A, B)) continue;
          const d = depth(A, B); if (d > 0.025) add(A, B, d);
        } else if (A.part !== 'army' && A.dyn) for (const B of townNear(A)) {
          if (!aabbHit(A, B)) continue;
          const d = depth(A, B); if (d > 0.03) add(A, B, d);
        }
        for (let j = i + 1; j < all.length; j++) {
          const B = all[j];
          if (!A.isChar && !B.isChar && A.owner === B.owner) continue;
          if (A.part === 'army' && B.part === 'army') continue;
          let thr = 0.025;
          if (A.isChar && B.isChar && A.owner === B.owner) {
            // tubuh sendiri: lengan bawah/tangan ↔ badan, kaki kiri ↔ kaki kanan
            const pa = A.part, pb = B.part;
            const arm = (FORE.has(pa) && BODY.has(pb)) || (FORE.has(pb) && BODY.has(pa));
            const legs = /^(kn|ft)/.test(pa) && /^(kn|ft)/.test(pb) && pa.slice(-1) !== pb.slice(-1);
            if (!arm && !legs) continue;
            thr = 0.04;
          } else if (!A.isChar && !B.isChar) {
            if (!(A.dyn && B.dyn)) continue;
            thr = 0.03;
          }
          // mangkuk dipegang tangan = kontak yang disengaja
          const bowlHand = (X, Y) => /^bowls\d/.test(X.owner) && Y.isChar && HAND.has(Y.part);
          if (bowlHand(A, B) || bowlHand(B, A)) thr = 0.06;
          if (A.isChar && B.isChar && HAND.has(A.part) && HAND.has(B.part)) thr = 0.05; // janji kelingking
          if (!aabbHit(A, B)) continue;
          const d = depth(A, B); if (d > thr) add(A, B, d);
        }
      }
    }
    return issues;
  }, { step: +step, from: +from, to: +to });
  await b.close();
  // ringkas: pasangan pemilik (tanpa indeks kotak) → rentang frame
  const runs = new Map();
  for (const it of res) {
    const k = [it.a, it.b].map((s) => s.replace(/armyUnit\d+@\d+/, 'armyUnit')).sort().join(' × ');
    if (!runs.has(k)) runs.set(k, []);
    const r = runs.get(k), last = r[r.length - 1];
    if (last && it.f - last.f1 <= +step * 3) { last.f1 = it.f; last.v = last.v || it.v; if (it.d > last.d) { last.d = it.d; last.fw = it.f; last.at = it.at; } }
    else r.push({ f0: it.f, f1: it.f, d: it.d, fw: it.f, v: it.v, at: it.at });
  }
  const list = [];
  for (const [k, r] of runs) for (const x of r) list.push({ pair: k, ...x });
  list.sort((a, b) => a.f0 - b.f0);
  for (const x of list) console.log(`${x.v ? 'VIEW' : '    '} ${(x.f0 / 30).toFixed(2)}–${(x.f1 / 30).toFixed(2)}s  worst ${(x.fw / 30).toFixed(2)}s  ${(x.d * 100).toFixed(1)}cm  ${x.pair}`);
  console.log(`${list.length} rentang tembusan, ${res.length} kejadian`);
  if (out) fs.writeFileSync(out, JSON.stringify(list, null, 1));
})();
