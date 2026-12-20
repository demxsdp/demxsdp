// Kota voxel "Kota Para Gamer": jalan, gedung, pohon, lampu, mobil,
// papan iklan game, rumah Manamas, dan warga yang sedang main game.
import * as THREE from 'three';
import { VoxelBuilder, part, canvasTex, screenMesh } from '../core/voxel.js';
import { mulberry32 } from '../animations/easing.js';
import { FONT_TITLE, FONT_UI } from '../effects/screens.js';

export function makeCity() {
  const g = new THREE.Group();
  g.name = 'city';
  const vb = new VoxelBuilder();
  const R = mulberry32(2024);
  // ground & roads: main street along Z at x=0, cross street along X at z=-20
  vb.box(0, -0.2, -20, 140, 0.2, 140, '#7fb35a', { ao: 0 });
  vb.box(0, -0.05, -20, 7, 0.06, 140, '#4a4d57', { ao: 0 });            // main road
  vb.box(0, -0.05, -20, 140, 0.06, 7, '#4a4d57', { ao: 0 });            // cross road
  for (let z = -88; z < 48; z += 4) vb.box(0, 0.01, z, 0.25, 0.02, 2, '#f2f2f2', { ao: 0 });
  for (let x = -68; x < 68; x += 4) if (Math.abs(x) > 4) vb.box(x, 0.01, -20, 2, 0.02, 0.25, '#f2f2f2', { ao: 0 });
  // sidewalks
  for (const s of [-1, 1]) {
    vb.box(s * 5, 0, -20, 3, 0.15, 140, '#cfc6b6', { ao: 0, jitter: 0.03 });
    vb.box(-20, 0, -20 + s * 5, 140, 0.15, 3, '#cfc6b6', { ao: 0, jitter: 0.03 });
  }
  const palette = ['#f2c38b', '#e88d6d', '#8fc3e0', '#b5a3dc', '#f4e3b1', '#9fd3a8', '#e0b0c8', '#d9d4c7'];
  const building = (x, z, w, d, h, col) => {
    vb.box(x, 0.15, z, w, h, d, col, { jitter: 0.04, ao: 0.3 });
    vb.box(x, 0.15 + h, z, w + 0.2, 0.25, d + 0.2, '#6b6f7a');
    // windows (emissive warm / cool)
    const fl = Math.floor(h / 1.6);
    for (let f = 0; f < fl; f++) for (let i = 0; i < Math.floor(w / 1.3); i++) {
      const wx = x - w / 2 + 0.8 + i * 1.3;
      const lit = R() < 0.55;
      const c = lit ? (R() < 0.5 ? '#ffe6a6' : '#a6e3ff') : '#3a4a66';
      for (const side of [1, -1]) vb.box(wx, 0.9 + f * 1.6, z + side * (d / 2 + 0.02), 0.7, 0.8, 0.04, c, { emissive: lit });
    }
    // rooftop details
    if (R() < 0.6) vb.box(x + (R() - 0.5) * w * 0.5, 0.4 + h, z, 1.2, 0.8, 1.2, '#9aa0ab');
    if (R() < 0.4) vb.box(x - w * 0.25, 0.4 + h, z + d * 0.2, 0.15, 1.6, 0.15, '#555');
  };
  for (let side of [-1, 1]) {
    for (let z = -84; z < 40; z += 9) {
      if (Math.abs(z + 20) < 7) continue;
      const near = z > -12 && z < 22;
      if (side === 1 && near) continue; // space for Manamas house block
      const h = 4 + R() * 14;
      building(side * (11 + R() * 2), z, 7 + R() * 2, 7, h, palette[Math.floor(R() * palette.length)]);
    }
    for (let x = -64; x < 64; x += 9) {
      if (Math.abs(x) < 9) continue;
      building(x, -20 + side * (11 + R() * 2), 7, 7, 4 + R() * 12, palette[Math.floor(R() * palette.length)]);
    }
  }
  // Manamas' house (2 floors, yellow window) at x=10, z=6, facing road (-X)
  const hx = 10, hz = 6;
  vb.box(hx, 0.15, hz, 7, 6, 7, '#f6e1b8', { ao: 0.3 });
  vb.box(hx, 6.15, hz, 7.6, 0.4, 7.6, '#b5533c');
  vb.box(hx, 6.55, hz, 6.4, 0.5, 6.4, '#c9603f');
  vb.box(hx, 7.05, hz, 4.8, 0.5, 4.8, '#b5533c');
  vb.box(hx - 3.52, 0.15, hz + 1.8, 0.06, 2.2, 1.1, '#8a5a3a');           // door
  vb.box(hx - 3.52, 3.4, hz - 1.4, 0.06, 1.6, 2.0, '#ffd98a', { emissive: true }); // Manamas' window (lit)
  vb.box(hx - 3.56, 3.35, hz - 1.4, 0.1, 0.12, 2.2, '#ffffff');
  vb.box(hx - 3.56, 5.0, hz - 1.4, 0.1, 0.12, 2.2, '#ffffff');
  vb.box(hx - 3.52, 0.9, hz - 1.4, 0.06, 1.3, 2.0, '#a6d8ff', { emissive: true });
  vb.box(hx - 3.6, 3.25, hz - 1.4, 0.4, 0.1, 2.3, '#8a5a3a');
  // fence + garden
  for (let z = hz - 3.5; z < hz + 3.6; z += 0.6) vb.box(hx - 4.4, 0.15, z, 0.12, 0.8, 0.12, '#ffffff');
  vb.box(hx - 4.4, 0.6, hz, 0.06, 0.1, 7, '#ffffff');
  // trees
  const tree = (x, z, s = 1) => {
    vb.box(x, 0.15, z, 0.4 * s, 1.6 * s, 0.4 * s, '#7a5236');
    vb.box(x, 1.5 * s, z, 2.0 * s, 1.3 * s, 2.0 * s, '#4f9a4a', { jitter: 0.08 });
    vb.box(x, 2.6 * s, z, 1.4 * s, 0.9 * s, 1.4 * s, '#5fb35a', { jitter: 0.08 });
  };
  for (let z = -80; z < 40; z += 8) { if (Math.abs(z + 20) > 6) { tree(-6.8, z + 2, 0.9 + R() * 0.3); if (z < -12 || z > 22) tree(6.8, z + 4, 0.9 + R() * 0.3); } }
  tree(6.6, -6, 1.1); tree(6.6, 18, 1.0);
  // street lamps
  for (let z = -80; z < 40; z += 12) for (const s of [-1, 1]) {
    vb.box(s * 3.9, 0.15, z, 0.15, 3.6, 0.15, '#3a3d46');
    vb.box(s * 3.6, 3.7, z, 0.7, 0.12, 0.2, '#3a3d46');
    vb.box(s * 3.35, 3.55, z, 0.3, 0.15, 0.25, '#fff4c8', { emissive: true });
  }
  // cars
  const car = (x, z, c, rot) => {
    const w = rot ? 3.2 : 1.6, d = rot ? 1.6 : 3.2;
    vb.box(x, 0.3, z, w, 0.7, d, c);
    vb.box(x, 1.0, z, w * (rot ? 0.55 : 0.9), 0.55, d * (rot ? 0.9 : 0.55), c);
    vb.box(x, 1.05, z, w * (rot ? 0.5 : 0.92), 0.42, d * (rot ? 0.92 : 0.5), '#9fd0f0');
    for (const a of [-1, 1]) for (const b of [-1, 1]) vb.box(x + a * (w / 2 - 0.35), 0.0, z + b * (d / 2 - 0.5), 0.5, 0.5, 0.5, '#1d1d22');
  };
  car(-1.7, -40, '#e2443a'); car(1.7, -2, '#3d7fd8'); car(1.7, -60, '#f3c12c'); car(-30, -18.3, '#4cb35a', true); car(28, -21.7, '#ffffff', true);
  // benches & gaming kiosk & shop front TV
  vb.box(-5.2, 0.15, 10, 0.6, 0.45, 2.0, '#8a5a3a'); vb.box(-5.45, 0.6, 10, 0.1, 0.5, 2.0, '#8a5a3a');
  vb.box(-5.2, 0.15, -4, 0.6, 0.45, 2.0, '#8a5a3a'); vb.box(-5.45, 0.6, -4, 0.1, 0.5, 2.0, '#8a5a3a');
  // kiosk
  vb.box(-5.4, 0.15, 3, 1.2, 1.0, 1.4, '#3d7fd8');
  vb.box(-5.4, 1.15, 3, 1.3, 0.08, 1.5, '#2a5fa8');
  vb.box(-5.8, 1.15, 3, 0.1, 1.0, 1.0, '#1c1d22');
  vb.box(-5.74, 1.25, 3, 0.02, 0.8, 0.85, '#7dfc9b', { emissive: true });
  g.add(vb.build());

  // billboard with game art (canvas)
  const bbTex = canvasTex(1024, 512, (ctx, W, H) => {
    const gr = ctx.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#3a1c6e'); gr.addColorStop(1, '#0d4a7a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f3c12c'; ctx.font = `${H * 0.3}px ${FONT_TITLE}`; ctx.textAlign = 'center';
    ctx.fillText('KOTA GAMER', W / 2, H * 0.45);
    ctx.fillStyle = '#fff'; ctx.font = `${H * 0.11}px ${FONT_UI}`;
    ctx.fillText('SEMUA JAGO. SEMUA PRO.', W / 2, H * 0.68);
    ctx.fillStyle = '#7dfc9b'; ctx.fillText('RANK #1 DI SETIAP RUMAH', W / 2, H * 0.84);
  });
  const bb = screenMesh(12, 6, bbTex, { glow: 1.1 });
  bb.position.set(-11.2, 13, -26);
  bb.rotation.y = Math.PI / 2 - 0.2;
  g.add(bb);
  const bbFrame = new VoxelBuilder();
  bbFrame.box(-11.4, 9.7, -26, 0.4, 6.6, 12.6, '#2a2d36');
  bbFrame.box(-11.6, 0.15, -23, 0.4, 9.6, 0.4, '#2a2d36'); bbFrame.box(-11.6, 0.15, -29, 0.4, 9.6, 0.4, '#2a2d36');
  const bf = bbFrame.build(); bf.rotation.y = -0.2; bf.position.set(-2.3, 0, -5.0); g.add(bf);

  // shop-front TV (kids gaming)
  const tvTex = canvasTex(256, 160, (ctx, W, H) => { ctx.fillStyle = '#1a2a50'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#7dfc9b'; ctx.font = `${H * 0.3}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.fillText('PERFECT!', W / 2, H * 0.45); ctx.fillStyle = '#f3c12c'; ctx.fillText('x99 COMBO', W / 2, H * 0.8); });
  const tv = screenMesh(2.0, 1.25, tvTex, { glow: 1.2 });
  tv.position.set(-7.42, 1.6, 14); tv.rotation.y = Math.PI / 2; g.add(tv);
  const shop = new VoxelBuilder();
  shop.box(-9.5, 0.15, 14, 4, 3.6, 6, '#f4e3b1');
  shop.box(-7.45, 0.6, 14, 0.06, 2.0, 2.5, '#1c1d22');
  shop.box(-7.3, 3.2, 14, 0.6, 0.5, 6.2, '#e2443a');
  g.add(shop.build());

  // daylight
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#6a8a4a', 1.25);
  g.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d6', 3.2);
  sun.position.set(32, 42, 22);
  sun.target.position.set(0, 0, -5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  g.add(sun, sun.target);

  return { group: g, anchors: { houseWindow: new THREE.Vector3(hx - 3.55, 4.2, hz - 1.4), kiosk: new THREE.Vector3(-5.0, 0.15, 3), bench1: new THREE.Vector3(-5.1, 0.15, 10), bench2: new THREE.Vector3(-5.1, 0.15, -4), shopTV: new THREE.Vector3(-7.4, 0.15, 14) } };
}
