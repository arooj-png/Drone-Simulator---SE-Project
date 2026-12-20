'use strict';
// Hero illustration: a swarm that cycles through formations while avoiding the cursor.
// It is a visual demo, not simulator output (the page says so).
(() => {
  const cv = document.getElementById('swarm'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 36, SAFE = 26, PX_PER_M = 14;
  let RANGE = 92, LOSS = 0.05, hold = 0;
  const FORMS = ['V', 'Line', 'Circle', 'Grid'];
  const rDel = document.getElementById('r-del'), rng = document.getElementById('rng'), rngv = document.getElementById('rngv'), loss = document.getElementById('loss'), lossv = document.getElementById('lossv'), seg = document.getElementById('seg');
  const rForm = document.getElementById('r-form'), rMin = document.getElementById('r-min'), rLinks = document.getElementById('r-links');
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, scale = 1;
  const mouse = { x: -999, y: -999 };
  let drones = [];

  function targets(name) {
    const t = [];
    for (let i = 0; i < N; i++) {
      let x = 0, y = 0;
      if (name === 'V') { const k = Math.floor(i / 2) + (i % 2 ? 0 : 0.0); const side = i % 2 ? 1 : -1; x = (k - N / 4) * 1.0 * 22; y = side * k * 15 - (N / 4) * 0; y = (i === 0 ? 0 : side * (Math.floor((i + 1) / 2)) * 15); x = -Math.floor((i + 1) / 2) * 20 + 170; }
      else if (name === 'Line') { x = (i - N / 2) * 21; y = (i - N / 2) * 7 + Math.sin(i * 0.8) * 6; }
      else if (name === 'Circle') { const a = i / N * Math.PI * 2 - Math.PI / 2, r = 132; x = Math.cos(a) * r; y = Math.sin(a) * r; }
      else { const cols = 6, c = i % cols, r = Math.floor(i / cols); x = (c - 2.5) * 40; y = (r - 2.5) * 40; }
      t.push([x * scale, y * scale]);
    }
    return t;
  }
  let form = 0, tg = [];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = W > 880;
    cx = wide ? W * 0.68 : W * 0.5; cy = wide ? H * 0.5 : H * 0.82;
    scale = Math.max(0.55, Math.min(1.15, (wide ? Math.min(W * 0.5, H) : Math.min(W, H * 0.4)) / 460));
    tg = targets(FORMS[form]);
    if (!drones.length) {
      drones = Array.from({ length: N }, (_, i) => ({ x: cx + (Math.random() - .5) * W * .5, y: cy + (Math.random() - .5) * H * .5, vx: 0, vy: 0, trail: [] }));
    }
  }

  let last = 0, clock = 0, visible = true;
  function step(dt) {
    clock += dt;
    if (hold > 0) hold -= dt;
    if (!reduce && hold <= 0 && clock > 6.5) { clock = 0; form = (form + 1) % FORMS.length; tg = targets(FORMS[form]); }
    for (let i = 0; i < N; i++) {
      const d = drones[i];
      let ax = (cx + tg[i][0] - d.x) * 7 - d.vx * 3.6, ay = (cy + tg[i][1] - d.y) * 7 - d.vy * 3.6;
      for (let j = 0; j < N; j++) {
        if (i === j) continue;
        const o = drones[j], dx = d.x - o.x, dy = d.y - o.y, q = Math.hypot(dx, dy);
        if (q < SAFE && q > 0.01) { const f = (SAFE - q) / SAFE * 900; ax += dx / q * f; ay += dy / q * f; }
      }
      const mx = d.x - mouse.x, my = d.y - mouse.y, mq = Math.hypot(mx, my);
      if (mq < 120 && mq > 0.01) { const f = (120 - mq) / 120 * 3200; ax += mx / mq * f; ay += my / mq * f; }
      d.vx += ax * dt; d.vy += ay * dt;
      const sp = Math.hypot(d.vx, d.vy); if (sp > 520) { d.vx *= 520 / sp; d.vy *= 520 / sp; }
      d.x += d.vx * dt; d.y += d.vy * dt;
      d.trail.push(d.x, d.y); if (d.trail.length > 24) d.trail.splice(0, 2);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    let links = 0, inRange = 0, minD = Infinity;
    ctx.lineWidth = 1;
    const slot = Math.floor(performance.now() / 450);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const a = drones[i], b = drones[j], q = Math.hypot(a.x - b.x, a.y - b.y);
      if (q < minD) minD = q;
      if (q < RANGE) { inRange++; const hsh = Math.sin(i * 12.9898 + j * 78.233 + slot * 37.719) * 43758.5453; if ((hsh - Math.floor(hsh)) < LOSS) continue; links++; ctx.strokeStyle = `rgba(23,112,127,${0.55 * (1 - q / RANGE)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (const d of drones) {
      if (d.trail.length > 4) {
        ctx.beginPath(); ctx.moveTo(d.trail[0], d.trail[1]);
        for (let k = 2; k < d.trail.length; k += 2) ctx.lineTo(d.trail[k], d.trail[k + 1]);
        ctx.strokeStyle = 'rgba(242,86,29,.28)'; ctx.lineWidth = 2; ctx.stroke();
      }
      const ang = Math.atan2(d.vy, d.vx), sp = Math.hypot(d.vx, d.vy);
      ctx.fillStyle = '#0f1e33'; ctx.beginPath(); ctx.arc(d.x, d.y, 4.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2561d'; ctx.beginPath(); ctx.arc(d.x, d.y, 2.4, 0, 7); ctx.fill();
      if (sp > 14) { ctx.strokeStyle = '#0f1e33'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(d.x + Math.cos(ang) * 6, d.y + Math.sin(ang) * 6); ctx.lineTo(d.x + Math.cos(ang) * 11, d.y + Math.sin(ang) * 11); ctx.stroke(); }
    }
    rForm.textContent = FORMS[form];
    rMin.textContent = (minD / PX_PER_M).toFixed(1) + ' m';
    rLinks.textContent = String(links);
    rDel.textContent = inRange ? Math.round(links / inRange * 100) + '%' : '-';
  }

  function frame(ts) {
    const dt = Math.min(0.033, (ts - last) / 1000 || 0.016); last = ts;
    if (visible && !document.hidden) { step(dt); draw(); }
    requestAnimationFrame(frame);
  }
  function setForm(i) { form = i; tg = targets(FORMS[form]); clock = 0; hold = 12; [...seg.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); }
  seg.addEventListener('click', e => { const k = [...seg.children].indexOf(e.target.closest('button')); if (k >= 0) { setForm(k); if (reduce) { for (let n = 0; n < 120; n++) step(0.016); draw(); } } });
  rng.addEventListener('input', () => { RANGE = Number(rng.value); rngv.textContent = (RANGE / PX_PER_M).toFixed(1) + ' m'; if (reduce) draw(); });
  loss.addEventListener('input', () => { LOSS = Number(loss.value) / 100; lossv.textContent = loss.value + '%'; if (reduce) draw(); });
  resize(); addEventListener('resize', resize);
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  cv.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);
  if (reduce) { for (let k = 0; k < 120; k++) step(0.016); draw(); }
  else requestAnimationFrame(frame);
})();
