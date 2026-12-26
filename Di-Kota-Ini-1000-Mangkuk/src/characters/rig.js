// Reusable hierarchical voxel character rig.
// Joint: hips, spine(torso), neck, head, shoulders, elbows, hands (+jari),
// hip/knee/foot, eyes, eyelids, eyebrows, mouth. Semua bagian adalah child
// dari joint induknya sehingga tidak pernah "terlepas".
import * as THREE from 'three';
import { part, mat, rbox } from '../core/voxel.js';
import { clamp, lerp, hash1, snoise } from '../animations/easing.js';

const D2R = Math.PI / 180;
export const JOINTS = ['hips', 'spine', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'hipL', 'knL', 'ftL', 'hipR', 'knR', 'ftR'];

const joint = (name, parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

export class CharacterRig {
  constructor(def) {
    this.def = def;
    this.name = def.name;
    this.root = new THREE.Group();
    this.root.name = def.name;
    this.j = {};
    this.face = {};
    this.fingers = { L: [], R: [] };
    this.acc = {};
    this._build();
    this.faceState = { ...NEUTRAL_FACE };
  }

  _build() {
    const d = this.def;
    const P = d.prop;
    const root = this.root;
    const J = this.j;
    // hips joint sits at leg length
    const legLen = P.legU + P.legL + 0.1025; // alas sol tepat di y=0 (tidak tenggelam ke tanah)
    this.legLen = legLen;
    J.scaleRoot = joint('scaleRoot', root);
    J.hips = joint('hips', J.scaleRoot, 0, legLen, 0);
    // pelvis
    J.hips.add(part(P.torsoW * 0.92, 0.2, P.torsoD * 0.92, d.pants, { y: 0.02 }));
    // spine/torso
    J.spine = joint('spine', J.hips, 0, 0.08, 0);
    const tH = P.torsoH;
    const chest = part(P.torsoW, tH, P.torsoD, d.hoodie, { y: tH / 2, r: 0.07 });
    J.spine.add(chest);
    this.chest = chest;
    // hoodie details: kangaroo pocket, cuffs band, drawstrings, hood
    if (!d.noHood) J.spine.add(part(P.torsoW * 0.62, tH * 0.26, 0.04, d.hoodieDark, { y: tH * 0.25, z: P.torsoD / 2, r: 0.015, cast: false }));
    J.spine.add(part(P.torsoW * 1.02, 0.07, P.torsoD * 1.02, d.hoodieDark, { y: 0.03, r: 0.02, cast: false }));
    if (!d.noHood) for (const s of [-1, 1]) J.spine.add(part(0.022, tH * 0.28, 0.022, d.string || '#f4f1e8', { x: s * 0.07, y: tH * 0.78, z: P.torsoD / 2 + 0.012, r: 0.008, cast: false }));
    if (!d.hoodUp && !d.noHood) J.spine.add(part(P.torsoW * 0.78, 0.17, 0.2, d.hoodieDark, { y: tH - 0.02, z: -P.torsoD / 2 + 0.02, r: 0.06 }));
    if (d.logo) J.spine.add(part(0.11, 0.11, 0.02, d.logo, { y: tH * 0.64, x: -P.torsoW * 0.2, z: P.torsoD / 2 + 0.006, r: 0.02, cast: false }));

    // neck & head
    J.neck = joint('neck', J.spine, 0, tH, 0);
    J.neck.add(part(0.16, 0.12, 0.16, d.skin, { y: 0.03, cast: false }));
    J.head = joint('head', J.neck, 0, 0.07, 0.01);
    const H = P.head; // [w,h,d]
    const headMesh = part(H[0], H[1], H[2], d.skin, { y: H[1] / 2, r: 0.07 });
    J.head.add(headMesh);
    this.headH = H[1];
    // ears
    for (const s of [-1, 1]) J.head.add(part(0.06, 0.11, 0.08, d.skinDark, { x: s * (H[0] / 2 + 0.015), y: H[1] * 0.46, r: 0.02, cast: false }));
    this._buildFace(H);
    // hair
    const hairG = new THREE.Group();
    hairG.position.y = H[1];
    J.head.add(hairG);
    for (const [x, y, z, w, h, dd, c] of d.hair) hairG.add(part(w, h, dd, c || d.hairColor, { x, y, z, r: Math.min(w, h, dd) * 0.25 }));
    if (d.hoodUp) {
      // hood shell around head
      const hc = d.hoodieDark;
      J.head.add(part(H[0] + 0.12, 0.09, H[2] + 0.1, hc, { y: H[1] + 0.06, z: -0.02, r: 0.04 }));
      for (const s of [-1, 1]) J.head.add(part(0.07, H[1] * 0.95, H[2] + 0.06, hc, { x: s * (H[0] / 2 + 0.05), y: H[1] * 0.52, z: -0.03, r: 0.03 }));
      J.head.add(part(H[0] + 0.12, H[1] * 0.98, 0.08, hc, { y: H[1] * 0.5, z: -H[2] / 2 - 0.04, r: 0.03 }));
    }
    // accessories
    if (d.glasses) {
      const g = new THREE.Group();
      g.position.set(0, H[1] * 0.56, H[2] / 2 + 0.03);
      const fc = '#1c1f2b';
      for (const s of [-1, 1]) {
        g.add(part(0.15, 0.025, 0.02, fc, { x: s * 0.115, y: 0.065, r: 0.008, cast: false }));
        g.add(part(0.15, 0.022, 0.02, fc, { x: s * 0.115, y: -0.065, r: 0.008, cast: false }));
        g.add(part(0.022, 0.15, 0.02, fc, { x: s * 0.19, r: 0.008, cast: false }));
        g.add(part(0.022, 0.15, 0.02, fc, { x: s * 0.04, r: 0.008, cast: false }));
        const lens = new THREE.Mesh(rbox(0.13, 0.11, 0.008, 0.003), mat('#bfe3ff', { transparent: true, opacity: 0.25, roughness: 0.1 }));
        lens.position.set(s * 0.115, 0, 0.004);
        g.add(lens);
        g.add(part(0.02, 0.02, H[2] * 0.6, fc, { x: s * (H[0] / 2 + 0.01), y: 0.04, z: -H[2] * 0.3, cast: false }));
      }
      g.add(part(0.07, 0.02, 0.02, fc, { y: 0.03, cast: false }));
      J.head.add(g);
      this.acc.glasses = g;
    }
    // headset (toggle)
    const hs = new THREE.Group();
    const hcol = d.headsetColor || '#262a35';
    const top = H[1] + (d.hairHeight || 0.08);
    hs.add(part(H[0] + 0.14, 0.06, 0.09, hcol, { y: top, r: 0.025 }));
    for (const s of [-1, 1]) {
      hs.add(part(0.05, top - H[1] * 0.45, 0.07, hcol, { x: s * (H[0] / 2 + 0.06), y: (top + H[1] * 0.45) / 2, r: 0.02 }));
      hs.add(part(0.09, 0.17, 0.15, hcol, { x: s * (H[0] / 2 + 0.06), y: H[1] * 0.42, r: 0.04 }));
      hs.add(part(0.02, 0.11, 0.11, d.headsetAccent || d.hoodie, { x: s * (H[0] / 2 + 0.11), y: H[1] * 0.42, r: 0.01, cast: false, matOpts: { emissive: d.headsetAccent || d.hoodie, emissiveIntensity: 0.6 } }));
    }
    // mic boom
    hs.add(part(0.025, 0.025, H[2] * 0.62, hcol, { x: -(H[0] / 2 + 0.07), y: H[1] * 0.3, z: H[2] * 0.22, r: 0.01, cast: false }));
    hs.add(part(0.05, 0.04, 0.05, '#111', { x: -(H[0] / 2 + 0.03), y: H[1] * 0.28, z: H[2] * 0.52, r: 0.015, cast: false }));
    hs.visible = false;
    J.head.add(hs);
    this.acc.headset = hs;

    // arms
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const sh = (J['sh' + side] = joint('sh' + side, J.spine, s * (P.torsoW / 2 + 0.075), tH - 0.09, 0));
      sh.add(part(0.16, P.armU + 0.08, 0.17, d.hoodie, { y: -P.armU / 2 + 0.02, r: 0.06 }));
      const el = (J['el' + side] = joint('el' + side, sh, 0, -P.armU, 0));
      el.add(part(0.145, P.armL, 0.155, d.hoodie, { y: -P.armL / 2, r: 0.05 }));
      el.add(part(0.155, 0.05, 0.165, d.hoodieDark, { y: -P.armL + 0.03, r: 0.02, cast: false }));
      const ha = (J['ha' + side] = joint('ha' + side, el, 0, -P.armL - 0.01, 0));
      // palm
      ha.add(part(0.085, 0.1, 0.12, d.skin, { y: -0.045, r: 0.03 }));
      // fingers: index (front, +z) ... pinky
      const fz = [0.042, 0.014, -0.014, -0.042];
      const fl = [0.072, 0.078, 0.072, 0.06];
      fz.forEach((z, i) => {
        const fj = joint('f' + i, ha, 0, -0.09, z);
        fj.add(part(0.04, fl[i], 0.026, d.skin, { y: -fl[i] / 2 + 0.006, r: 0.012, cast: false }));
        this.fingers[side].push(fj);
      });
      const th = joint('thumb', ha, -s * 0.01, -0.035, 0.07);
      th.add(part(0.034, 0.06, 0.03, d.skin, { y: -0.025, r: 0.012, cast: false }));
      th.rotation.x = -0.6;
      this.fingers[side].push(th);
    }
    // legs
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const hp = (J['hip' + side] = joint('hip' + side, J.hips, s * P.torsoW * 0.24, 0, 0));
      hp.add(part(0.19, P.legU + 0.06, 0.2, d.pants, { y: -P.legU / 2 + 0.02, r: 0.05 }));
      const kn = (J['kn' + side] = joint('kn' + side, hp, 0, -P.legU, 0));
      kn.add(part(0.175, P.legL + 0.02, 0.185, d.pants, { y: -P.legL / 2, r: 0.05 }));
      const ft = (J['ft' + side] = joint('ft' + side, kn, 0, -P.legL, 0));
      ft.add(part(0.2, 0.1, 0.3, d.shoe, { y: -0.04, z: 0.05, r: 0.04 }));
      ft.add(part(0.205, 0.035, 0.31, d.sole || '#f2f2f2', { y: -0.085, z: 0.05, r: 0.012, cast: false }));
    }
    // aksesori statis per karakter: [joint, x, y, z, w, h, d, color, emissive?]
    for (const [jn, x, y, z, w, h, dd, c, em] of d.extras || []) J[jn].add(part(w, h, dd, c, { x, y, z, r: Math.min(w, h, dd) * 0.3, cast: false, matOpts: em ? { emissive: c, emissiveIntensity: 0.8 } : undefined }));
  }

  _buildFace(H) {
    const d = this.def;
    const F = this.face;
    const fz = H[2] / 2 + 0.005;
    const eyeY = H[1] * 0.56;
    const eyeW = d.eyeW || 0.11, eyeH = d.eyeH || 0.13;
    const sep = d.eyeSep || 0.12;
    F.eyes = [];
    for (const s of [-1, 1]) {
      const eg = new THREE.Group();
      eg.position.set(s * sep, eyeY, fz);
      this.j.head.add(eg);
      eg.add(part(eyeW, eyeH, 0.03, '#fbfbf6', { r: 0.012, cast: false, receive: false }));
      const pupil = part(eyeW * 0.55, eyeH * 0.62, 0.03, d.eyeColor || '#1b1b22', { z: 0.01, r: 0.01, cast: false, receive: false });
      eg.add(pupil);
      const hl = part(0.022, 0.022, 0.01, '#ffffff', { x: 0.012, y: 0.02, z: 0.03, r: 0.004, cast: false, receive: false, matOpts: { emissive: '#ffffff', emissiveIntensity: 0.4 } });
      pupil.add(hl);
      // eyelid (pivot top)
      const lid = new THREE.Group();
      lid.position.set(0, eyeH / 2 + 0.006, 0.022);
      lid.add(part(eyeW + 0.02, eyeH + 0.016, 0.025, d.skinDark, { y: -(eyeH + 0.016) / 2, r: 0.01, cast: false, receive: false }));
      eg.add(lid);
      // lower lid (for squint / smile eyes)
      const llid = new THREE.Group();
      llid.position.set(0, -eyeH / 2 - 0.006, 0.022);
      llid.add(part(eyeW + 0.02, eyeH + 0.016, 0.025, d.skin, { y: (eyeH + 0.016) / 2, r: 0.01, cast: false, receive: false }));
      eg.add(llid);
      const brow = new THREE.Group();
      brow.position.set(0, eyeH / 2 + 0.05, 0.02);
      brow.add(part(eyeW + 0.035, d.browH || 0.035, 0.03, d.browColor || d.hairColor, { r: 0.01, cast: false, receive: false }));
      eg.add(brow);
      F.eyes.push({ g: eg, pupil, lid, llid, brow, s, eyeW, eyeH });
    }
    // nose
    this.j.head.add(part(0.06, 0.07, 0.05, d.skinDark, { y: H[1] * 0.4, z: fz + 0.012, r: 0.02, cast: false }));
    // mouth
    const mg = new THREE.Group();
    mg.position.set(0, H[1] * (d.mouthY || 0.24), fz + 0.004);
    this.j.head.add(mg);
    const mc = '#4a1f22';
    const mid = new THREE.Group();
    mid.add(part(0.11, 1, 0.025, mc, { r: 0.004, cast: false, receive: false }));
    const teeth = part(0.1, 0.022, 0.012, '#ffffff', { y: 0.0, z: 0.014, r: 0.004, cast: false, receive: false });
    const tongue = part(0.07, 0.03, 0.012, '#d9606a', { z: 0.014, r: 0.006, cast: false, receive: false });
    mg.add(mid, teeth, tongue);
    const sides = [-1, 1].map((s) => {
      const sg = new THREE.Group();
      sg.position.x = s * 0.055;
      sg.add(part(0.05, 0.026, 0.026, mc, { x: s * 0.022, r: 0.008, cast: false, receive: false }));
      mg.add(sg);
      return sg;
    });
    F.mouth = { g: mg, mid, teeth, tongue, sides };
    if (d.blush) for (const s of [-1, 1]) this.j.head.add(part(0.07, 0.035, 0.01, '#f08a8a', { x: s * 0.19, y: H[1] * 0.36, z: fz + 0.002, r: 0.01, cast: false, receive: false, matOpts: { transparent: true, opacity: 0.6 } }));
  }

  // ------------------------------------------------------------- posing
  /** pose = {joint:[xDeg,yDeg,zDeg], hy?:offsetY, hz?, hx?, sq?:squash} */
  setPose(pose) {
    const J = this.j;
    for (const k of JOINTS) {
      const r = pose[k] || ZERO;
      J[k].rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R);
    }
    J.hips.position.set(pose.hx || 0, (pose.seatY ?? this.legLen) + (pose.hy || 0), pose.hz || 0);
    const sq = pose.sq || 0; // squash (+) / stretch (-)
    J.scaleRoot.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    this.setHands(pose.handL ?? 0.15, pose.handR ?? 0.15);
  }

  /** hand: number (curl 0..1 semua jari) | 'point' | 'thumb' | 'fist' | 'open' | {count:n} */
  setHands(hl, hr) {
    this._hand('L', hl);
    this._hand('R', hr);
  }
  _hand(side, h) {
    const f = this.fingers[side];
    const s = side === 'L' ? -1 : 1;
    let curls = [0.15, 0.15, 0.15, 0.15], th = 0.2;
    if (typeof h === 'number') { curls = [h, h, h, h]; th = h * 0.8; }
    else if (h === 'fist') { curls = [1, 1, 1, 1]; th = 0.9; }
    else if (h === 'open') { curls = [0, 0, 0, 0]; th = 0; }
    else if (h === 'point') { curls = [0, 1, 1, 1]; th = 0.9; }
    else if (h === 'thumb') { curls = [1, 1, 1, 1]; th = -0.5; }
    else if (h === 'grip') { curls = [0.75, 0.8, 0.8, 0.8]; th = 0.6; }
    else if (h && h.count !== undefined) { const n = h.count; curls = [n >= 1 ? 0 : 1, n >= 2 ? 0 : 1, n >= 3 ? 0 : 1, n >= 4 ? 0 : 1]; th = n >= 5 ? 0 : 0.95; }
    for (let i = 0; i < 4; i++) f[i].rotation.z = s * curls[i] * 1.75;
    f[4].rotation.z = s * th * 0.9;
    f[4].rotation.x = th < 0 ? -0.2 : -0.6;
    // thumbs-up: rotate thumb upwards (pointing along +y of hand → reversed)
    f[4].rotation.y = 0;
    if (h === 'thumb') { f[4].rotation.set(-Math.PI / 2, 0, 0); f[4].position.y = -0.05; }
    else f[4].position.y = -0.035;
  }


  // ------------------------------------------------------------- IK
  /**
   * IK 2-tulang analitik untuk lengan.
   * side 'L'|'R'; target = THREE.Vector3 (world); pole = arah siku (world dir);
   * handRot = [x,y,z] derajat rotasi lokal tangan (opsional).
   */
  reach(side, target, pole = null, handRot = null) {
    const J = this.j;
    const sh = J['sh' + side], el = J['el' + side], ha = J['ha' + side];
    this.root.updateWorldMatrix(true, true);
    const P = this.def.prop;
    const a = P.armU, b = P.armL + 0.06;
    const tL = J.spine.worldToLocal(_v1.copy(target));
    const d0 = _v2.copy(tL).sub(sh.position);
    let d = d0.length();
    const dir = d0.clone().normalize();
    d = Math.min(Math.max(d, Math.abs(a - b) + 1e-3), a + b - 1e-3);
    // pole into spine space
    _q1.copy(J.spine.getWorldQuaternion(_q2)).invert();
    const pl = (pole ? _v3.copy(pole) : _v3.set(side === 'L' ? 0.8 : -0.8, -1, 0.05)).applyQuaternion(pole ? _q1 : _qI).normalize();
    const pPerp = pl.sub(dir.clone().multiplyScalar(pl.dot(dir))).normalize();
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const alpha = Math.acos(cosA);
    const u = dir.clone().multiplyScalar(Math.cos(alpha)).add(pPerp.clone().multiplyScalar(Math.sin(alpha))).normalize();
    // basis for shoulder: local -Y along u, local +Z toward target side
    const tPerp = dir.clone().sub(u.clone().multiplyScalar(dir.dot(u))).normalize();
    const yAx = u.clone().negate();
    const zAx = tPerp;
    const xAx = new THREE.Vector3().crossVectors(yAx, zAx).normalize();
    _m.makeBasis(xAx, yAx, zAx);
    sh.quaternion.setFromRotationMatrix(_m);
    const cosE = clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1);
    el.rotation.set(-(Math.PI - Math.acos(cosE)), 0, 0);
    if (handRot) ha.rotation.set(handRot[0] * D2R, handRot[1] * D2R, handRot[2] * D2R);
    return this;
  }
  /** posisi world dari sebuah joint */
  worldPos(name, out = new THREE.Vector3()) { this.root.updateWorldMatrix(true, true); return this.j[name].getWorldPosition(out); }

  // ------------------------------------------------------------- face
  /** state: brL, brR (naik -1..1), brAng (+marah/-sedih), eyeOpen, squint, lookX, lookY, mouthOpen, smile, mouthW, tongue */
  setFace(st) {
    const F = this.face;
    const s = { ...NEUTRAL_FACE, ...st };
    this.faceState = s;
    const lidBase = this.def.lidBase || 0; // kelopak dasar (mata sayu) opsional
    for (const e of F.eyes) {
      const isL = e.s > 0;
      const open = clamp(s.eyeOpen * (1 - lidBase));
      e.lid.scale.y = clamp(1 - open, 0.001, 1);
      e.llid.scale.y = clamp(s.squint * 0.45, 0.001, 1);
      e.pupil.position.x = clamp(s.lookX, -1, 1) * e.eyeW * 0.25;
      e.pupil.position.y = clamp(s.lookY, -1, 1) * e.eyeH * 0.22;
      const pScale = s.pupil ?? 1;
      e.pupil.scale.set(pScale, pScale, 1);
      const raise = isL ? s.brL : s.brR;
      e.brow.position.y = e.eyeH / 2 + 0.05 + raise * 0.035 + (1 - open) * -0.01;
      // brAng >0: marah (ujung dalam turun). Inner side is toward x=0.
      e.brow.rotation.z = (isL ? -1 : 1) * s.brAng * 0.38 + (isL ? 1 : -1) * (s.brTilt || 0) * 0.3;
    }
    const m = F.mouth;
    const open = clamp(s.mouthOpen);
    const w = s.mouthW;
    m.mid.scale.set(w, 0.026 + open * 0.13, 1);
    m.mid.position.y = -open * 0.04 + Math.max(0, s.smile) * 0.012;
    m.teeth.visible = open > 0.12 && s.smile > -0.3;
    m.teeth.position.y = m.mid.position.y + (0.013 + open * 0.065) - 0.012;
    m.teeth.scale.x = w * 0.95;
    m.tongue.visible = open > 0.35;
    m.tongue.position.y = m.mid.position.y - open * 0.045;
    m.sides.forEach((sg, i) => {
      const sd = i === 0 ? -1 : 1;
      sg.position.x = sd * 0.055 * w;
      const sm = s.smile + (s.smirk || 0) * (sd > 0 ? 1 : -0.3);
      sg.position.y = sm * 0.022 + m.mid.position.y * 0.5;
      sg.rotation.z = sd * sm * 0.6;
      sg.scale.y = 1 + open * 1.5;
    });
  }

  /** layer otomatis: kedip, napas, jitter wajah. t = waktu film. */
  autoLayers(t, { breathe = 1, blink = true } = {}) {
    const seed = this.def.seed;
    // breathing: chest scale & shoulder lift
    const b = Math.sin(t * 2 * Math.PI * (0.27 + hash1(seed) * 0.05) + seed) * breathe;
    this.chest.scale.set(1 + b * 0.012, 1 + b * 0.018, 1 + b * 0.02);
    this.j.shL.position.y = this.def.prop.torsoH - 0.09 + b * 0.008;
    this.j.shR.position.y = this.def.prop.torsoH - 0.09 + b * 0.008;
    // blink: deterministic schedule
    if (blink) {
      const k = blinkAmount(t, seed);
      if (k > 0) {
        for (const e of this.face.eyes) e.lid.scale.y = Math.max(e.lid.scale.y, k);
      }
    }
  }

  setHeadset(v) { this.acc.headset.visible = v; }

  /** lip-sync dari envelope amplitudo (0..1), memodifikasi state wajah yang sudah di-set */
  talk(t, amp, base = this.faceState) {
    const shape = 0.5 + 0.5 * snoise(t * 9.0, this.def.seed);
    const open = clamp(amp * (0.75 + shape * 0.5));
    this.setFace({ ...base, mouthOpen: Math.max(base.mouthOpen * 0.4, open), mouthW: base.mouthW * (0.85 + (1 - shape) * 0.3) });
  }
}

const ZERO = [0, 0, 0];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qI = new THREE.Quaternion();
const _m = new THREE.Matrix4();
export const NEUTRAL_FACE = { brL: 0, brR: 0, brAng: 0, brTilt: 0, eyeOpen: 1, squint: 0, lookX: 0, lookY: 0, mouthOpen: 0, smile: 0.1, smirk: 0, mouthW: 1, pupil: 1 };

/** kedipan deterministik: interval 2.2–4.6 dtk berdasarkan seed */
export function blinkAmount(t, seed) {
  // build implicit schedule via hashed intervals
  let tb = hash1(seed * 3.1) * 2.0;
  let i = 0;
  while (tb < t - 0.3 && i < 400) { tb += 2.2 + hash1(seed + i * 7.7) * 2.4; i++; }
  const dt = t - tb;
  if (dt < 0 || dt > 0.16) return 0;
  return Math.sin((dt / 0.16) * Math.PI);
}

export function mixFace(a, b, k) {
  const o = {};
  for (const key of Object.keys(NEUTRAL_FACE)) o[key] = lerp(a[key] ?? NEUTRAL_FACE[key], b[key] ?? NEUTRAL_FACE[key], k);
  return o;
}
