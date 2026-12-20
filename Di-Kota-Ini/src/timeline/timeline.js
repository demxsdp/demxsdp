// Master timeline deterministik. Semua waktu dalam detik film absolut.
// Batas scene & event penting diturunkan dari cue voice-over sehingga
// otomatis menyesuaikan setelah "npm run conform" dengan audio baru.
// (Modul ini tidak bergantung pada Three.js → dipakai juga oleh skrip Node.)
import VO from './vo-timing.generated.js';

export const FPS = VO.fps;
export const DURATION = VO.duration;
export const TOTAL_FRAMES = VO.totalFrames;
export const VO_CUES = VO.cues;
export const VO_ENVELOPE = VO.envelope;

const byId = Object.fromEntries(VO.cues.map((c) => [c.id, c]));
/** cue(id) → {start, end, speaker, text, words} */
export const cue = (id) => {
  const c = byId[id];
  if (!c) throw new Error('cue tidak dikenal: ' + id);
  return c;
};
/** shortcut: C.c01a.s / C.c01a.e */
export const C = Object.fromEntries(VO.cues.map((c) => [c.id, { s: c.start, e: c.end, d: c.end - c.start, w: c.words }]));

/** waktu awal kata ke-i (alignment) dalam cue; fallback proporsional */
export const wordTime = (id, i, which = 's') => {
  const c = byId[id];
  if (c.words && c.words[i]) return c.words[i][which];
  const n = c.text.split(/\s+/).length;
  return c.start + (c.end - c.start) * (i / n);
};

const cut = (id, off) => +(byId[id].start + off).toFixed(3);

// ---------------------------------------------------------------- scenes
const bounds = [
  0,
  cut('c02a', -0.12),
  cut('c03a', -0.12),
  cut('c04a', -0.16),
  cut('c05a', -0.10),
  cut('c06a', -0.12),
  cut('c07a', -0.10),
  cut('c08a', -0.10),
  +(byId.c08a.end + 0.34).toFixed(3), // jeda hening setelah "putus"
  cut('c10a', -0.16),
  cut('c11a', -0.14),
  DURATION,
];
const titles = [
  'Kota Para Gamer', 'Mengajari Bola', 'Pesan dari Manazi', 'Ajakan Bermain', 'Full Party',
  'Turnamen Mendadak', 'Keberuntungan Pertama', 'Keberuntungan Kedua', 'Keberuntungan Terakhir',
  'Juara Tanpa Skill', 'Kembali Mengajari Bola',
];
export const SCENES = titles.map((title, i) => ({
  num: i + 1,
  id: 'S' + String(i + 1).padStart(2, '0'),
  title,
  start: bounds[i],
  end: bounds[i + 1],
}));

export const sceneAt = (t) => SCENES.find((s) => t >= s.start && t < s.end) || SCENES[SCENES.length - 1];

// ---------------------------------------------------------------- events
// Event kunci yang dipakai bersama oleh animasi (scene) dan audio (SFX).
const S = Object.fromEntries(SCENES.map((s) => [s.num, s]));
export const EV = {
  // S01
  s1_toStreet: S[1].start + 1.55,
  s1_toWindow: cut('c01b', -0.06),
  s1_toRoom: cut('c01b', 0.42),
  s1_toHand: cut('c01c', -0.06),
  s1_toFace: cut('c01c', 1.30),
  s1_win: cut('c01c', 2.05),
  // S02
  s2_roll: cut('c02a', 0.55),
  s2_toInsert: cut('c02b', -0.04),
  s2_point: cut('c02b', 0.15),
  s2_toReact: cut('c02b', 1.15),
  // S03
  s3_buzz: S[3].start + 0.12,
  s3_pickup: cut('c03a', 1.05),
  s3_toPhoneECU: cut('c03b', -0.12),
  s3_run: cut('c03c', 0.30),
  // S04
  s4_headset: S[4].start + 0.05,
  s4_split: cut('c04b', -0.10),
  // S05
  s5_budIn: cut('c05a', 0.70),
  s5_cengIn: cut('c05c', 0.55),
  s5_andraIn: cut('c05d', 1.55),
  // S06
  s6_montage: cut('c06b', -0.05),
  s6_matchCut: cut('c06b', 2.75),
  s6_reveal: cut('c06b', 2.75),
  s6_react: S[6].end - 0.95,
  // S07
  s7_aim1: cut('c07b', 0.10),
  s7_shot1: cut('c07b', 1.30),
  s7_cut2: cut('c07b', 1.62),
  s7_shot2: cut('c07b', 2.45),
  s7_react: cut('c07b', 2.68),
  // S08
  s8_enemy: S[8].start + 0.15,
  s8_closeup: cut('c08a', 1.18),
  s8_freeze: cut('c08a', 1.62),
  s8_static: cut('c08a', 2.05),
  // S09
  s9_panic: cut('c09a', 0.95),
  s9_keys: cut('c09a', 1.75),
  s9_defuse: cut('c09a', 2.70),
  s9_done: cut('c09a', 3.65),
  s9_arena: cut('c09a', 4.05),
  // S10
  s10_react: cut('c10b', -0.05),
  s10_board: cut('c10b', 1.40),
  s10_hero: cut('c10b', 3.20),
  // S11
  s11_ramp: cut('c11b', -0.10),
  s11_point: cut('c11c', 0.30),
  s11_insert: cut('c11c', 1.15),
  s11_climb: cut('c11c', 1.55),
  s11_react: cut('c11c', 3.10),
  s11_black: DURATION - 0.42,
};

export const frameToTime = (f) => f / FPS;
export const timeToFrame = (t) => Math.floor(t * FPS + 1e-6);
export const fmtTime = (t) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
};
