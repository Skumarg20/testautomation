# Test Studio – API contract (backend/ui_studio/server.py, port 8778)

All bodies and replies are JSON unless stated. Errors: `{"error": "plain words"}` with HTTP 400/404.
A failed CALL always has an HTTP status of 400 or more (the page treats only those, and replies that are not JSON, as
failed calls). A job status reply is HTTP 200 also when the JOB failed: `{"state": "failed", "error": "why"}`; the page
reads it as data and shows the reason (frontend/web/tests/api-contract.mjs, backend/tests/unit/test_record_prepare_contract.py).
Never answer a failed call with HTTP 200 + `error`: the page would take it as data.
The UI is the single file `backend/ui_studio/app.html`; it is the mockup `Test_Studio_Mockup_final.html`
with the simulated logic replaced by calls to this API. Layout, CSS, wording and flow stay the same.

## Pipeline (same for Record and Write)

```
Record (codegen)  ─┐
                   ├─> script (.spec.ts text) -> Verify -> Confirm changes -> Replay -> AI auto-fix -> Save
Write (plain text)─┘   (Write: lines -> Generate code)
```

The script text is the working artifact. The runner is the project's existing YAML step runner
(`backend/framework/step_runner.py`), so Replay converts the script to YAML steps (`script_steps.py`),
runs them, and Save writes BOTH `test-cases/saved/<id>.yaml` and `<tests dir>/<module>/tc-nnn-slug.spec.ts`.

## Endpoints

### GET /api/state
```
{ "env": {"name","app_url","company","user"}, "trade": "Pharma Agent"|"",
  "modules": ["Sale",...], "users": ["Ajay Rai",...],
  "ai": {"provider","active":bool,"mode":"local_first|always|never","limit":200000,"used":41200},
  "memory": {"learned_on":"13-Nov-2026"|null,"screens":N,"fields":N,"trade":"..."},
  "kpis": {"tests":N,"testers":N,"runs":N,"pass_rate":N|null},
  "allow_writes": bool }
```

### Settings
- `GET /api/settings` -> `{url,login_url,user,has_password,company,trade_mode,trade_options:[...],
   bulk:{party,item,batch,qty,shot}, codegen_cmd, out_dir, ai_mode, token_limit, fix_attempts, allow_writes, test_company:bool}`  (never the password)
- `POST /api/settings` same fields (+`password` only when changed) -> `{ok:true}`. Server mode, a QA (not an admin):
  only `bulk, codegen_cmd, out_dir, ai_mode, token_limit, fix_attempts` are saved; a changed `url, company, trade_mode,
  allow_writes, test_company`, `user` or `password` is 403 (the same values as stored are accepted and ignored)
- `POST /api/settings/test-login` -> `{ok:bool, message}` (runs `framework.auth` as a subprocess, 60 s)

### Memory ("Learn the app")
- `GET /api/memory?screen=&q=` -> `{"screens":["Sale Bill",...],"rows":[{"screen","field","kind","stab":0-100,
   "loc":{"primary":"[formcontrolname=\"x\"]","fcn","id","css","xpath"},"aliases":[...],"taught":[...]}], "total":N}`
- `POST /api/learn/start` `{}` -> `{job}`; `GET /api/learn/status?job=&since=N` ->
  `{"state":"running|done|failed","steps":[{"k":"login|trade|backup|cr|menu|crawl","state":"todo|doing|done","hint":"..."}],
   "log":"text since N","next":N}`
- `POST /api/learn/restore` -> `{job}` (same status endpoint)
- `POST /api/code/read` `{web, api}` -> `{ok, message, elements, routes}`

### Write
- `POST /api/write/check` `{lines:[...]}` ->
  `{"results":[Line,...], "ok":N, "bad":N, "palette":["Log in",...], "screen":"Sale Bill"|null}`
  Line = `{"status":"ok|bad|note|empty","kind":"login|open|pick|search|item|fill|click|verify|wait|bulk",
  "screen","route","note","why","term","fixes":["Field name"],"sugg":["Open Sale Bill"],"ai":bool,
  "field":Field|null,"value","qty","extras":[{"field":Field,"value"}],"what","secs","count","items","learned":bool}`
  Field = `{"name","sel","xpath","kind","stab"}`.  Free, local, 0 tokens. Call debounced on every edit.
