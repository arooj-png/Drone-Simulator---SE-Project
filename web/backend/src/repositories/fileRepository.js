'use strict';
// Repository pattern (Week 10): services ask for data, not for files.
const fs = require('node:fs');
const readline = require('node:readline');
const path = require('node:path');

function createFileRepository(dataDir) {
  return {
    async readText(name) {
      return fs.promises.readFile(path.join(dataDir, name), 'utf8');
    },
    // Source of the pipe-and-filter pipeline: yields CSV lines one by one.
    lines(name) {
      const rl = readline.createInterface({
        input: fs.createReadStream(path.join(dataDir, name)),
        crlfDelay: Infinity
      });
      return rl;
    },
    async appendLine(file, line) {
      await fs.promises.mkdir(path.dirname(file), { recursive: true });
      await fs.promises.appendFile(file, line + '\n');
    }
  };
}
module.exports = { createFileRepository };
