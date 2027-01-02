# pool-run: run the Playwright specs on several MargBooks logins at once

`tools/pool-run.mjs` runs a list of cases with **one worker per login**, all in parallel. Each worker takes the next
case that its login can run and whose company is free, then runs it alone with
`playwright test <spec> --workers=1`. It needs only Node; there are no extra packages.

## 1. Add a login

Logins live in `test-scripts/.auth/logins.json`. The `.auth/` folder is git-ignored, so passwords never get committed.
Start from `tools/logins.example.json`:

```json
[
  { "name": "ajay", "default": true },
  { "name": "anuj", "user": "someone@example.com", "pass": "...",
    "url": "https://books6.margbooks.com",
    "companyMap": { "QA Mobile Trade": "Mobile Trader" },
    "companies": ["Mobile Trader"],
    "maxParallel": 1 }
]
```

| field | meaning |
|---|---|
| `name` | Short name, used in folders and logs (letters, digits, `_ . -`). |
| `default: true` (or no `user`) | Use the repo's own login (`backend/config/environments.json` / `.env`). Its password is never copied. |
| `user`, `pass` | Another login. The runner passes them to the test only through its environment (`STUDIO_RUN_CREDS=1`, `MARGBOOKS_USER`, `MARGBOOKS_PASS`) and never prints them. |
| `passEnv` | Instead of `pass`: the name of an environment variable that holds the password (for example `MB_PRE_PASS`, set once with `setx`). The runner reads the process variable, else the Windows user variable. The password then never sits in the file. |
| `url` | Optional app URL (`STUDIO_RUN_URL`). The default is the repo's app URL. `loginUrl` defaults to `<url>/login`. |
| `companyMap` | `{spec company: this login's company}`. It is sent as `COMPANY_MAP`, so the spec opens the mapped company and the safety guard allows it. |
| `companies` | The companies this login can open, after mapping. If it is missing, a login with a `companyMap` can open only the map targets, and a login with neither can open the QA companies as they are. |
| `skip` | Optional TC id prefixes this login never runs, for example `["FE_ID_", "FE_RD_"]` when its plan has no designer. |
| `signinCompany` | Optional company to pick at sign-in (`STUDIO_RUN_COMPANY`). The default is the case's first company. |
| `timeoutScale` | Optional, 1-5 (default 1). A slower environment gets longer element waits and test time: 2 = 40 s instead of 20 s per element. Only waits grow; a check that fails still fails. |
| `maxParallel` | Always 1. One login allows only one browser tab, and a second session logs the first one out. |
| `legacyLock` | Optional path of an old bash-queue `mkdir` lock (for example `.../scratchpad/pw.lock`). The runner also takes this lock, so it and the old queue take turns on the same login. |

## 2. Map companies

A spec names its company with `useCompany('QA Mobile Trade')`, `useCompany(COMPANY)`, `useCompany(os.COMPANY)`,
`switchCompany(page, ...)` or `id.enterCompany(app)`. The runner reads the spec text and resolves those simple
constants (it follows imports into `lib/`). A login can run a case only when **every** company of the case, after its
`companyMap`, is in that login's companies.

To see what the runner found, run a dry run (`--dry`). A case whose company cannot be found shows `?`. That is mostly
the auth tests, which only sign in. Such a case runs only on a login with no map and no `companies` list, and it takes
no company lock.

## 3. Run

```bash
cd test-scripts
node tools/pool-run.mjs --dry TC_MCAU_055 TC_PUR_032          # plan only, does not open MargBooks
node tools/pool-run.mjs --list cases.txt --out ../artifacts/pool-runs/today
```

The cases can be TC ids or spec paths, given as arguments or in a `--list` file (one per line, `#` comments allowed).

| option | default | meaning |
|---|---|---|
| `--logins` | `.auth/logins.json` | The logins file. |
| `--out` | `../artifacts/pool-runs/<time>` | The output folder (git-ignored). |
| `--timeout-min` | 25 | The per-test limit, sent as `PW_TEST_TIMEOUT_MS`. A test is never killed from outside, so the settings put-back still runs. |
| `--max-retries-env` | 2 | How many times an environment failure is retried. |
| `--lock-dir` | `.auth/locks` (or `$POOL_LOCK_DIR`) | The shared lock folder. |
| `--dry` | | Print the plan and stop. |
| `--ready` | off | Before a login's first case, check that its server is there (`studio_tools/ready.spec.ts`: sign-in, company list, build). READY or DEGRADED (slow): the cases run. BLOCKED (no sign-in or no company list, checked twice 1 min apart): no case starts on that login, and its cases end as `blocked`. The answer is a `_ready` line in `results.jsonl` and `<login>/_ready/ready.json`. Use it on a new or unsteady environment. |
| `--prepare` | off | Before a login's first case, check the QA records (`lib/qa_data.json`) and setup entries its cases use, company by company, and create the missing ones (`studio_tools/prepareData.spec.ts`, what the Studio does before a run). Nothing is deleted. The answer is a `_prepare` line per company in `results.jsonl`, the same line under the summary table, and `<login>/_prepare_<company>/`. Use it on a new environment so missing setup data is made instead of failing the cases. |

