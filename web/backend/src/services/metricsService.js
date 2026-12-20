'use strict';
// Parses metrics.txt written by desktop-sim Logger.computeMetrics()
//   Average Spacing: 18.8081 / Collision Count: 0 / Communication Success Rate: 0.9495
const MAP = {
  'Average Spacing': 'averageSpacing',
  'Collision Count': 'collisionCount',
  'Communication Success Rate': 'communicationSuccessRate'
};

function parseMetrics(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = MAP[line.slice(0, i).trim()];
    const value = Number(line.slice(i + 1).trim());
    if (key && Number.isFinite(value)) out[key] = value;
  }
  return out;
}

function createMetricsService(repo) {
  return { async getMetrics() { return parseMetrics(await repo.readText('metrics.txt')); } };
}
module.exports = { createMetricsService, parseMetrics };
