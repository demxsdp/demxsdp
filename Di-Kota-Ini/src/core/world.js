// World: satu THREE.Scene berisi semua environment (diposisikan berjauhan),
// pemeran, figuran, dan properti. Scene switching = toggle visibilitas.
import * as THREE from 'three';
import { createCast, enemyDef } from '../characters/cast.js';
import { CharacterRig, NEUTRAL_FACE } from '../characters/rig.js';
import { POSES, FACES, combine } from '../animations/poses.js';
import { roomManamas, roomManazi, roomManabud, roomManaceng, roomManandra } from '../environments/rooms.js';
import { makeCity } from '../environments/city.js';
import { makeArena } from '../environments/arena.js';
import { makeGameMap } from '../environments/gamemap.js';
import * as P from '../environments/props.js';
import { ShotCamera } from '../cameras/shots.js';
import { VO_CUES, VO_ENVELOPE, FPS } from '../timeline/timeline.js';
import { canvasTex } from './voxel.js';

const OFFSETS = {
  room_manamas: [0, 0, 0], room_manazi: [40, 0, 0], room_manabud: [80, 0, 0], room_manaceng: [120, 0, 0], room_manandra: [160, 0, 0],
  city: [0, 0, 700], arena: [-700, 0, 0], gamemap: [700, 0, 0],
};
const SPEAKER = { MANAMAS: 'manamas', MANAZI: 'manazi', MANABUD: 'manabud', MANACENG: 'manaceng' };

