# ADR-003: Zero-dependency Node backend
**Status:** Accepted
**Context:** Lec 10-A shows that leaked credentials and unpatched components are the team's responsibility. The build environment for this sprint also blocked package installs.
**Decision:** Use only Node built-ins (`node:http`, `node:test`, `fetch`). No Express, no Jest.
**Consequences:** + no third-party supply chain, nothing to patch, tests run anywhere with Node 20+. - we hand-wrote routing, body limits and static serving; if the product grows, migrating to Express is straightforward because controllers are framework-free.
