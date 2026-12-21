'use strict';
// Read-only connectors for GitHub and ClickUp. The browser never sees a token:
// it calls this server, and this server calls the provider (service layer of the web slice).

const TTL_MS = 60_000;

function createIntegrationsService({ github, clickup, fetchImpl = globalThis.fetch, now = Date.now }) {
  const cache = new Map();
  async function cached(key, loader) {
    const hit = cache.get(key);
    if (hit && now() - hit.at < TTL_MS) return hit.value;
    const value = await loader();
    cache.set(key, { at: now(), value });
    return value;
  }

  async function getJson(url, headers) {
    const r = await fetchImpl(url, { headers });
    if (!r.ok) {
      const err = new Error(`${new URL(url).hostname} answered ${r.status}`);
      err.status = r.status; throw err;
    }
    return r.json();
  }

  function status() {
    return {
      github: { repo: github.repo, authenticated: Boolean(github.token) },
      clickup: { configured: Boolean(clickup.token && (clickup.listIds.length || clickup.spaceId)), lists: clickup.listIds.length, space: Boolean(clickup.spaceId) }
    };
  }

  async function getGithub() {
    return cached('github', async () => {
      const base = `https://api.github.com/repos/${github.repo}`;
      const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'aerolattice-workspace', ...(github.token ? { Authorization: `Bearer ${github.token}` } : {}) };
      try {
        const [repo, commits, pulls, branches, runs, tags] = await Promise.all([
          getJson(base, headers),
          getJson(`${base}/commits?per_page=15`, headers),
          getJson(`${base}/pulls?state=all&per_page=15`, headers),
          getJson(`${base}/branches?per_page=30`, headers),
          getJson(`${base}/actions/runs?per_page=8`, headers).catch(() => ({ workflow_runs: [] })),
          getJson(`${base}/tags?per_page=20`, headers).catch(() => [])
        ]);
        return {
          connected: true, fetchedAt: new Date(now()).toISOString(),
          repo: { name: repo.full_name, url: repo.html_url, description: repo.description, defaultBranch: repo.default_branch, openIssues: repo.open_issues_count, private: repo.private, pushedAt: repo.pushed_at },
          commits: commits.map(c => ({ sha: c.sha.slice(0, 7), message: String(c.commit.message).split('\n')[0], author: c.commit.author?.name || c.author?.login || 'unknown', date: c.commit.author?.date, url: c.html_url })),
          pulls: pulls.map(p => ({ number: p.number, title: p.title, author: p.user?.login, state: p.merged_at ? 'merged' : p.state, branch: p.head?.ref, updatedAt: p.updated_at, url: p.html_url })),
          branches: branches.map(b => ({ name: b.name, protected: Boolean(b.protected) })),
          tags: tags.map(t => t.name),
          runs: (runs.workflow_runs || []).map(r => ({ id: r.id, name: r.name, branch: r.head_branch, conclusion: r.conclusion || r.status, createdAt: r.created_at, url: r.html_url }))
        };
      } catch (e) {
        const reason = e.status === 404 ? 'Repository not found, or it is private and GITHUB_TOKEN is not set' : e.status === 403 ? 'GitHub rate limit reached; set GITHUB_TOKEN in .env' : `Could not reach GitHub (${e.message})`;
        return { connected: false, reason, repo: { name: github.repo } };
      }
    });
  }

  const POINT_FIELD = /story\s*points?/i, BRANCH_FIELD = /git\s*branch|pull\s*request|\bpr\b/i;
  function fieldValue(f) {
    if (f.value === undefined || f.value === null || f.value === '') return null;
    if (f.type === 'drop_down') {
      const o = (f.type_config?.options || []).find(x => x.orderindex === f.value || x.id === f.value);
      return o ? o.name : null;
    }
    return f.value;
  }
  // Story points the team agreed in Planning Poker (backlog table), used only when ClickUp has no points on the task.
  const PLANNED = { PB001: 5, PB002: 5, PB003: 8, PB004: 8, PB005: 8, PB006: 5, PB007: 5, PB008: 3 };
  function normStatus(t) {
    const name = String(t.status?.status || '').trim().toLowerCase(), type = String(t.status?.type || '').toLowerCase();
    if (type === 'done' || type === 'closed' || /^(done|complete|completed|closed|finished|resolved|merged|released)$/.test(name)) return 'DONE';
    if (/review|testing|qa|verify/.test(name)) return 'PR REVIEW';
    if (/progress|doing|develop|working|active|started/.test(name)) return 'IN PROGRESS';
    if (/ready|selected|sprint|planned|dor/.test(name)) return 'READY (DOR)';
    return 'BACKLOG';
  }
  function mapTask(t) {
    const fields = t.custom_fields || [];
    const pts = fields.find(f => POINT_FIELD.test(f.name || ''));
    const br = fields.find(f => BRANCH_FIELD.test(f.name || ''));
    const key = String(t.name || '').match(/^PB\d+/)?.[0] || null;
    const raw = pts ? fieldValue(pts) : null;
    let points = raw === null || raw === '' ? NaN : Number(raw);
    if (!Number.isFinite(points) && t.points != null && t.points !== '') points = Number(t.points);
    if (!Number.isFinite(points) && key && PLANNED[key]) points = PLANNED[key];
    return {
      id: t.id, key: String(t.name || '').match(/^PB\d+/)?.[0] || null, name: t.name,
      status: normStatus(t), rawStatus: t.status?.status || null,
      assignee: t.assignees?.[0]?.username || null, priority: t.priority?.priority || null,
      points: Number.isFinite(points) ? points : null,
      due: t.due_date ? new Date(Number(t.due_date)).toISOString().slice(0, 10) : null,
      branch: br ? fieldValue(br) : null, closed: t.date_closed ? new Date(Number(t.date_closed)).toISOString().slice(0, 10) : null, list: t.list?.name || null, url: t.url
    };
  }

  async function getClickUp() {
    if (!(clickup.token && (clickup.listIds.length || clickup.spaceId))) return { connected: false, reason: 'CLICKUP_TOKEN and CLICKUP_SPACE_ID (or CLICKUP_LIST_IDS) are not set in .env' };
    return cached('clickup', async () => {
      const headers = { Authorization: clickup.token, 'Content-Type': 'application/json' };
      try {
        let ids = clickup.listIds;
        if (!ids.length) {
          // Discover every list in the Space: lists directly in it plus lists inside folders.
          const api = 'https://api.clickup.com/api/v2/space/' + encodeURIComponent(clickup.spaceId);
          const [direct, folders] = await Promise.all([getJson(api + '/list?archived=false', headers), getJson(api + '/folder?archived=false', headers)]);
          ids = [...(direct.lists || []), ...(folders.folders || []).flatMap(f => f.lists || [])].map(l => l.id);
          if (!ids.length) return { connected: false, reason: 'No lists found in the ClickUp Space ' + clickup.spaceId };
        }
        const lists = await Promise.all(ids.map(id => getJson(`https://api.clickup.com/api/v2/list/${encodeURIComponent(id)}/task?include_closed=true&subtasks=true&page=0`, headers)));
        const tasks = lists.flatMap(l => l.tasks || []).map(mapTask);
        return { connected: true, fetchedAt: new Date(now()).toISOString(), tasks };
      } catch (e) {
        const reason = e.status === 401 ? 'ClickUp rejected the token (401): check CLICKUP_TOKEN' : e.status === 403 || e.status === 404 ? 'ClickUp refused access (' + e.status + '): check that CLICKUP_SPACE_ID or CLICKUP_LIST_IDS belong to the account that owns the token' : `Could not reach ClickUp (${e.message})`;
        return { connected: false, reason };
      }
    });
  }
  return { status, getGithub, getClickUp, mapTask };
}
module.exports = { createIntegrationsService };
