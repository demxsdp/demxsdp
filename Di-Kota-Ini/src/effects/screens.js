// Konten layar (monitor, ponsel, LED arena, timer Spike) — digambar ke
// CanvasTexture dan hanya digambar ulang saat state berubah.
// Semua UI orisinal (aplikasi obrolan "NGUMPUL", game "TAKTIKA").
export const FONT_UI = 'Silkscreen, monospace';
export const FONT_TITLE = '"Lilita One", "Rubik", sans-serif';

export const COLORS = {
  manamas: '#f3c12c', manazi: '#e2443a', manabud: '#4cb35a', manaceng: '#3d7fd8', manandra: '#8a56c8',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { rr };

/** avatar voxel kecil (kepala + rambut) */
export function drawAvatar(ctx, x, y, s, who) {
  const hood = COLORS[who] || '#888';
  ctx.fillStyle = hood; ctx.fillRect(x - s * 0.5, y + s * 0.25, s, s * 0.35);
  ctx.fillStyle = { manamas: '#e0a679', manazi: '#c88b5e', manabud: '#e6b48b', manaceng: '#d39b6c', manandra: '#b97f56' }[who] || '#d0a070';
  ctx.fillRect(x - s * 0.32, y - s * 0.3, s * 0.64, s * 0.58);
  ctx.fillStyle = { manamas: '#17161c', manazi: '#3a2318', manabud: '#5a3320', manaceng: '#101014', manandra: hood }[who] || '#222';
  ctx.fillRect(x - s * 0.36, y - s * 0.42, s * 0.72, s * 0.18);
  if (who === 'manandra') ctx.fillRect(x - s * 0.36, y - s * 0.42, s * 0.12, s * 0.6), ctx.fillRect(x + s * 0.24, y - s * 0.42, s * 0.12, s * 0.6);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.2, y - s * 0.08, s * 0.12, s * 0.14); ctx.fillRect(x + s * 0.08, y - s * 0.08, s * 0.12, s * 0.14);
  ctx.fillStyle = '#111'; ctx.fillRect(x - s * 0.17, y - s * 0.05, s * 0.07, s * 0.09); ctx.fillRect(x + s * 0.11, y - s * 0.05, s * 0.07, s * 0.09);
  if (who === 'manaceng') { ctx.strokeStyle = '#111'; ctx.lineWidth = s * 0.03; ctx.strokeRect(x - s * 0.24, y - s * 0.11, s * 0.2, s * 0.2); ctx.strokeRect(x + s * 0.04, y - s * 0.11, s * 0.2, s * 0.2); }
}

