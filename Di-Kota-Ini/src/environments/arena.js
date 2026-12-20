// Arena esports megah: panggung, 5 booth, layar LED raksasa, truss lampu,
// ribuan penonton voxel (InstancedMesh), podium, dan confetti.
import * as THREE from 'three';
import { VoxelBuilder, part, canvasTex, screenMesh, mat } from '../core/voxel.js';
import * as P from './props.js';
import { drawLED, drawMonitor, drawStatCard } from '../effects/screens.js';
import { mulberry32, hash1 } from '../animations/easing.js';

export const BOOTH_X = [-3.2, -1.6, 0, 1.6, 3.2];
export const BOOTH_ORDER = ['manabud', 'manazi', 'manamas', 'manaceng', 'manandra'];
export const STAGE_Y = 1.2;

export function makeArena() {
  const g = new THREE.Group();
  g.name = 'arena';
  const vb = new VoxelBuilder();
  // floor
  vb.box(0, -0.1, 10, 80, 0.1, 80, '#14161f', { ao: 0 });
  // stage
  vb.box(0, 0, -1.5, 16, STAGE_Y, 9, '#22263a');
  vb.box(0, STAGE_Y - 0.06, -1.5, 16.2, 0.06, 9.2, '#f3c12c', { emissive: true });
  for (let i = 0; i < 14; i++) vb.box(-7.5 + i * 1.15, 0.2, 3.02, 0.7, 0.18, 0.04, '#4aa3ff', { emissive: true });
  vb.box(0, STAGE_Y, -1.5, 15.6, 0.02, 8.6, '#2c3148', { ao: 0 });
  // stairs
  for (let i = 0; i < 4; i++) vb.box(7.2 + i * 0.0, i * 0.3, 3.4 + (3 - i) * 0.35, 1.5, 0.3, 0.35, '#2a2e44');
  // back LED wall frame
  vb.box(0, 0, -8.6, 26, 14.5, 0.6, '#0b0d16');
  // side towers with LED stripes
  for (const s of [-1, 1]) {
    vb.box(s * 11.5, 0, -6, 2.4, 12, 2.4, '#1a1d2b');
    for (let y = 1; y < 12; y += 1.2) vb.box(s * 11.5, y, -4.78, 2.0, 0.3, 0.04, s > 0 ? '#ff3b8a' : '#4aa3ff', { emissive: true });
  }
  // truss
  for (const z of [-4, 2.5]) vb.box(0, 13, z, 30, 0.5, 0.5, '#3a3d46');
  for (const x of [-14, 14]) vb.box(x, 0, -1, 0.5, 13.5, 0.5, '#3a3d46');
  for (let x = -12; x <= 12; x += 3) { vb.box(x, 12.2, 2.5, 0.5, 0.8, 0.6, '#222'); vb.box(x, 12.2, -4, 0.5, 0.8, 0.6, '#222'); }
  // stadium tiers (audience platforms)
  for (let r = 0; r < 14; r++) {
    const z = 7 + r * 1.3, y = r * 0.55;
    vb.box(0, 0, z, 44, y + 0.3, 1.3, r % 2 ? '#1d2030' : '#22263a', { ao: 0.1 });
  }
  for (const s of [-1, 1]) for (let r = 0; r < 10; r++) vb.box(s * (16 + r * 1.3), 0, 0, 1.3, r * 0.55 + 0.3, 16, r % 2 ? '#1d2030' : '#22263a');
  // booths
  const booths = {};
  const ledMon = [];
  BOOTH_ORDER.forEach((who, i) => {
    const x = BOOTH_X[i];
    const bg = new THREE.Group();
    bg.position.set(x, STAGE_Y, 0);
    const d = P.desk({ w: 1.35, d: 0.65, top: '#1c1f2b', leg: '#111' });
    d.position.set(0, 0, 0.0); bg.add(d);
    const tex = canvasTex(320, 190, drawMonitor);
    const m = P.monitor(tex, { w: 0.6, h: 0.34 });
    m.position.set(0, 0.74, 0.15); m.rotation.y = Math.PI; bg.add(m);
    const kb = P.keyboard({ rgb: ['#f3c12c', '#ff3b8a', '#4aa3ff'], labels: who === 'manamas' });
    kb.position.set(0, 0.74, -0.18); kb.rotation.y = Math.PI; bg.add(kb);
    const ms = P.mouse('#1c1d22', '#4aa3ff'); ms.position.set(-0.36, 0.74, -0.18); ms.rotation.y = Math.PI; bg.add(ms);
    const ch = P.gamingChair('#191b24', { manamas: '#f3c12c', manazi: '#e2443a', manabud: '#4cb35a', manaceng: '#3d7fd8', manandra: '#8a56c8' }[who]);
    ch.position.set(0, 0, -0.68); bg.add(ch);
    // booth front panel with team color
    const panel = new VoxelBuilder();
    panel.box(0, 0, 0.42, 1.4, 0.7, 0.06, '#1a1d2b');
    panel.box(0, 0.62, 0.455, 1.3, 0.05, 0.02, { manamas: '#f3c12c', manazi: '#e2443a', manabud: '#4cb35a', manaceng: '#3d7fd8', manandra: '#8a56c8' }[who], { emissive: true });
    bg.add(panel.build());
    g.add(bg);
    booths[who] = { group: bg, tex, keyboard: kb, mouse: ms, chair: ch, seat: new THREE.Vector3(x, STAGE_Y, -0.68) };
    ledMon.push(tex);
  });
  // podium (hidden until S10)
  const podium = new THREE.Group();
  const pv = new VoxelBuilder();
  pv.box(0, 0, 0, 5.4, 0.55, 1.6, '#f3c12c');
  pv.box(0, 0.55, 0, 5.2, 0.05, 1.5, '#fff1b0', { emissive: true });
  pv.box(0, 0.1, 0.81, 1.0, 0.35, 0.02, '#1a1d2b');
  podium.add(pv.build());
  const num = screenMesh(0.6, 0.3, canvasTex(128, 64, (ctx, W, H) => { ctx.fillStyle = '#1a1d2b'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#f3c12c'; ctx.font = `${H * 0.8}px "Lilita One"`; ctx.textAlign = 'center'; ctx.fillText('#1', W / 2, H * 0.82); }));
  num.position.set(0, 0.28, 0.83); podium.add(num);
  podium.position.set(0, STAGE_Y, 1.6);
  podium.visible = false;
  g.add(podium);

  g.add(vb.build({ cast: true, receive: true }));

  // LED wall
  const ledTex = canvasTex(1280, 560, drawLED);
  const led = screenMesh(24, 10.5, ledTex, { glow: 1.15 });
  led.position.set(0, 7.6, -8.28);
  g.add(led);

  // portrait stat board (S10) in front of LED wall
  const statTex = canvasTex(540, 900, drawStatCard);
  const stat = screenMesh(4.2, 7.0, statTex, { glow: 1.0 });
  stat.position.set(0, 7.4, -8.0);
  const statFrame = new THREE.Mesh(new THREE.BoxGeometry(4.5, 7.3, 0.2), mat('#0b0d16'));
  statFrame.position.set(0, 7.4, -8.12);
  const statG = new THREE.Group(); statG.add(stat, statFrame); statG.visible = false;
  g.add(statG);

  // crowd (instanced)
  const crowd = makeCrowd();
  g.add(crowd.group);

  // lights
  const hemi = new THREE.HemisphereLight('#5a6aa8', '#141018', 0.9);
  g.add(hemi);
  const spots = [];
  const spotCols = ['#ffffff', '#8fc8ff', '#ff9ad0', '#ffe39a'];
  [[-6, 12.5, 2.5], [6, 12.5, 2.5], [-2, 12.5, -4], [2, 12.5, -4]].forEach((p, i) => {
    const s = new THREE.SpotLight(spotCols[i], 300, 30, 0.38, 0.55, 1.4);
    s.position.set(...p);
    s.target.position.set(p[0] * 0.3, STAGE_Y, 0);
    s.castShadow = i < 2;
    if (s.castShadow) { s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; }
    g.add(s, s.target);
    spots.push(s);
  });
  const front = new THREE.DirectionalLight('#cfd8ff', 1.1);
  front.position.set(0, 8, 14); front.target.position.set(0, 1.5, 0);
  g.add(front, front.target);
  const ledGlow = new THREE.PointLight('#7a6cff', 30, 18, 1.5);
  ledGlow.position.set(0, 5, -5.5);
  g.add(ledGlow);

  // visible light cones (additive)
  const coneMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const cones = [];
  spots.forEach((s, i) => {
    const len = 13;
    const geo = new THREE.ConeGeometry(Math.tan(0.38) * len, len, 24, 1, true);
    geo.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(geo, coneMat.clone());
    m.material.color.set(spotCols[i]);
    m.position.copy(s.position);
    g.add(m);
    cones.push(m);
  });

  // confetti
  const confetti = makeConfetti();
  g.add(confetti.mesh);

  return { group: g, booths, ledTex, led, crowd, spots, cones, podium, confetti, ledMon, statTex, statBoard: statG };
}

function makeCrowd() {
  const R = mulberry32(99);
  const pts = [];
  for (let r = 0; r < 14; r++) for (let i = 0; i < 70; i++) {
    const x = -21 + i * 0.6 + (R() - 0.5) * 0.2;
    pts.push([x, r * 0.55 + 0.3, 7 + r * 1.3 + 0.2 + (R() - 0.5) * 0.2]);
  }
  for (const s of [-1, 1]) for (let r = 0; r < 10; r++) for (let i = 0; i < 26; i++) pts.push([s * (16 + r * 1.3), r * 0.55 + 0.3, -7 + i * 0.6]);
  const n = pts.length;
  const bodyG = new THREE.BoxGeometry(0.42, 0.55, 0.3);
  bodyG.translate(0, 0.28, 0);
  const headG = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  headG.translate(0, 0.72, 0);
  const stickG = new THREE.BoxGeometry(0.05, 0.32, 0.05);
  stickG.translate(0.25, 1.0, 0.05);
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n);
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), n);
  const sticks = new THREE.InstancedMesh(stickG, new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  const cols = ['#f3c12c', '#e2443a', '#4cb35a', '#3d7fd8', '#8a56c8', '#ff7a1a', '#e8e8e8', '#2b2b33', '#ff3b8a'];
  const skins = ['#e0a679', '#c88b5e', '#b97f56', '#e6b48b', '#9c6a46'];
  const stickCols = ['#f3c12c', '#4aa3ff', '#ff3b8a', '#7dfc9b'];
  const c = new THREE.Color();
  pts.forEach((p, i) => {
    c.set(cols[Math.floor(R() * cols.length)]); bodies.setColorAt(i, c);
    c.set(skins[Math.floor(R() * skins.length)]); heads.setColorAt(i, c);
    c.set(stickCols[i % 4]).multiplyScalar(2.2); sticks.setColorAt(i, c);
  });
  const group = new THREE.Group();
  group.add(bodies, heads, sticks);
  bodies.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  /** excite 0..1: tingkat sorakan. t: waktu (deterministik) */
  const update = (t, excite = 0.2) => {
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const ph = hash1(i) * 6.28;
      const jump = Math.max(0, Math.sin(t * (6 + hash1(i + 3) * 4) + ph)) * 0.35 * excite;
      const sway = Math.sin(t * 2.2 + ph) * 0.12 * (0.3 + excite);
      const face = p[2] < 6 ? (p[0] > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.PI;
      e.set(0, face + sway * 0.4, sway * 0.3);
      q.setFromEuler(e);
      v.set(p[0], p[1] + jump, p[2]);
      m.compose(v, q, s);
      bodies.setMatrixAt(i, m);
      heads.setMatrixAt(i, m);
      // lightstick: wave
      e.set(0, face, Math.sin(t * 5 + ph) * 0.5 * (0.4 + excite));
      q.setFromEuler(e);
      m.compose(v, q, s);
      sticks.setMatrixAt(i, m);
    }
    bodies.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    sticks.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return { group, update, count: n };
}

function makeConfetti() {
  const N = 900;
  const geo = new THREE.PlaneGeometry(0.09, 0.14);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N);
  const cols = ['#f3c12c', '#e2443a', '#4cb35a', '#3d7fd8', '#8a56c8', '#ffffff', '#ff3b8a'];
  const c = new THREE.Color();
  const seeds = [];
  const R = mulberry32(5);
  for (let i = 0; i < N; i++) {
    c.set(cols[i % cols.length]).multiplyScalar(1.1); mesh.setColorAt(i, c);
    seeds.push({ x: (R() - 0.5) * 18, z: -4 + R() * 12, y0: 13 + R() * 4, v: 0.9 + R() * 0.8, delay: R() * 2.5, ph: R() * 6.28, spin: 3 + R() * 6 });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  /** dt = waktu sejak confetti dimulai (deterministik); <0 = tidak terlihat */
  const update = (dt) => {
    mesh.visible = dt >= 0;
    if (dt < 0) return;
    for (let i = 0; i < N; i++) {
      const p = seeds[i];
      const tt = Math.max(0, dt - p.delay);
      const y = p.y0 - tt * p.v * 1.6;
      const x = p.x + Math.sin(tt * 1.8 + p.ph) * 0.4;
      const z = p.z + Math.cos(tt * 1.3 + p.ph) * 0.3;
      e.set(tt * p.spin, tt * p.spin * 0.7, p.ph);
      q.setFromEuler(e);
      v.set(x, y < 1.25 ? 1.25 + (STAGE_Y - 1.2) : y, z);
      const sc = dt - p.delay < 0 ? 0.0001 : 1;
      s.set(sc, sc, sc);
      m.compose(v, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(-1);
  return { mesh, update };
}
