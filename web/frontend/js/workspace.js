'use strict';
const STATUSES = ['BACKLOG', 'READY (DOR)', 'IN PROGRESS', 'PR REVIEW', 'DONE'];
const $ = s => document.querySelector(s);
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v === null || v === undefined || v === false) continue; if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const getJson = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const ago = iso => { if (!iso) return ''; const m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 60000)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
const state = { gh: null, cu: null, integ: null, docs: null, sample: false, sprint: 'all', burn: null, tab: 'overview' };
const SPRINT_DATES = { 1: ['2026-11-22', '2026-11-28'], 2: ['2026-11-29', '2026-12-05'], 3: ['2026-12-06', '2026-12-12'], 4: ['2026-12-19', '2026-12-20'] };
const NS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs, text) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; }

async function load() {
  $('#view-overview').replaceChildren(h('div', { class: 'skel' }), h('div', { class: 'skel' }), h('div', { class: 'skel' }));
  const [integ, gh, cu, docs, team] = await Promise.all([
    getJson('/api/integrations').catch(() => null),
    getJson('/api/github').catch(e => ({ connected: false, reason: 'Workspace server not reachable. Start it from web/backend.' })),
    getJson('/api/clickup').catch(e => ({ connected: false, reason: 'Workspace server not reachable. Start it from web/backend.' }))
    ,getJson('/data/docs.json').catch(() => null),
    getJson('/api/team').catch(() => null)
  ]);
  state.integ = integ; state.gh = gh; state.cu = cu; state.docs = docs; state.team = team;
  $('#upd').textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.sample = !cu.connected;
  if (state.sample) state.cu = { connected: false, reason: cu.reason, tasks: window.SAMPLE_TASKS };
  render();
}

function chips() {
  const g = $('#chip-gh'), c = $('#chip-cu');
  g.className = 'chip ' + (state.gh.connected ? 'on' : 'off'); g.lastChild.textContent = state.gh.connected ? 'GitHub connected' : 'GitHub not connected';
  c.className = 'chip ' + (state.sample ? 'off' : 'on'); c.lastChild.textContent = state.sample ? 'ClickUp: sample data' : 'ClickUp connected';
  const n = $('#notice'), msgs = [];
  if (!state.gh.connected) msgs.push('GitHub: ' + state.gh.reason + '.');
  if (state.sample) msgs.push('ClickUp is not connected, so the board shows the Sprint 4 import file. ' + state.cu.reason + '.');
  n.hidden = !msgs.length;
  n.replaceChildren(msgs.join(' '), ' ', h('a', { href: '#connect', 'data-go': 'connect' }, 'How to connect'));
}

const tasks = () => state.cu.tasks || [];
function overview() {
  const t = tasks(), done = t.filter(x => x.status === 'DONE'), pts = a => a.reduce((s, x) => s + (x.points || 0), 0);
  const gh = state.gh, prs = gh.connected ? gh.pulls : [], open = prs.filter(p => p.state === 'open').length;
  const lists = [...new Set(t.map(x => x.list || 'Backlog'))];
  const feed = gh.connected ? [...gh.commits.map(c => ({ k: 'Commit', c: 'cm', text: c.message, who: c.author, at: c.date, url: c.url })), ...gh.pulls.map(p => ({ k: 'PR #' + p.number, c: 'pr', text: p.title + ' (' + p.state + ')', who: p.author, at: p.updatedAt, url: p.url }))].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 10) : [];
  return [
    h('div', { class: 'facts' },
      fact(t.length ? `${done.length}/${t.length}` : '-', 'Tasks done'),
      fact(pts(t) ? `${pts(done)}/${pts(t)}` : '-', 'Story points done'),
      fact(gh.connected ? String(open) : '-', 'Open pull requests'),
      fact(gh.connected ? String(gh.commits.length) : '-', 'Recent commits')),
    h('div', { class: 'cols' },
      h('div', null, burnPanel(), h('h2', { class: 's' }, 'Progress by sprint'),
        h('div', { class: 'sprints' }, lists.map(l => {
          const a = t.filter(x => (x.list || 'Backlog') === l), p = pts(a), d = pts(a.filter(x => x.status === 'DONE'));
          return h('label', null, h('span', null, l, h('small', null, `${d} of ${p} points done`)), h('progress', { max: p || 1, value: d }));
        }))),
      h('div', null, h('h2', { class: 's' }, 'Latest activity'),
        feed.length ? h('ul', { class: 'feed' }, feed.map(f => h('li', null, h('span', { class: 'k ' + f.c }, f.k), h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.text, h('span', { class: 'when' }, ' by ' + (f.who || 'unknown'))), h('span', { class: 'when' }, ago(f.at)))))
          : h('p', { class: 'empty' }, 'No GitHub activity to show yet. Connect GitHub to see commits and pull requests here.')))
  ];
}