- `POST /api/write/ai` `{line,screen}` -> `{"ok":true,"rewrite":"Set Rate to 50","tokens":N,"cached":bool}` or
  `{"ok":false,"msg":"AI could not map this line..."}`. Only when no local suggestion; answer already checked against memory.
- `POST /api/write/teach` `{term,screen,field}` -> `{ok:true}` (applies to everybody)
- `POST /api/write/generate` `{name,module,author,lines}` -> `{"code":"...","actions":N,"file":"written.spec.ts"}`
  Refuses (400) when any line is red.

### Record
- `POST /api/record/start` `{url, reuse_login:bool}` -> `{"session":"abc","command":"npx/py ..."}`
- `GET /api/record/feed?session=&since=N` -> `{"state":"recording|stopped|failed","actions":[{"n":1,"text":"Clicked User ID"}],"next":N,"message"}`
- `POST /api/record/stop` `{session}` -> `{"code":"...","actions":N}`

### Verify / Replay / Save (shared)
- `POST /api/verify` `{code, src:"record|written"}` ->
  `{"findings":[{"id","sev":"Must fix|Should fix|Nice to have","src":"Local check|Project rules|App memory|AI",
  "tokens":N,"title","why","old":["line"],"neu":["line"]}],"tokens":{"local":N,"ai":N}}`
- `POST /api/verify/apply` `{code, ids:[...]}` -> `{"code":"..."}`  (ids applied in order; "Skip" is client-side)
- `POST /api/replay` `{code, src, name, module, author}` -> `{"job":"r1"}`. `src: "record"`: a recorded script runs AS RECORDED in Playwright (`direct.py`, `test-scripts/lib/studioDirect.ts`); no fix is tried by itself (`max` 0), the failure comes back at once (`err.direct`, `err.before_script`)
- `GET /api/replay/status?job=` ->
  `{"state":"queued|running|fixing|passed|failed","attempt":1,"max":3,"aiFixes":0,
    "steps":[{"text","status":"todo|doing|ok|bad|skip","secs"}],
    "err":null|{"plain","err","lineText","fixText"},"code":"(current code, changes when AI fixed it)",
    "fixedLines":["..."],"tokens":{"local":N,"ai":N},"giveUp":bool,"log":"..."}`
- `POST /api/replay/retry` `{job, code?}` -> same as replay (code: the script as it is in the editor now)
- `POST /api/replay/hint` `{job, code, hint}`: Fix with AI on the QA's request; for a recorded script the note may be empty
- `POST /api/record/companies` `{kind: "list"}` or `{kind: "create", name, bustype}` -> `{job}`; `GET /api/record/companies/status?job=` -> `{state, log, error, companies, result, screen}`; `GET /api/record/companies/cached` -> `{companies, at}` (30 min); `POST /api/record/companies/stop` `{job}`
- `POST /api/me/margbooks` `{user, password, url}`: url = the MargBooks server this QA tests on ('' = the shared environment)
- `POST /api/save` `{code, name, module, priority, description, author, source:"record|written", lines?:[...]}` ->
  `{"id":"TC-006","yaml":"path","spec":"path"}`  (module, name, author required)

### Tests, Run, Reports
- `GET /api/tests` -> `{"tests":[{"id","name","module","author","date","type":"written|recorded|builtin","steps":N,"bad":N,"lines":[...]|null,"editable":bool}]}`
- `GET /api/tests/open?id=` -> `{"id","name","module","author","lines":[...],"code"}`  (written cases reopen in Write)
- `POST /api/tests/save-draft` `{id|null,name,module,author,lines}` -> `{"id"}`
- `POST /api/run` `{ids,video,shots,bugpack,stop_first}` -> `{"run_id"}`
- `GET /api/run?id=` -> `{"state","title","total","done","steps":[{"text","status","secs"}],"current":{"id","name"},
   "results":[{"test","result","passed","total","err","failAt"}],"seconds"}`
