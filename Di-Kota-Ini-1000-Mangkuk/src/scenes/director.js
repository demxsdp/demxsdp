// Director: memilih scene aktif pada waktu t dan mengevaluasinya.
import { sceneAt, SCENES } from '../timeline/timeline.js';
import s01 from './s01_kota.js';
import s02 from './s02_manabud.js';
import s03 from './s03_manazi.js';
import s04 from './s04_kapasitas.js';
import s05 from './s05_manamas.js';
import s06 from './s06_janji.js';
import s07 from './s07_menunggu.js';
import s08 from './s08_incursion.js';
import s09 from './s09_pasukan.js';
import s10 from './s10_mangkuk.js';
import s11 from './s11_selamatkan.js';
import s12 from './s12_terimakasih.js';

const MODS = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12];

export class Director {
  constructor(world) {
    this.W = world;
  }
  evaluate(t) {
    const W = this.W;
    W.reset();
    const sc = sceneAt(t);
    const f = MODS[sc.num - 1](t, W, sc) || {};
    f.views = f.views || [];
    for (const v of f.views) if (v.background === undefined) v.background = W.sky.day;
    W.hemi.intensity = f.ambient ?? 0;
    if (f.ambientColor) W.hemi.color.set(f.ambientColor); else W.hemi.color.set('#fff1dc');
    W.finish();
    f.scene = sc;
    W.scene.updateMatrixWorld();
    return f;
  }
}
export { SCENES };
