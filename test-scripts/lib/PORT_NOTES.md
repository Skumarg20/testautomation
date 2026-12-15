# test-scripts/lib — port notes (Python runner -> TypeScript @playwright/test)

Behaviour spec: `artifacts/pw_port/python_runner_spec.md`. Contract with the converter: `artifacts/pw_port/API.md`.

## Modules

| file | ported from |
|---|---|
| `config.ts` | `backend/config/settings.py` (.env reader + `_clean`, `backend/config/environments.json` override, STUDIO_RUN_CREDS) |
| `errors.ts` | the exception classes of step_runner / safety / control_room / test_env / auth / pages |
| `js.ts` | the in-page scripts, verbatim (GUARD_JS, TOAST_JS, TRACK_JS, IDLE_JS, SCAN_JS, FIND_CARD_JS, KIND_JS, CONFIG_FIELDS_JS, NEAR_LABEL_JS, ...) |
| `settle.ts` | `net_wait.py` (settle / wait_idle), `page_ready.py` (wait_ready) |
| `safety.ts` | `safety.py`, `netguard.py`, `auth.on_dialog` (context arming, guarded click, popups, safe clear, toasts) |
| `locators.ts` | `base_page.py` `_to_locator` / `find` / `is_visible` + the registry `backend/locators/margbooks.yaml` |
| `basePage.ts` | `BasePage.click / fill (+_retype_number, _finish_in_lookup) / goto / wait_for_text / page_has_text / screenshot` |
| `render.ts` | `StepRunner.render`, `data_factory.resolve`, `test_env.rebase_dates` (run-time part) |
| `qaCompany.ts` | `qa_company.py` (lists read at run time, header, guard, switch) |
| `crApi.ts`, `controlRoom.ts` | `cr_api.py`, `control_room.py` (quick path, open, scan, pick, set, save, read back, Configure windows, row cache) |
| `testEnv.ts` | `test_env.prepare_company / apply_values / restore_baseline` |
| `screens.ts` | `screens.open_screen`, `nav.py` |
| `transactionForm.ts` | `backend/pages/transaction_form.py`, `backend/pages/lookup.py`, `backend/pages/form_profile.py`, the barcode line of `backend/pages/sale_bill_page.py` |
| `auth.ts` | `auth.login`, `session_store.py`, `browser.fit_window` |
| `app.ts` | `StepRunner` (wrapper 0.4/0.5, all actions of section H, clean-up, settings put-back) |
| `fixtures.ts` | the Studio's per-test flow (EX): one sign-in per worker, `ensure_neutral`, put-back in teardown |

Data is never copied into TS: `data/screens.json`, `data/locators.json`, `data/form_fields.json` are written from
the Python sources by `test-scripts/tools/export_data.py`. Regenerate after changing `backend/framework/screens.py`,
`backend/pages/form_profile.py` or `backend/locators/margbooks.yaml`:

    .venv/Scripts/python test-scripts/tools/export_data.py

The QA company list is read at run time from `backend/framework/qa_company.py` (TRADES, parsed), `backend/config/qa_company_ids.json`
and the added-companies file (`$STUDIO_EXTRA_COMPANIES` / `<dir of $STUDIO_DB>/extra_companies.json` /
`backend/config/extra_companies.json`). The quick Control Room path reads `backend/config/cr_api_map.json`; baselines
`backend/config/qa_baseline/*.json`.

## Deliberate differences

* **Clean-up without a step list.** Python knows all steps up front; a spec does not. So: in a spec file that has
  `app.cleanup(` anywhere, a failing step records the failure and does not throw; later normal steps do nothing,
  later cleanup blocks run in order and the first failing cleanup step stops the clean-up (`CLEANUP STOP`); the
  fixture teardown then raises the first failure (after the settings put-back). In a file without cleanup blocks
  the error is thrown at the step (normal Playwright location). Same outcome as `_cleanup_after_failure`.
* **Skips / blocked.** TradeMismatch, ModuleNotEnabled, SettingLocked, FeatureOff -> `testInfo.skip()` (the Studio
  shows them as skipped). EnvironmentNotReady -> the test FAILS with message `BLOCKED (environment): ...` and an
  annotation `blocked` (Playwright has no "blocked" status).
* **`_case_text`** ("does the test itself mention X?": pending order / loss / store / discount / stock words) is the
  lower-cased text of the spec FILE, not the JSON of the YAML steps (comments in the header count too).
* **One test = one fixture**: the cross-test deferral of the settings put-back (`defer_undo` / `carry`) is not
  ported: every test puts its settings back itself (the Python default when the next test is another company).
