'use strict';
// Copies the UML diagram images next to the frontend and extracts the ADR summaries,
// so the workspace can show the architecture record without reading the repo at runtime.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..', '..');
const out = path.resolve(__dirname, '..', '..', 'frontend');
fs.mkdirSync(path.join(out, 'img', 'diagrams'), { recursive: true });
fs.mkdirSync(path.join(out, 'data'), { recursive: true });
const pngDir = path.join(root, 'docs', 'diagrams', 'png');
for (const f of fs.readdirSync(pngDir).filter(f => f.endsWith('.png'))) fs.copyFileSync(path.join(pngDir, f), path.join(out, 'img', 'diagrams', f));
const adrDir = path.join(root, 'docs', 'adr');
const field = (t, name) => (t.match(new RegExp('\\*\\*' + name + ':\\*\\*\\s*([^\\n]*(?:\\n(?!\\*\\*)[^\\n]*)*)')) || [, ''])[1].trim().replace(/\s+/g, ' ');
const adrs = fs.readdirSync(adrDir).filter(f => /^ADR-\d+/.test(f)).sort().map(f => {
  const t = fs.readFileSync(path.join(adrDir, f), 'utf8');
  return { id: f.match(/^ADR-\d+/)[0], title: t.split('\n')[0].replace(/^#\s*ADR-\d+:\s*/, ''), status: field(t, 'Status'), context: field(t, 'Context'), decision: field(t, 'Decision'), consequences: field(t, 'Consequences') };
});
fs.writeFileSync(path.join(out, 'data', 'docs.json'), JSON.stringify({ adrs }, null, 1));
console.log('synced', adrs.length, 'ADRs and diagrams');
