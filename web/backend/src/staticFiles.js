'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { SECURITY_HEADERS } = require('./http');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };

async function serveStatic(frontendDir, pathname, res) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const full = path.resolve(frontendDir, '.' + rel);
  // path traversal guard: resolved path must stay inside the frontend folder
  if (full !== frontendDir && !full.startsWith(frontendDir + path.sep)) return false;
  try {
    const data = await fs.promises.readFile(full);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(full)] || 'application/octet-stream', ...SECURITY_HEADERS });
    res.end(data);
    return true;
  } catch { return false; }
}
module.exports = { serveStatic };