function sprintNo(name) { const m = String(name || '').match(/sprint\s*(\d)/i); return m ? Number(m[1]) : null; }
function dayList(a, b) { const out = []; for (let d = new Date(a + 'T00:00:00Z'); d <= new Date(b + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10)); return out; }
function burndown(list) {
  const t = tasks().filter(x => (x.list || 'Backlog') === list), n = sprintNo(list), dates = SPRINT_DATES[n];
  const total = t.reduce((a, x) => a + (x.points || 0), 0);
  if (!dates || !total) return h('p', { class: 'empty' }, 'Burndown needs a list named like "Sprint 1" with story points on its tasks.');
  const days = dayList(dates[0], dates[1]), W = 560, H = 230, L = 36, B = 28, T = 12, R = 12, N = days.length;
  const x = i => L + (i / N) * (W - L - R), y = v => T + (1 - v / total) * (H - T - B);
  const today = new Date().toISOString().slice(0, 10);
  const svg = sv('svg', { class: 'burn', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Burndown chart for ' + list });
  [0, 0.5, 1].forEach(f => { const v = total * f; svg.append(sv('line', { class: 'axis', x1: L, x2: W - R, y1: y(v), y2: y(v) }), sv('text', { x: 4, y: y(v) + 4 }, Math.round(v))); });
  days.forEach((d, i) => { if (N <= 8 || i % 2 === 0) svg.append(sv('text', { x: x(i) - 8, y: H - 8 }, d.slice(5))); });
  svg.append(sv('line', { class: 'ideal', x1: x(0), y1: y(total), x2: x(N), y2: y(0) }));
  const done = t.filter(q => q.status === 'DONE' && q.closed);
  if (!state.sample) {
    const pts = []; days.forEach((d, i) => { if (d > today) return; const rem = total - done.filter(q => q.closed <= d).reduce((a, q) => a + (q.points || 0), 0); pts.push([x(i + 1), y(rem)]); });
    pts.unshift([x(0), y(total)]);
    if (pts.length > 1) { svg.append(sv('polyline', { class: 'actual', points: pts.map(p => p.join(',')).join(' ') })); const e = pts[pts.length - 1]; svg.append(sv('circle', { class: 'dot', cx: e[0], cy: e[1], r: 4.5 })); }
  }
  const remaining = total - t.filter(q => q.status === 'DONE').reduce((a, q) => a + (q.points || 0), 0);
  return h('div', null, svg, h('p', { class: 'cap' }, state.sample ? `Ideal line for ${total} points. The actual line appears once ClickUp is connected and tasks are moved to DONE.` : `${remaining} of ${total} points remaining. Dashed line is the ideal pace; the orange line is read from the dates tasks were closed in ClickUp.`));
}
function burnPanel() {
  const lists = [...new Set(tasks().map(x => x.list || 'Backlog'))].filter(l => sprintNo(l));
  if (!lists.length) return h('div', { class: 'panel' }, h('h2', { class: 's' }, 'Burndown'), h('p', { class: 'empty' }, 'No sprint lists found.'));
  if (!state.burn || !lists.includes(state.burn)) state.burn = lists[lists.length - 1];
  const sel = h('select', { 'aria-label': 'Burndown sprint' }, lists.map(l => h('option', { value: l, selected: l === state.burn }, l)));
  const box = h('div', null, burndown(state.burn));
  sel.addEventListener('change', () => { state.burn = sel.value; box.replaceChildren(burndown(state.burn)); });
  return h('div', { class: 'panel' }, h('div', { class: 'sel' }, h('h2', { class: 's' }, 'Burndown'), sel), box);
}
const fact = (v, l) => h('div', { class: 'fact' }, h('div', { class: 'v' }, v), h('div', { class: 'l' }, l));

function board() {
  const t = tasks(), lists = [...new Set(t.map(x => x.list || 'Backlog'))];
  const sel = h('select', { id: 'sprint', 'aria-label': 'Sprint' }, h('option', { value: 'all' }, 'All sprints'), lists.map(l => h('option', { value: l, selected: l === state.sprint }, l)));
  sel.addEventListener('change', () => { state.sprint = sel.value; render(); });
  const shown = t.filter(x => state.sprint === 'all' || (x.list || 'Backlog') === state.sprint);
  const known = new Set(STATUSES);
  return [
    h('div', { class: 'filters' }, sel, h('span', { class: 'empty' }, shown.length + ' tasks, ' + shown.reduce((s, x) => s + (x.points || 0), 0) + ' points')),
    h('div', { class: 'board' }, STATUSES.map(s => {
      const col = shown.filter(x => (known.has(x.status) ? x.status : 'BACKLOG') === s);
      return h('div', { class: 'col', 'data-s': s }, h('h3', null, s, h('span', null, col.length)),
        col.map(x => h('div', { class: 'card' },
          x.url ? h('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.name) : h('a', { href: '#board', 'data-go': 'board' }, x.name),
          h('div', { class: 'meta' }, x.points ? h('span', { class: 'tag pt' }, x.points + ' pts') : null, x.priority ? h('span', { class: 'tag ' + (/high|urgent/i.test(x.priority) ? 'hi' : '') }, x.priority) : null, x.assignee ? h('span', null, x.assignee) : null, x.due ? h('span', null, 'due ' + x.due) : null),
          x.branch ? h('div', { class: 'br' }, x.branch) : null)));
    }))
  ];
}

function code() {
  const g = state.gh;
  if (!g.connected) return [h('p', { class: 'empty' }, 'GitHub is not connected, so there is nothing to show here yet.')];
  return [
    h('div', { class: 'two' },
      h('div', null, h('h2', { class: 's' }, 'Pull requests'),
        g.pulls.length ? h('table', null, h('thead', null, h('tr', null, ['#', 'Title', 'Branch', 'State'].map(x => h('th', null, x)))), h('tbody', null, g.pulls.map(p => h('tr', null, h('td', null, p.number), h('td', null, h('a', { href: p.url, target: '_blank', rel: 'noopener' }, p.title), h('div', { class: 'when' }, p.author + ', ' + ago(p.updatedAt))), h('td', null, p.branch), h('td', null, h('span', { class: 'st ' + p.state }, p.state))))))
          : h('p', { class: 'empty' }, 'No pull requests yet. Open one from a branch named after its ClickUp task, for example feat/PB009-web-portal.')),
      h('div', null, h('h2', { class: 's' }, 'Branches'),
        h('table', null, h('thead', null, h('tr', null, ['Name', 'Protected'].map(x => h('th', null, x)))), h('tbody', null, g.branches.map(b => h('tr', null, h('td', null, b.name), h('td', null, b.protected ? 'Yes' : 'No'))))),
        h('h2', { class: 's' }, 'CI runs'),
        g.runs.length ? h('table', null, h('tbody', null, g.runs.map(r => h('tr', null, h('td', null, h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.name), h('div', { class: 'when' }, r.branch + ', ' + ago(r.createdAt))), h('td', null, h('span', { class: 'st ' + r.conclusion }, r.conclusion))))))
          : h('p', { class: 'empty' }, 'No CI runs yet. Push .github/workflows/ci.yml and open a pull request.'))),
    h('h2', { class: 's' }, 'Recent commits'),
    h('ul', { class: 'feed' }, g.commits.map(c => h('li', null, h('span', { class: 'k cm' }, c.sha), h('a', { href: c.url, target: '_blank', rel: 'noopener' }, c.message), h('span', { class: 'when' }, c.author + ', ' + ago(c.date)))))
  ];
}


const CONV = /^(feat|fix|docs|test|refactor|chore|ci|style|perf)(\(.+\))?!?:\s/;
const BRANCH = /^(feat|feature|fix|docs|test|refactor|chore)\/PB\d{3}-/;
function check(status, title, detail) { return h('li', { class: status }, h('i', { class: 'dot' }), h('div', null, h('b', null, title), h('span', null, detail))); }
function checks() {
  const g = state.gh, out = [];
  if (g.connected) {
    const main = g.branches.find(b => b.name === g.repo.defaultBranch);
    out.push(main ? check(main.protected ? 'pass' : 'fail', 'Main branch is protected', main.protected ? 'Direct pushes to ' + main.name + ' are blocked.' : 'Turn on branch protection: require a pull request, one approval and passing checks.') : check('warn', 'Main branch is protected', 'Could not read the default branch.'));
    const cm = g.commits.filter(c => !/^(Merge|Revert|Reapply) /.test(c.message)), ok = cm.filter(c => CONV.test(c.message)).length;
    out.push(!cm.length ? check('warn', 'Commit messages use feat:, fix:, docs:...', 'No commits yet.') : check(ok === cm.length ? 'pass' : 'warn', 'Commit messages use feat:, fix:, docs:...', `${ok} of ${cm.length} recent commits follow the convention.`));
    const fb = g.branches.filter(b => b.name !== g.repo.defaultBranch), okb = fb.filter(b => BRANCH.test(b.name)).length;
    out.push(!fb.length ? check('warn', 'Branches carry the ClickUp task ID', 'No feature branches yet. Name them like feat/PB009-web-portal.') : check(okb === fb.length ? 'pass' : 'warn', 'Branches carry the ClickUp task ID', `${okb} of ${fb.length} branches match type/PBnnn-name.`));
    const okp = g.pulls.filter(p => /PB\d{3}/.test(p.title + ' ' + (p.branch || ''))).length;
    out.push(!g.pulls.length ? check('warn', 'Pull requests reference a story', 'No pull requests yet. Every change goes through one.') : check(okp === g.pulls.length ? 'pass' : 'warn', 'Pull requests reference a story', `${okp} of ${g.pulls.length} pull requests mention a PB story ID.`));
    const need = ['v0.1.0', 'v1.0.0'], have = need.filter(t => (g.tags || []).includes(t));
    out.push(check(have.length === 2 ? 'pass' : 'warn', 'Baselines are tagged', have.length === 2 ? 'v0.1.0 and v1.0.0 exist.' : 'Missing tag(s): ' + need.filter(t => !have.includes(t)).join(', ') + '. Tag a baseline when a version is accepted.'));
    const run = g.runs.find(r => r.branch === g.repo.defaultBranch) || g.runs[0];
    out.push(!run ? check('warn', 'CI is green on main', 'No CI runs yet. Push .github/workflows/ci.yml.') : check(run.conclusion === 'success' ? 'pass' : run.conclusion === 'failure' ? 'fail' : 'warn', 'CI is green on main', 'Latest run: ' + run.name + ', ' + run.conclusion + '.'));
  } else out.push(check('warn', 'GitHub checks', 'Connect GitHub to check branch protection, commit style, branch names, tags and CI.'));
  if (!state.sample) {
    const t = tasks(), act = t.filter(x => ['IN PROGRESS', 'PR REVIEW', 'DONE'].includes(x.status));
    const st = t.filter(x => x.key), sact = act.filter(x => x.key);
    out.push(check(st.every(x => x.points) ? 'pass' : 'warn', 'Every story has story points', `${st.filter(x => x.points).length} of ${st.length} stories (PB tasks) estimated.`));
    out.push(check(sact.every(x => x.branch) ? 'pass' : 'warn', 'Stories link a branch or PR', `${sact.filter(x => x.branch).length} of ${sact.length} started stories have the Git Branch / PR field filled.`));
    out.push(check(act.every(x => x.assignee) ? 'pass' : 'warn', 'Active tasks have an owner', `${act.filter(x => x.assignee).length} of ${act.length} active tasks are assigned.`));
  } else out.push(check('warn', 'ClickUp checks', 'Connect ClickUp to check estimates, owners and branch links on every task.'));
  return out;
}
function agree() {
  const team = state.team;
  return [h('div', { class: 'two' },
    h('div', { class: 'agree' },
      h('h2', { class: 's' }, 'How the team works'),
      h('h3', null, 'Definition of Ready (before a sprint)'),
      h('ul', null, ['Story is written as "As a..., I want..., so that..."', 'Acceptance Criteria are written and understood', 'Estimated by Planning Poker (1, 2, 3, 5, 8, 13)', 'Prioritised by the Product Owner', 'Small enough for one sprint, no open blockers'].map(x => h('li', null, x))),
      h('h3', null, 'Definition of Done (before closing)'),
      h('ul', null, ['Acceptance Criteria met and shown in the sprint review', 'Tests added or updated and passing', 'CI is green', 'No secrets or large generated files committed', 'Docs or diagrams updated, and a teammate has reviewed the pull request'].map(x => h('li', null, x))),
      h('h3', null, 'Git and ClickUp rules'),
      h('ul', null, [h('span', null, 'Branches: ', h('code', null, 'feat/PB009-web-portal')), h('span', null, 'Commits: ', h('code', null, 'feat: add contact form validation')), 'One pull request per story, one approval, three green checks before merge', 'Board columns: BACKLOG, READY (DoR), IN PROGRESS, PR REVIEW, DONE', 'Baselines are tagged: v0.1.0 (inherited simulator) and v1.0.0 (final)'].map(x => h('li', null, x))),
      h('h3', null, 'Roles'),
      h('div', { class: 'roles' }, (team ? team.members : []).map(m => h('div', null, h('strong', null, m.name + ', ' + m.role), h('span', null, m.focus))))),
    h('div', null, h('h2', { class: 's' }, 'Are we following it?'), h('ul', { class: 'checks' }, checks()), h('p', { class: 'cap' }, 'Checked live from GitHub and ClickUp each time you refresh.')))];
}

const VIEWS = [
  ['Use case view (the +1)', 'Scenarios that tie the views together', ['01-use-case', '07-activity', '10-sequence-start']],
  ['Logical view', 'Structure and key abstractions', ['02-package', '03a-class-core', '03b-class-behaviour', '04-object']],
  ['Process view', 'Behaviour at run time', ['07-activity', '10-sequence-start', '11-sequence-tick', '12-communication', '13-interaction-overview', '08-state-simulation', '09-state-drone-boundary']],
  ['Implementation view', 'Modules and how they fit together', ['05-component']],
  ['Deployment view', 'Nodes and where software runs', ['06-deployment', '14-git-branching']]
];
const NAMES = { '01-use-case': 'Use case', '02-package': 'Packages', '03a-class-core': 'Classes: core', '03b-class-behaviour': 'Classes: behaviour', '04-object': 'Objects', '05-component': 'Components', '06-deployment': 'Deployment', '07-activity': 'Activity', '08-state-simulation': 'State: simulation', '09-state-drone-boundary': 'State: boundary', '10-sequence-start': 'Sequence: start', '11-sequence-tick': 'Sequence: one tick', '12-communication': 'Communication', '13-interaction-overview': 'Interaction overview', '14-git-branching': 'Git branching' };
function thumb(id) {
  const b = h('button', { class: 'thumb', type: 'button' }, h('img', { src: 'img/diagrams/' + id + '.png', alt: NAMES[id] + ' diagram', loading: 'lazy' }), h('span', null, NAMES[id]));
  b.addEventListener('click', () => { $('#lbimg').src = 'img/diagrams/' + id + '.png'; $('#lbimg').alt = NAMES[id] + ' diagram'; $('#lbcap').textContent = NAMES[id]; $('#lightbox').showModal(); });
  return b;
}
function arch() {
  const adrs = state.docs ? state.docs.adrs : [];
  return [
    h('h2', { class: 's' }, 'Architecture views (4+1)'),
    h('p', { class: 'cap' }, 'Select a diagram to enlarge it. Sources are Mermaid text files in docs/diagrams/src, reviewed in pull requests like code.'),
    ...VIEWS.map(([t, d, ids]) => h('div', null, h('h3', { class: 's' }, t, h('span', { class: 'when' }, '  ' + d)), h('div', { class: 'thumbs' }, ids.map(thumb)))),
    h('h2', { class: 's' }, 'Architecture decisions'),
    adrs.length ? h('div', null, adrs.map(a => h('details', { class: 'adr' }, h('summary', null, a.id + ': ' + a.title, h('span', null, a.status)), h('dl', null, h('dt', null, 'Context'), h('dd', null, a.context), h('dt', null, 'Decision'), h('dd', null, a.decision), h('dt', null, 'Consequences'), h('dd', null, a.consequences)))))
      : h('p', { class: 'empty' }, 'Run npm run sync-docs in web/backend to load the decision records.')
  ];
}

function connect() {
  const i = state.integ || {};
  return [h('div', { class: 'steps' },
    h('div', { class: 'conn' },
      h('div', null, h('strong', null, 'GitHub'), h('span', null, state.gh.connected ? `Connected to ${state.gh.repo.name}. ${i.github && i.github.authenticated ? 'Using a token.' : 'No token set: public data only, 60 requests per hour.'}` : 'Not connected. ' + state.gh.reason + '.')),
      h('div', null, h('strong', null, 'ClickUp'), h('span', null, state.sample ? 'Not connected. Showing the Sprint 4 import file.' : 'Connected.'))),
    h('h2', { class: 's' }, 'Connect GitHub'),
    h('ol', null, h('li', null, 'Public repository: nothing to do. The workspace reads ', h('code', null, 'GITHUB_REPO'), ' from the server settings.'), h('li', null, 'Private repository or higher limits: create a fine-grained token with read access to contents, pull requests and actions, and put it in ', h('code', null, 'GITHUB_TOKEN'), '.')),
    h('h2', { class: 's' }, 'Connect ClickUp'),
    h('ol', null,
      h('li', null, 'In ClickUp open your avatar, Settings, Apps, and generate a personal API token.'),
      h('li', null, 'Copy the Space ID: the last number in your Space URL (.../v/o/s/<SPACE_ID>). The workspace then reads every list in that Space.'),
      h('li', null, 'Put both in ', h('code', null, 'web/backend/.env'), ' and restart the server. To read only some lists, set CLICKUP_LIST_IDS instead.')),
    h('pre', null, 'GITHUB_REPO=arooj-png/Drone-Simulator---SE-Project\nGITHUB_TOKEN=\nCLICKUP_TOKEN=pk_your_token\nCLICKUP_SPACE_ID=1100310000175047'),
    h('p', { class: 'empty' }, 'Tokens stay on the server. The browser never receives them, and this page cannot change anything in GitHub or ClickUp.'))];
}

const TITLES = { agree: ['Working agreements', 'Definition of Ready and Done, Git rules, and live checks'], arch: ['Architecture', 'UML views and decision records'], overview: ['Overview', 'Fleet Simulator project'], board: ['Sprint board', 'Tasks by status, from ClickUp'], code: ['Code and CI', 'Pull requests, branches and checks, from GitHub'], connect: ['Connections', 'Link the workspace to GitHub and ClickUp'] };
function render() {
  chips();
  const views = { overview, board, code, agree, arch, connect };
  for (const k of Object.keys(views)) { const el = $('#view-' + k); el.hidden = k !== state.tab; if (k === state.tab) el.replaceChildren(...views[k]()); }
  $('#title').textContent = TITLES[state.tab][0]; $('#sub').textContent = TITLES[state.tab][1];
  document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === state.tab));
  document.querySelectorAll('#tabs button').forEach(b => { if (b.dataset.tab === state.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
function go(tab) { state.tab = tab; history.replaceState(null, '', '#' + tab); render(); }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); });
document.addEventListener('click', e => { const a = e.target.closest('a[data-go]'); if (a) { e.preventDefault(); go(a.dataset.go); } });
$('#refresh').addEventListener('click', e => { e.target.disabled = true; load().finally(() => { e.target.disabled = false; }); });
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (TITLES[t] && t !== state.tab) { state.tab = t; render(); } });
if (TITLES[location.hash.slice(1)]) state.tab = location.hash.slice(1);
load();
