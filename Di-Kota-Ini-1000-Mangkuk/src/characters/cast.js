// Definisi lima karakter utama + figuran (musuh, warga).
// Desain, proporsi, rambut, dan warna dipertahankan konsisten sepanjang film.
import { CharacterRig } from './rig.js';
import { mulberry32 } from '../animations/easing.js';

const dk = (hex, k = 0.86) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(v * k).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };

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
  // Manaput: teman lama, pembuat janji traktiran. Hoodie toska + topi terbalik oranye.
  manaput: {
    name: 'Manaput', seed: 61,
    hoodie: '#2fb5a8', hoodieDark: '#228a80', logo: '#ffffff', string: '#e6fffb',
    pants: '#3a3550', shoe: '#ff8a3d', sole: '#ffffff',
    skin: '#d8a072', skinDark: '#bf8860', hairColor: '#24160e', browColor: '#24160e',
    eyeW: 0.115, eyeH: 0.125, eyeSep: 0.125, browH: 0.034, hairHeight: 0.16,
    prop: { torsoW: 0.5, torsoH: 0.57, torsoD: 0.3, armU: 0.28, armL: 0.26, legU: 0.3, legL: 0.28, head: [0.57, 0.55, 0.53] },
    hair: [
      [0, 0.02, -0.02, 0.6, 0.08, 0.56], [0, -0.15, -0.255, 0.58, 0.28, 0.06],
      [0.29, -0.1, -0.04, 0.04, 0.18, 0.42], [-0.29, -0.1, -0.04, 0.04, 0.18, 0.42],
      // topi terbalik (lidah di belakang)
      [0, 0.1, 0.0, 0.62, 0.14, 0.58, '#ff8a3d'], [0, 0.05, -0.38, 0.46, 0.05, 0.24, '#ff8a3d'], [0, 0.18, 0, 0.1, 0.04, 0.1, '#ffffff'],
    ],
  },
};

/** tukang mie ayam: kaos + handuk kecil di bahu + topi/peci; variasi warna per indeks */
const SELLER_SHIRTS = ['#f4f1e6', '#7fb6e8', '#f2d06b', '#8fd18a', '#f08a6e', '#c6a6e6'];
const SELLER_SKIN = ['#c88b5e', '#e0a679', '#b97f56', '#d39b6c', '#a86f48', '#e6b48b'];
export function sellerDef(i, leader = false) {
  const shirt = leader ? '#f6f2e6' : SELLER_SHIRTS[i % SELLER_SHIRTS.length];
  const skin = leader ? '#b97f56' : SELLER_SKIN[(i * 5) % SELLER_SKIN.length];
  const H = leader ? [0.6, 0.56, 0.54] : [0.56, 0.54, 0.52];
  const hatC = ['#2b2b33', '#6b4a2a', '#2f5d9b', '#8a2a2a'][i % 4];
  const hair = leader
    ? [[0, 0.02, -0.02, 0.62, 0.08, 0.56, '#d9d9d9'], [0, -0.14, -0.26, 0.6, 0.26, 0.06, '#d9d9d9'],
      [0, -0.2, 0, 0.64, 0.07, 0.58, '#e2443a'], [0, -0.135, 0, 0.645, 0.07, 0.585, '#ffffff'], [0.15, -0.2, -0.32, 0.08, 0.14, 0.05, '#e2443a']]
    : i % 3 === 2
      ? [[0, 0.02, -0.02, 0.58, 0.08, 0.54], [0, -0.14, -0.255, 0.56, 0.26, 0.06]]
      : [[0, 0.02, -0.02, 0.58, 0.08, 0.54], [0, -0.14, -0.255, 0.56, 0.26, 0.06], [0, 0.11, 0, 0.6, 0.18, 0.56, hatC], [0, 0.03, 0.32, 0.56, 0.04, 0.16, hatC]];
  const towel = leader ? '#ffd23a' : ['#ffffff', '#ffd23a', '#e2443a', '#7fd0ff'][i % 4];
  const tH = 0.56, tD = leader ? 0.38 : 0.32, tW = leader ? 0.6 : 0.52;
  return {
    name: leader ? 'Pemimpin' : 'Penjual' + i, seed: leader ? 77 : 300 + i * 11, blush: leader,
    hoodie: shirt, hoodieDark: dk(shirt, 0.93), logo: null, string: shirt, noHood: true,
    pants: ['#3b3b46', '#4a3a2a', '#2e3d5a'][i % 3], shoe: '#2a2a2a', sole: '#555',
    skin, skinDark: dk(skin), hairColor: '#1b1714', browColor: leader ? '#cfcfcf' : '#1b1714',
    eyeW: 0.11, eyeH: 0.12, eyeSep: 0.125, browH: leader ? 0.05 : 0.034, hairHeight: 0.18,
    prop: { torsoW: tW, torsoH: tH, torsoD: tD, armU: 0.27, armL: 0.25, legU: 0.28, legL: 0.27, head: H },
    hair,
    extras: [
      // handuk kecil di bahu kanan (depan & belakang)
      ['spine', -tW * 0.22, tH - 0.06, tD / 2 + 0.02, 0.14, 0.26, 0.04, towel], ['spine', -tW * 0.22, tH + 0.01, 0, 0.15, 0.05, tD + 0.06, towel],
      ['spine', -tW * 0.22, tH - 0.08, -tD / 2 - 0.02, 0.14, 0.22, 0.04, towel],
      // celemek
      ['spine', 0, tH * 0.3, tD / 2 + 0.012, tW * 0.7, tH * 0.62, 0.02, leader ? '#3a6fc4' : '#e9e4d6'],
      ...(leader ? [['head', 0, H[1] * 0.31, H[2] / 2 + 0.035, 0.3, 0.07, 0.05, '#e6e6e6'], ['head', -0.13, H[1] * 0.28, H[2] / 2 + 0.03, 0.07, 0.07, 0.05, '#e6e6e6'], ['head', 0.13, H[1] * 0.28, H[2] / 2 + 0.03, 0.07, 0.07, 0.05, '#e6e6e6']] : i % 2 ? [['head', 0, H[1] * 0.32, H[2] / 2 + 0.03, 0.22, 0.05, 0.04, '#1b1714']] : []),
    ],
  };
}

