'use strict';
// Pipe-and-filter (Week 10): source -> parse filter -> drone filter -> downsample filter -> sink.
// positions.csv header: time,droneID,posX,posY,posZ,velX,velY,velZ,thrustZ  (~6 MB, 100k rows)

function parseRow(line) {
  const c = line.split(',');
  if (c.length !== 9) return null;
  const n = c.map(Number);
  if (n.some(v => !Number.isFinite(v))) return null;
  return { t: n[0], drone: n[1], x: n[2], y: n[3], z: n[4] };
}

function createPositionsService(repo) {
  return {
    /** Returns at most `limit` evenly spaced samples of one drone's trajectory. */
    async getTrajectory(drone, limit) {
      const rows = [];
      let header = true;
      for await (const line of repo.lines('positions.csv')) {   // pipe 1: source
        if (header) { header = false; continue; }
        const r = parseRow(line);                                 // filter 1: parse
        if (r && r.drone === drone) rows.push(r);                 // filter 2: select drone
      }
      if (rows.length <= limit) return rows;
      const step = (rows.length - 1) / (limit - 1);               // filter 3: downsample
      const out = [];
      for (let i = 0; i < limit; i++) out.push(rows[Math.round(i * step)]);
      return out;
    }
  };
}
module.exports = { createPositionsService, parseRow };
