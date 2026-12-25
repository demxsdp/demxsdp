// Sistem shot kamera sinematik.
// Setiap shot: {t0, t1, from:{p,l,fov}, to:{p,l,fov}, ease, shake, roll, fn?}
//  p = posisi kamera, l = titik pandang (look-at), fov vertikal (derajat).
// Kamera dievaluasi murni dari waktu → deterministik.
import * as THREE from 'three';
import { ease, lerp, clamp, snoise } from '../animations/easing.js';

export class ShotCamera {
  constructor(name) {
    this.cam = new THREE.PerspectiveCamera(35, 1080 / 1920, 0.05, 600);
    this.cam.name = name;
    this._l = new THREE.Vector3();
  }
  /** set langsung */
  set(p, l, fov = 35, roll = 0) {
    this.cam.position.set(p[0], p[1], p[2]);
    this._l.set(l[0], l[1], l[2]);
    // look-at target is given in the parent's (environment) local space
    if (this.cam.parent) { this.cam.parent.updateWorldMatrix(true, false); this.cam.parent.localToWorld(this._l); }
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(this._l);
    if (roll) this.cam.rotateZ(roll);
    if (Math.abs(this.cam.fov - fov) > 1e-4) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    return this.cam;
  }
  /** evaluasi daftar shot pada waktu t (shot terakhir yang t0 <= t) */
  eval(shots, t) {
    let s = shots[0];
    for (const sh of shots) if (t >= sh.t0) s = sh;
    if (s.fn) return s.fn(t, this);
    const k = ease(s.ease || 'inOutSine')(clamp((t - s.t0) / Math.max(1e-3, (s.t1 ?? s.t0 + 1) - s.t0)));
    const a = s.from, b = s.to || s.from;
    const p = [lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k), lerp(a.p[2], b.p[2], k)];
    const l = [lerp(a.l[0], b.l[0], k), lerp(a.l[1], b.l[1], k), lerp(a.l[2], b.l[2], k)];
    const fov = lerp(a.fov ?? 35, b.fov ?? a.fov ?? 35, k);
    const roll = lerp(a.roll || 0, b.roll || 0, k);
    if (s.shake) {
      const amp = typeof s.shake === 'function' ? s.shake(t) : s.shake;
      p[0] += snoise(t * 7.1, 1) * amp; p[1] += snoise(t * 6.3, 2) * amp; l[0] += snoise(t * 5.7, 3) * amp * 0.6;
    }
    // handheld micro-drift (subtle, gives life to static framing)
    const hh = s.handheld ?? 0.004;
    p[0] += snoise(t * 0.9, 11) * hh; p[1] += snoise(t * 0.8, 12) * hh;
    return this.set(p, l, fov, roll);
  }
  /** shot yang aktif sekarang (untuk mengetahui cut) */
  static active(shots, t) {
    let s = shots[0];
    for (const sh of shots) if (t >= sh.t0) s = sh;
    return s;
  }
}

/** helper: shot statis/dolly sederhana */
export const shot = (t0, t1, from, to, o = {}) => ({ t0, t1, from, to: to || from, ...o });
