// Pustaka pose (pose-to-pose) + blending + siklus jalan/lari + preset ekspresi.
// Rotasi dalam derajat. Konvensi: rot X negatif pada bahu/pinggul = maju ke depan.
import { lerp, ease, clamp } from './easing.js';
import { JOINTS } from '../characters/rig.js';

const P = (o) => o;

export const POSES = {
  stand: P({ shL: [0, 0, 7], shR: [0, 0, -7], elL: [-10, 0, 0], elR: [-10, 0, 0], handL: 0.3, handR: 0.3 }),
  standProud: P({ spine: [-5, 0, 0], head: [-6, 0, 0], shL: [5, 0, 10], shR: [5, 0, -10], elL: [-8, 0, 0], elR: [-8, 0, 0] }),
  handsHips: P({ spine: [-4, 0, 0], shL: [10, 0, 38], shR: [10, 0, -38], elL: [-95, -20, 0], elR: [-95, 20, 0], handL: 0.8, handR: 0.8 }),
  // sitting on chair (seatY set by scene)
  sit: P({ hipL: [-86, 0, 3], hipR: [-86, 0, -3], knL: [84, 0, 0], knR: [84, 0, 0], ftL: [2, 0, 0], ftR: [2, 0, 0], shL: [-8, 0, 8], shR: [-8, 0, -8], elL: [-30, 0, 0], elR: [-30, 0, 0] }),
  sitDesk: P({ spine: [10, 0, 0], head: [-6, 0, 0], hipL: [-84, 0, 3], hipR: [-84, 0, -3], knL: [80, 0, 0], knR: [80, 0, 0], shL: [-44, 0, 10], shR: [-44, 0, -16], elL: [-62, -70, 0], elR: [-58, 70, 0], haL: [0, 0, 0], haR: [0, 0, 0], handL: 0.35, handR: 0.45 }),
  sitBack: P({ spine: [-12, 0, 0], head: [6, 0, 0], hipL: [-80, 0, 5], hipR: [-80, 0, -5], knL: [75, 0, 0], knR: [75, 0, 0], shL: [-10, 0, 12], shR: [-10, 0, -12], elL: [-55, 0, 0], elR: [-55, 0, 0] }),
  // cross-legged on floor (hy set to sit on floor)
  floorSit: P({ spine: [8, 0, 0], hipL: [-80, -38, 40], hipR: [-80, 38, -40], knL: [128, 0, 0], knR: [128, 0, 0], ftL: [0, 0, 0], ftR: [0, 0, 0], shL: [-20, 0, 12], shR: [-20, 0, -12], elL: [-40, 0, 0], elR: [-40, 0, 0] }),
  // gestures (upper body only, combine with base)
  pointFwdR: P({ shR: [-85, 15, -5], elR: [-5, 0, 0], haR: [0, 0, 0], handR: 'point' }),
  pointDownR: P({ shR: [-58, 18, -4], elR: [-8, 0, 0], haR: [0, 0, 0], handR: 'point' }),
  pointSelfR: P({ shR: [-20, 0, -10], elR: [-115, 55, 0], haR: [-30, 0, 0], handR: 'point' }),
  pointSelfL: P({ shL: [-20, 0, 10], elL: [-115, -55, 0], haL: [-30, 0, 0], handL: 'point' }),
  thumbUpR: P({ shR: [-15, 0, -12], elR: [-80, 0, 0], haR: [0, 0, 0], handR: 'thumb' }),
  thumbUpL: P({ shL: [-15, 0, 12], elL: [-80, 0, 0], haL: [0, 0, 0], handL: 'thumb' }),
  fistPumpR: P({ shR: [-20, 0, -40], elR: [-125, 0, 0], handR: 'fist' }),
  armsUp: P({ shL: [-10, 0, 150], shR: [-10, 0, -150], elL: [-15, 0, 0], elR: [-15, 0, 0], handL: 'open', handR: 'open' }),
  waveR: P({ shR: [-5, 0, -100], elR: [0, 0, -80], haR: [0, -90, 0], handR: 'open' }),
  shrug: P({ shL: [5, 0, 25], shR: [5, 0, -25], elL: [-90, -40, 0], elR: [-90, 40, 0], handL: 'open', handR: 'open', head: [0, 0, 8] }),
  panic: P({ shL: [-40, 0, 55], shR: [-40, 0, -55], elL: [-100, 0, 0], elR: [-100, 0, 0], handL: 'open', handR: 'open' }),
  holdPhone: P({ shL: [-30, 0, 8], shR: [-30, 0, -8], elL: [-85, -55, 0], elR: [-85, 55, 0], head: [22, 0, 0], handL: 'grip', handR: 'grip' }),
  // weapons
  gunLow: P({ shL: [-30, 0, 10], shR: [-22, 0, -14], elL: [-50, -45, 0], elR: [-55, 35, 0], handL: 'grip', handR: 'grip' }),
  gunAim: P({ shL: [-75, 30, 6], shR: [-80, -5, -10], elL: [-35, -40, 0], elR: [-15, 20, 0], head: [2, 0, 0], handL: 'grip', handR: 'grip' }),
  trophyUp: P({ shL: [-8, 0, 160], shR: [-8, 0, -160], elL: [-10, 0, -8], elR: [-10, 0, 8], handL: 'grip', handR: 'grip', spine: [-6, 0, 0], head: [-10, 0, 0] }),
  clap: P({ shL: [-55, 0, -10], shR: [-55, 0, 10], elL: [-70, -60, 0], elR: [-70, 60, 0], handL: 'open', handR: 'open' }),
  countR: P({ shR: [-30, 0, -20], elR: [-120, 75, 0], haR: [0, 0, 0] }),
  holdCup: P({ shL: [-30, 0, 8], elL: [-100, -60, 0], handL: 'grip' }),
  headphonesOn: P({ shL: [-10, 0, 95], shR: [-10, 0, -95], elL: [-130, 0, 0], elR: [-130, 0, 0], handL: 'grip', handR: 'grip' }),
};

