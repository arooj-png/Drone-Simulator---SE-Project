# GitHub setup, step by step
Repo: https://github.com/arooj-png/Drone-Simulator---SE-Project

Honest history matters: every teammate commits and opens the PR for their own work from their own account. Do not squash everything into one person's commit, and do not backdate commits.

## 1. Import the project (Product Owner / Scrum Master, once)
Your GitHub repo currently holds only a `.gitignore` (you removed the code earlier). Run in PowerShell inside the unzipped `drone-fleet-se-project` folder.

**Baseline first, so `v0.1.0` really is the inherited simulator:**
```powershell
git init
git remote add origin https://github.com/arooj-png/Drone-Simulator---SE-Project.git
git fetch origin
git checkout -b main origin/main
git add .gitignore desktop-sim/src desktop-sim/*.txt
git status                      # only simulator files should be listed
git commit -m "chore: import inherited simulator baseline"
git tag -a v0.1.0 -m "Baseline: inherited simulator"
git push -u origin main
git push origin v0.1.0
```
Note: `desktop-sim/src` here already contains this sprint's additions (InputValidator, BoundaryPolicy, edited Simulator/Environment/MainWindow). To keep the tag honest, copy the original files from your own `OOPDroneSimRAF_final` folder over those before this commit, then let each teammate add their change on a branch (step 3).

## 2. Protect main (Settings -> Branches -> Add branch protection rule, branch `main`)
- Require a pull request before merging, 1 approval
- Require status checks to pass: `Java compile + JUnit`, `Node lint + tests`, `Secret scan`
- Do not allow bypassing

## 3. Each teammate works on a branch from their own area
| Owner | Branch | Files |
|---|---|---|
| Model/Swarm Lead | `refactor/PB002-unit-tests` | `desktop-sim/test/**`, `BoundaryPolicy*.java`, `ReflectPolicy`, `RespawnPolicy`, `Environment.java` |
| UI/Controller/QA Lead | `feat/PB001-input-validation` | `InputValidator.java`, `Simulator.java`, `MainWindow.java`, `InputValidatorTest.java` |
| Scrum Master | `chore/PB013-ci` | `.github/**`, `CHANGELOG.md`, `README.md` |
| Product Owner | `docs/PB014-diagrams` | `docs/**` |
| Anyone (web) | `feat/PB009-web-portal` | `web/**` |

Each person adds their files on their own branch and opens a PR; reviewers leave at least one real comment.

```powershell
git checkout main; git pull
git checkout -b feat/PB001-input-validation
# ...edit, then
git add desktop-sim/src/Container/model/InputValidator.java
git commit -m "feat: validate input files with readable errors (PB001)"
git push -u origin feat/PB001-input-validation
```
Open the PR on GitHub, fill the template, paste the PR link into ClickUp's `Git Branch / PR` field, move the card to PR REVIEW.

## 4. Release
After all PRs are merged and CI is green:
```powershell
git checkout main; git pull
git tag -a v1.0.0 -m "Final submission"
git push origin v1.0.0
```
Then create a GitHub Release from the tag and paste the `CHANGELOG.md` section.
