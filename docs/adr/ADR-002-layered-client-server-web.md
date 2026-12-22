# ADR-002: Layered client-server architecture for the web portal
**Status:** Accepted
**Context:** The portal must present telemetry and take contact messages, built by a four-person team in two days.
**Decision:** Browser (client) talks JSON over HTTP to a Node server. Server layers: routes (`app.js`) -> controllers -> services -> repository. Each layer only calls the one below.
**Consequences:** + each layer is replaceable and unit-testable (file repository can become a database). - extra indirection for a small app. Security controls (validation, rate limit, headers) sit in one place.
