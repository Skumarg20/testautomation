# Post-deployment Test Impact Analysis (TIA) pipeline — MargBooks

After every deployment this pipeline works out what changed in the app repos and which test modules that
touches. It runs smoke tests first (fail-fast), then the tests for the impacted modules, in parallel on
4–5 MargBooks logins. A **partial report** comes out after about 20 minutes and a **final GO / NO-GO**
after that. The rest of the regression suite can then run in the background.

| Piece | File |
|---|---|
| Pipeline (Jenkins) | `backend/ci/jenkins/Jenkinsfile` (setup: section 13) |
| Impact map (change → module → feature) | `backend/ci/tia/impact-map.yaml` |
| Scripts (Python 3.11 + PyYAML) | `backend/ci/tia/` — `validate`, `resolve_targets`, `detect_changes`, `build_dep_graph`, `impact`, `select_tests`, `shard`, `merge_report`, `notify`, `update_state`, `metrics`, `health_check`, `state_git`; shared `tia_lib.py`. Shard runner `run-shard.mjs` (Node) |
| Playwright CI config | `test-scripts/ci.config.ts` (headless, retries, timeouts, json/junit/blob/html) |
| Unit tests | `backend/tests/unit/test_tia.py` |
| State (baseline commits + test history) | branch `tia-state`: `last_tested.json`, `history.json` |

---

## 1. Assumptions and open questions

**Assumptions (taken from this repo and code-kb, 2026-12-15)**

1. Three app repos are deployed: `margbookscoreapi` (.NET API, BLL/DAL, SQL procs), `newmarg-webangular20`
   (Angular web app) and `margweblogin` (sign-in app). In the map they are `api`, `web` and `login`.
2. The test suite is `test-scripts/` (Playwright 1.65.2, TypeScript): **2,122 specs** in 17 module folders. Each spec has a
   header (`// Module: … Priority: … Category: …`, `// Tags: …`), `app.meta({ id, createsData })`, and
   `useCompany('QA …')`.
3. **One MargBooks login allows one browser tab.** So one credential = one runner = one worker. Never more.
4. **Tests change shared company state.** 394 specs change Control Room settings, 1,215 create data, and
   `BASELINE_EACH_TEST` resets the company's settings at every test start. Two runners on the same QA company
   would undo each other's work. The default is therefore `isolation: shared`: each company is owned by one
   runner per wave.
5. CI is **Jenkins** (declarative pipeline). Agents labelled `tia-tools` (Python 3.11 + git) run plan and reports;
   agents labelled `playwright` (Node 22 + git, Linux or Windows, optionally Docker) run the tests and must reach
   MargBooks, e.g. the VM inside the MargBooks network (`VMMB-Margbooks-AI`).
6. The app repos' deploy jobs (in Jenkins) can start this job with the deployed commit SHAs after a successful deployment.
7. Duration history doesn't exist yet. Until it does, durations are **estimated from each spec**: its `sleep`s
   + 1.2 s per step + 15 s. That gives a median of 90 s and a mean of 123 s, so about **72 h serial for the whole
   suite, or about 15 h on 5 logins**. History replaces the estimates after the first runs.

**Questions that would change the design**

1. **Do the 4–5 test logins each have their own copy of the QA companies, or do they share the same ones?**
   With their own copies, set `isolation: per_user`. Tests then spread freely and shards balance far better.
   This is the biggest single speed-up.
2. Where are the app repos hosted (GitHub, Bitbucket, GitLab, Azure DevOps)? That sets the user name that goes with
   the read-only token (`tia-app-repos` credential) and the clone URLs. Are the deploy jobs in the same Jenkins?
   If not, trigger with Jenkins' remote build URL (`/job/margbooks-tia/buildWithParameters?token=…`).
3. Can CI runners reach `books5` / `gateway5.margbooks.com`? The open network request says `gateway5` was
   still blocked from the VM. Every `playwright` agent needs this access.
