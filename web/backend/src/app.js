'use strict';
const http = require('node:http');
const defaults = require('./config');
const { createFileRepository } = require('./repositories/fileRepository');
const { createMetricsService } = require('./services/metricsService');
const { createPositionsService } = require('./services/positionsService');
const { createContactService } = require('./services/contactService');
const { createIntegrationsService } = require('./services/integrationsService');
const { createTeamService } = require('./services/teamService');
const { createControllers } = require('./controllers/controllers');
const { createRateLimiter } = require('./middleware/rateLimit');
const { serveStatic } = require('./staticFiles');
const { sendJson } = require('./http');

/** Composition root: layers are wired here (routes -> controllers -> services -> repository). */
function createApp(overrides = {}) {
  const config = { ...defaults, ...overrides };
  const repo = createFileRepository(config.dataDir);
  const controllers = createControllers({
    config,
    metrics: createMetricsService(repo),
    positions: createPositionsService(repo),
    team: createTeamService(repo),
    contact: createContactService(repo, config.contactLog),
    integrations: createIntegrationsService({ github: config.github, clickup: config.clickup, fetchImpl: config.fetchImpl })
  });
  const allowContact = createRateLimiter(config.rateLimit);

  const routes = {
    'GET /api/health': controllers.health,
    'GET /api/metrics': controllers.metrics,
    'GET /api/positions': controllers.positions,
    'GET /api/team': controllers.team,
    'GET /api/integrations': controllers.integrations,
    'GET /api/github': controllers.github,
    'GET /api/clickup': controllers.clickup,
    'POST /api/contact': async (req, res, url) => {
      if (!allowContact(req.socket.remoteAddress || 'unknown')) return sendJson(res, 429, { error: 'Too many requests, try again later' });
      return controllers.contact(req, res, url);
    }
  };

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const handler = routes[`${req.method} ${url.pathname}`];
      if (handler) return await handler(req, res, url);
      if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'Not found' });
      if (req.method === 'GET' && await serveStatic(config.frontendDir, decodeURIComponent(url.pathname), res)) return;
      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: 'Internal server error' });
    }
  });
}
module.exports = { createApp };