// ------------------------------------------------------------------ monitor
/** state: {mode:'desktop'|'game'|'voice'|'win'|'off', members:[], speaking, n, kills} */
export function drawMonitor(ctx, W, H, st = { mode: 'desktop' }) {
  const m = st.mode;
  if (m === 'off') { ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H); return; }
  if (m === 'desktop' || m === 'voice') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2b3550'); g.addColorStop(1, '#1a1f31');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (m === 'desktop') {
      ctx.fillStyle = '#f3c12c'; ctx.font = `bold ${H * 0.12}px ${FONT_TITLE}`; ctx.textAlign = 'center';
      ctx.fillText('SELAMAT DATANG', W / 2, H * 0.45);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#e2443a', '#4cb35a', '#3d7fd8', '#8a56c8', '#f3c12c'][i]; ctx.fillRect(W * 0.08, H * (0.12 + i * 0.15), W * 0.06, W * 0.06); }
      ctx.fillStyle = '#0d1018'; ctx.fillRect(0, H * 0.92, W, H * 0.08);
      return;
    }
    // voice app "NGUMPUL"
    ctx.fillStyle = '#141826'; ctx.fillRect(0, 0, W * 0.27, H);
    ctx.fillStyle = '#f3c12c'; ctx.font = `bold ${H * 0.07}px ${FONT_UI}`; ctx.textAlign = 'left';
    ctx.fillText('NGUMPUL', W * 0.03, H * 0.1);
    ctx.fillStyle = '#8ea0c8'; ctx.font = `${H * 0.045}px ${FONT_UI}`;
    ctx.fillText('# mabar', W * 0.03, H * 0.22); ctx.fillText('# santai', W * 0.03, H * 0.3);
    ctx.fillStyle = '#e8eefc'; ctx.fillText('» VOICE', W * 0.03, H * 0.42);
    const mem = st.members || [];
    mem.forEach((who, i) => {
      const y = H * (0.18 + i * 0.16), x = W * 0.36;
      if (st.speaking === who) { ctx.fillStyle = '#f3c12c'; rr(ctx, x - H * 0.065, y - H * 0.065, H * 0.13, H * 0.13, 8); ctx.fill(); }
      drawAvatar(ctx, x, y, H * 0.11, who);
      ctx.fillStyle = '#e8eefc'; ctx.font = `bold ${H * 0.06}px ${FONT_UI}`; ctx.textAlign = 'left';
      ctx.fillText(who.toUpperCase(), x + H * 0.1, y + H * 0.02);
    });
    ctx.fillStyle = '#4cb35a'; ctx.font = `bold ${H * 0.05}px ${FONT_UI}`; ctx.textAlign = 'right';
    ctx.fillText(`${mem.length}/5 SIAP`, W * 0.97, H * 0.94);
    return;
  }
  if (m === 'game' || m === 'win') {
    // stylised in-game frame: sky, sand walls, voxel enemy, crosshair
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7fc4ee'); g.addColorStop(0.55, '#cfe8f5'); g.addColorStop(0.56, '#d8b57a'); g.addColorStop(1, '#b08a55');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c9a368'; ctx.fillRect(0, H * 0.25, W * 0.25, H * 0.35); ctx.fillRect(W * 0.72, H * 0.2, W * 0.28, H * 0.4);
    ctx.fillStyle = '#a77d48'; ctx.fillRect(W * 0.42, H * 0.42, W * 0.16, H * 0.16);
    const n = st.n || 0;
    // enemy (falls over when "kills")
    ctx.save(); ctx.translate(W * 0.6, H * 0.52);
    if (st.down) ctx.rotate(1.3);
    ctx.fillStyle = '#7a3b3b'; ctx.fillRect(-W * 0.02, -H * 0.12, W * 0.04, H * 0.1);
    ctx.fillStyle = '#3b3f4a'; ctx.fillRect(-W * 0.02, -H * 0.17, W * 0.04, H * 0.05);
    ctx.fillStyle = '#ff7a1a'; ctx.fillRect(-W * 0.02, -H * 0.15, W * 0.04, H * 0.012);
    ctx.restore();
    // weapon
    ctx.fillStyle = '#e9edf2'; ctx.fillRect(W * 0.66, H * 0.72, W * 0.22, H * 0.1);
    ctx.fillStyle = '#2ec4b6'; ctx.fillRect(W * 0.68, H * 0.7, W * 0.16, H * 0.03);
    ctx.fillStyle = '#30343f'; ctx.fillRect(W * 0.6, H * 0.74, W * 0.08, H * 0.05);
    // crosshair
    ctx.strokeStyle = '#7dfc9b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2 - 14, H / 2); ctx.lineTo(W / 2 - 5, H / 2); ctx.moveTo(W / 2 + 5, H / 2); ctx.lineTo(W / 2 + 14, H / 2);
    ctx.moveTo(W / 2, H / 2 - 14); ctx.lineTo(W / 2, H / 2 - 5); ctx.moveTo(W / 2, H / 2 + 5); ctx.lineTo(W / 2, H / 2 + 14); ctx.stroke();
    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(W * 0.35, 0, W * 0.3, H * 0.1);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${H * 0.065}px ${FONT_UI}`; ctx.textAlign = 'center';
    ctx.fillText(st.score || '0 - 0', W / 2, H * 0.075);
    if (m === 'win') {
      ctx.fillStyle = 'rgba(10,20,40,0.55)'; ctx.fillRect(0, H * 0.33, W, H * 0.3);
      ctx.fillStyle = '#7dfc9b'; ctx.font = `${H * 0.2}px ${FONT_TITLE}`;
      ctx.fillText('MENANG!', W / 2, H * 0.56);
      if (n) { ctx.fillStyle = '#fff'; ctx.font = `bold ${H * 0.06}px ${FONT_UI}`; ctx.fillText(`PERTANDINGAN ${n}/5`, W / 2, H * 0.68); }
    }
  }
}

// ------------------------------------------------------------------ phone
/** state: {mode:'lock'|'notif'|'chat', t:progress} */
export function drawPhone(ctx, W, H, st = { mode: 'lock' }) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#3a2f6b'); g.addColorStop(1, '#1b2a4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = `${W * 0.28}px ${FONT_TITLE}`;
  ctx.fillText('13:37', W / 2, H * 0.22);
  ctx.font = `${W * 0.06}px ${FONT_UI}`; ctx.fillText('SABTU', W / 2, H * 0.27);
  if (st.mode === 'notif' || st.mode === 'chat') {
    const y = H * 0.36;
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; rr(ctx, W * 0.05, y, W * 0.9, H * 0.25, 22); ctx.fill();
    ctx.fillStyle = '#f3c12c'; rr(ctx, W * 0.09, y + H * 0.025, W * 0.12, W * 0.12, 8); ctx.fill();
    ctx.fillStyle = '#1a1f31'; ctx.font = `bold ${W * 0.07}px ${FONT_UI}`; ctx.textAlign = 'left';
    ctx.fillText('NGUMPUL', W * 0.25, y + H * 0.055);
    ctx.fillStyle = '#888'; ctx.font = `${W * 0.05}px ${FONT_UI}`; ctx.fillText('sekarang', W * 0.68, y + H * 0.055);
    drawAvatar(ctx, W * 0.17, y + H * 0.15, W * 0.15, 'manazi');
    ctx.fillStyle = '#e2443a'; ctx.font = `bold ${W * 0.075}px ${FONT_UI}`; ctx.fillText('MANAZI', W * 0.29, y + H * 0.125);
    ctx.fillStyle = '#1a1f31'; ctx.font = `bold ${W * 0.072}px "Rubik", sans-serif`;
    ctx.fillText('Oy, Manamas!', W * 0.29, y + H * 0.17);
    ctx.fillText('Sini masuk voice!', W * 0.29, y + H * 0.21);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; rr(ctx, W * 0.35, H * 0.95, W * 0.3, H * 0.012, 4); ctx.fill();
}

// ------------------------------------------------------------------ arena LED
/** state: {mode:'final'|'score'|'win', hl} */
export function drawLED(ctx, W, H, st = { mode: 'final' }) {
  ctx.fillStyle = '#060814'; ctx.fillRect(0, 0, W, H);
  // LED dot grid texture
  const grid = () => { ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 2, H); for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2); };
  ctx.textAlign = 'center';
  if (st.mode === 'final' || st.mode === 'win') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#1a0b3a'); g.addColorStop(1, '#0b2a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f3c12c'; ctx.font = `${H * 0.13}px ${FONT_UI}`;
    ctx.fillText('LIGA KOTA', W / 2, H * 0.2);
    ctx.fillStyle = '#ffffff'; ctx.font = `${H * 0.34}px ${FONT_TITLE}`;
    ctx.fillText(st.mode === 'win' ? 'JUARA!' : 'GRAND FINAL', W / 2, H * 0.6);
    ctx.font = `bold ${H * 0.11}px ${FONT_UI}`; ctx.fillStyle = '#7dfc9b';
    ctx.fillText(st.mode === 'win' ? 'TIM MANA' : 'TIM MANA  vs  TIM ORANYE', W / 2, H * 0.84);
    grid();
    return;
  }
  if (st.mode === 'score') {
    ctx.fillStyle = '#0b1230'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f3c12c'; ctx.font = `bold ${H * 0.085}px ${FONT_UI}`;
    ctx.fillText('STATISTIK TURNAMEN', W / 2, H * 0.11);
    const rows = [['MANAZI', 41, 12, 9, '#e2443a'], ['MANACENG', 37, 10, 14, '#3d7fd8'], ['MANABUD', 29, 15, 21, '#4cb35a'], ['MANANDRA', 33, 8, 17, '#8a56c8'], ['MANAMAS', 0, 0, 0, '#f3c12c']];
    ctx.font = `bold ${H * 0.06}px ${FONT_UI}`; ctx.fillStyle = '#8ea0c8';
    ctx.textAlign = 'right';
    ctx.fillText('K', W * 0.62, H * 0.22); ctx.fillText('D', W * 0.76, H * 0.22); ctx.fillText('A', W * 0.9, H * 0.22);
    rows.forEach((r, i) => {
      const y = H * (0.3 + i * 0.135);
      const hl = r[0] === 'MANAMAS' && st.hl;
      if (hl) { ctx.fillStyle = 'rgba(243,193,44,0.25)'; ctx.fillRect(W * 0.04, y - H * 0.07, W * 0.92, H * 0.12); }
      ctx.fillStyle = r[4]; ctx.fillRect(W * 0.06, y - H * 0.05, H * 0.07, H * 0.07);
      ctx.textAlign = 'left'; ctx.fillStyle = hl ? '#fff3a0' : '#e8eefc'; ctx.font = `bold ${H * 0.07}px ${FONT_UI}`;
      ctx.fillText(r[0], W * 0.14, y + H * 0.015);
      ctx.textAlign = 'right';
      ctx.fillText(String(r[1]), W * 0.62, y + H * 0.015); ctx.fillText(String(r[2]), W * 0.76, y + H * 0.015); ctx.fillText(String(r[3]), W * 0.9, y + H * 0.015);
    });
    grid();
  }
}

/** layar besar scoreboard Manamas (insert shot): state {k:0,d:0,a:0, reveal 0..3} */
export function drawStatCard(ctx, W, H, st = { reveal: 3 }) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#11163a'); g.addColorStop(1, '#070a1c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#f3c12c'; ctx.lineWidth = W * 0.02; ctx.strokeRect(W * 0.03, H * 0.02, W * 0.94, H * 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3c12c'; ctx.font = `${W * 0.15}px ${FONT_TITLE}`;
  ctx.fillText('MANAMAS', W / 2, H * 0.2);
  drawAvatar(ctx, W / 2, H * 0.34, W * 0.2, 'manamas');
  const L = [['KILLS', 0], ['DEATHS', 0], ['ASSISTS', 0]];
  L.forEach(([k, v], i) => {
    if (i >= (st.reveal ?? 3)) return;
    const y = H * (0.55 + i * 0.15);
    ctx.fillStyle = '#e8eefc'; ctx.font = `bold ${W * 0.085}px ${FONT_UI}`; ctx.textAlign = 'left';
    ctx.fillText(k + ':', W * 0.12, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ff5a5a'; ctx.font = `${W * 0.15}px ${FONT_TITLE}`;
    ctx.fillText(String(v), W * 0.86, y + W * 0.02);
  });
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 2);
}

// ------------------------------------------------------------------ spike timer
export function drawSpikeTimer(ctx, W, H, st = { s: 7, state: 'armed' }) {
  ctx.fillStyle = st.state === 'defused' ? '#04220f' : '#220407'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = st.state === 'defused' ? '#46ff8a' : (st.blink ? '#ff9aa6' : '#ff3355');
  ctx.font = `${H * 0.7}px ${FONT_UI}`;
  ctx.fillText(st.state === 'defused' ? 'AMAN' : `0:0${Math.max(0, st.s)}`, W / 2, H * 0.55);
}