4. Does the deployed app expose its version (e.g. `/api/version` → commit SHA)? If so, the health check can
   confirm that the commit under test is really the one deployed.
5. Is there a rule for what blocks promotion? The default is NO-GO on any failed smoke or required test,
   with flaky tests allowed. A "p1 only blocks" policy is a one-line change in `merge_report.py`.

---

## 2. Architecture

```mermaid
flowchart TD
    D[App repo deploy job<br/>deploy OK] -- build job: margbooks-tia<br/>DEPLOYED_REPOS=web=sha,... --> P
    M[Build with Parameters<br/>BASE_SHA, MODE, ...] --> P
    subgraph P[Plan stage, tia-tools agent, ~3-5 min]
      V[validate.py<br/>map + test metadata] --> H[health check<br/>login + app URL]
      H --> R[resolve_targets.py<br/>deployed SHA vs last GO SHA<br/>from tia-state]
      R --> C[detect_changes.py<br/>files, functions, kinds:<br/>schema/proc/config/contract/dependency]
      C --> G[build_dep_graph.py<br/>TS imports, C# project refs<br/>Phase 2]
      G --> I[impact.py<br/>DIRECT / INDIRECT / GLOBAL<br/>unmapped → widen]
      I --> S[select_tests.py<br/>tiers T0-T4, waves,<br/>manifest.json + reasons]
      S --> SH[shard.py<br/>LPT by duration,<br/>company ownership]
    end
    SH --> W0[smoke wave<br/>T0, max-failures 1]
    W0 -- red --> FR
    W0 -- green --> W1[fast wave<br/>T1 within 20 min budget]
    W1 --> PR[PARTIAL report<br/>PROVISIONAL verdict]
    PR --> W2[rest wave<br/>T1 rest + T2 + T3]
    W2 --> FR[FINAL report<br/>GO / NO-GO, notify,<br/>tia-state update]
    FR --> W4[regression wave T4<br/>optional, async]
    W4 --> RR[regression report<br/>selection-miss metric]

    subgraph wave[each wave = parallel branches, playwright agents]
      direction LR
      s1[lock mb-qa-cred-1<br/>slot 1] & s2[slot 2] & s3[slot 3] & s4[slot 4] & s5[slot 5] --> ser[serial tests<br/>slot 1, alone]
    end
```

### Stage by stage

