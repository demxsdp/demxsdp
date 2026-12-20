// Peta tactical shooter voxel orisinal ("TAKTIKA — Situs A"):
// lantai ubin pasir, dinding, gapura, peti, tanda "A", langit cerah.
import * as THREE from 'three';
import { VoxelBuilder, canvasTex } from '../core/voxel.js';
import * as P from './props.js';
import { drawSpikeTimer } from '../effects/screens.js';
import { mulberry32 } from '../animations/easing.js';

export function makeGameMap() {
  const g = new THREE.Group();
  g.name = 'gamemap';
  const vb = new VoxelBuilder();
  const R = mulberry32(77);
  // floor tiles
  for (let x = -20; x < 20; x += 1) for (let z = -20; z < 20; z += 1) {
    vb.box(x + 0.5, -0.1, z + 0.5, 1, 0.1, 1, R() < 0.5 ? '#d9b57c' : '#d1ad73', { ao: 0 });
  }
  // site A marking
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.abs(x) === 3 || Math.abs(z) === 3) vb.box(x * 0.9, 0.0, z * 0.9 - 4, 0.9, 0.012, 0.9, '#e2a03a', { ao: 0 });
  // big "A" letter made of voxels on the floor
  const A = ['..#..', '.#.#.', '#...#', '#####', '#...#', '#...#'];
  A.forEach((row, ri) => [...row].forEach((ch, ci) => { if (ch === '#') vb.box((ci - 2) * 0.35 + 3.8, 0.0, (ri - 3) * 0.35 - 7.4, 0.34, 0.015, 0.34, '#ff7a1a', { ao: 0 }); }));
  const wall = (x, z, w, d, h = 3.2, c = '#e8c992') => { vb.box(x, 0, z, w, h, d, c, { jitter: 0.05, ao: 0.3 }); vb.box(x, h, z, w + 0.1, 0.15, d + 0.1, '#c9a46a'); };
  // perimeter walls
  wall(0, -14, 30, 1.2, 4.5); wall(-14, -2, 1.2, 25, 4.5); wall(14, -2, 1.2, 25, 4.5);
  wall(-8, 6, 10, 1, 3.2); wall(9, 6, 8, 1, 3.2);
  // archway
  vb.box(0.5, 0, -13.2, 0.9, 4.2, 1.4, '#cfae78'); vb.box(4.5, 0, -13.2, 0.9, 4.2, 1.4, '#cfae78'); vb.box(2.5, 3.6, -13.2, 4.9, 0.8, 1.4, '#cfae78');
  // inner cover walls
  wall(-6, -6, 1, 5, 2.4); wall(7, -9, 5, 1, 2.2); wall(-3, 1, 4, 1, 1.6, '#d8b884');
  // tall tower
  vb.box(-10, 0, -10, 4, 7, 4, '#e3c08a', { jitter: 0.04 });
  for (let y = 1; y < 7; y += 2) vb.box(-7.98, y, -10, 0.05, 0.8, 1.2, '#4a3a2a');
  // plants / barrels / boxes details
  for (let i = 0; i < 8; i++) vb.box(-12 + i * 3.2, 0, -13.1 + (i % 2) * 0.3, 0.6, 0.9, 0.6, i % 2 ? '#4a7a8a' : '#8a5a3a', { jitter: 0.08 });
  for (let i = 0; i < 6; i++) { vb.box(12.5, 0, -10 + i * 2.6, 0.9, 0.5, 0.9, '#6a9a4a'); vb.box(12.5, 0.5, -10 + i * 2.6, 0.6, 0.6, 0.6, '#7ab35a', { jitter: 0.1 }); }
  // orange team banners
  for (const x of [-12, 12]) vb.box(x, 2.2, -13.35, 1.2, 1.8, 0.05, '#ff7a1a');
  g.add(vb.build());

  // crates (separate for nice shadows)
  const crates = [[-2.5, -5, 1.0], [-2.5, -5, 1.0, 1], [2.2, -2.5, 0.9], [6, -4.5, 1.1], [-9, 1.5, 1.0], [8.5, 2, 0.9], [4.8, -10.5, 0.8]];
  crates.forEach(([x, z, s, stack]) => { const c = P.crate(s); c.position.set(x, stack ? s : 0, z); if (stack) c.rotation.y = 0.3; g.add(c); });

  // spike
  const spikeTex = canvasTex(128, 64, drawSpikeTimer);
  const spike = P.spikeDevice(spikeTex);
  spike.position.set(-0.6, 0, -4.2);
  spike.rotation.y = 0.35;
  g.add(spike);

  // sky + light
  const hemi = new THREE.HemisphereLight('#bfe4ff', '#b08a55', 1.3);
  g.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2d6', 3.4);
  sun.position.set(12, 22, 14);
  sun.target.position.set(0, 0, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  g.add(sun, sun.target);
  const spikeLight = new THREE.PointLight('#ff3355', 4, 3.5, 2);
  spikeLight.position.set(-0.6, 0.6, -4.0);
  g.add(spikeLight);
  return { group: g, spike, spikeTex, spikeLight };
}
