// World: satu THREE.Scene berisi kota, pemeran, figuran, properti, dan efek.
// Semua state di-reset tiap frame lalu diatur ulang oleh scene aktif
// (deterministik: frame mana pun bisa dirender langsung).
import * as THREE from 'three';
import { createCast, sellerDef, citizenDef } from '../characters/cast.js';
import { CharacterRig, NEUTRAL_FACE } from '../characters/rig.js';
import { POSES, FACES, combine } from '../animations/poses.js';
import { makeTown, makeOtherCity, SPOT } from '../environments/town.js';
import { makeArmy, makeBowlStack } from '../environments/army.js';
import * as P from '../environments/props.js';
import { ShotCamera } from '../cameras/shots.js';
import { VO_CUES, VO_ENVELOPE, FPS } from '../timeline/timeline.js';
import { canvasTex } from './voxel.js';
import { cubes, makeBeam, makeGlowShell, makeRift, makeStars, setStone, setOpacity, setGlow } from '../effects/powers.js';

const SPEAKER = { MANAMAS: 'manamas', PEMIMPIN: 'leader' };

function skyTexture(stops) {
  return canvasTex(4, 256, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of stops) g.addColorStop(k, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
}

export function createWorld() {
  const scene = new THREE.Scene();
  const town = makeTown();
  // ---- tinggi permukaan tanah (jalan, trotoar, rumput, polisi tidur) dari kotak voxel kota
  const GC = 4, gIdx = new Map();
  for (const m of town.base.children) {
    const bx = m.userData.boxes || [];
    for (let i = 0; i < bx.length; i += 6) {
      if (bx[i + 4] > 0.35 || bx[i + 4] < -0.5) continue; // hanya permukaan pijakan rendah
      for (let gx = Math.floor(bx[i] / GC); gx <= Math.floor(bx[i + 3] / GC); gx++)
        for (let gz = Math.floor(bx[i + 2] / GC); gz <= Math.floor(bx[i + 5] / GC); gz++) {
          const k = gx * 7919 + gz; if (!gIdx.has(k)) gIdx.set(k, []); gIdx.get(k).push(bx[i], bx[i + 2], bx[i + 3], bx[i + 4], bx[i + 5]);
        }
    }
  }
  /** tinggi tanah tertinggi di (x,z) dalam radius r (m) */
  const groundAt = (x, z, r = 0) => {
    let g = 0;
    for (let gx = Math.floor((x - r) / GC); gx <= Math.floor((x + r) / GC); gx++)
      for (let gz = Math.floor((z - r) / GC); gz <= Math.floor((z + r) / GC); gz++) {
        const a = gIdx.get(gx * 7919 + gz); if (!a) continue;
        for (let i = 0; i < a.length; i += 5) if (x + r > a[i] && x - r < a[i + 2] && z + r > a[i + 1] && z - r < a[i + 4] && a[i + 3] > g) g = a[i + 3];
      }
    return g;
  };
  const env = { town };
  scene.add(town.group);
  const TG = town.group;

  // ---------------------------------------------- semesta lain / Incursion
  const other = makeOtherCity();
  other.position.set(0, 120, -150);
  other.visible = false;
  TG.add(other);
  const rift = makeRift();
  const riftHolder = new THREE.Group();
  riftHolder.position.copy(SPOT.rift);
  riftHolder.scale.set(46, 52, 1);
  riftHolder.add(rift);
  TG.add(riftHolder);
  const stars = makeStars();
  stars.visible = false;
  TG.add(stars);
  const riftLight = new THREE.PointLight('#b05cff', 0, 400, 1.2);
  riftLight.position.copy(SPOT.rift).add(new THREE.Vector3(0, -20, 30));
  TG.add(riftLight);

  // ---------------------------------------------- efek partikel
  const fx = cubes(2200);                                  // aditif bercahaya
  const dust = cubes(500, { additive: false, opacity: 0.55 }); // debu/asap
  const debris = cubes(400, { lit: true });                // puing (lit)
  TG.add(fx, dust, debris);
  const beams = [makeBeam('#ff2a2a'), makeBeam('#ff2a2a'), makeBeam('#7ff6ff'), makeBeam('#ffd23a')];
  for (const b of beams) TG.add(b);
  const glows = [makeGlowShell(), makeGlowShell(), makeGlowShell()];
  for (const gl of glows) TG.add(gl);

  // ---------------------------------------------- properti dinamis
  const croc = P.crocodile();
  croc.visible = false;
  TG.add(croc);
  const bowls = Array.from({ length: 8 }, () => { const b = P.bowl(true); b.visible = false; TG.add(b); return b; });
  const army = makeArmy();
  army.visible = false;
  TG.add(army);
  const bowlStack = makeBowlStack(P.bowlGeometry(false));
  TG.add(bowlStack);
  const carts = Array.from({ length: 6 }, (_, i) => { const c = P.cart(P.CART_COLORS[i % 6]); c.visible = false; TG.add(c); return c; });
  const floaters = [P.motor('#2f80ed'), P.motor('#f2b632'), P.cart(P.CART_COLORS[2]), P.motor('#ffffff'), P.bench()];
  for (const f of floaters) { f.visible = false; TG.add(f); }
  const kidBench = P.bench(); kidBench.visible = false; TG.add(kidBench);

  // ---------------------------------------------- karakter
  const cast = createCast();
  const leader = new CharacterRig(sellerDef(0, true));
  const sellers = Array.from({ length: 6 }, (_, i) => new CharacterRig(sellerDef(i + 1)));
  const citizens = Array.from({ length: 6 }, (_, i) => new CharacterRig(citizenDef(i)));
  const allChars = { ...cast, leader, ...Object.fromEntries(sellers.map((s, i) => ['sel' + i, s])), ...Object.fromEntries(citizens.map((c, i) => ['cit' + i, c])) };
  for (const c of Object.values(allChars)) { c.root.visible = false; TG.add(c.root); }
  // es teh di tangan kanan Manamas
  const tea = new THREE.Group();
  {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.35, roughness: 0.1 }));
    const liquid = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.085), new THREE.MeshStandardMaterial({ color: '#8a4a1c', roughness: 0.3 }));
    liquid.position.y = -0.015;
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.04), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }));
    ice.position.set(0.01, 0.04, 0.01);
    const straw = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.015), new THREE.MeshStandardMaterial({ color: '#e2443a' }));
    straw.position.set(0.02, 0.1, 0); straw.rotation.z = 0.25;
    tea.add(glass, liquid, ice, straw);
    tea.position.set(0, -0.12, 0.07);
    tea.visible = false;
    cast.manamas.j.haR.add(tea);
  }
  // papan kardus "NUNGGU TRAKTIRAN MANAPUT" (S07)
  const waitSign = new THREE.Group();
  {
    const tex = canvasTex(512, 360, (ctx, w, h) => {
      ctx.fillStyle = '#c9a26a'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.fillStyle = '#2a1a0a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '78px "Lilita One"'; ctx.fillText('NUNGGU', w / 2, h * 0.24);
      ctx.fillText('TRAKTIRAN', w / 2, h * 0.5);
      ctx.fillStyle = '#b02a1a'; ctx.fillText('MANAPUT', w / 2, h * 0.77);
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.7), [P.VC_MAT, P.VC_MAT, P.VC_MAT, P.VC_MAT, P.VC_MAT, P.VC_MAT].map(() => new THREE.MeshStandardMaterial({ color: '#c9a26a', roughness: 0.9 })));
    board.material[0] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    board.position.y = 0.75; board.castShadow = true;
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.04), new THREE.MeshStandardMaterial({ color: '#7a5236' }));
    stick.position.set(-0.03, 0.45, 0); // ujung bawah tepat di trotoar
    waitSign.add(board, stick);
    waitSign.position.set(-6.2, 0.15, -3.95); // berdiri di depan bangku, tidak menembus dudukan
    waitSign.rotation.z = -0.06;
    waitSign.visible = false;
    TG.add(waitSign);
  }
  const ladle = P.ladle();
  ladle.position.set(0, -0.08, 0);
  ladle.visible = false;
  leader.j.haR.add(ladle);
  const touched = new Set(); // karakter dengan material diubah (batu/ghost/glow)

  const hemi = new THREE.HemisphereLight('#fff1dc', '#5c4a3a', 0);
  scene.add(hemi);
  const cams = Array.from({ length: 4 }, (_, i) => new ShotCamera('cam' + i));
  const sky = {
    day: skyTexture([[0, '#3d93e0'], [0.55, '#9fd3f5'], [1, '#eaf6ff']]),
    dusk: skyTexture([[0, '#2b3a78'], [0.5, '#e98a6a'], [1, '#ffd9a0']]),
    night: skyTexture([[0, '#070a1f'], [0.6, '#16234a'], [1, '#2a2f5a']]),
    rain: skyTexture([[0, '#5b6675'], [0.6, '#8a95a3'], [1, '#b6bec8']]),
    incursion: skyTexture([[0, '#12061f'], [0.4, '#3a1460'], [0.75, '#a0408a'], [1, '#f08a5a']]),
    sepia: skyTexture([[0, '#c9a46a'], [0.6, '#ecd3a0'], [1, '#f6e7c8']]),
    black: new THREE.Color('#000000'),
  };

  const W = {
    groundAt, scene, env, town, hemi, cast, leader, sellers, citizens, allChars, cams, sky, SPOT,
    other, rift, riftHolder, stars, riftLight, fx, dust, debris, beams, glows, croc, bowls, army, bowlStack, carts, floaters, kidBench, ladle, tea, waitSign,
    /** reset state bersama sebelum setiap frame dievaluasi */
    reset() {
      for (const c of Object.values(allChars)) {
        c.root.visible = false;
        c.root.rotation.set(0, 0, 0);
        c.root.scale.setScalar(1);
        c.chest.scale.set(1, 1, 1);
      }
      for (const c of touched) { setStone(c, 0); setOpacity(c.root, 1); setGlow(c.root, '#000', 0); }
      touched.clear();
      scene.fog = null;
      other.visible = false; rift.visible = false; stars.visible = false; riftLight.intensity = 0;
      for (const m of [fx, dust, debris]) m.userData.begin();
      for (const b of beams) b.visible = false;
      for (const gl of glows) gl.visible = false;
      croc.visible = false; setOpacity(croc, 1);
      for (const b of bowls) { b.visible = false; b.scale.setScalar(1); b.rotation.set(0, 0, 0); }
      army.visible = false;
      bowlStack.userData.setCount(0);
      for (const c of carts) { c.visible = false; c.rotation.set(0, 0, 0); }
      for (const f of floaters) { f.visible = false; f.rotation.set(0, 0, 0); }
      kidBench.visible = false; kidBench.scale.set(1, 1, 1);
      ladle.visible = false; tea.visible = false; waitSign.visible = false;
      town.heroCart.visible = true; town.heroBench.visible = true;
      for (const m of town.motors) m.visible = true;
      town.base.visible = true;
      town.hemi.intensity = 1.15; town.hemi.color.set('#d6ecff'); town.hemi.groundColor.set('#6a8a4a');
      town.sun.intensity = 3.0; town.sun.color.set('#fff0d6');
      town.aimSun(0, 0);
    },
    /** selesai frame: kirim buffer instanced */
    finish() { for (const m of [fx, dust, debris]) m.userData.end(); },
    stone(key, k) { const c = allChars[key]; touched.add(c); setStone(c, k); },
    ghost(key, a, tint) { const c = allChars[key]; touched.add(c); setOpacity(c.root, a, tint); },
    ghostObj(o, a) { setOpacity(o, a, '#bfe6ff'); },
    glow(key, color, k) { const c = allChars[key]; touched.add(c); setGlow(c.root, color, k); },
    /** tempatkan karakter (koordinat lokal kota) */
    put(key, pos, rotY = 0, scale = 1) {
      const c = allChars[key];
      // y dekat tanah (|y| ≤ 0.2) = berdiri/duduk di tanah → tempel ke permukaan sebenarnya (tidak tenggelam)
      const grounded = Math.abs(pos[1]) <= 0.2;
      const y = grounded ? groundAt(pos[0], pos[2], 0.15 * scale) : pos[1];
      c.root.position.set(pos[0], y, pos[2]);
      c.root.userData.grounded = grounded;
      c.root.rotation.y = rotY;
      c.root.scale.setScalar(scale);
      c.root.visible = true;
      return c;
    },
    /** pose + ekspresi; face bisa nama preset atau objek */
    act(key, pose, face, t, { breathe = 1, blink = true, talk = true } = {}) {
      const c = allChars[key];
      c.setPose(pose);
      const f = typeof face === 'string' ? FACES[face] : face;
      c.setFace({ ...NEUTRAL_FACE, ...(f || {}) });
      c.autoLayers(t, { breathe, blink });
      const sp = speakerAt(t);
      if (talk && sp && SPEAKER[sp] === key) c.talk(t, ampAt(t), c.faceState);
      if (c.root.userData.grounded) this.groundFix(key);
      return c;
    },
    /** angkat karakter bila ada bagian tubuh (kaki saat jongkok/lari, badan saat tumbang) di bawah permukaan tanah */
    groundFix(key) {
      const c = allChars[key];
      if (!c._meshes) { c._meshes = []; c.root.traverse((o) => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); c._meshes.push(o); } }); }
      c.root.updateWorldMatrix(true, true);
      let minY = Infinity;
      for (const m of c._meshes) {
        if (!m.visible) continue;
        const bb = m.geometry.boundingBox, e = m.matrixWorld.elements;
        for (let i = 0; i < 8; i++) {
          const x = i & 1 ? bb.max.x : bb.min.x, y = i & 2 ? bb.max.y : bb.min.y, z = i & 4 ? bb.max.z : bb.min.z;
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
          if (wy < minY) minY = wy;
        }
      }
      const tg = town.group.matrixWorld.elements[13];
      const g = groundAt(c.root.position.x, c.root.position.z, 0.3) + tg;
      if (minY < g) { c.root.position.y += g - minY; c.root.updateWorldMatrix(true, true); }
      return c;
    },
    cam(i) {
      const sc = cams[i];
      if (sc.cam.parent !== TG) TG.add(sc.cam);
      return sc;
    },
  };
  return W;
}

// ---------------------------------------------------------------- VO helpers
export function speakerAt(t) {
  for (const c of VO_CUES) if (t >= c.start - 0.02 && t <= c.end + 0.02) return c.speaker;
  return null;
}
export function ampAt(t) {
  const f = t * FPS;
  const i = Math.floor(f), k = f - i;
  const a = VO_ENVELOPE[i] || 0, b = VO_ENVELOPE[i + 1] || 0;
  return (a + (b - a) * k) / 100;
}
export { POSES, FACES, combine };