| # | Stage | What it does | Fails / widens when |
|---|---|---|---|
| 1 | **Trigger** | The deploy job runs `build job: 'margbooks-tia'` with `ENVIRONMENT`, `DEPLOYED_REPOS=web=<sha>,api=<sha>`, `DEPLOYED_AT`; or *Build with Parameters* (`MODE`, `BASE_SHA`, `REMAINING`, `BUDGET_MINUTES`). Lockable resource `tia-<env>`: one run per environment at a time (queued, never cancelled). | — |
| 2 | **Validate** | `validate.py`: every test folder has a module; every module has tests; `depends_on` is valid; globs are valid; spec ids are unique; there is a smoke set. Warns about spec header gaps. | errors → the run stops before testing |
| 3 | **Health check** | `curl` on the login and app URLs: 20 tries × 30 s. | not ready after 10 min → stop, "environment down" |
| 4 | **Resolve targets** | Deployed SHA from the payload. Base = the **last SHA that got GO on this environment** (`tia-state/last_tested.json`), *not* `HEAD~1`. Partial clone (`--filter=blob:none`). The token goes in through `GIT_CONFIG_*` env vars, never on a command line. | base missing / force-pushed away → "no baseline" → full |
| 5 | **Change detection** | `git diff base..head` per repo: status, rename source, **function names** from hunk headers (C# diff driver), and kind: `db-schema`, `db-proc`, `config`, `api-contract` (`[Http*]`/`[Route]`/`.proto`/swagger), `dependency` (csproj/npm version lines). Flags rollbacks and non-linear history. | git error → GLOBAL |
| 6 | **Impact analysis** | ignore → globals → feature paths → module paths → keyword rules → dependency graph (callers) → nearest mapped parent folder → `unmapped_policy`. Then `depends_on` spreads INDIRECT (depth 2). | GLOBAL → full regression |
| 7 | **Selection** | Tiers T0–T4 (below), ordered by tier → priority → recently failing → CORE → shortest. Waves `smoke`, `fast` (budget-filled per slot), `rest`, `regression`. Every test has `reasons`. | — |
| 8 | **Sharding** | One shard per credential slot, balanced by duration (LPT), with company ownership. `@serial` tests run alone afterwards. | — |
| 9 | **Execution** | Jenkins `parallel` over the slots; each branch locks credential `mb-<env>-cred-<k>`, then takes a `playwright` agent and runs `run-shard.mjs` → `ci.config.ts` (optionally inside the Playwright Docker image). Retries 1 (flaky = passed on retry). Per-test timeout 15 min (teardown still runs). | smoke failure → later waves skipped |
| 10 | **Report** | `merge_report.py`: HTML + JUnit + JSON + Markdown. Merged Playwright HTML report (traces, videos). Verdict. | — |
| 11 | **Notify** | Slack and/or Teams. Partial report only on NO-GO (configurable); final always. | webhook down → logged, run continues |
| 12 | **State** | `update_state.py`: history always; **baseline advances only on GO**. | — |

### Tiers and waves

| Tier | Contents | Wave |
|---|---|---|
| T0 | `test-scripts/tests/_smoke`, `@smoke` tag, `smoke.rules` (auth CORE p1, ≤ 120 s each) | **smoke** — fail-fast (`maxFailures 1`, no retries) |
| T1 | DIRECTLY impacted modules: feature-matched tests only when just a feature changed; p0 → p3 | **fast** as far as the budget allows, rest in **rest** |
| T2 | INDIRECT modules + the rest of a feature-level module | **rest** |
| T3 | Failed or flaky in the last 5 runs, not otherwise selected (cap 40) | **rest** |
| T4 | Everything else | **regression** (async), or required in mode `full` / `remaining: required` |

Modes: `impacted+smoke` (default), `impacted-only` (no T0: quick re-check), `full`. Any GLOBAL change forces
`full`. A redeploy with no code change runs `smoke-only`.

---

## 3. Impact map (`backend/ci/tia/impact-map.yaml`)

The schema is described in the file's header. The short version:

```yaml
unmapped_policy: full            # or smoke+indirect
kinds: {db-schema: global, config: global, dependency: global, api-contract: direct}
ignore:  ["*:**/*.md", "api:MargBooks.UnitTests/**"]
globals: ["api:margerpmodel/**", "web:src/app/Layout/**", "web:src/app/Model/TransactionFactory/**", "login:**"]
modules:
  purchase:
    depends_on: [masters, inventory, accounting, gst]     # "I break when these change"
    paths:
      - "web:src/app/Modules/purchase.module.ts"
      - "web:src/app/Component/Transaction/Purchase*/**"
      - "api:MargBooks.Purchase/**"
      - "api:**/{Procedures,StoredProcedures,SQL,Sql}/**/*{Purchase,purchase}*"
    features:
      purchase_import:
        paths: ["web:src/app/**/*{Import,import}*{Purchase,purchase}*"]
        select: {title_regex: "Import Purchase"}           # or ids: ["TC_CPUR_0*"]
  accounting:
    depends_on: [masters]
    paths: ["web:src/app/Component/CashBook/**", "api:margerpbll/**/*{Voucher,Ledger,Outstanding}*"]
    features:
      outstanding: {paths: ["*:**/*{Outstanding,outstanding}*"], select: {ids: ["FE_OS_*"]}}
keyword_rules: [{words: [voucher, ledger, outstanding], module: accounting}]
smoke:  {rules: [{module: auth, category: CORE, priority: p1}], max_test_seconds: 120, max_minutes: 6}
serial: {modules: [company], ids: []}
isolation: shared               # or per_user
selection: {fast_wave_budget_minutes: 20, history_window: 5, tier3_max: 40}
```

The folder names come from code-kb (`backend/knowledge/screens_index.yaml`: `src/app/Modules/*.module.ts`,
`src/app/Component/{Transaction,Master,Report,CashBook,...}`; API projects `MargBooks.<Area>`, shared
`margerpbll` / `margerpdal` / `margerpmodel`). **The first job of Phase 1 is a coverage check** against real
clones:

```bash
python backend/ci/tia/validate.py --app-repo web=../newmarg-webangular20 --app-repo api=../margbookscoreapi
# example output:
# [coverage] web: 3120 files, 40 ignored, 212 unmapped (6.9 %)
#            unmapped   57  src/app/Component/Misc/   ...
```

Add path rules until fewer than 5 % of files are unmapped. Until then, `unmapped_policy: full` means an
unmapped file runs everything. That's safe, but slow.

## 4. Test tagging convention (Playwright)

The spec header that `backend/tools/yaml_to_spec.py` and the Studio already write **is** the metadata. Nothing new is
needed for existing specs:

```ts
// TC_CPUR_001: Create/F2 on Purchase > Bill shows the choice Import Purchase Bill or Enter Manually
// Module: purchase   Priority: p2   Category: CORE          ← module, priority (p0-p3), category
// Tags: trade:all, positive, ui, passed                    ← free tags
import { test, expect } from '../../lib/fixtures';

test('… → … → expected', { tag: ['@TC_CPUR_001', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_001', verifiedOn: '2026-11-20', createsData: false });   ← id, read-only or not
  await app.useCompany('QA Computer Hardware');            ← the data partition (sharding owner)
  …
```

| Metadata | Source | If missing |
|---|---|---|
| module | `// Module:` → else the folder | folder (warning) |
| priority | `Priority:` | p2 (warning) |
| feature | `features.<f>.select` in the map (ids / title regex) | the whole module |
| duration | `history.json` (EMA) → else an estimate from the spec | estimate |
| read-only vs writes | `createsData`; `setSetting/ensureSetting/formSetting` = changes settings | **writes** (safe) |
| serial | tag `@serial`, or `serial.modules` / `serial.ids` | parallel |
| smoke | tag `@smoke`, `test-scripts/tests/_smoke`, `smoke.ids` / `smoke.rules` | — |

Today's gaps (validate.py): **348 specs without a `// Module:` line, 361 without a priority, 387 without
`useCompany()`**. Specs without `useCompany()` run on whatever company the previous test left open, so they're
grouped into their own `_none` bucket. Fix those three groups first: they make the shards less accurate and
less balanced. New specs: run `validate.py --strict` in PR checks.

## 5. Parallel execution, credentials and data isolation

- **N is configurable.** `SLOTS = '1,2,3,4,5'` at the top of the Jenkinsfile, plus one Jenkins credential
  (Username with password) `mb-<env>-cred-<k>` and one lockable resource with the same name per slot. To add a
  credential, create `mb-qa-cred-6` (credential + resource) and append `,6`. Nothing else changes.
- **Credential lock.** Each parallel branch runs `lock(resource: 'mb-<env>-cred-<k>')` **before** it takes an
  agent. Lockable Resources holds the lock across **all jobs and builds**, so a second user of slot k waits
  instead of logging the first one out. Make the nightly suite and any other job using these logins lock the
  same resource, and **don't give CI logins to people**. A login shared with a person working in Studio gets
  logged out on both sides (one tab per login).
- **Secrets.** These stay in the Jenkins credential store. `withCredentials` hands them to the process as env vars
  (`STUDIO_RUN_CREDS=1`), and Jenkins masks them in the console log. Playwright traces and reports run through `test-scripts/lib` code that never logs the password,
  the PIN or the `login?c=` hand-off URL. `merge_report.py` also masks `password=…`, `token=…` and `login?c=…`
  in error text. Git tokens (`tia-app-repos`, `tia-state-git`) go to git through `GIT_CONFIG_*` environment variables: never on a command line, never printed.
- **Balancing.** Longest-Processing-Time-first over **buckets** (a company's tests). Each test's duration comes
  from its history (EMA) or the estimate. The fast wave is filled by simulating the slots, so no slot goes over
  the budget. In the dry run, a 20-min budget gave 19.0–20.1 min per slot.
- **Data isolation.**
  - `isolation: shared` (default): a company is owned by one slot per wave. Waves run one after another, so
    no two runners ever touch the same company at once. `--split-readonly` spreads read-only, no-settings tests
    of a large company. It's always on for smoke.
  - `isolation: per_user`: each login has its own QA companies (same names). Tests spread one by one.
  - `@serial` / `serial.modules: [company]`: tests that change the whole organisation (companies, financial
    years) run alone on slot 1 after the parallel shards.
  - Clean-up: the fixtures already put back every Control Room setting (teardown) and replay an interrupted
    run's journal. `BASELINE_EACH_TEST` resets each company at test start. New specs that create masters should
    use a unique, slot-prefixed name (planned helper: `app.uniq('Supplier')` → `CI3_Supplier_<runid>`).
- **Ordering inside a shard.** Playwright decides file order within one invocation. Priority is enforced
  *between* waves (smoke → fast → rest), which is what the early report depends on.

## 6. Speed and reliability

| Concern | Setting |
|---|---|
| Fail-fast | Smoke wave: `PW_MAX_FAILURES=1`, `PW_RETRIES=0`, `parallel failFast: true` → fast/rest skipped → final report NO-GO within minutes |
| Retry | `PW_RETRIES` (default 1) in other waves; Playwright marks pass-on-retry as `flaky` |
| Timeouts | per test `PW_TEST_TIMEOUT_MS` = 15 min (teardown still runs; env `TIA_TEST_TIMEOUT_MS`); per shard `timeout()`: smoke 20, fast 60, rest/regression 900 min (Jenkinsfile constants) |
| Caching | Plain agent: `npm ci` uses the npm cache and Chromium stays in `~/.cache/ms-playwright` (installed once). Docker: the `v1.65.2-noble` image already has the browsers. A workspace venv for PyYAML. |
| Partial report | after smoke + fast wave, target ≤ 20 min of fast-wave wall time + ~5 min plan/smoke |

**What's realistic:** at ~2 min per UI test with one tab per login, **5 logins × 20 min ≈ 50–80 tests**
in the fast wave. So the first report covers the top-priority direct-impact tests, and the final report comes
when T1–T3 finish. A *full* regression is about 15 h on 5 logins. Jenkins has no job-length cap (the rest-wave
timeout is 900 min), but that's a long run, so more logins pay off: doubling them roughly halves every wave.

## 7. Report

Files (`tia-report-final` artifact; the Markdown also goes into the run's step summary):
`index.html`, `summary.json`, `summary.md`, `junit.xml`, `results.json`, `playwright/` (merged trace viewer).

```
❌ PROVISIONAL NO-GO — qa (partial report)
1 required test(s) failed after retries - smoke + fast wave only; the final report follows

| Passed | Failed | Flaky | Skipped | Not run | Selected / total |
| 70     | 1      | 1     | 0       | 12      | 2122 / 2122      |

Commits:  web aaaa..bbbb (Dev A); api cccc..dddd (Dev B)
Impacted: accounting (DIRECT), purchase (DIRECT), reports (DIRECT), sales (INDIRECT), …
          — FULL REGRESSION: no rule maps this file `src/app/Weird/newthing.ts`
Time:     25.0 min (full regression on the same runners ≈ 870 min)
⚠️ 1 unmapped file(s) — widened the run; add rules to impact-map.yaml

Failures
- TC_CACC_058 [accounting, T1, slot 2] failed: Error: expected "Saved" got "Party required" password=***
- TC_GARM_114 [reports, T1, slot -] not run: no result: the shard crashed …
```

The HTML has these sections: **verdict** and why · KPIs (passed/failed/flaky/skipped/not run, selected/total,
wall time vs full) · **commits** (range, authors, rollback/force-push notes) · **impact** (module, level, the
changes behind it) · GLOBAL reasons · **unmapped files** (coverage gap) · warnings · **failures** (error,
screenshot/video/trace names, slot/credential, why the test was selected) · by module · by tier · all changed
files (kinds, functions) · every test with its reason.

**Verdict:** NO-GO if any smoke test or required test failed. INCOMPLETE (treated as NO-GO) if a required test
has no result. Otherwise GO; flaky tests are listed but don't block. The final job **fails on anything but GO**,
so a promotion step can depend on it.

## 8. Notification template

Slack (Block Kit) and Teams (Adaptive Card), built by `notify.py`:

```
✅ GO - qa (final report)
every required test passed (2 flaky)
Result     143 passed, 0 failed, 2 flaky, 0 not run
Selected   145 of 2122 tests (mode impacted+smoke)
Impacted   purchase (D), accounting (D), reports (I), dashboard (I)
Commits    web 1a2b3c4d..5e6f7a8b; api 9c0d1e2f..3a4b5c6d
Time       41.5 min (full regression ≈ 870 min)
Failures   None
[Open report]
```

The webhooks are the optional Jenkins Secret-text credentials `tia-slack-webhook` / `tia-teams-webhook`; a
missing one is skipped. For email, use the Email Extension plugin (`emailext body: readFile('report-final/summary.md')`)
or forward the Teams channel. The partial report only notifies on `NO-GO` / `INCOMPLETE`; the final report always notifies.

## 9. Rollout plan

| Phase | Scope | Exit criterion |
|---|---|---|
| **1 — folder/tag mapping** (weeks 1–2) | Jenkins setup (section 13), 5 dedicated CI logins, real app-repo URLs in the Jenkinsfile, the `build job` step in the app deploy jobs. Run `validate.py --app-repo` and fix the map to < 5 % unmapped. Fix the 348/361/387 header gaps. Run **in shadow**: TIA plus the nightly full suite, compare. | 2 weeks of shadow runs with 0 selection misses; partial report ≤ 25 min |
| **2 — dependency graph** (weeks 3–4) | Review what `build_dep_graph.py` adds (it runs on every build): TS import graph and C# project references → INDIRECT. Use code-kb's `.claude/docs/blast-radius` and screen → API → proc links (`kb_search`) to add API-endpoint and proc → screen edges to `dep-graph.json`. | fewer GLOBAL fallbacks; INDIRECT sets reviewed for 10 runs |
| **3 — coverage-based TIA** (month 2–3) | Instrument a QA build: Angular with `babel-plugin-istanbul` / `@jsdevtools/coverage-istanbul-loader`; the .NET API under `dotnet-coverage collect --server-mode` (or coverlet). A fixture hook dumps `window.__coverage__` and asks the coverage server for a snapshot **per test**. Store `test-id → {files, functions}` (`backend/ci/tia/coverage-map.json`), refreshed weekly by a full instrumented run. `impact.py` selects every test whose coverage touches a changed function, on top of the map rules, never instead of them. | selection ratio down ≥ 30 % with no rise in misses |
| **4 — history/ML prioritisation** (month 3+) | Score = P(fail \| changed files, module, author, test history) from `history.json` + git (logistic regression / gradient boosting, retrained weekly). Use it **only to order** T1–T3 and fill the fast wave; never to drop a required test. | median time-to-first-failure down; APFD metric tracked |

## 10. Risks and edge cases

| Risk | How the design handles it |
|---|---|
| Missed impact (a file maps to the wrong module) | INDIRECT via `depends_on` and the dependency graph. The async T4 wave measures **selection misses**, and each miss becomes a map fix. GLOBAL paths for shared core. When unsure, widen. |
| Unmapped / new folders | Never ignored: parent-folder fallback, then `unmapped_policy: full`. Listed in the report and notification. |
| DB migrations / schema | `db-schema` kind → GLOBAL (full). A proc change maps through the path or keyword rules. |
| Config / dependency upgrade | `config` and `dependency` kinds → GLOBAL. |
| Rollback or force-push | Detected and noted. The diff base..head still lists every differing file. A vanished baseline → no baseline → full. |
| A red run hides changes | The baseline moves **only on GO**, so the next run diffs from the last good commit and re-tests everything since. |
| Flaky tests | 1 retry → `flaky` (doesn't block). Flaky rate kept per test. `metrics.py` lists the worst 10 to quarantine with `@serial` or a fix. |
| Credential lockout / wrong password | A missing secret fails the shard at once with a clear message. A login failure shows as failed tests on one slot only. The credential lock (lockable resource) stops two jobs using one login. Use CI-only logins with no OTP/MFA. |
| Environment down | Health check stops the run before testing (10 min). A crashed runner shows as "not run" → INCOMPLETE → NO-GO. |
| Test data pollution | Company ownership per wave, serial stage, settings put-back in teardown, journal replay, baseline per test, QA-company-only writes (`qaCompany.isTestCompany`). |
| Job killed mid-test (timeout) | Per-test timeout (15 min) is far below the job timeout, so teardown runs. If a job is still killed, the next run's `BASELINE_EACH_TEST` restores each company. |
| Overlapping deployments | Lockable resource `tia-<env>` queues runs; each one diffs from the last GO. |
| Smoke too slow | Rule-picked smoke tests must be ≤ 120 s each (`TC_COTH_127` idles 30 min). `validate.py` warns above `max_minutes`. |
| Over-selection makes runs slow | Watch the selection ratio and full-fallback rate. Narrow the map rules and `depends_on`, add features. |

## 11. Metrics

`python backend/ci/tia/metrics.py --history .tia-state/history.json` (also printed at the end of the regression stage):

| Metric | Definition | Target |
|---|---|---|
| Selection ratio | selected / catalogue (median) | < 25 % in impacted mode |
| Selection misses | T4 failures in the async regression wave while T0–T3 were green | 0 (each one → fix the map) |
| Escaped defects | production bugs in an area that got GO (Jira label `tia-escape`) | 0; review monthly |
| Time to partial / final report | wall minutes (median, p90) | partial ≤ 25, final ≤ 90 |
| Time saved | Σ (full-regression estimate − wall time) | trending up |
| Full-fallback rate | runs forced to full (GLOBAL/unmapped) | < 10 % after Phase 1 |
| Flaky rate | flaky results / all results, per test | < 2 %; quarantine the top 10 |

## 12. How to…

**Add a module.** Create `test-scripts/tests/<module>/` and add `modules.<module>` with `paths` and `depends_on` to the
map. Add `depends_on: [<module>]` to the modules that break when it changes. `validate.py` fails until both exist.

**Add a test.** Write the spec with the header (`// Module:`, `Priority:`), `app.meta({ id, createsData })`
and `useCompany(...)`. Tag `@smoke` or `@serial` where it applies. Run `python backend/ci/tia/validate.py --strict`.

**Add a credential.** Create a dedicated MargBooks login with access to the QA companies (no OTP/MFA). In
Jenkins add the credential `mb-<env>-cred-<k>` (Username with password) and the lockable resource
`mb-<env>-cred-<k>`, then append `,<k>` to `SLOTS` in the Jenkinsfile.

**Add an environment.** Add it to `ENVIRONMENTS` (app + login URL) and to the `ENVIRONMENT` choice in the
Jenkinsfile. Create its `mb-<env>-cred-<k>` credentials and resources, and the resource `tia-<env>`. Its
baseline is tracked separately in `last_tested.json`.

**Trigger from an app deploy job** (after its deploy step succeeds):

```groovy
post {
  success {
    build job: 'margbooks-tia', wait: false, parameters: [
      string(name: 'ENVIRONMENT', value: 'qa'),
      string(name: 'DEPLOYED_REPOS', value: "web=${env.GIT_COMMIT}"),     // api=<sha> / login=<sha> from their jobs
      string(name: 'DEPLOYED_AT', value: new Date().format("yyyy-MM-dd'T'HH:mm:ssXXX"))]
  }
}
```

From a deploy tool outside Jenkins, call the remote build URL (*Trigger builds remotely* with a token):
`curl -X POST -u <user>:<api-token> "https://<jenkins>/job/margbooks-tia/buildWithParameters?ENVIRONMENT=qa&DEPLOYED_REPOS=web%3D<sha>"`.

**Promotion gate.** The build is SUCCESS only on GO. With `REMAINING=async` the build keeps running the Tier 4
wave after the final report. A promotion job that must not wait for it can read the archived
`report-final/verdict.txt` (Copy Artifact plugin), or the trigger can pass `REMAINING=skip` and leave Tier 4 to a
nightly `MODE=full` build.

**Run locally (no browser).** Clone the app repos, then:

```bash
python backend/ci/tia/detect_changes.py --repo web=../newmarg-webangular20:<base>..<head> --out out/changes.json
python backend/ci/tia/impact.py --changes out/changes.json --out out/impact.json
python backend/ci/tia/select_tests.py --impact out/impact.json --shards 5 --out out/manifest.json
python backend/ci/tia/shard.py --manifest out/manifest.json --slots 1,2,3,4,5 --out out/shards
```

## 13. Jenkins setup (one time)

1. **Plugins:** Pipeline, Git, Credentials Binding, Lockable Resources, HTML Publisher, JUnit, Timestamper
   (Docker Pipeline only if you set `DOCKER_IMAGE`; Email Extension only for email).
2. **Agents:**
   - `tia-tools`: Python 3.11+ (`python3`, or `py -3` on Windows; override with env `TIA_PYTHON`) and git.
   - `playwright`: Node 22, git, and network access to MargBooks (books / gateway / accounts hosts). Linux or
     Windows; every command is a plain `python` / `node` / `npm` call, so the Jenkinsfile runs `sh` or `bat` as
     needed. Have at least N `playwright` executors free for a wave to run fully in parallel.
3. **Credentials:**

   | ID | Kind | What |
   |---|---|---|
   | `mb-qa-cred-1` … `mb-qa-cred-5` | Username with password | dedicated MargBooks CI logins (one per slot) |
   | `tia-app-repos` | Username with password | read-only token for the 3 app repos (user = `x-access-token` for GitHub, `x-token-auth` Bitbucket, `oauth2` GitLab) |
   | `tia-state-git` | Username with password | push access to this repo (branch `tia-state` only, if your host allows it) |
   | `tia-slack-webhook`, `tia-teams-webhook` | Secret text | optional |

4. **Lockable resources:** `tia-qa`, `mb-qa-cred-1` … `mb-qa-cred-5` (same names for `staging`).
5. **Job:** Pipeline → *Pipeline script from SCM* → this repo, Script Path `backend/ci/jenkins/Jenkinsfile`. Run it once
   by hand so Jenkins learns the parameters. Then edit the `TODO` lines at the top: environment URLs and app-repo
   clone URLs.
6. **Script approval:** the pipeline uses only standard steps; no in-process script approval should be needed. If
   your Jenkins asks, approve `currentBuild.startTimeInMillis`.
7. **Results per build:** *TIA partial report* / *TIA final report* (HTML Publisher links), JUnit trend (final),
   artifacts `out/` (plan, manifest, impact), `res-<wave>-<slot>/` (Playwright HTML, traces, videos,
   screenshots), `report-<stage>/`.