- `GET /api/runs` -> `{"runs":[{"id","test","name","module","author","at","passed","total","result","err","failAt"}],
   "kpis":{"runs","passed","failed","testers"}}`
- `GET /api/runs/detail?id=` -> `{"run":{...},"steps":[{"text","status"}],"files":{"video":bool,"trace":bool,"screens":[{"name","url"}]}}`
- Downloads (raw files, `Content-Disposition: attachment`):
  `GET /api/download?kind=recorder|spec|report|trace|video|bugpack&id=<run or test id>`

### Misc
- `GET /api/tokens` -> `{"month":N,"limit":N,"by_feature":{...}}`

## Additions made while building the backend

- Verify findings may carry `"manual": true`: the rule found a problem but has no safe automatic replacement
  (Confirm change does nothing; the tester edits the line). Also top-level `"ai_note"` when AI was skipped, with the reason.
- `GET /api/runs/file?id=<run>&name=<png>` serves a run's screenshot (the `url` in `/api/runs/detail`).
- `GET /api/run` on a run that could not start returns `"state":"error"` and the reason in `"title"` / `"log"`.
- Unknown API paths return JSON `{"error":"not found"}` with 404.
- Settings `trade_options` is a list of `{value,label}`; `trade_mode` is stored but the runner still auto-detects the trade.

### Forgot password (team mode)
- `POST /api/auth/forgot` `{email}` (no login needed) -> the same `{ok, message}` for every e-mail. Known, enabled
  account: the request shows on Users (`GET /api/users` -> `reset_asked: {at, mail_error}`); with Mail set, a one-time
  link (2 hours) is mailed, built from Mail's *Studio address* (never from the request's Host). Limits: one request
  per e-mail in 10 minutes, 5 per address in an hour.
- `POST /api/mail` (admin) `{host, port, security: starttls|ssl|none, user, password?, sender, studio_url}`;
  `POST /api/mail/test` (admin) `{to?}` sends a test mail (default: the admin). The mail password is stored encrypted.

## Script Fixer agent (fixer.py)

A recorded script failed on replay. The agent fixes it end to end and learns from every fix.

| Method | Path | Body / query | Returns |
|---|---|---|---|
| POST | `/api/fixer/start` | `{job, code?, hint?}` (a failed replay) | `{run}` |
| GET | `/api/fixer/status` | `?run=` | `{state: running/passed/gave_up/stopped/error, log[], code, diff, edits, replays, tokens, learned[], why}` |
| POST | `/api/fixer/stop` | `{run}` | `{ok}` |
| POST | `/api/fixer/feedback` | `{run, accepted}` (only when passed) | `{ok, code}`. Accept: the replay job gets the fixed code and counts as passed. |
| GET | `/api/fixer/patterns` | | `{patterns[]}`: learned fixes with wins, losses, score, retired |

Order of work:
1. Learned patterns (table `fix_patterns`). They cost nothing. The agent picks one by Thompson sampling on wins and losses, and it gets a win when the replay gets past the line.
2. Claude (`FIXER_MODEL`, default `claude-opus-5-5`). It works in a tool loop: look_at_screen (screenshot + elements), read_script, app_knowledge, edit_script (with guard rails), run_replay, give_up.
3. When the replay passes, every change becomes a pattern with one win. Accept adds 1 win; Reject adds 2 losses. A pattern with 3+ losses and a score under 0.3 is retired.
4. Verify rule `learned` uses patterns with 2+ wins and a score of 0.75+ before any replay.

Limits: `FIXER_MAX_REPLAYS` (8) and `FIXER_MAX_TURNS` (40) per run. There is no monthly token limit: tokens are logged as feature `fixer` and are not counted against `token_limit`.
