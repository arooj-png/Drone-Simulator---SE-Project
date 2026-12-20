'use strict';
// 3D replay of the real trajectories from /api/positions (drag to rotate, scrub to seek).
(() => {
  const cv = document.getElementById('replay'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const COLORS = ['#ff7a45', '#5fd0e0', '#f2c14e', '#b8a4ff', '#7ee0a5'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const playBtn = document.getElementById('play'), scrub = document.getElementById('scrub'), clock = document.getElementById('clock'), msg = document.getElementById('rmsg');
  let series = [], n = 0, tMax = 0, b = null, yaw = 0.6, pitch = 0.9, progress = 0, playing = false, drag = null, W = 0, H = 0, dpr = 1, last = 0, visible = true;

  const legend = document.getElementById('legend');
  const hidden = new Set();
  if (legend) {
    legend.innerHTML = COLORS.map((c, i) => `<button type="button" aria-pressed="true" data-i="${i}"><i class="c${i}"></i>Drone ${i}</button>`).join('');
    legend.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = Number(b.dataset.i); if (hidden.has(i)) hidden.delete(i); else hidden.add(i); b.setAttribute('aria-pressed', String(!hidden.has(i))); draw(); });
  }
  const lvMin = document.getElementById('lv-min'), lvAvg = document.getElementById('lv-avg');

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }
  function project(x, y, z) {
    const X = x - b.cx, Y = y - b.cy, Z = z - b.cz;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rx = X * c - Y * s, ry = X * s + Y * c;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [W / 2 + rx * b.k, H * 0.54 + (ry * sp - Z * cp) * b.k];
  }
  function bounds() {
    const all = series.flatMap(s => s.points);
    const xs = all.map(p => p.x), ys = all.map(p => p.y), zs = all.map(p => p.z);
    const mn = a => Math.min(...a), mx = a => Math.max(...a);
    b = { x0: mn(xs), x1: mx(xs), y0: mn(ys), y1: mx(ys), z0: Math.min(0, mn(zs)), z1: mx(zs) };
    b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2; b.cz = (b.z0 + b.z1) / 2;
    const span = Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
    b.k = 0.56 * Math.min(W, H * 1.5) / span;
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (!b) return;
    b.k = 0.56 * Math.min(W, H * 1.5) / Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
    // ground grid
    ctx.strokeStyle = '#1f3452'; ctx.lineWidth = 1; ctx.beginPath();
    const g = 5, gx0 = Math.floor(b.x0 / g) * g, gx1 = Math.ceil(b.x1 / g) * g, gy0 = Math.floor(b.y0 / g) * g, gy1 = Math.ceil(b.y1 / g) * g;
    for (let x = gx0; x <= gx1; x += g) { const a = project(x, gy0, 0), c = project(x, gy1, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); }
    for (let y = gy0; y <= gy1; y += g) { const a = project(gx0, y, 0), c = project(gx1, y, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); }
    ctx.stroke();
    const idx = Math.round(progress * (n - 1));
    series.forEach((s, i) => {
      if (hidden.has(i)) return;
      const col = COLORS[i % COLORS.length];
      ctx.strokeStyle = col; ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.beginPath();
      for (let k = 0; k <= idx; k++) { const p = s.points[k], q = project(p.x, p.y, p.z); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
      ctx.stroke(); ctx.globalAlpha = 1;
      const p = s.points[idx], q = project(p.x, p.y, p.z), gnd = project(p.x, p.y, 0);
      ctx.strokeStyle = col; ctx.globalAlpha = 0.35; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(gnd[0], gnd[1]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q[0], q[1], 5.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#0b1627'; ctx.beginPath(); ctx.arc(q[0], q[1], 2, 0, 7); ctx.fill();
    });
    if (lvMin) {
      let mn = Infinity, sum = 0, c = 0;
      for (let i = 0; i < series.length; i++) for (let j = i + 1; j < series.length; j++) {
        const a = series[i].points[idx], b = series[j].points[idx], d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        mn = Math.min(mn, d); sum += d; c++;
      }
      lvMin.textContent = mn.toFixed(1) + ' m'; lvAvg.textContent = (sum / c).toFixed(1) + ' m';
    }
    clock.textContent = (progress * tMax).toFixed(1) + ' s / ' + tMax.toFixed(0) + ' s';
    scrub.value = String(Math.round(progress * 1000));
  }
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (visible && !document.hidden) {
      if (playing) { progress += dt / 14; if (progress >= 1) { progress = 1; setPlaying(false); } }
      if (!drag && !reduce) yaw += dt * 0.08;
      draw();
    }
    requestAnimationFrame(frame);
  }
  function setPlaying(v) {
    playing = v; playBtn.innerHTML = v ? '&#10074;&#10074;' : '&#9654;'; playBtn.setAttribute('aria-label', v ? 'Pause' : 'Play');
    if (v && progress >= 1) progress = 0;
  }
  playBtn.addEventListener('click', () => setPlaying(!playing));
  scrub.addEventListener('input', () => { progress = Number(scrub.value) / 1000; setPlaying(false); draw(); });
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; yaw += (e.clientX - drag.x) * 0.008; pitch = Math.max(0.25, Math.min(1.4, pitch + (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY }; draw(); });
  cv.addEventListener('pointerup', () => { drag = null; });
  addEventListener('resize', resize);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);

  (async () => {
    try {
      const res = await Promise.all([0, 1, 2, 3, 4].map(d => fetch('/api/positions?drone=' + d + '&limit=700').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })));
      series = res.map(r => ({ drone: r.drone, points: r.points }));
      n = Math.min(...series.map(s => s.points.length)); series.forEach(s => s.points = s.points.slice(0, n));
      tMax = series[0].points[n - 1].t;
      resize(); bounds(); msg.remove(); progress = 0.0; setPlaying(!reduce);
      if (reduce) { progress = 1; }
      requestAnimationFrame(frame);
    } catch (e) {
      msg.textContent = 'Flight data is not available. Start the server from web/backend and reload.';
    }
  })();
})();
