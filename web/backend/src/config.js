'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Minimal .env loader (no dependency). Real environment variables win.
function loadEnv(file) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
    }
  } catch { /* .env is optional */ }
}
loadEnv(path.join(__dirname, '..', '.env'));

const root = path.join(__dirname, '..');
module.exports = {
  port: Number(process.env.PORT || 3000),
  dataDir: path.resolve(root, process.env.DATA_DIR || './data'),
  contactLog: path.resolve(root, process.env.CONTACT_LOG || './data/contacts.jsonl'),
  frontendDir: path.resolve(root, '..', 'frontend'),
  github: { repo: process.env.GITHUB_REPO || 'arooj-png/Drone-Simulator---SE-Project', token: process.env.GITHUB_TOKEN || '' },
  clickup: { token: process.env.CLICKUP_TOKEN || '', spaceId: process.env.CLICKUP_SPACE_ID || '', listIds: (process.env.CLICKUP_LIST_IDS || '').split(',').map(x => x.trim()).filter(Boolean) },
  maxBodyBytes: 10 * 1024,
  rateLimit: { windowMs: 60_000, max: 5 } // contact form: 5 posts / minute / IP
};
