// SCENE 07 — MENUNGGU BERTAHUN-TAHUN (time-lapse)
// Kamera terkunci. Manamas di bangku dengan papan "NUNGGU TRAKTIRAN MANAPUT".
// Siang-malam berganti cepat, hujan (minggu), daun gugur & sarang laba-laba (tahun).
// Penjual lewat menawarkan → Manamas geleng → penjual kecewa.
import * as THREE from 'three';
import { EV } from '../timeline/timeline.js';
import { POSES, combine, walkCycle } from '../animations/poses.js';
import { clamp, outBack, mulberry32 } from '../animations/easing.js';
import { blockText, headScreen, popText } from './helpers.js';
import { benchSit } from './s05_manamas.js';

const v = new THREE.Vector3();
const _c = new THREE.Color();

/** kalender sobek di kanan atas */
function calendar(ctx, unit, n, k) {
  ctx.save();
  ctx.translate(790, 330);
  ctx.rotate(0.05);
  ctx.fillStyle = '#14121f'; ctx.fillRect(-150 + 10, -150 + 12, 300, 300);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-150, -150, 300, 300);
  ctx.fillStyle = '#e2443a'; ctx.fillRect(-150, -150, 300, 84);
  ctx.strokeStyle = '#14121f'; ctx.lineWidth = 8; ctx.strokeRect(-150, -150, 300, 300);
  ctx.restore();
  blockText(ctx, unit, 790 - 7, 330 - 108 + 2, 50, '#ffffff', { font: 'Silkscreen', shadow: 0, rot: 0.05 });
  blockText(ctx, String(n), 790 + 3, 330 + 48, 150, '#14121f', { outline: '#ffffff', shadow: 0, rot: 0.05, scale: 0.9 + 0.1 * k });
}

