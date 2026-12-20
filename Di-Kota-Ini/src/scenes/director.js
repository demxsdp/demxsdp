// Director: memilih scene aktif pada waktu t dan mengevaluasinya.
import { sceneAt, SCENES } from '../timeline/timeline.js';
import s01 from './s01_city.js';
import s02 from './s02_ball.js';
import s03 from './s03_dm.js';
import s04 from './s04_invite.js';
import s05 from './s05_party.js';
import s06 from './s06_tournament.js';
import s07 from './s07_luck1.js';
import s08 from './s08_luck2.js';
import s09 from './s09_luck3.js';
import s10 from './s10_champion.js';
import s11 from './s11_ending.js';

const MODS = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11];

export class Director {
  constructor(world) {
    this.W = world;
  }
  evaluate(t) {
    const W = this.W;
    W.reset();
    const sc = sceneAt(t);
    const f = MODS[sc.num - 1](t, W, sc) || {};
    // defaults
    f.views = f.views || [];
    for (const v of f.views) if (v.background === undefined) v.background = W.sky.room;
    W.hemi.intensity = f.ambient ?? 0;
    if (f.ambientColor) W.hemi.color.set(f.ambientColor); else W.hemi.color.set('#fff1dc');
    f.scene = sc;
    W.scene.updateMatrixWorld();
    return f;
  }
}
export { SCENES };
