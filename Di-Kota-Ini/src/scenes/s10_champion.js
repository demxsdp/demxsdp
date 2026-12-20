// SCENE 10 — JUARA: "Akhirnya kami juara. Dan selama turnamen, statistikku adalah nol kill, nol death."
// A) podium + confetti + trofi diangkat Manamas  B) rekan tim menoleh tak percaya
// C) insert papan statistik 0/0/0  D) low-angle hero shot dengan papan di belakang.
import * as THREE from 'three';
import { EV, C, wordTime } from '../timeline/timeline.js';
import { POSES, FACES, combine, mix } from '../animations/poses.js';
import { clamp, outCubic, outBack, inOutCubic, pulse, snoise, track } from '../animations/easing.js';
import { blockText, gesture } from './helpers.js';
import { arenaMood } from './s06_tournament.js';
import { STAGE_Y } from '../environments/arena.js';
import * as P from '../environments/props.js';

const TOP = STAGE_Y + 0.6, PZ = 1.6;
const LINE = [['manabud', -2.0], ['manazi', -1.0], ['manamas', 0], ['manaceng', 1.0], ['manandra', 2.0]];
let TROPHY = null;
const v = new THREE.Vector3(), v2 = new THREE.Vector3();

export default function s10(t, W, sc) {
  W.show('arena');
  const A = W.env.arena;
  const g = A.group;
  arenaMood(W, t, 1.0, 'win', { cone: 0.025, spot: 0.6 });
  A.confetti.update(t - EV.s9_arena);
  A.podium.visible = true;
  A.statBoard.visible = true;
  if (!TROPHY) { TROPHY = P.trophy(1.1); g.add(TROPHY); }
  TROPHY.visible = true;

  const tReact = EV.s10_react;
  const tK = wordTime('c10b', 4), tD = wordTime('c10b', 6);
  const tBoard = tK - 0.3, tHero = tD - 0.2;
  const reveal = t < tK ? 0 : t < tD ? 1 : t < tD + 0.3 ? 2 : 3;
  A.statTex.redraw({ reveal });

  // ---------------- team on the podium
  const lift = outBack(clamp((t - sc.start - 0.1) / 0.45));
  for (const [who, x] of LINE) {
    const isM = who === 'manamas';
    const hop = isM ? 0 : Math.max(0, Math.sin((t * 4.2 + x) * Math.PI)) * 0.08 * (t < tReact ? 1 : 0.2);
    let pose = combine(POSES.stand, { hy: hop });
    let face;
    let rot = 0;
    if (isM) {
      pose = combine(pose, { spine: [-6, 0, 0], head: [-12, 0, 0] });
      face = t < tReact ? FACES.grin : { ...FACES.proud, smile: 0.9 };
    } else if (t < tReact) {
      pose = combine(pose, x < 0 ? POSES.armsUp : POSES.fistPumpR);
      face = FACES.excited;
    } else {
      // turn heads slowly toward Manamas, disbelief
      const k = inOutCubic(clamp((t - tReact - Math.abs(x) * 0.12) / 0.5));
      const dir = x < 0 ? 1 : -1;
      pose = combine(pose, mix(x < 0 ? POSES.armsUp : POSES.fistPumpR, POSES.stand, k), { head: [0, dir * 38 * k, 0], spine: [0, dir * 10 * k, 0] });
      face = { ...FACES.disbelief, lookX: dir * 0.7 * k };
      if (who === 'manandra') face = { ...FACES.neutral, eyeOpen: 0.5, lookX: -0.7 * k };
    }
    W.put(who, 'arena', [x * 0.95, TOP, PZ], rot);
    W.act(who, pose, face, t);
  }
  // trophy between Manamas' hands
  const m = W.allChars.manamas;
  // lengan karakter pendek → trofi diangkat tinggi di samping kepala (tangan kanan), tangan kiri mengepal
  const hd = g.worldToLocal(m.worldPos('head', v).clone());
  const bob = Math.sin(t * 5) * 0.025;
  const hand = new THREE.Vector3(hd.x - 0.5, hd.y + 0.12 * lift + bob, hd.z + 0.12);
  m.reach('R', g.localToWorld(v2.copy(hand)), new THREE.Vector3(-1, -0.5, -0.4), [0, 90, 0]);
  TROPHY.position.set(hand.x - 0.02, hand.y - 0.3, hand.z + 0.02);
  TROPHY.rotation.set(0, Math.sin(t * 1.5) * 0.15, -0.08);
  m.reach('L', g.localToWorld(v2.set(hd.x + 0.42, hd.y - 0.05 + Math.max(0, Math.sin(t * 9)) * 0.06, hd.z + 0.15)), new THREE.Vector3(1, -0.5, -0.4), [0, -90, 0]);
  m.setHands('fist', 'grip');

  // ---------------- cameras
  const cam = W.cam(0, 'arena');
  const out = { exposure: 0.92, ambient: 0.55, ambientColor: '#a8b4ff', bloom: { strength: 0.38, threshold: 0.85, radius: 0.5 }, grade: { vignette: 0.25, sat: 1.12 } };
  let overlay = null;
  if (t < tReact) {
    const k = inOutCubic(clamp((t - sc.start) / (tReact - sc.start)));
    cam.set([0.6 - k * 0.6, STAGE_Y + 1.4 + k * 0.4, 9.2 - k * 1.6], [0, TOP + 1.4, PZ], 44 - k * 4);
  } else if (t < tBoard) {
    // medium on Manamas + flanking teammates (disbelief)
    const k = clamp((t - tReact) / (tBoard - tReact));
    cam.set([0.1, TOP + 1.25, PZ + 4.3 - k * 0.3], [0, TOP + 1.15, PZ], 42);
  } else if (t < tHero) {
    // insert: stat board, slow push
    const k = clamp((t - tBoard) / (tHero - tBoard));
    cam.set([0.0, 7.3, 4.2 - k * 1.0], [0, 7.3, -8.0], 46 - k * 3);
    out.bloom = { strength: 0.2, threshold: 0.95 };
    out.grade = { vignette: 0.4, sat: 1.0 };
  } else {
    // low-angle hero shot, board behind
    const k = clamp((t - tHero) / (sc.end - tHero));
    cam.set([-0.2, TOP + 0.1, PZ + 2.5 - k * 0.15], [0.05, TOP + 2.7, PZ - 4], 62, -0.04);
  }
  out.views = [{ camera: cam.cam, background: W.sky.night }];
  out.overlay = overlay;
  W.scene.fog = new THREE.FogExp2('#120c2a', 0.004);
  return out;
}
