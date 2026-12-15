# Scenario and spec notes from the old Python e2e project

`e2e_scenarios/` (scenario tables: case id, steps, expected, business rules, "Live facts") and `../e2e_specs/`
(test plans with routes, screen ids, grid col-ids) come from the Python test project that lived in
`e2e_scripts/` (a copy of ai-projects `margbooks-test-automation/e2e`, commit c234577). That project was removed
on 2026-12-15; these notes were kept because many test cases cite them as their source.

Old citation → file now:

| Cited as | Read |
|---|---|
| `e2e_scripts/scenarios/<name>.md`, `e2e_scripts <name>.md`, `e2e_scripts:<name>.md` | `knowledge/e2e_scenarios/<name>.md` |
| `e2e_scripts specs/<name>.md`, `e2e_scripts/specs/<name>.md` | `knowledge/e2e_specs/<name>.md` |
| `e2e_scripts/pages/...py`, `e2e_scripts/tests/...py` (page objects, Python tests) | not kept here: `git log -- e2e_scripts` (before 2026-12-15) or the backup zip |

Treat them like the other knowledge files: written from code-kb and earlier live runs, so check against the
live app before asserting.
