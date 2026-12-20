# ADR-005: Diagrams as code (Mermaid)
**Status:** Accepted
**Context:** Week 6 slide 8: binary diagram files cannot be diffed or reviewed in pull requests.
**Decision:** All diagrams live as `.mmd` text in `docs/diagrams/src`, rendered to PNG with mermaid-cli, and embedded in `docs/diagrams/README.md` so GitHub renders them natively.
**Consequences:** + reviewable, versioned with the code. - Mermaid has no native use case or component diagram, so these are drawn with flowchart notation following the UML conventions.