export default function s07(t, W, sc) {
  const out = { views: [], bloom: { strength: 0.3 }, grade: { vignette: 0.32 }, exposure: 1.0 };
  const cam = W.cam(0);
  const d = t - sc.start;
  // fase: hari / minggu / tahun
  const ph = t < EV.s7_weeks ? 0 : t < EV.s7_years ? 1 : 2;
  const p0 = [EV.s7_days, EV.s7_weeks, EV.s7_years][ph], p1 = [EV.s7_weeks, EV.s7_years, sc.end][ph];
  const pk = clamp((t - p0) / (p1 - p0));
  const cycles = [3, 4, 5][ph];
  const day = (pk * cycles) % 1;                     // 0..1 satu hari
  const sunUp = Math.max(0, Math.sin(day * Math.PI * 2));
  const rain = ph === 1;
  const sky = rain ? W.sky.rain : sunUp > 0.35 ? W.sky.day : sunUp > 0.05 ? W.sky.dusk : W.sky.night;
  W.town.sun.intensity = (rain ? 0.9 : 3.0) * sunUp;
  W.town.sun.color.set(sunUp > 0.4 ? '#fff0d6' : '#ffb27a');
  const sa = day * Math.PI * 2;
  W.town.sun.position.set(-6 + Math.cos(sa) * 40, 10 + sunUp * 40, -3 + 20);
  W.town.sun.target.position.set(-6, 0, -3);
  W.town.hemi.intensity = 0.75 + 0.5 * sunUp;
  W.town.hemi.color.set(sunUp > 0.1 ? (rain ? '#b6c2d0' : '#d6ecff') : '#5a6aa8');
  W.scene.fog = new THREE.Fog(rain ? '#9aa5b3' : sunUp > 0.1 ? '#cfe6f5' : '#1a2246', 40, 220);
  // Manamas makin lesu tiap fase
  const slump = [4, 10, 18][ph];
  const shake = (dt) => Math.sin(dt * 30) * 25 * clamp(1 - dt / 0.5);
  // penjual lewat tiap fase (dorong gerobak cepat, berhenti sebentar, ditolak)
  const passT = p0 + (p1 - p0) * 0.15;
  const pd = t - passT;
  const refuse = pd > 0.35 && pd < 0.85;
  benchSit(W, 'manamas', t, ph === 2 ? { eyeOpen: 0.55, smile: -0.15, brAng: -0.4, lookX: -0.7, mouthW: 0.8 } : { smile: 0.15, lookX: -0.7, brL: 0.2, brR: 0.2 },
    { lean: slump, extra: { head: [-slump * 0.3, refuse ? shake(pd - 0.35) : -25, 0] }, tea: ph < 2 });
  W.waitSign.visible = true;
  if (pd > -0.2 && pd < 1.2) {
    const sel = ['sel1', 'sel2', 'sel5'][ph];
    const slow = clamp(pd / 0.3) * clamp((0.8 - pd) / 0.3);
    const z = -14 + pd * 16 - slow * 2;
    const cart = W.carts[ph];
    cart.visible = true;
    cart.position.set(-2.2, 0, z + 1.4);
    W.put(sel, [-2.2, 0, z], 0);
    W.act(sel, combine(walkCycle(pd * 3, 1), { shL: [-60, 0, 8], shR: [-60, 0, -8], elL: [-10, 0, 0], elR: [-10, 0, 0], head: [0, -50 * slow, 0] }), pd > 0.7 ? 'disappointed' : slow > 0.5 ? 'grin' : 'happy', t);
  }
  // hujan
  if (rain) {
    const R = mulberry32(5);
    for (let i = 0; i < 260; i++) {
      const x = -9 + R() * 9, z = -7 + R() * 9, sp = 14 + R() * 6, o = R();
      const y = 8 - ((t * sp + o * 8) % 8);
      W.fx.push(v.set(x, y, z), new THREE.Vector3(0.012, 0.35, 0.012), [0, 0, 0.15], _c.set('#9fc8ff').multiplyScalar(0.7));
    }
  }
  // daun gugur + sarang laba-laba (tahun)
  if (ph === 2) {
    const R = mulberry32(9);
    for (let i = 0; i < 90; i++) {
      const x = -8.5 + R() * 6, z = -5.5 + R() * 6, sp = 0.8 + R() * 0.6, o = R();
      const k = (pk * 3 * sp + o) % 1;
      const fallen = R() < 0.55;
      const y = fallen ? 0.16 + R() * 0.03 : 5 - k * 5;
      if (fallen && R() > pk * 1.2) continue;
      W.debris.push(v.set(x + Math.sin(t * 3 + i) * 0.3 * (fallen ? 0 : 1), y, z), new THREE.Vector3(0.12, 0.02, 0.09), [t * (fallen ? 0 : 2) + i, i, 0], ['#d9822b', '#b5533c', '#e6b040'][i % 3]);
    }
    const web = clamp(pk * 1.6);
    if (web > 0) {
      const hd = W.cast.manamas.worldPos('head', new THREE.Vector3()).add(v.set(0, 0.62, 0));
      const top = hd.clone().add(new THREE.Vector3(-0.3, 0.5, 0.25));
      for (let i = 0; i < 6; i++) {
        const a = hd.clone().lerp(top, i / 6).add(new THREE.Vector3(0, 0, Math.sin(i) * 0.08));
        W.debris.push(a, new THREE.Vector3(0.01, 0.12 * web, 0.01), [0.6, 0, 0.5], '#f4f4f4');
      }
      W.debris.push(top.clone().add(new THREE.Vector3(0, -0.15 * web, 0)), 0.05 * web, [0, t, 0], '#222');
    }
  }
  cam.eval([{ t0: sc.start, t1: sc.end, from: { p: [-2.7, 1.45, -3.45], l: [-6.4, 1.0, -3.45], fov: 46 }, to: { p: [-2.95, 1.42, -3.45], l: [-6.4, 1.0, -3.45], fov: 45 }, handheld: 0 }], t);
  out.views.push({ camera: cam.cam, background: sky });
  out.exposure = 1.0 + 0.1 * sunUp;
  out.overlay = (ctx) => {
    const unit = ['HARI', 'MINGGU', 'TAHUN'][ph];
    const max = [7, 8, 5][ph];
    const n = 1 + Math.min(max - 1, Math.floor(pk * max));
    const flip = (pk * max) % 1;
    calendar(ctx, unit, n, flip);
    if (refuse) { const h = headScreen(W, 'manamas', cam.cam, 0.85); popText(ctx, t, passT + 0.35, 'NGGAK DULU...', 300, h.y + 40, 58, '#ffffff', { dur: 0.6, rise: 10 }); }
  };
  return out;
}