/** cermin pose kiri↔kanan */
export function mirror(p) {
  const o = {};
  for (const [k, v] of Object.entries(p)) {
    let nk = k;
    if (/L$/.test(k)) nk = k.slice(0, -1) + 'R'; else if (/R$/.test(k)) nk = k.slice(0, -1) + 'L';
    o[nk] = Array.isArray(v) ? [v[0], -v[1], -v[2]] : v;
  }
  return o;
}
/** gabungkan beberapa pose; kunci yang belakangan menimpa */
export const combine = (...ps) => Object.assign({}, ...ps.filter(Boolean));

const KEYS = [...JOINTS];
const NUMK = ['hy', 'hz', 'hx', 'sq', 'seatY'];
/** blend dua pose dengan bobot k (0..1) */
export function mix(a, b, k) {
  const o = {};
  for (const j of KEYS) {
    const ra = a[j] || [0, 0, 0], rb = b[j] || [0, 0, 0];
    if (!a[j] && !b[j]) continue;
    o[j] = [lerp(ra[0], rb[0], k), lerp(ra[1], rb[1], k), lerp(ra[2], rb[2], k)];
  }
  for (const n of NUMK) if (a[n] !== undefined || b[n] !== undefined) o[n] = lerp(a[n] ?? (n === 'seatY' ? b[n] : 0), b[n] ?? (n === 'seatY' ? a[n] : 0), k);
  for (const h of ['handL', 'handR']) {
    const ha = a[h] ?? 0.3, hb = b[h] ?? 0.3;
    if (typeof ha === 'number' && typeof hb === 'number') o[h] = lerp(ha, hb, k);
    else o[h] = k < 0.5 ? ha : hb;
  }
  return o;
}
/** tambahkan offset rotasi (layer aditif, mis. napas/gestur kecil) */
export function add(base, offs, k = 1) {
  const o = { ...base };
  for (const [j, r] of Object.entries(offs)) {
    if (!KEYS.includes(j)) { if (NUMK.includes(j)) o[j] = (o[j] || 0) + r * k; continue; }
    const b = o[j] || [0, 0, 0];
    o[j] = [b[0] + r[0] * k, b[1] + r[1] * k, b[2] + r[2] * k];
  }
  return o;
}

/**
 * Pose track: keys = [[time, pose, ease?, holdAnticipation?], ...]
 * Interpolasi pose-to-pose dengan easing (slow-in/slow-out).
 */
