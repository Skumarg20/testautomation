# MargBooks Test Automation

Test automation for MargBooks (Marg ERP's cloud accounting, billing and inventory product): the test case library,
the Playwright test scripts, and **Test Studio**, the no-code web app the QA team uses to record, write, run and
review tests.

## Project layout

```
backend/            Python: everything that runs on the server or the QA's PC
  ui_studio/          Test Studio server (python -m ui_studio.server) - API, runs, recorder, AI fix, team view
  framework/          the browser engine: sign-in, menus, Control Room, YAML step runner, safety guards
  pages/              page objects of MargBooks screens (sale bill, item, party, grids)
  ui/                 shared helpers of the Studio: test case store, environments, plain-language steps
  config/             settings.py (all paths and .env settings), layout.py, app maps; the Studio's database and
                      settings live here too (not in git)
  locators/           MargBooks selectors (margbooks.yaml, locators_registry.json)
  knowledge/          notes about the MargBooks screens and fields (read by the Studio's AI fix)
  tools/              command-line helpers (yaml_to_spec, verify_queue, code-kb MCP server, ...)
  ci/                 the post-deploy pipeline: Jenkinsfile + test impact analysis (docs/TIA-PIPELINE.md)
  deploy/             Windows install/update/backup scripts and the Docker image (deploy/docker)
  tests/              tests of the code itself: unit/ (no browser), browser/ (local fake pages)
frontend/           the Test Studio page (app.html, served by backend/ui_studio/server.py)
test-cases/         the YAML test case library
  library/, trades/   built-in cases by module and by trade
  saved/              cases the QAs saved in Test Studio
test-scripts/       the Playwright project (TypeScript)
  tests/              one spec per test case, by module (2,100+)
  lib/                shared steps, fixtures, sign-in, QA company handling
  recorded/           scripts Test Studio writes when a QA records or writes a test
  *.config.ts         playwright (local), ci (Jenkins), studio (replays from the Studio)
docs/               design documents (system design, the CI pipeline)
artifacts/, logs/   run output (not in git)
*.bat               launchers (Windows); deploy.sh = server deploy (Docker)
```

The Python code is imported as `ui_studio`, `framework`, `config` ... with `backend/` on the import path: the
launchers (`_start.bat`) set it, `pytest.ini` sets it for tests, the Docker image sets `PYTHONPATH=/app/backend`.
Paths in the code start from `config.settings.ROOT`, the project folder.

## Everyday use (Windows)

| What | How |
|---|---|
| First setup | `setup.bat` (Python venv + libraries), then `cd test-scripts && npm ci` |
| Test Studio on this PC | `studio.bat` -> http://127.0.0.1:8778 |
| Run Playwright specs | `cd test-scripts` then `npx playwright test tests/purchase` (or one file) |
| Unit tests of the code | `unit-tests.bat` (also run by `backend\deploy\update.bat` before every update) |
| Health check | `doctor.bat` |
| Sign-in check | `login.bat` |

Settings (MargBooks URL, login, company) are set in Test Studio under Settings, or in `.env`.

## Server

* Docker (team server): `./deploy.sh` - see `DEPLOY_GUIDE.txt`.
* Windows server: `backend\deploy\install.bat` once, `backend\deploy\update.bat` for updates - see
  `backend/ui_studio/DEPLOY.md`.
* Jenkins pipeline after each MargBooks deploy: `backend/ci/jenkins/Jenkinsfile` - see `docs/TIA-PIPELINE.md`.

## Folder layout before 2026-12-15

The project was rearranged on 2026-12-15 (`ui_studio/` -> `backend/ui_studio/`, `pw/` -> `test-scripts/`,
`testcases/` -> `test-cases/`, `tests_ts/` -> `test-scripts/recorded/`, ...). Files that git does not carry (the
Studio database and settings, saved sign-ins, cases saved on that machine, `node_modules`) are moved to the new place
by `backend/config/layout.py` the first time the code runs; nothing is overwritten. Old paths in stored data
(`pw/tests/...`) are still understood.
