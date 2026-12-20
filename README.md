# Aerolattice Fleet Simulator + Web Portal
EC-360 Software Engineering project: a Java MVC multi-drone fleet simulator (`desktop-sim/`) and a company website and a team workspace (`web/`) that present its telemetry and link to GitHub and ClickUp. Managed with Scrum in ClickUp and Git/GitHub.

![Client site](docs/report/img/portal-site.png)
![Team workspace](docs/report/img/portal-workspace.png)

## Repository layout
| Folder | Contents |
|---|---|
| `desktop-sim/` | Java simulator (`Container.model`, `.gui`, `.controller`), config files, JUnit tests |
| `web/backend/` | Node.js API: routes -> controllers -> services -> repository (no npm dependencies) |
| `web/frontend/` | `index.html` client site (live swarm, flight replay, contact) and `workspace.html` team workspace (sprint board, pull requests, CI) |
| `docs/` | `diagrams/` (Mermaid source + PNG), `adr/` decision records, `report/` images, ClickUp import CSV |
| `.github/` | CI workflow, PR template, issue templates, CODEOWNERS |

## Run the web portal
Requires Node 20 or newer. No `npm install` needed.
```bash
cd web/backend
cp .env.example .env      # optional
npm test                  # 16 API tests
npm start                 # http://localhost:3000
```
API: `GET /api/health`, `/api/metrics`, `/api/positions?drone=1&limit=500`, `/api/team`, `/api/integrations`, `/api/github`, `/api/clickup`, and `POST /api/contact`.

Pages: http://localhost:3000/ (client site) and http://localhost:3000/workspace.html (team workspace).

## Connect GitHub and ClickUp (workspace)
Edit `web/backend/.env` (copy from `.env.example`) and restart the server:
```
GITHUB_REPO=arooj-png/Drone-Simulator---SE-Project
GITHUB_TOKEN=            # optional for public repos; needed for private repos
CLICKUP_TOKEN=pk_...     # ClickUp > avatar > Settings > Apps > API token
CLICKUP_SPACE_ID=...     # last number in the Space URL (.../v/o/s/<SPACE_ID>); reads all its lists
CLICKUP_LIST_IDS=        # optional: only these lists (comma separated)
```
Tokens stay on the server and are never sent to the browser. Until ClickUp is connected, the board shows the Sprint 4 import file and says so.

## Run the simulator (Java 17+)
```bash
cd desktop-sim
mkdir -p ../out
javac -d ../out -cp "../lib/*" $(find src -name '*.java')
cp *.txt ../out/ && cd ../out
java Container.Main          # GUI
```
The simulator reads `drone_input.txt` and `drone_initial_positions.txt` from the working directory and writes `positions.csv` and `metrics.txt` there. Copy those two files into `web/backend/data/` to show a new run on the dashboard.

## Run the Java tests
JUnit 4.13.2 and Hamcrest 1.3 jars in `lib/` (CI downloads them):
```bash
cd desktop-sim
javac -d ../out -cp "../lib/*" $(find src test -name '*.java')
cp drone_input.txt drone_initial_positions.txt ../out/ && cd ../out
java -cp ".:../lib/*" org.junit.runner.JUnitCore Container.model.Vector3DTest Container.model.Matrix3x3Test Container.model.InputValidatorTest Container.model.EnvironmentTest
```

## Team workflow
- One ClickUp task per branch: `feat/PB001-input-validation`, `refactor/PB002-unit-tests`, `docs/PB014-diagrams`.
- Commit style: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
- `main` is protected: pull request, one approval, CI green. See `.github/pull_request_template.md` (our Definition of Done).
- Baselines are tagged `v0.1.0` (inherited simulator) and `v1.0.0` (final); see `CHANGELOG.md`.
- Secrets: never commit `.env`; `.gitignore` excludes it and CI runs a secret scan.
