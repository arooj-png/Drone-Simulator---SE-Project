'use strict';
// Tiny fixed-window limiter (Week 9: rate limiting as a security strategy).
function createRateLimiter({ windowMs, max }) {
  const hits = new Map();
  return function allow(key, now = Date.now()) {
    const e = hits.get(key);
    if (!e || now - e.start >= windowMs) { hits.set(key, { start: now, count: 1 }); return true; }
    e.count += 1;
    return e.count <= max;
  };
}
module.exports = { createRateLimiter };
