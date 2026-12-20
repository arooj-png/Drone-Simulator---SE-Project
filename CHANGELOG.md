# Changelog
Baselines follow Week 4: a tagged, immutable snapshot of all component versions.

## [1.0.0] - Sprint 4 final submission
### Added
- Client website (live swarm illustration, real-flight 3D replay, contact form) and team workspace (sprint board, burndown, pull requests, CI, working-agreement checks, architecture views) connected read-only to GitHub and ClickUp
- Node.js API: `/api/health`, `/api/metrics`, `/api/positions`, `/api/team`, `/api/integrations`, `/api/github`, `/api/clickup`, `POST /api/contact`
- `InputValidator` (PB001) wired into `Simulator` and `MainWindow`
- JUnit tests for `Vector3D`, `Matrix3x3`, `InputValidator`, `Environment` (PB002)
- `BoundaryPolicy` strategy (reflect / respawn) replacing the boolean flag in `Environment`
- Diagrams as code in `docs/diagrams`, ADRs in `docs/adr`
- GitHub Actions CI, PR and issue templates, CODEOWNERS

### Known limitations
See section "Lessons learned and limitations" of the report.

## [0.1.0] - Baseline
- Original Java MVC simulator (`OOPDroneSimRAF_final`) as inherited, no behaviour changes.
