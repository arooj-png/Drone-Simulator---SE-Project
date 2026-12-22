# ADR-004: Strategy pattern for boundary handling
**Status:** Accepted
**Context:** `Environment` used a boolean `respawnMode` with if/else branches - the same shape as the Week 11 `Checkout.pay()` activity. Adding a third behaviour would modify tested code.
**Decision:** Introduce `BoundaryPolicy` with `ReflectPolicy` and `RespawnPolicy`. `Environment` holds a policy and delegates. `setRespawnMode(boolean)` is kept so existing callers still work.
**Consequences:** + new policies need no change to `Environment` (protected variations, composition over inheritance). - one extra interface and two small classes.