function skyTexture(top, mid, bottom) {
  return canvasTex(4, 256, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
}

export function createWorld() {
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = true;
  const env = {
    room_manamas: roomManamas(), room_manazi: roomManazi(), room_manabud: roomManabud(), room_manaceng: roomManaceng(), room_manandra: roomManandra(),
    city: makeCity(), arena: makeArena(), gamemap: makeGameMap(),
  };
  for (const [k, e] of Object.entries(env)) {
    e.group.position.set(...OFFSETS[k]);
    e.group.visible = false;
    scene.add(e.group);
  }
  // tombol "E" Manamas di arena: material sendiri (disorot di S09), direset tiap frame
  const keyE = env.arena.booths.manamas.keyboard.userData.keys.E;
  keyE.material = keyE.material.clone();
  const keyEBase = { e: keyE.material.emissive.clone(), i: keyE.material.emissiveIntensity, y: keyE.position.y };
  env.arena.keyE = keyE;
  const cast = createCast();
  const enemies = [0, 1, 2].map((i) => new CharacterRig(enemyDef(i)));
  const citizenDefs = [
    ['#ff7a1a', '#7a4a2a', '#e6b48b'], ['#2ec4b6', '#30343f', '#c88b5e'], ['#ff3b8a', '#3a3a4a', '#b97f56'], ['#9b59b6', '#2a2a2a', '#e0a679'], ['#27ae60', '#444', '#d39b6c'], ['#e9edf2', '#1f3b66', '#9c6a46'],
  ];
  const citizens = citizenDefs.map(([h, p, s], i) => new CharacterRig({
    name: 'Warga' + i, seed: 200 + i * 7, hoodie: h, hoodieDark: new THREE.Color(h).multiplyScalar(0.75).getStyle(), logo: '#fff', pants: p, shoe: '#222', sole: '#eee',
    skin: s, skinDark: new THREE.Color(s).multiplyScalar(0.85).getStyle(), hairColor: ['#1a1a1a', '#5a3320', '#2a1a10'][i % 3], eyeW: 0.1, eyeH: 0.12, eyeSep: 0.12, hairHeight: 0.14,
    prop: { torsoW: 0.5 + (i % 3) * 0.04, torsoH: 0.56, torsoD: 0.3, armU: 0.27, armL: 0.25, legU: 0.28 + (i % 2) * 0.04, legL: 0.27, head: [0.56, 0.54, 0.52] },
    hair: [[0, 0.03, -0.02, 0.6, 0.1, 0.56], [0, -0.14, -0.26, 0.6, 0.3, 0.08], [0.0, -0.02, 0.27, 0.5, 0.07, 0.05]],
    headsetColor: '#222', headsetAccent: h,
  }));
  const allChars = { ...cast, ...Object.fromEntries(enemies.map((e, i) => ['enemy' + i, e])), ...Object.fromEntries(citizens.map((c, i) => ['cit' + i, c])) };
  for (const c of Object.values(allChars)) { c.root.visible = false; scene.add(c.root); }

  // hand-attached props
  const guns = {};
  for (const [k, c] of Object.entries(allChars)) {
    if (k.startsWith('cit')) continue;
    const gun = P.blaster(k.startsWith('enemy') ? 'enemy' : 'ally');
    gun.position.set(0, -0.08, 0.0);
    gun.rotation.set(Math.PI / 2, 0, 0); // barrel along hand's -Y → forward when arm aims
    gun.visible = false;
    c.j.haR.add(gun);
    guns[k] = gun;
  }
  // handheld consoles / phones for citizens
  const handhelds = citizens.map((c, i) => {
    const h = new THREE.Group();
    const body = P.phone({ caseColor: ['#e2443a', '#2ec4b6', '#f3c12c', '#9b59b6', '#27ae60', '#ffffff'][i] });
    body.scale.set(2.2, 1.0, 1.4);
    body.rotation.z = Math.PI / 2;
    h.add(body);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.1), new THREE.MeshBasicMaterial({ color: '#7dfc9b', toneMapped: false }));
    scr.position.z = 0.012; h.add(scr);
    h.visible = false;
    scene.add(h);
    return h;
  });

  // global ambient (diatur per scene oleh director: frame.ambient)
  const hemi = new THREE.HemisphereLight('#fff1dc', '#5c4a3a', 0);
  scene.add(hemi);
  const cams = Array.from({ length: 6 }, (_, i) => new ShotCamera('cam' + i));
  const sky = {
    day: skyTexture('#5aa9e6', '#a8d8f5', '#e8f4ff'),
    game: skyTexture('#4f9de0', '#9fd3f5', '#f4e8d0'),
    night: skyTexture('#05060f', '#0b1030', '#140a28'),
    black: new THREE.Color('#000000'),
    room: new THREE.Color('#1b1a22'),
  };

  const W = {
    scene, env, hemi, cast, enemies, citizens, allChars, guns, handhelds, cams, sky,
    offsets: OFFSETS,
    /** reset state yang di-share sebelum setiap frame dievaluasi */
    reset() {
      for (const e of Object.values(env)) e.group.visible = false;
      for (const c of Object.values(allChars)) {
        c.root.visible = false;
        c.setHeadset(false);
        c.root.rotation.set(0, 0, 0);
        c.root.scale.setScalar(1);
      }
      for (const g of Object.values(guns)) g.visible = false;
      for (const h of handhelds) h.visible = false;
      scene.fog = null;
      env.arena.podium.visible = false;
      env.arena.statBoard.visible = false;
      env.arena.confetti.update(-1);
      keyE.material.emissive.copy(keyEBase.e); keyE.material.emissiveIntensity = keyEBase.i; keyE.position.y = keyEBase.y;
    },
    show(...keys) { for (const k of keys) env[k].group.visible = true; },
    /** tempatkan karakter di environment (koordinat lokal) */
    put(key, envKey, pos, rotY = 0) {
      const c = allChars[key];
      const g = env[envKey].group;
      if (c.root.parent !== g) g.add(c.root);
      c.root.position.set(pos[0], pos[1], pos[2]);
      c.root.rotation.y = rotY;
      c.root.visible = true;
      return c;
    },
    /** pose + ekspresi; face bisa nama preset atau objek */
    act(key, pose, face, t, { breathe = 1, blink = true } = {}) {
      const c = allChars[key];
      c.setPose(pose);
      const f = typeof face === 'string' ? FACES[face] : face;
      c.setFace({ ...NEUTRAL_FACE, ...(f || {}) });
      c.autoLayers(t, { breathe, blink });
      // lip-sync if this character is speaking now
      const sp = speakerAt(t);
      if (sp && SPEAKER[sp] === key) c.talk(t, ampAt(t), c.faceState);
      return c;
    },
    /** kamera k, ditempatkan dalam environment envKey */
    cam(i, envKey) {
      const sc = cams[i];
      const g = env[envKey].group;
      if (sc.cam.parent !== g) g.add(sc.cam);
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