* **Login once per worker** (workers = 1): one context and one page for the whole run, as the Studio does; the
  company/screen stays as the previous test left it. Session reuse: Playwright storageState in `test-scripts/.auth/`
  (git-ignored) instead of `backend/config/sessions/`, same key (sha256 of user|host)[:20] and 8 h limit.
* **Headed by default** (`HEADLESS=true` for headless); the Python default is headless.
* **No per-test timeout** by default (like the Python runner: a killed test cannot put settings back). Set
  `PW_TEST_TIMEOUT_MS` to have one. The worker sign-in fixture has 10 minutes.
* **QA company list** also includes the names in `backend/config/qa_company_ids.json` (the brief asked for it; today they
  are the same 16 names as TEST_COMPANIES).
* `{{party_name}}` uses a small built-in surname/kind list instead of Faker en_IN `company()` (no npm dependency);
  shape kept: `QA_<name[:20]>_<stamp>`.
* `readValue(sel, name)` stores under `saveAs || name || 'value'` (Python: `save_as or value or "value"`).
* `clickSubmenuPlus` clicks the "+" ElementHandle after closing a popup, but without `assert_safe` (that helper takes
  Locators here; the "+" of a menu row is never a delete button).
* The Organisation List pick at sign-in (only used when the login lands there) tries click and double click, not the
  JS-dispatch / inner-element / exact-text fallbacks of `_pick_organisation`.

## Quirks kept on purpose (see spec)

* After the first optional step the page default timeout is 60 s for the rest of the test.
* `role=x:Name` is not exact; `is_visible(timeout=...)` checks are immediate (`ifText`, `unlessText`, popups).
* `{{unknown}}` renders as `None`; `{ctx.missing}` as ``.
* `assert_no_text` fails on a toast with that text shown in the last 15 s.
* `fill('')` in the Create Patient window (the only place the Python uses it).

## Not ported yet (and why)

* **Self-healing of unknown registry keys** (catalogue, code metadata, autolearn, AI heal) and registry promotion /
  rewriting: the cases use real selectors or the fixed `login.` / `nav.` keys; writing to the shared registry from a
  test run is not wanted. An unknown key fails with `LocatorNotFound` and the visible fields.
* **Test-data repair and re-run** (`test_data.repair` on EnvironmentNotReady with `.missing`): the test is reported
  BLOCKED with the missing names; no automatic restock + second run.
* **Actions not used by the converted cases**: open_menu, inspect_locator, upload, preview_text, sign_out,
  fill_header, require_setting, expect_trade, expect_no_field, add_item, retail_bill, expect_party_state,
  ensure_party, pick_batch, expect_column, expect_lines, bulk_sale_bills (close_popup is in the dispatcher but has
  no API method). `expect_field`'s summary lists header fields only (no ag-Grid columns).
* **Diagnostics**: click audit log, delete-confirmation report, event recorder, per-step Studio screenshots,
  `MB_NO_CAPTURE` shot copies, Control Room `CHANGED` report file, the login heartbeat / `_HostWatch` messages.
  Failures still get a screenshot (`fail_step_<n>_<epoch>.png` in `test-results/mb/<test>/`) and the step log is
  attached to every test (`mb-step-log.txt`).
* **STUDIO_BASELINE_EACH_TEST / carry**: baseline restore at useCompany is ported (prepareCompany), the carry from
  the previous test is not (see above).

## Checks done

* `npx tsc --noEmit -p .` clean (lib, config, all generated specs). `typescript` was added as a devDependency only
  for this check (no runtime dependency).
* `npx playwright test --list` lists 1516 tests (1515 converted + `tests/_smoke/smoke.spec.ts`).
* Offline checks of the pure parts (templating incl. `{ctx.x±N}` padding/commas, date rebasing, row picking,
  config paths, company list, registry, screen markers) and of the clean-up / optional / skip-from-teardown
  semantics passed on `about:blank` (scratch spec, removed).
* NOT run against the live app (owner's decision: he runs the tests himself). The smoke test
  (`npx playwright test tests/_smoke`) is the first thing to run; its log must show `SETTING BACK Show Printer List`.

## Deliberate differences added 11-Dec-2026 (speed, after live runs)
- After an optional step the page timeout goes back to DEFAULT_TIMEOUT_MS (Python: 60 s for the rest of the test).
- Optional click pre-check 1.5 s (Python 2.5 s).
- A popup row that is not drawn is searched for in the popup's Search box first, then scrolled to.
- Baseline settings that will not go back are remembered in test-scripts/.auth/stuck-settings.json and not tried again.
- A company is selected afresh the first time a run opens it (the saved sign-in carries an old settings cache).
- Every step logs its time.
