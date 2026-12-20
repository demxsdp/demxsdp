// Definisi lima karakter utama + figuran (musuh, warga).
// Desain, proporsi, rambut, dan warna dipertahankan konsisten sepanjang film.
import { CharacterRig } from './rig.js';
import { mulberry32 } from '../animations/easing.js';

// hair: [x, y, z, w, h, d, color?] relatif ke puncak kepala
const curly = (() => {
  const r = mulberry32(7);
  const out = [];
  for (let x = -0.26; x <= 0.27; x += 0.13) for (let z = -0.24; z <= 0.25; z += 0.12) {
    const edge = Math.abs(x) > 0.2 || Math.abs(z) > 0.2;
    out.push([x + (r() - 0.5) * 0.03, 0.04 + r() * 0.06 - (edge ? 0.05 : 0), z, 0.16, 0.15 + r() * 0.05, 0.15]);
  }
  out.push([0, -0.16, -0.27, 0.6, 0.3, 0.08]);
  for (const s of [-1, 1]) out.push([s * 0.31, -0.08, -0.06, 0.07, 0.24, 0.42]);
  out.push([-0.12, -0.03, 0.28, 0.16, 0.1, 0.06], [0.1, -0.02, 0.28, 0.14, 0.09, 0.06]);
  return out;
})();

export const DEFS = {
  manamas: {
    name: 'Manamas', seed: 11,
    hoodie: '#f3c12c', hoodieDark: '#d39d12', logo: '#ffffff', string: '#fff7d6',
    pants: '#3b4a6b', shoe: '#e8e8e8', sole: '#c94a3a',
    skin: '#e0a679', skinDark: '#c98d63', hairColor: '#17161c', browColor: '#17161c',
    eyeW: 0.125, eyeH: 0.15, eyeSep: 0.13, browH: 0.032, hairHeight: 0.16,
    headsetColor: '#2c2f3a', headsetAccent: '#f3c12c',
    prop: { torsoW: 0.52, torsoH: 0.56, torsoD: 0.32, armU: 0.27, armL: 0.25, legU: 0.28, legL: 0.26, head: [0.6, 0.56, 0.54] },
    hair: [
      [0, 0.03, -0.02, 0.64, 0.1, 0.58], [0, -0.16, -0.26, 0.64, 0.34, 0.08],
      [0.31, -0.09, -0.05, 0.06, 0.22, 0.46], [-0.31, -0.09, -0.05, 0.06, 0.22, 0.46],
      [-0.19, -0.01, 0.27, 0.15, 0.09, 0.07], [0.0, -0.02, 0.275, 0.17, 0.11, 0.07], [0.18, 0.0, 0.27, 0.13, 0.08, 0.07],
      [-0.16, 0.11, 0.06, 0.13, 0.11, 0.15], [0.12, 0.12, -0.06, 0.15, 0.13, 0.17], [0.02, 0.15, 0.13, 0.11, 0.1, 0.11],
      [-0.06, 0.13, -0.19, 0.13, 0.12, 0.13], [0.2, 0.08, 0.14, 0.1, 0.09, 0.1], [0.06, 0.23, 0.02, 0.045, 0.12, 0.045],
    ],
  },
  manazi: {
    name: 'Manazi', seed: 23,
    hoodie: '#e2443a', hoodieDark: '#b22f28', logo: '#1d1d1d', string: '#ffe1dc',
    pants: '#26262e', shoe: '#1c1c22', sole: '#ffffff',
    skin: '#c88b5e', skinDark: '#b0764d', hairColor: '#3a2318', browColor: '#2a170f',
    eyeW: 0.11, eyeH: 0.11, eyeSep: 0.12, browH: 0.04, hairHeight: 0.2,
    headsetColor: '#151519', headsetAccent: '#ff3b30',
    prop: { torsoW: 0.55, torsoH: 0.6, torsoD: 0.32, armU: 0.29, armL: 0.27, legU: 0.32, legL: 0.3, head: [0.54, 0.54, 0.5] },
    hair: [
      [0, 0.02, -0.03, 0.58, 0.08, 0.54], [0, 0.12, 0.12, 0.44, 0.18, 0.24], [0.03, 0.21, 0.17, 0.32, 0.1, 0.17],
      [0.0, 0.1, -0.12, 0.5, 0.1, 0.28],
      [0.285, -0.12, -0.03, 0.03, 0.18, 0.42, '#4b3326'], [-0.285, -0.12, -0.03, 0.03, 0.18, 0.42, '#4b3326'],
      [0, -0.14, -0.255, 0.56, 0.26, 0.06],
    ],
  },
  manabud: {
    name: 'Manabud', seed: 37, blush: true,
    hoodie: '#4cb35a', hoodieDark: '#358a42', logo: '#fff2a8', string: '#eaffe0',
    pants: '#6b5338', shoe: '#f0f0f0', sole: '#3a8de0',
    skin: '#e6b48b', skinDark: '#cf9a70', hairColor: '#5a3320', browColor: '#4a2a18',
    eyeW: 0.12, eyeH: 0.13, eyeSep: 0.135, hairHeight: 0.22,
    headsetColor: '#f5f5f5', headsetAccent: '#4cb35a',
    prop: { torsoW: 0.66, torsoH: 0.56, torsoD: 0.42, armU: 0.26, armL: 0.24, legU: 0.25, legL: 0.24, head: [0.62, 0.56, 0.56] },
    hair: curly,
  },
  manaceng: {
    name: 'Manaceng', seed: 41, glasses: true,
    hoodie: '#3d7fd8', hoodieDark: '#2a5fa8', logo: '#cfe3ff', string: '#e0ecff',
    pants: '#2f3640', shoe: '#30343c', sole: '#dddddd',
    skin: '#d39b6c', skinDark: '#ba8357', hairColor: '#101014', browColor: '#101014',
    eyeW: 0.1, eyeH: 0.1, eyeSep: 0.115, browH: 0.03, hairHeight: 0.2, mouthY: 0.22,
    headsetColor: '#20242c', headsetAccent: '#4aa3ff',
    prop: { torsoW: 0.46, torsoH: 0.6, torsoD: 0.28, armU: 0.3, armL: 0.28, legU: 0.34, legL: 0.32, head: [0.52, 0.6, 0.5] },
    hair: [
      [0, 0.06, -0.01, 0.56, 0.16, 0.54], [0, -0.13, -0.255, 0.55, 0.26, 0.05],
      [0.275, -0.1, -0.02, 0.03, 0.17, 0.44], [-0.275, -0.1, -0.02, 0.03, 0.17, 0.44],
      [0, -0.02, 0.255, 0.54, 0.07, 0.04],
    ],
  },
  manandra: {
    name: 'Manandra', seed: 53, hoodUp: true, lidBase: 0.42,
    hoodie: '#8a56c8', hoodieDark: '#6a3da3', logo: '#e9d9ff', string: '#f1e8ff',
    pants: '#232331', shoe: '#e9e9f2', sole: '#8a56c8',
    skin: '#b97f56', skinDark: '#a06a44', hairColor: '#1d2036', browColor: '#1d2036',
    eyeW: 0.11, eyeH: 0.12, eyeSep: 0.125, hairHeight: 0.12,
    headsetColor: '#2a2438', headsetAccent: '#b98cff',
    prop: { torsoW: 0.5, torsoH: 0.58, torsoD: 0.3, armU: 0.28, armL: 0.26, legU: 0.3, legL: 0.28, head: [0.56, 0.54, 0.52] },
    hair: [
      [0, 0.0, 0.0, 0.58, 0.06, 0.54], [0.07, -0.08, 0.265, 0.44, 0.17, 0.05], [-0.18, -0.05, 0.265, 0.18, 0.1, 0.05],
      [0.21, -0.17, 0.262, 0.12, 0.12, 0.04],
    ],
  },
};