To run it detached (it survives the terminal closing), use PowerShell:

```powershell
Start-Process node -ArgumentList 'tools/pool-run.mjs','--list','cases.txt','--out','..\artifacts\pool-runs\today' `
  -WorkingDirectory C:\Users\sanjeev_6346\testautomation\test-scripts -WindowStyle Hidden
```

The browser windows still open, because the run is headed.

What the runner does before each case:
- **Login lock.** It takes `<lock-dir>/logins/<user>`, so two runners on the same login wait for each other.
- **Network gate.** The login URL must answer within 3 s. If it does not, the runner checks again every minute.
- **Company locks.** It takes `<lock-dir>/companies/<app host>/company-<name>` for each mapped company, so two
  workers never run in the same company.

A lock is a folder with a `pid` file. If that pid is gone, the next runner takes the lock over.

A case with no spec file is recorded as `nospec` and never started, because an empty path would run the whole suite.

**Environment failures.** These are retried and not counted as results:
- `net::ERR_*`
- `LoginBlocked`
- "Your free trial / plan has expired"
- `page.goto: Timeout` or "Target page, context or browser has been closed" before step 3

A trial or plan expiry also marks that company as unusable for that login for the rest of the run. The case then goes
to another login that has the company, if there is one.

## 4. Stop

Create a file named `STOP` in the out folder:

```bash
touch ../artifacts/pool-runs/today/STOP
```

No new cases start. The running cases finish normally and put their settings back. Cases that never started are
recorded as `notrun`. Do not kill the node processes. The runner's own pid is in `runner.pid`.

## 5. Read the results

These files are in the out folder:
- `progress.log`: one line per event (start, finish, wait, env retry). You can tail it.
- `results.jsonl`: one JSON line per finished case, with `login, tc, status, duration_s, run_dir, error` (the first
  error line), and `host`, `build` (the MargBooks build the header showed) and `degraded` (the app showed
  'Slow internet connection' when a step failed).
  - `status` is one of `passed`, `failed`, `skipped`, `blocked`, `env` (environment failure, retries used up), `nospec`,
    `nologin` (no login has its companies) or `notrun`.
  - `quarantined`: the case failed and is listed in `test-scripts/quarantine.txt` (`TC_ID  YYYY-MM-DD  reason`, until
    that date): a known failure that is already reported. It still runs; a pass is still `passed`.
  - `blocked`: the test could not check the app, so it is neither a pass nor a failure. `BLOCKED (environment)`: the
    company could not be set up (a setting that does not save, test data used up). `BLOCKED (data)`: a spec
    precondition (`expect(x, 'precondition: ...')`) found setup data missing. Not retried.
  - Lines with `env-attempt` are environment failures that were retried. They do not count as results. Besides
    network errors, `MargBooks is not answering` (a blank company list or a loading screen that never went, reported
    by the framework) counts as one.
- `summary.txt`: the table that is printed at the end.
- `plan.txt`: the plan, the same as `--dry`.
- `<login>/<TC>-<n>/`: one folder per attempt.
  - `out.txt` is the Playwright output.
  - `test-results/` holds the screenshots, traces and error context.
  - `mb/` holds the step log and artifacts.

## Per-login run files

Every login other than the repo's default one keeps its own run-state files in `test-scripts/.auth`, named
`<file>.<user>.<ext>` (`lib/loginFiles.ts`):
- the settings put-back journal (`pending-settings.<user>.json`);
- the stuck-settings list (`stuck-settings.<user>.json`);
- the invoice-layout put-back (`invoice-layout-putback.<user>.json`);
- the design export files (`QA_ID_Export_01.<user>.mrg`, `QA_RD_SaleDaily_export.<user>.mrg`), which are exported
  again when missing.

So a run on one login never puts back, or drops, another login's changes. The default login keeps the plain names.
After a stopped run, check that login's own `pending-settings*.json`.

A new login needs only an entry in `.auth/logins.json`: its `companies` (the names in that account) and a `companyMap`
for any spec company it holds under another name of the SAME trade. Do not map across trades (for example QA Grocery
is Supermarket, not Billing General). Then check the plan with `--dry` before the first live run.
