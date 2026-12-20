// Helper bersama untuk scene: duduk di meja (dengan IK keyboard/mouse),
// proyeksi 3D→2D untuk overlay, teks overlay bergaya voxel.
import * as THREE from 'three';
import { POSES, combine, add, walkCycle } from '../animations/poses.js';
import { snoise, clamp } from '../animations/easing.js';
import { ROOM } from '../environments/rooms.js';
import { BOOTH_X, BOOTH_ORDER, STAGE_Y } from '../environments/arena.js';

const v = new THREE.Vector3();

/** data meja per lokasi */
export function deskSpot(W, key, where) {
  if (where === 'room') {
    const envKey = 'room_' + key;
    const e = W.env[envKey];
    return { envKey, seat: [ROOM.deskX, 0, ROOM.chairZ + 0.13], kb: [ROOM.deskX + 0.05, 0.775, ROOM.deskZ - 0.19], mouse: [ROOM.deskX - 0.38, 0.74, ROOM.deskZ - 0.2], mouseObj: e.anchors.mouse, kbObj: e.anchors.keyboard, chair: e.anchors.chair, seatY: 0.6 };
  }
  // arena booth
  const i = BOOTH_ORDER.indexOf(key);
  const x = BOOTH_X[i];
  const b = W.env.arena.booths[key];
  return { envKey: 'arena', seat: [x, STAGE_Y, -0.56], kb: [x + 0.04, STAGE_Y + 0.775, -0.22], mouse: [x - 0.36, STAGE_Y + 0.74, -0.2], mouseObj: b.mouse, kbObj: b.keyboard, chair: b.chair, seatY: 0.6 };
}

/**
 * dudukkan karakter di meja dan animasikan tangan di keyboard & mouse.
 * opts: typing (0..1 intensitas), mouseFlip, lean, head:[x,y,z], face, hands:'desk'|'free', poseAdd
 */
export function sitAtDesk(W, key, where, t, face, opts = {}) {
  const S = deskSpot(W, key, where);
  const c = W.put(key, S.envKey, S.seat, opts.rotY || 0);
  const lean = opts.lean ?? 12;
  let pose = combine(POSES.sitDesk, { seatY: S.seatY, spine: [lean, 0, 0], head: opts.head || [-lean * 0.6 + 4, 0, 0] });
  if (opts.poseAdd) pose = combine(pose, opts.poseAdd);
  W.act(key, pose, face, t);
  const g = W.env[S.envKey].group;
  const typing = opts.typing ?? 0.6;
  if (opts.hands !== 'free' && opts.handL !== 'free') {
    // left hand on keyboard (WASD side = his left, +x)
    const ph = t * 9 + c.def.seed;
    const tap = Math.max(0, Math.sin(ph)) * 0.025 * typing;
    const kx = S.kb[0] + 0.12 + snoise(t * 2.2, c.def.seed) * 0.04 * typing;
    const tgt = g.localToWorld(v.set(kx, S.kb[1] + 0.045 - tap, S.kb[2] - 0.02));
    c.reach('L', tgt, new THREE.Vector3(0.6, -1, -0.6), [0, -70, -10]);
    c.setHands(opts.handLCurl ?? 0.45, opts.handRCurl ?? 0.5);
  }
  if (opts.hands !== 'free' && opts.handR !== 'free') {
    const mx = S.mouse[0] + snoise(t * 1.7, c.def.seed + 4) * 0.035 * typing + (opts.mouseDX || 0);
    const mz = S.mouse[2] + snoise(t * 1.3, c.def.seed + 9) * 0.03 * typing;
    const click = opts.click ? Math.max(0, Math.sin(t * 22)) * 0.01 : 0;
    const flip = !!opts.mouseFlip;
    S.mouseObj.position.set(mx, S.mouse[1] + (flip ? 0.036 : 0), mz);
    S.mouseObj.rotation.set(0, Math.PI, flip ? Math.PI : 0);
    const tgt = g.localToWorld(v.set(mx, S.mouse[1] + (flip ? 0.115 : 0.09) - click, mz - 0.03));
    c.reach('R', tgt, new THREE.Vector3(-0.6, -1, -0.6), [0, 70, 10]);
  }
  return { c, S };
}

/** proyeksi posisi world → koordinat overlay (1080x1920) untuk view tertentu */
export function project(world, cam, rect = [0, 0, 1, 1], W = 1080, H = 1920) {
  cam.updateMatrixWorld();
  const p = v.copy(world).project(cam);
  const [rx, ry, rw, rh] = rect;
  return { x: (rx + (p.x * 0.5 + 0.5) * rw) * W, y: (1 - (ry + (p.y * 0.5 + 0.5) * rh)) * H, z: p.z, behind: p.z > 1 };
}

/** teks overlay "voxel": outline tebal + bayangan blok */
export function blockText(ctx, text, x, y, size, color = '#fff', { font = '"Lilita One"', align = 'center', outline = '#14121f', shadow = 8, alpha = 1, rot = 0, scale = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (shadow) { ctx.fillStyle = outline; ctx.fillText(text, shadow * 0.6, shadow); }
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** walk/run root motion helper: phase from distance */
export function walkPose(dist, stride = 1.0, opts = {}) {
  return walkCycle(dist / stride, 1, opts);
}

export const seatOf = (S) => S.seat;

const _e = new THREE.Euler(), _q = new THREE.Quaternion();
const D2R = Math.PI / 180;
/** blend joint saat ini (mis. hasil IK) menuju pose gestur dengan bobot k */
export function gesture(c, pose, k = 1) {
  if (k <= 0) return;
  for (const [j, r] of Object.entries(pose)) {
    if (!c.j[j] || !Array.isArray(r)) continue;
    _e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R);
    _q.setFromEuler(_e);
    c.j[j].quaternion.slerp(_q, Math.min(1, k));
  }
  if (k > 0.5) {
    if (pose.handL !== undefined) c._hand('L', pose.handL);
    if (pose.handR !== undefined) c._hand('R', pose.handR);
  }
}
/** bobot gestur: naik di t0, turun di t1 (durasi transisi d) */
export const gw = (t, t0, t1, d = 0.22) => Math.min(Math.min(1, Math.max(0, (t - t0) / d)), Math.min(1, Math.max(0, (t1 - t) / d)));
