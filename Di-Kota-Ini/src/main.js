// Entry: membangun dunia, pipeline, director; menyediakan preview interaktif
// dan API render deterministik (window.FILM) untuk scripts/render.js.
import { createWorld } from './core/world.js';
import { createPipeline, WIDTH, HEIGHT } from './renderer/pipeline.js';
import { Director } from './scenes/director.js';
import { drawSubtitles } from './subtitles/subtitles.js';
import { SCENES, FPS, DURATION, TOTAL_FRAMES, sceneAt, fmtTime, timeToFrame } from './timeline/timeline.js';
import { PreviewUI } from './ui/preview.js';

const params = new URLSearchParams(location.search);
const RENDER = params.get('render') === '1';
if (RENDER) document.body.classList.add('render');

async function boot() {
  await Promise.all([
    document.fonts.load('66px "Lilita One"'), document.fonts.load('20px Silkscreen'), document.fonts.load('bold 20px Silkscreen'), document.fonts.load('800 20px Rubik'),
  ]).catch(() => {});
  await document.fonts.ready;

  const glCanvas = document.getElementById('gl');
  const overlay = document.getElementById('overlay');
  const octx = overlay.getContext('2d');
  const world = createWorld();
  const scale = RENDER ? 1 : +(params.get('q') || 0.5);
  const pipe = createPipeline(glCanvas, world.scene, { scale });
  const director = new Director(world);

  const state = { subs: params.get('subs') !== '0', lastT: -1 };

  /** evaluasi & render frame pada waktu t (deterministik) */
  function renderAt(t) {
    t = Math.min(Math.max(0, t), DURATION - 1 / FPS);
    const frame = director.evaluate(t);
    pipe.render(frame, Math.floor(t * FPS) * 0.618);
    octx.clearRect(0, 0, WIDTH, HEIGHT);
    if (frame.overlay) { octx.save(); frame.overlay(octx, t); octx.restore(); }
    if (state.subs && !frame.hideSubs) drawSubtitles(octx, t, WIDTH, HEIGHT);
    if (frame.blackout) { octx.fillStyle = '#000'; octx.fillRect(0, 0, WIDTH, HEIGHT); }
    state.lastT = t;
    return frame;
  }

  // ------------------------------------------------ render API (headless)
  const cap = document.createElement('canvas');
  cap.width = WIDTH; cap.height = HEIGHT;
  const cctx = cap.getContext('2d');
  window.FILM = {
    FPS, DURATION, TOTAL_FRAMES, SCENES,
    setSubtitles(v) { state.subs = !!v; },
    /** render frame f lalu kembalikan PNG (base64) gabungan GL + overlay */
    async capture(f, { format = 'png' } = {}) {
      renderAt(f / FPS);
      cctx.drawImage(glCanvas, 0, 0, WIDTH, HEIGHT);
      cctx.drawImage(overlay, 0, 0);
      const url = cap.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.95);
      return url.slice(url.indexOf(',') + 1);
    },
    /** lapisan subtitle saja (PNG transparan) untuk burn-in via FFmpeg — tanpa render GL */
    captureSubs(f) {
      const t = Math.min(Math.max(0, f / FPS), DURATION - 1 / FPS);
      cctx.clearRect(0, 0, WIDTH, HEIGHT);
      drawSubtitles(cctx, t, WIDTH, HEIGHT);
      const url = cap.toDataURL('image/png');
      return url.slice(url.indexOf(',') + 1);
    },
    renderAt, world, director,
    info: () => ({ calls: pipe.renderer.info.render.calls, tris: pipe.renderer.info.render.triangles, programs: pipe.renderer.info.programs.length }),
  };

  // warm-up: compile shaders for every scene once
  for (const s of SCENES) renderAt(s.start + 0.05);
  document.getElementById('loading').remove();

  if (RENDER) {
    renderAt(+(params.get('t') || 0));
    window.FILM.ready = true;
    return;
  }
  new PreviewUI({ renderAt, pipe, state, glCanvas });
  window.FILM.ready = true;
}

boot().catch((e) => {
  console.error(e);
  const l = document.getElementById('loading');
  if (l) l.textContent = 'Error: ' + e.message;
  window.FILM = { error: String(e && e.stack || e) };
});