/** warga kota (figuran) */
const CIT = [
  ['#2f80ed', '#30343f', '#e0a679', '#1a1a1a'], ['#ff7a1a', '#7a4a2a', '#c88b5e', '#2a1a10'], ['#9b59b6', '#3a3a4a', '#b97f56', '#1a1a1a'],
  ['#e9edf2', '#1f3b66', '#d39b6c', '#5a3320'], ['#ff3b8a', '#444', '#e6b48b', '#2a1a10'], ['#f2994a', '#2a2a2a', '#9c6a46', '#1a1a1a'],
];
export function citizenDef(i) {
  const [h, p, s, hc] = CIT[i % CIT.length];
  const fem = i % 2 === 1;
  return {
    name: 'Warga' + i, seed: 200 + i * 7, hoodie: h, hoodieDark: dk(h, 0.85), logo: null, noHood: true, string: h,
    pants: p, shoe: '#222', sole: '#eee', skin: s, skinDark: dk(s), hairColor: hc, browColor: hc,
    eyeW: 0.1, eyeH: 0.12, eyeSep: 0.12, hairHeight: 0.14,
    prop: { torsoW: 0.5 + (i % 3) * 0.04, torsoH: 0.56, torsoD: 0.3 + (i === 5 ? 0.06 : 0), armU: 0.27, armL: 0.25, legU: 0.28 + (i % 2) * 0.04, legL: 0.27, head: [0.56, 0.54, 0.52] },
    hair: fem
      ? [[0, 0.03, -0.02, 0.6, 0.1, 0.56], [0, -0.22, -0.27, 0.6, 0.46, 0.1], [0.29, -0.2, -0.06, 0.06, 0.4, 0.4], [-0.29, -0.2, -0.06, 0.06, 0.4, 0.4], [0, -0.02, 0.27, 0.5, 0.08, 0.05]]
      : [[0, 0.03, -0.02, 0.6, 0.1, 0.56], [0, -0.14, -0.26, 0.6, 0.3, 0.08], [0.0, -0.02, 0.27, 0.5, 0.07, 0.05]],
  };
}

export function createCast() {
  const c = {};
  for (const [k, d] of Object.entries(DEFS)) c[k] = new CharacterRig(d);
  return c;
}
