// UI preview interaktif (tidak pernah ikut ter-render ke video final:
// UI berada di DOM terpisah dari kanvas render).
import { SCENES, FPS, DURATION, TOTAL_FRAMES, sceneAt, fmtTime, timeToFrame } from '../timeline/timeline.js';

export class PreviewUI {
  constructor({ renderAt, pipe, state, glCanvas }) {
    this.renderAt = renderAt;
    this.pipe = pipe;
    this.state = state;
    this.t = Math.max(0, +(new URLSearchParams(location.search).get('t') || 0));
    this.playing = false;
    this.speed = 1;
    this.audioOn = true;
    this.$ = (id) => document.getElementById(id);
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this._pickAudio();
    this._bind();
    this._fps = { n: 0, t0: performance.now() };
    this.draw(true);
    requestAnimationFrame(this.loop.bind(this));
  }
  async _pickAudio() {
    // prefer final mix (VO + ambience + SFX, tanpa musik); fallback ke VO saja
    for (const src of ['assets/mix/film_mix.wav', 'assets/voiceover/vo_conformed.wav']) {
      const ok = await fetch(src, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
      if (ok) { this.audio.src = src; this.$('audioNote').textContent = 'Audio: ' + src; return; }
    }
    this.$('audioNote').textContent = 'Audio belum tersedia — jalankan "npm run prepare-media".';
  }
  _bind() {
    const $ = this.$;
    const sel = $('sceneSel');
    SCENES.forEach((s) => { const o = document.createElement('option'); o.value = s.num; o.textContent = `${s.id} · ${s.title} (${fmtTime(s.start)})`; sel.appendChild(o); });
    sel.onchange = () => this.seek(Math.ceil(SCENES[sel.value - 1].start * FPS - 1e-6) / FPS);
    const marks = $('marks');
    SCENES.forEach((s) => { const i = document.createElement('i'); i.style.left = (s.start / DURATION) * 100 + '%'; i.title = s.title; marks.appendChild(i); });
    $('scrub').max = TOTAL_FRAMES - 1;
    $('scrub').oninput = (e) => this.seek(+e.target.value / FPS);
    $('bPlay').onclick = () => this.toggle();
    $('bRestart').onclick = () => { this.seek(0); if (!this.playing) this.toggle(); };
    $('bPrev').onclick = () => this.jumpScene(-1);
    $('bNext').onclick = () => this.jumpScene(1);
    $('bAudio').onclick = () => { this.audioOn = !this.audioOn; $('bAudio').classList.toggle('on', this.audioOn); this._syncAudio(true); };
    $('bSubs').onclick = () => { this.state.subs = !this.state.subs; $('bSubs').classList.toggle('on', this.state.subs); this.draw(true); };
    $('bFull').onclick = () => { const st = $('stage'); (document.fullscreenElement ? document.exitFullscreen() : st.requestFullscreen()).catch(() => {}); };
    $('speed').onchange = (e) => { this.speed = +e.target.value; this.audio.playbackRate = this.speed; };
    $('quality').onchange = (e) => { this.pipe.setScale(+e.target.value); this.draw(true); };
    $('bRenderMode').onclick = () => { const u = new URL(location.href); u.searchParams.set('render', '1'); u.searchParams.set('t', this.t.toFixed(3)); window.open(u.toString(), '_blank'); };
    $('bSnap').onclick = async () => {
      const b64 = await window.FILM.capture(timeToFrame(this.t));
      const a = document.createElement('a'); a.href = 'data:image/png;base64,' + b64; a.download = `frame_${String(timeToFrame(this.t)).padStart(4, '0')}.png`; a.click();
      this.pipe.setScale(+$('quality').value);
    };
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'SELECT') return;
      const f = 1 / FPS;
      if (e.code === 'Space') { e.preventDefault(); this.toggle(); }
      else if (e.code === 'ArrowRight') this.seek(this.t + (e.shiftKey ? 1 : f));
      else if (e.code === 'ArrowLeft') this.seek(this.t - (e.shiftKey ? 1 : f));
      else if (e.code === 'PageDown') this.jumpScene(1);
      else if (e.code === 'PageUp') this.jumpScene(-1);
      else if (e.key === ']') this.jumpScene(1);
      else if (e.key === '[') this.jumpScene(-1);
      else if (e.key === 's') $('bSubs').click();
      else if (e.key === 'm') $('bAudio').click();
      else if (e.key === 'f') $('bFull').click();
    });
  }
  jumpScene(d) {
    const cur = sceneAt(this.t);
    const n = Math.min(SCENES.length, Math.max(1, cur.num + d));
    this.seek(Math.ceil(SCENES[n - 1].start * FPS - 1e-6) / FPS); // frame pertama yang benar-benar di dalam scene
  }
  toggle() {
    this.playing = !this.playing;
    if (this.t >= DURATION - 1 / FPS) this.t = 0;
    this.$('bPlay').textContent = this.playing ? '⏸ Pause' : '▶ Play';
    this._clock = performance.now();
    this._t0 = this.t;
    this._syncAudio(true);
  }
  seek(t) {
    this.t = Math.min(Math.max(0, t), DURATION - 1 / FPS);
    this._clock = performance.now();
    this._t0 = this.t;
    this._syncAudio(true);
    this.draw(true);
  }
  _syncAudio(force) {
    const a = this.audio;
    if (!a.src) return;
    a.playbackRate = this.speed;
    if (this.playing && this.audioOn) {
      if (force || Math.abs(a.currentTime - this.t) > 0.08) a.currentTime = this.t;
      if (a.paused) a.play().catch(() => {});
    } else if (!a.paused) a.pause();
  }
  loop(now) {
    if (this.playing) {
      // master clock: audio when available, else wall clock (deterministic frames either way)
      if (this.audioOn && this.audio.src && !this.audio.paused && this.audio.readyState >= 2) this.t = this.audio.currentTime;
      else this.t = this._t0 + ((now - this._clock) / 1000) * this.speed;
      if (this.t >= DURATION - 1 / FPS) { this.t = DURATION - 1 / FPS; this.toggle(); }
      this.draw();
      this._fps.n++;
      if (now - this._fps.t0 > 1000) { this.$('tFps').textContent = (this._fps.n * 1000 / (now - this._fps.t0)).toFixed(1); this._fps = { n: 0, t0: now }; }
    }
    requestAnimationFrame(this.loop.bind(this));
  }
  draw(force) {
    // snap to frame grid (identik dengan hasil render)
    const f = timeToFrame(this.t);
    const tq = f / FPS;
    if (!force && tq === this._lastDrawn) return;
    this._lastDrawn = tq;
    this.renderAt(tq);
    const s = sceneAt(tq);
    this.$('sceneTitle').textContent = `${s.id} — ${s.title}`;
    this.$('sceneSel').value = s.num;
    this.$('scrub').value = f;
    this.$('tTime').textContent = `${fmtTime(tq)} / ${fmtTime(DURATION)}`;
    this.$('tFrame').textContent = `${f} / ${TOTAL_FRAMES}`;
  }
}
