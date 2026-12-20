// Helper bersama untuk adegan "di dalam game" (S07–S09):
// penempatan prajurit, efek (tracer, ledakan kubus kartun, ikon putus koneksi),
// dan HUD overlay ala game tactical (orisinal, bukan tiruan game tertentu).
import * as THREE from 'three';
import { POSES, combine, mix } from '../animations/poses.js';
import { makeBurst, makeTracer, makeDisconnectIcon } from '../effects/fx.js';
import { walkPose, gesture } from './helpers.js';
import { clamp } from '../animations/easing.js';

let FX = null;
/** efek dibuat sekali, ditempel ke grup gamemap; selalu disembunyikan dulu tiap frame */
export function gameFx(W) {
  if (!FX) {
    const g = W.env.gamemap.group;
    FX = {
      burst: [makeBurst(undefined, 46, 11), makeBurst(undefined, 46, 23)],
      tracer: [makeTracer('#7dfcf0'), makeTracer('#9ad7ff'), makeTracer('#ffb46b')],
      disc: makeDisconnectIcon(),
    };
    FX.burst.forEach((b) => g.add(b));
    FX.tracer.forEach((b) => g.add(b));
    g.add(FX.disc);
  }
  FX.burst.forEach((b) => b.userData.update(-1, new THREE.Vector3()));
  FX.tracer.forEach((b) => b.userData.fire(null, null, -1));
  FX.disc.visible = false;
  return FX;
}

export function setupMap(W, t) {
  W.show('gamemap');
  const M = W.env.gamemap;
  M.spikeTex.redraw({ s: 30, state: 'armed', blink: 0 });
  M.spike.userData.core.material.emissive.set('#ff2244');
  M.spike.userData.core.material.color.set('#ff3355');
  M.spikeLight.color.set('#ff3355');
  return M;
}

/** prajurit: posisi lokal gamemap, arah hadap, pose (walk/aim/low) */
export function soldier(W, key, pos, rotY, t, { aim = 0, walk = null, face = 'focused', extra = {}, gun = true } = {}) {
  const c = W.put(key, 'gamemap', pos, rotY);
  let pose = combine(POSES.stand, {});
  if (walk) pose = combine(pose, walkPose(walk.dist, walk.stride || 0.9, { arm: 0.15, run: walk.run }));
  // gun: low → aim
  const g = mix(POSES.gunLow, POSES.gunAim, clamp(aim));
  for (const k of ['shL', 'shR', 'elL', 'elR', 'haL', 'haR']) if (g[k]) pose[k] = g[k];
  pose.handL = 'grip'; pose.handR = 'grip';
  pose = combine(pose, extra);
  W.act(key, pose, face, t);
  if (W.guns[key]) W.guns[key].visible = gun;
  return c;
}

const _v = new THREE.Vector3();
export function muzzleOf(W, key) {
  const m = W.guns[key].userData.muzzle;
  m.updateWorldMatrix(true, false);
  return W.env.gamemap.group.worldToLocal(m.getWorldPosition(new THREE.Vector3()));
}

/** HUD in-game (overlay 1080x1920). Disusun di area aman atas/bawah. */
export function drawHUD(ctx, { t = 0, ammo = '30', hp = 100, feed = [], score = ['12', '12'], cross = true, timer = '1:32', spike = false, prog = null, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 34px Silkscreen';
  ctx.textBaseline = 'middle';
  // top score bar
  const cx = 540, ty = 210;
  ctx.fillStyle = 'rgba(14,16,28,0.72)';
  ctx.fillRect(cx - 190, ty - 36, 380, 72);
  ctx.fillStyle = '#2ec4b6'; ctx.fillRect(cx - 190, ty - 36, 110, 72);
  ctx.fillStyle = '#ff7a1a'; ctx.fillRect(cx + 80, ty - 36, 110, 72);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(score[0], cx - 135, ty + 2); ctx.fillText(score[1], cx + 135, ty + 2);
  ctx.fillStyle = spike ? '#ff4455' : '#fff';
  ctx.fillText(spike ? '◆' : timer, cx, ty + 2);
  // kill feed (top right)
  feed.forEach((f, i) => {
    const y = 300 + i * 62, a = clamp(f.a ?? 1);
    if (a <= 0) return;
    ctx.globalAlpha = alpha * a;
    ctx.font = '700 28px Silkscreen';
    const txt = `${f.k}  ▸  ${f.v}`;
    const w = ctx.measureText(txt).width + 40;
    ctx.fillStyle = 'rgba(14,16,28,0.75)'; ctx.fillRect(1000 - w, y - 26, w, 52);
    ctx.fillStyle = '#2ec4b6'; ctx.fillRect(1000 - w, y - 26, 8, 52);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7dfcf0'; ctx.fillText(f.k, 1000 - 20 - ctx.measureText(`  ▸  ${f.v}`).width, y + 1);
    ctx.fillStyle = '#ffffff'; ctx.fillText('  ▸  ', 1000 - 20 - ctx.measureText(f.v).width, y + 1);
    ctx.fillStyle = '#ffb46b'; ctx.fillText(f.v, 980, y + 1);
  });
  ctx.globalAlpha = alpha;
  // crosshair
  if (cross) {
    ctx.fillStyle = '#7dfcf0';
    const s = 4, g = 14, l = 22;
    ctx.fillRect(540 - s / 2, 960 - g - l, s, l); ctx.fillRect(540 - s / 2, 960 + g, s, l);
    ctx.fillRect(540 - g - l, 960 - s / 2, l, s); ctx.fillRect(540 + g, 960 - s / 2, l, s);
  }
  // bottom: HP + ammo (above platform UI, below subtitles)
  const by = 1610;
  ctx.font = '700 64px Silkscreen';
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(String(hp), 120, by);
  ctx.font = '700 26px Silkscreen'; ctx.fillStyle = '#7dfcf0';
  ctx.fillText('HP', 120, by - 52);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(120, by + 40, 260, 12);
  ctx.fillStyle = '#7dfcf0'; ctx.fillRect(120, by + 40, 260 * hp / 100, 12);
  ctx.textAlign = 'right'; ctx.font = '700 64px Silkscreen'; ctx.fillStyle = '#fff';
  ctx.fillText(ammo, 900, by);
  ctx.font = '700 30px Silkscreen'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('/30', 960, by + 8);
  ctx.font = '700 26px Silkscreen'; ctx.fillStyle = '#7dfcf0';
  ctx.fillText('AMUNISI', 960, by - 52);
  // defuse progress
  if (prog !== null) {
    const w = 560, x = 540 - w / 2, y = 1130;
    ctx.fillStyle = 'rgba(14,16,28,0.8)'; ctx.fillRect(x - 10, y - 50, w + 20, 100);
    ctx.font = '700 28px Silkscreen'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(prog >= 1 ? 'SELESAI' : 'MENJINAKKAN...', 540, y - 20);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(x, y + 6, w, 26);
    ctx.fillStyle = prog >= 1 ? '#5dff8a' : '#7dfcf0'; ctx.fillRect(x, y + 6, w * clamp(prog), 26);
  }
  ctx.restore();
}

/** pop kecil saat dieliminasi: membesar lalu hilang; kembalikan apakah masih terlihat */
export function elimPop(c, dt) {
  if (dt < 0) return true;
  if (dt > 0.07) { c.root.visible = false; return false; }
  const k = 1 + dt * 4;
  c.root.scale.set(k, 1 / k, k);
  return true;
}
export { gesture };