export function poseTrack(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i];
    const [t1, p1, e] = keys[i + 1];
    if (t < t1) return mix(p0, p1, ease(e || 'inOutCubic')(clamp((t - t0) / (t1 - t0))));
  }
  return keys[keys.length - 1][1];
}

/** siklus jalan prosedural. phase dalam siklus (1 = satu langkah penuh kiri+kanan) */
export function walkCycle(phase, amt = 1, { arm = 1, bounce = 1, run = false } = {}) {
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);
  const A = run ? 48 : 28;
  const K = run ? 75 : 35;
  const k = (x) => Math.max(0, x);
  return {
    hipL: [-s * A * amt, 0, 2], hipR: [s * A * amt, 0, -2],
    knL: [k(-c) * K * amt + 4, 0, 0], knR: [k(c) * K * amt + 4, 0, 0],
    ftL: [s * 10 * amt, 0, 0], ftR: [-s * 10 * amt, 0, 0],
    shL: [s * (run ? 50 : 26) * amt * arm, 0, 8], shR: [-s * (run ? 50 : 26) * amt * arm, 0, -8],
    elL: [-(run ? 80 : 18) * amt - 6, 0, 0], elR: [-(run ? 80 : 18) * amt - 6, 0, 0],
    spine: [run ? 14 : 3, s * 5 * amt, 0], head: [run ? -8 : -1, -s * 3 * amt, 0],
    hips: [0, -s * 6 * amt, 0],
    hy: -Math.abs(c) * (run ? 0.07 : 0.03) * bounce * amt + (run ? -0.04 : 0),
    handL: 0.4, handR: 0.4,
  };
}

// ---------------------------------------------------------------- expressions
export const FACES = {
  neutral: {},
  happy: { smile: 0.9, brL: 0.3, brR: 0.3, squint: 0.3 },
  grin: { smile: 1, mouthOpen: 0.45, brL: 0.4, brR: 0.4, squint: 0.4, mouthW: 1.25 },
  innocent: { smile: 0.55, brL: 0.45, brR: 0.45, pupil: 1.1, mouthW: 0.8 },
  confident: { smile: 0.5, smirk: 0.6, brL: 0.25, brR: -0.25, brAng: 0.3, squint: 0.25 },
  confused: { brL: 0.75, brR: -0.25, brTilt: 0.4, smile: -0.3, mouthW: 0.7, lookY: 0.2 },
  worried: { brL: 0.4, brR: 0.4, brAng: -0.7, smile: -0.4, mouthW: 0.8 },
  disappointed: { brL: 0.15, brR: 0.15, brAng: -0.5, smile: -0.55, eyeOpen: 0.7, lookY: -0.5, mouthW: 0.85 },
  surprised: { brL: 0.9, brR: 0.9, eyeOpen: 1, pupil: 0.8, mouthOpen: 0.55, mouthW: 0.7, smile: 0 },
  panic: { brL: 0.9, brR: 0.9, brAng: -0.8, pupil: 0.65, mouthOpen: 0.7, mouthW: 1.1, smile: -0.6 },
  proud: { smile: 0.85, brL: 0.35, brR: 0.35, eyeOpen: 0.55, squint: 0.55, mouthW: 1.1 },
  serious: { brAng: 0.65, brL: -0.2, brR: -0.2, smile: -0.15, eyeOpen: 0.85, mouthW: 0.85 },
  sleepy: { eyeOpen: 0.85, smile: 0.05, mouthW: 0.7 },
  disbelief: { brL: 0.85, brR: 0.1, brTilt: 0.2, eyeOpen: 1, pupil: 0.7, mouthOpen: 0.35, smile: -0.3, mouthW: 0.75 },
  excited: { smile: 1, mouthOpen: 0.6, brL: 0.7, brR: 0.7, squint: 0.2, mouthW: 1.2 },
  focused: { brAng: 0.5, brL: -0.1, brR: -0.1, eyeOpen: 0.8, smile: -0.05, lookY: -0.2, mouthW: 0.8 },
  evil: { brAng: 0.9, smile: 0.6, smirk: 0.5, squint: 0.35, mouthOpen: 0.15, mouthW: 1.15 },
};
