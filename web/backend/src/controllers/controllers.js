'use strict';
// Controllers translate HTTP <-> service calls (MVC controller of the web slice).
const { sendJson, readJsonBody } = require('../http');

function createControllers({ metrics, positions, team, contact, integrations, config }) {
  return {
    health: async (req, res) => sendJson(res, 200, { status: 'ok', uptimeSeconds: Math.round(process.uptime()) }),

    metrics: async (req, res) => sendJson(res, 200, await metrics.getMetrics()),

    team: async (req, res) => sendJson(res, 200, await team.getTeam()),

    integrations: async (req, res) => sendJson(res, 200, integrations.status()),
    github: async (req, res) => sendJson(res, 200, await integrations.getGithub()),
    clickup: async (req, res) => sendJson(res, 200, await integrations.getClickUp()),

    positions: async (req, res, url) => {
      const drone = Number(url.searchParams.get('drone') ?? 0);
      const limit = Number(url.searchParams.get('limit') ?? 500);
      if (!Number.isInteger(drone) || drone < 0 || drone > 99)
        return sendJson(res, 400, { error: 'drone must be an integer between 0 and 99' });
      if (!Number.isInteger(limit) || limit < 2 || limit > 5000)
        return sendJson(res, 400, { error: 'limit must be an integer between 2 and 5000' });
      const points = await positions.getTrajectory(drone, limit);
      sendJson(res, 200, { drone, count: points.length, points });
    },

    contact: async (req, res) => {
      let body;
      try { body = await readJsonBody(req, config.maxBodyBytes); }
      catch (e) { return sendJson(res, e.status || 400, { error: e.message }); }
      const result = contact.validateContact(body);
      if (!result.valid) return sendJson(res, 422, { error: 'Validation failed', fields: result.errors });
      await contact.save(result.value);
      sendJson(res, 201, { status: 'received' });
    }
  };
}
module.exports = { createControllers };
