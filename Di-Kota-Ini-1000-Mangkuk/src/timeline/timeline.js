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
const W_ = (id, i, off = 0) => +(wordTime(id, i) + off).toFixed(3);
const bounds = [
  0,
  cut('c03a', -0.12),          // S02 Manabud
  W_('c04a', 2, -0.1),         // S03 Manazi (setelah "Haha")
  cut('c05a', -0.12),          // S04 kapasitas
  cut('c06a', -0.16),          // S05 Manamas
  cut('c08a', -0.12),          // S06 kilas balik janji
  cut('c09a', -0.1),           // S07 menunggu
  cut('c09d', -0.08),          // S08 Incursion
  cut('c11a', -0.12),          // S09 pasukan mie ayam
  cut('c13a', -0.1),           // S10 seribu mangkuk
  cut('c14a', -0.12),          // S11 menyelamatkan semesta
  cut('c15b', -0.15),          // S12 terima kasih
  DURATION,
];
const titles = [
  'Kota Kekuatan Mie Ayam', 'Manabud Si Batu', 'Manazi Tiga Kekuatan', 'Kapasitas Kekuatan', 'Manamas Tanpa Kekuatan', 'Janji Manaput',
  'Menunggu Bertahun-tahun', 'Incursion!', 'Seribu Tukang Mie Ayam', 'Seribu Mangkuk', 'Menyelamatkan Dua Semesta', 'Terima Kasih',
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
// Event kunci yang dipakai bersama oleh animasi (scene) dan audio (SFX + musik).
const S = Object.fromEntries(SCENES.map((s) => [s.num, s]));
export const EV = {
  // S01 — kota: traktiran → kekuatan; montase 4 kekuatan
  s1_title: 0.0,
  s1_toCart: W_('c01b', 0, -0.1),
  s1_treat: W_('c01b', 3, 0.0),      // "ditraktir"
  s1_power: W_('c01b', 8, 0.0),      // "kekuatan super!"
  s1_speed: W_('c02a', 0, -0.06),
  s1_fly: W_('c02a', 1, -0.08),
  s1_tk: W_('c02a', 2, -0.08),
  s1_laser: W_('c02a', 4, -0.06),
  // S02 — Manabud
  s2_pose: S[2].start + 0.05,
  s2_stone: W_('c03b', 1, 0.0),      // "berubah"
  s2_full: W_('c03b', 3, 0.1),       // "batu!" → batu penuh
  s2_tip: W_('c03b', 3, 0.42),
  s2_thud: W_('c03b', 3, 0.68),
  // S03 — Manazi
  s3_intro: S[3].start,
  s3_croc: W_('c04b', 2, -0.12),     // "buaya"
  s3_invis: W_('c04b', 3, -0.08),    // "tembus pandang"
  s3_fire: W_('c04b', 6, -0.12),     // "nyemburin api"
  // S04 — kapasitas
  s4_t1: W_('c05a', 0, 0.05),
  s4_t2: W_('c05a', 3, 0.0),
  s4_t3: W_('c05a', 5, 0.0),
  s4_full: W_('c05b', 0, -0.05),     // "tapi nggak semua orang bisa"
  s4_burp: W_('c05b', 4, 0.1),
  // S05 — Manamas
  s5_name: W_('c06a', 3, -0.1),
  s5_zero: W_('c06b', 2, -0.05),
  s5_offers: W_('c07a', 0, -0.05),
  s5_refuse: cut('c07b', -0.1),
  // S06 — kilas balik
  s6_promise: W_('c08a', 3, 0.0),    // "janji"
  s6_pinky: W_('c08a', 7, -0.1),
  // S07 — menunggu
  s7_days: S[7].start,
  s7_weeks: cut('c09b', -0.05),
  s7_years: cut('c09c', -0.05),
  // S08 — Incursion
  s8_crack: W_('c09d', 2, -0.15),
  s8_collide: W_('c10a', 3, -0.1),
  s8_heroes: cut('c10b', -0.1),
  s8_watch: W_('c10b', 3, 0.0),
  // S09 — pasukan
  s9_rumble: S[9].start,
  s9_emerge: W_('c11a', 2, -0.1),
  s9_leader: cut('c12a', -0.15),
  s9_plea: cut('c12b', -0.1),
  // S10 — seribu mangkuk
  s10_accept: cut('c13a', -0.05),
  s10_eat: cut('c13b', -0.25),
  s10_done: cut('c13c', -0.15),
  s10_power: W_('c13c', 3, -0.1),
  // S11 — penyelamatan
  s11_fly: S[11].start,
  s11_push: W_('c14a', 1, -0.15),
  s11_seal: W_('c14a', 4, 0.15),
  s11_clear: cut('c15a', -0.05),
  // S12 — akhir
  s12_land: S[12].start,
  s12_thanks: S[12].start + 0.75,
  s12_feast: W_('c15b', 4, 0.0),
  s12_pull: W_('c15b', 9, -0.2),
  s12_end: DURATION - 1.15,
};

export const frameToTime = (f) => f / FPS;
export const timeToFrame = (t) => Math.floor(t * FPS + 1e-6);
export const fmtTime = (t) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
};
