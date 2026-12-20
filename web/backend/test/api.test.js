'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { createApp } = require('../src/app');
const { parseMetrics } = require('../src/services/metricsService');
const { validateContact } = require('../src/services/contactService');
const { parseRow } = require('../src/services/positionsService');

let server, base, logFile;
before(async () => {
  logFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'portal-')), 'contacts.jsonl');
  server = createApp({ contactLog: logFile, rateLimit: { windowMs: 60000, max: 100 } });
  await new Promise(r => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (body, raw) => fetch(base + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw ?? JSON.stringify(body) });
const good = { name: 'Ayesha Khan', email: 'ayesha@example.com', message: 'We would like a demo of the simulator.' };

test('GET /api/health returns ok', async () => {
  const r = await fetch(base + '/api/health');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, 'ok');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
});

test('GET /api/metrics parses the real metrics.txt', async () => {
  const j = await (await fetch(base + '/api/metrics')).json();
  assert.equal(j.collisionCount, 0);
  assert.ok(Math.abs(j.averageSpacing - 18.8081) < 1e-9);
  assert.ok(Math.abs(j.communicationSuccessRate - 0.9495) < 1e-9);
});

test('GET /api/positions downsamples one drone to the limit', async () => {
  const j = await (await fetch(base + '/api/positions?drone=1&limit=200')).json();
  assert.equal(j.drone, 1);
  assert.equal(j.count, 200);
  assert.equal(j.points.length, 200);
  assert.ok(j.points.every(p => p.drone === 1));
  assert.equal(j.points[0].t, 0);
});

test('GET /api/positions rejects bad parameters', async () => {
  assert.equal((await fetch(base + '/api/positions?drone=abc')).status, 400);
  assert.equal((await fetch(base + '/api/positions?limit=1')).status, 400);
  assert.equal((await fetch(base + '/api/positions?limit=99999')).status, 400);
});

test('GET /api/team lists four roles', async () => {
  const j = await (await fetch(base + '/api/team')).json();
  assert.equal(j.members.length, 4);
  assert.ok(j.members.some(m => m.role === 'Product Owner'));
});

test('POST /api/contact accepts valid input and stores it', async () => {
  const r = await post(good);
  assert.equal(r.status, 201);
  assert.match(fs.readFileSync(logFile, 'utf8'), /ayesha@example.com/);
});

test('POST /api/contact rejects invalid fields with 422', async () => {
  const r = await post({ name: 'A', email: 'not-an-email', message: 'short' });
  assert.equal(r.status, 422);
  const j = await r.json();
  assert.ok(j.fields.name && j.fields.email && j.fields.message);
});

test('POST /api/contact rejects malformed JSON and oversized bodies', async () => {
  assert.equal((await post(null, '{bad json')).status, 400);
  const big = await post({ ...good, message: 'x'.repeat(20000) });
  assert.equal(big.status, 413);
});

test('POST /api/contact is rate limited', async () => {
  const limited = createApp({ contactLog: logFile, rateLimit: { windowMs: 60000, max: 3 } });
  await new Promise(r => limited.listen(0, r));
  const url = `http://127.0.0.1:${limited.address().port}/api/contact`;
  const send = () => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(good) });
  let last;
  for (let i = 0; i < 4; i++) last = await send();
  limited.close();
  assert.equal(last.status, 429);
});

test('unknown API route is 404 and path traversal is blocked', async () => {
  assert.equal((await fetch(base + '/api/nope')).status, 404);
  const r = await fetch(base + '/..%2f..%2fbackend%2fpackage.json');
  assert.equal(r.status, 404);
});

test('unit: parseMetrics, validateContact, parseRow', () => {
  assert.deepEqual(parseMetrics('Collision Count: 2\nJunk\n'), { collisionCount: 2 });
  assert.equal(validateContact(good).valid, true);
  assert.equal(parseRow('0.000,0,5.0003,5.0003,4.9999,0.05,0.05,-0.0289,4.035').x, 5.0003);
  assert.equal(parseRow('bad,row'), null);
});

// ---- Workspace integrations (GitHub / ClickUp), with a fake fetch so no network is needed ----
const { createIntegrationsService } = require('../src/services/integrationsService');
const fakeFetch = (routes) => async (url) => {
  const key = Object.keys(routes).find(k => url.includes(k));
  if (!key) return { ok: false, status: 404, json: async () => ({}) };
  const v = routes[key];
  return v.status ? { ok: false, status: v.status, json: async () => ({}) } : { ok: true, status: 200, json: async () => v };
};

