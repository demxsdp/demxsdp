// Easing, interpolasi, dan keyframe deterministik (tanpa dependensi Three.js).
// Semua fungsi murni: input waktu → output nilai. Tidak ada state realtime.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const remap = (v, a, b, c, d, e = linear) => lerp(c, d, e(invLerp(a, b, v)));
export const smoothstep = (a, b, v) => { const t = invLerp(a, b, v); return t * t * (3 - 2 * t); };

export const linear = (t) => t;
export const inQuad = (t) => t * t;
export const outQuad = (t) => 1 - (1 - t) * (1 - t);
export const inOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const inCubic = (t) => t * t * t;
export const outCubic = (t) => 1 - Math.pow(1 - t, 3);
export const inOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const outQuart = (t) => 1 - Math.pow(1 - t, 4);
export const inOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const outExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const inExpo = (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10));
export const outBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const inBack = (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t;
export const outElastic = (t) => {
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};
export const outBounce = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
export const step = (t) => (t < 1 ? 0 : 1);

export const EASE = { linear, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, outQuart, inOutSine, outExpo, inExpo, outBack, inBack, outElastic, outBounce, step };

/** Ambil fungsi easing dari nama/func. */
export const ease = (e) => (typeof e === 'function' ? e : EASE[e] || inOutCubic);

/**
 * Keyframe track skalar/array. keys: [[time, value, easeToThisKey?], ...]
 * value boleh number atau array number.
 */
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1, e] = keys[i + 1];
    if (t >= t0 && t < t1) {
      const k = ease(e || 'inOutCubic')((t - t0) / (t1 - t0));
      if (Array.isArray(v0)) return v0.map((x, j) => lerp(x, v1[j], k));
      return lerp(v0, v1, k);
    }
  }
  return last[1];
}

/** Pulse 0→1→0 berdurasi dur mulai t0. */
export const pulse = (t, t0, dur, e = inOutSine) => {
  if (t < t0 || t > t0 + dur) return 0;
  const k = (t - t0) / dur;
  return e(k < 0.5 ? k * 2 : (1 - k) * 2);
};

/** Peluruhan pegas (overshoot) setelah t0: 0 → 1 dengan sedikit wobble. */
export const spring = (t, t0, dur = 0.5, freq = 3, damp = 5) => {
  if (t <= t0) return 0;
  const x = (t - t0) / dur;
  return 1 - Math.exp(-damp * x) * Math.cos(freq * Math.PI * x);
};

// ---------- deterministic noise / random ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash1 = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
/** smooth value-noise 1D, deterministik */
export const noise1 = (x, seed = 0) => {
  const i = Math.floor(x), f = x - i;
  const a = hash1(i + seed * 57.3), b = hash1(i + 1 + seed * 57.3);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u; // 0..1
};
export const snoise = (x, seed = 0) => noise1(x, seed) * 2 - 1; // -1..1
