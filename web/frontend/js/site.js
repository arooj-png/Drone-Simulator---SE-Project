'use strict';
const $ = s => document.querySelector(s);
async function getJson(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }

function countUp(el, to, fmt, ms = 1100) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || to === 0) { el.firstChild.textContent = fmt(to); return; }
  const t0 = performance.now();
  (function tick(t) { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.firstChild.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(tick); })(t0);
}
function stat(v, unit, label, note) {
  const d = document.createElement('div'); d.className = 'stat';
  d.innerHTML = '<div class="v"><span></span><small></small></div><div class="l"></div><div class="n"></div>';
  d.querySelector('small').textContent = unit; d.querySelector('.l').textContent = label; d.querySelector('.n').textContent = note;
  const v_ = d.querySelector('.v'); v_.insertBefore(document.createTextNode('0'), v_.firstChild);
  return [d, v_, v];
}

(async () => {
  try {
    const m = await getJson('/api/metrics');
    const built = [
      stat(m.averageSpacing, 'm', 'Average spacing', 'Mean distance between drone pairs'),
      stat(m.collisionCount, '', 'Collisions', 'Pairs closer than 0.5 m at the end'),
      stat(m.communicationSuccessRate * 100, '%', 'Messages delivered', 'Delivered out of attempted')
    ];
    const fmts = [x => x.toFixed(1), x => String(Math.round(x)), x => x.toFixed(1)];
    $('#stats').replaceChildren(...built.map(b => b[0]));
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); built.forEach((b, i) => countUp(b[1], b[2], fmts[i])); } }, { threshold: 0.4 });
    io.observe($('#stats'));
  } catch { $('#stats').textContent = 'Run data is not available. Start the server from web/backend.'; }

  try {
    const t = await getJson('/api/team');
    $('#people').replaceChildren(...t.members.map(p => {
      const li = document.createElement('li'); const a = document.createElement('strong'), b = document.createElement('span');
      a.textContent = p.name + ', ' + p.role; b.textContent = p.focus; li.append(a, b); return li;
    }));
    const h = document.createElement('h3'); h.textContent = 'How we work';
    const ul = document.createElement('ul'); t.process.forEach(x => { const li = document.createElement('li'); li.textContent = x; ul.append(li); });
    $('#how').replaceChildren(h, ul);
  } catch { /* team list is optional */ }
})();

const form = $('#form');
form.addEventListener('submit', async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  document.querySelectorAll('.err').forEach(x => x.textContent = '');
  const st = $('#status'); st.className = 'status'; st.textContent = 'Sending...';
  try {
    const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (r.status === 201) { st.className = 'status ok'; st.textContent = 'Message sent. We will reply by email.'; form.reset(); return; }
    if (r.status === 422) { for (const [k, v] of Object.entries(j.fields)) { const s = document.querySelector(`.err[data-for="${k}"]`); if (s) s.textContent = v; } st.className = 'status bad'; st.textContent = 'Fix the fields marked above.'; return; }
    st.className = 'status bad'; st.textContent = r.status === 429 ? 'Too many messages. Wait a minute and try again.' : (j.error || 'Could not send. Try again.');
  } catch { st.className = 'status bad'; st.textContent = 'Could not reach the server. Check your connection.'; }
});