test('GitHub connector maps repo, commits, PRs, branches and CI runs', async () => {
  const svc = createIntegrationsService({
    github: { repo: 'o/r', token: '' }, clickup: { token: '', listIds: [] },
    fetchImpl: fakeFetch({
      '/commits': [{ sha: 'abcdef1234567', html_url: 'u', commit: { message: 'feat: x\n\nbody', author: { name: 'A', date: '2026-12-19T10:00:00Z' } } }],
      '/pulls': [{ number: 3, title: 'PB001', user: { login: 'a' }, merged_at: '2026-12-19T11:00:00Z', state: 'closed', head: { ref: 'feat/PB001' }, updated_at: 'x', html_url: 'u' }],
      '/branches': [{ name: 'main', protected: true }],
      '/tags': [{ name: 'v0.1.0' }],
      '/actions/runs': { workflow_runs: [{ id: 1, name: 'CI', head_branch: 'main', conclusion: 'success', created_at: 'x', html_url: 'u' }] },
      'repos/o/r': { full_name: 'o/r', html_url: 'u', default_branch: 'main', open_issues_count: 1, private: false, pushed_at: 'x' }
    })
  });
  const g = await svc.getGithub();
  assert.equal(g.connected, true);
  assert.equal(g.commits[0].sha, 'abcdef1'); assert.equal(g.commits[0].message, 'feat: x');
  assert.equal(g.pulls[0].state, 'merged'); assert.equal(g.branches[0].protected, true);
  assert.equal(g.runs[0].conclusion, 'success'); assert.deepEqual(g.tags, ['v0.1.0']);
});

test('GitHub connector reports a readable reason instead of throwing', async () => {
  const svc = createIntegrationsService({ github: { repo: 'o/r', token: '' }, clickup: { token: '', listIds: [] }, fetchImpl: fakeFetch({ 'repos/o/r': { status: 404 } }) });
  const g = await svc.getGithub();
  assert.equal(g.connected, false);
  assert.match(g.reason, /not found|private/i);
});

test('ClickUp connector maps tasks, story points dropdown and branch field', async () => {
  const svc = createIntegrationsService({
    github: { repo: 'o/r', token: '' }, clickup: { token: 't', listIds: ['1'] },
    fetchImpl: fakeFetch({ 'list/1/task': { tasks: [{ id: 'x1', name: 'PB001 - Input File Validation', status: { status: 'pr review' }, assignees: [{ username: 'Sana' }], priority: { priority: 'high' }, due_date: '1795000000000', url: 'u', list: { name: 'Sprint 1' },
      custom_fields: [{ name: 'Story Points', type: 'drop_down', value: 1, type_config: { options: [{ name: '3', orderindex: 0 }, { name: '5', orderindex: 1 }] } }, { name: 'Git Branch / PR', type: 'short_text', value: 'feat/PB001-input-validation' }] }] } })
  });
  const c = await svc.getClickUp();
  assert.equal(c.connected, true);
  const t = c.tasks[0];
  assert.equal(t.key, 'PB001'); assert.equal(t.status, 'PR REVIEW'); assert.equal(t.points, 5);
  assert.equal(t.branch, 'feat/PB001-input-validation'); assert.equal(t.assignee, 'Sana'); assert.equal(t.list, 'Sprint 1');
});

test('ClickUp without a token says what to configure; tokens never appear in /api/integrations', async () => {
  const s = createApp({ contactLog: logFile, github: { repo: 'o/r', token: 'ghp_SECRET' }, clickup: { token: 'pk_SECRET', listIds: ['9'] }, fetchImpl: fakeFetch({}) });
  await new Promise(r => s.listen(0, r));
  const b = `http://127.0.0.1:${s.address().port}`;
  const txt = await (await fetch(b + '/api/integrations')).text();
  assert.ok(!txt.includes('SECRET'));
  assert.equal(JSON.parse(txt).clickup.configured, true);
  s.close();
  const svc = createIntegrationsService({ github: { repo: 'o/r', token: '' }, clickup: { token: '', listIds: [] }, fetchImpl: fakeFetch({}) });
  assert.match((await svc.getClickUp()).reason, /CLICKUP_TOKEN/);
});

test('ClickUp connector discovers every list in a Space (direct lists and folders)', async () => {
  const svc = createIntegrationsService({
    github: { repo: 'o/r', token: '' }, clickup: { token: 't', listIds: [], spaceId: '77' },
    fetchImpl: fakeFetch({
      'space/77/list': { lists: [{ id: 'L1' }] },
      'space/77/folder': { folders: [{ lists: [{ id: 'L2' }] }] },
      'list/L1/task': { tasks: [{ id: 'a', name: 'PB001 - A', status: { status: 'backlog' }, list: { name: 'Product Backlog' } }] },
      'list/L2/task': { tasks: [{ id: 'b', name: 'PB002 - B', status: { status: 'done' }, list: { name: 'Sprint 1' } }] }
    })
  });
  const c = await svc.getClickUp();
  assert.equal(c.connected, true);
  assert.deepEqual(c.tasks.map(t => t.key), ['PB001', 'PB002']);
});