const enemyHelmet = [
  [0, 0.03, -0.01, 0.66, 0.14, 0.6, '#3b3f4a'], [0, -0.12, -0.28, 0.64, 0.26, 0.06, '#3b3f4a'],
  [0.315, -0.1, -0.05, 0.05, 0.22, 0.5, '#3b3f4a'], [-0.315, -0.1, -0.05, 0.05, 0.22, 0.5, '#3b3f4a'],
  [0, 0.12, 0.08, 0.5, 0.06, 0.34, '#ff7a1a'], [0, -0.03, 0.31, 0.6, 0.05, 0.04, '#ff7a1a'],
];
export const enemyDef = (i) => ({
  name: 'Musuh' + i, seed: 100 + i * 13,
  hoodie: ['#3d414c', '#45403a', '#3a3f48'][i % 3], hoodieDark: '#26282f', logo: '#ff7a1a', string: '#cccccc',
  pants: '#2a2a2a', shoe: '#18181a', sole: '#444',
  skin: ['#c08a62', '#e2b48c', '#9c6a46'][i % 3], skinDark: '#8d6040', hairColor: '#202020', browColor: '#1a1a1a',
  eyeW: 0.1, eyeH: 0.1, eyeSep: 0.12, browH: 0.04, hairHeight: 0.16,
  prop: { torsoW: 0.54, torsoH: 0.58, torsoD: 0.34, armU: 0.29, armL: 0.27, legU: 0.31, legL: 0.29, head: [0.56, 0.52, 0.52] },
  hair: enemyHelmet,
});

export function createCast() {
  const c = {};
  for (const [k, d] of Object.entries(DEFS)) c[k] = new CharacterRig(d);
  return c;
}
