# Test Studio: deploying it for the QA team (server mode)

One machine runs the Studio. QAs open it in the browser, log in with their own Studio account, and run tests with
**their own MargBooks login**. Nothing needs to be installed on a QA's PC, except for recording (see 7).

## Quick deploy (5 steps)

On the server (Windows 10/11 or Server 2019+, Python 3.12, from an **Administrator** command prompt):

1. **Code:** `git clone <repo> D:\TestStudio` (or copy the folder), then `cd D:\TestStudio`.
2. **Install:** `backend\deploy\install.bat`. It installs the exact tested libraries (`backend\deploy\requirements-lock.txt`) and
   Chromium, the Python-scripts environment, asks the **first admin's e-mail** and password, opens the firewall port
   (8778) and installs the **TestStudio** Windows service if NSSM is present (`backend\deploy\service.bat`), then runs the
   pre-flight check.
3. **App under test:** if the check says it is missing, run `studio.bat` once on the server, open
   Settings > App under test (MargBooks URL, login, company, *Allow tests that create or change data*), Save, close.
4. **Check:** `.venv\Scripts\python -m ui_studio.preflight` must say **READY** (0 fail). Fix each FAIL line it shows.
5. **Team:** open `http://<server>:8778`, log in with the admin e-mail, set your own MargBooks login in Settings,
   then Team > Users & access > **+ Add user** for every QA and send them the message it shows (a one-time
   *set your password* link). Open the Studio by the server's network address so the link has that address.

Every day: `backend\deploy\backup.bat` (schedule it: `schtasks /create /tn "Test Studio backup" /sc daily /st 21:00 /tr
"D:\TestStudio\deploy\backup.bat"`). New version: `backend\deploy\update.bat` (backup, `git pull`, libraries, unit tests,
restart, check; nothing goes live when a test fails).

## Docker (Linux server behind Caddy) — what runs at https://radar.margbooks.com/testautomation

The Studio runs as its own compose project `teststudio` (`backend/deploy/docker/`): one container, its own volumes
(`data` = database + App-under-test settings + the key that encrypts saved MargBooks passwords, `testcases`,
`locators`, `artifacts`, `logs`, `backups`), port `127.0.0.1:8780` only. It joins Caddy's Docker network
(`CADDY_NETWORK`, default `codeheatmap_default`) so Caddy reaches it as `teststudio:8778`; nothing else is shared.

* First time: `cd ~/teststudio/deploy/docker && docker compose build`, then the first admin
  `docker compose run --rm -T --no-deps studio python -m ui_studio.accounts add you@margerp.net --admin --password-stdin`,
  then `docker compose up -d`. Add `backend/deploy/docker/Caddyfile.snippet` to the site block ABOVE the catch-all
  `handle`, `caddy validate`, then `docker exec <caddy> caddy reload --config /etc/caddy/Caddyfile` (graceful).
* New version: put the new code in `~/teststudio` (keep nothing else: the team's data is in the volumes), then
  `docker compose build && docker compose up -d` (about 10 s offline). Wait until no run is going
  (`curl http://127.0.0.1:8780/healthz` shows `"running": 0`): a restart ends the runs in progress.
* **Test cases and locators live in volumes**, filled from the image only the first time. A new version does NOT
  replace them (so tests the team saved are kept). When a release changes `test-cases/` or `locators/`, copy those
  files in: `docker cp ~/teststudio/testcases/library/sales.yaml teststudio:/app/testcases/library/sales.yaml`
  (per file), after a backup.
* Backup: `docker exec teststudio python backend/deploy/backup.py` (kept in the `backups` volume, 14 days; it includes
  the database, the settings, the team's test cases and the password key `secret.key`). Schedule it daily:
  `crontab -e` and add `0 21 * * * docker exec teststudio python backend/deploy/backup.py >> $HOME/teststudio-backup.log 2>&1`.
  Copy the backups off the server too (`docker cp teststudio:/app/backups ./studio-backups`): the volume is on the
  same disk.
* Speed: runs need CPU; the Studio container may use 16 CPUs / 32 GB (`STUDIO_CPUS`, `STUDIO_MEM_LIMIT`, set in
  `backend/deploy/docker/.env`): see *Capacity* below.
* Logs: `docker logs -f teststudio`. Health: `curl http://127.0.0.1:8780/healthz` (also the zombie count, the live
  screens open and a disk warning).
* **Run files kept** (`backend/ui_studio/retention.py`, once a day): the last 2 runs of each test keep their video,
  trace, screenshots and reports, counted per test whoever ran it (an older run keeps its one-line result; its files
  show as removed). A run named in a feedback / bug report is never deleted. `trace.zip` only for failed tests. Company
  openings, tools, replays, live fixes, script runs and recordings: 7 days. Everything: 30 days
  (`STUDIO_KEEP_RUN_DAYS`). Over 90% disk use (checked every hour) the oldest videos of passed tests go first and
  `/healthz` shows a warning. `logs/studio_access.log` rotates at 20 MB (3 old files kept); click tracking
  (`artifacts/track`) 30 days. `docker logs teststudio | grep retention` shows what went.
* Forgotten recordings (tab closed without Stop) close by themselves after 10 minutes without their page, or after
  90 minutes in any case (checked every minute; `docker logs teststudio | grep screens`).
* Stop / remove (data stays in the volumes): `docker compose down`. Undo Caddy: restore `~/Caddyfile.before-teststudio.*`.
* The server must reach the MargBooks URLs (books*.margbooks.com) — check with
  `docker exec teststudio python -c "import urllib.request;urllib.request.urlopen('https://books6.margbooks.com',timeout=15)"`.

### Capacity: 10 runs + 10 recordings at once (decided 2-Jan-2027)

**Where the settings go** (easy to get wrong):

* `backend/deploy/docker/.env` — docker compose reads it when `deploy.sh` runs `docker compose` in that folder (the
  same names exported in the shell that runs compose work too). `STUDIO_MAX_BROWSERS`, `STUDIO_MAX_RECORDINGS`,
  `STUDIO_KEEP_RUN_DAYS`, `STUDIO_MEM_LIMIT` and `STUDIO_CPUS` go **here**. Not in git, like studio.env.
* `backend/deploy/docker/studio.env` is only the container's `env_file` (MargBooks login, AI keys). The `environment:`
  block of docker-compose.yml sets `STUDIO_MAX_BROWSERS`, `STUDIO_MAX_RECORDINGS` and `STUDIO_KEEP_RUN_DAYS` from
  compose variables, and `environment:` wins over `env_file:`, so **those lines in studio.env are ignored** (3 / 3 / 30
  apply unless .env or the shell sets them). `STUDIO_MEM_LIMIT` and `STUDIO_CPUS` size the container itself: only
  compose reads them, in studio.env they do nothing.
* `STUDIO_MAX_RUN_SCREENS` (runs shown live) is not in `environment:`. Leave it unset: it follows
  `STUDIO_MAX_BROWSERS`, so every run gets a live screen.
* What compose will use, before a restart: `cd backend/deploy/docker && docker compose config | grep -nE
  'STUDIO_MAX|STUDIO_KEEP|mem_limit|cpus|shm_size|init'`.

| Setting | Where | Now | Step 1 | Step 2 (target) |
|---|---|---|---|---|
| `STUDIO_MAX_BROWSERS` (test runs at once) | `.env` | 3 | 6 | 10 |
| `STUDIO_MAX_RECORDINGS` (recording screens at once) | `.env` | 3 | 6 | 10 |
| `STUDIO_MAX_RUN_SCREENS` (runs shown live) | unset | = browsers | = browsers | = browsers |
| `STUDIO_MEM_LIMIT` | `.env` (compose default `32g`) | 32g | 32g | 32g |
| `STUDIO_CPUS` | `.env` (compose default `16`) | 16 | 16 | 16 |
| `shm_size` (browsers' shared memory) | docker-compose.yml | 4gb | 4gb | 4gb |

**Memory at full load (10 + 10):** 10 runs (browser, Playwright runner, live screen) about 12–13 GB; 10 recordings
(browser, recorder / Inspector, screen) about 14 GB; the Studio about 0.3 GB: **about 27 GB and 16–20 CPU cores** at
peak. The server has 62 GB and 32 cores; the other apps use about 16 GB (Radar's KB worker 8 GB, its database 6 GB)
and the UAT pool container up to 10 GB when it runs: 32 + 16 + 10 = 58 GB. It fits, only just when everything is busy
at once: better not run the UAT pool in a busy Studio hour, or lower its limit. `mem_limit` and `cpus` are upper
limits, not reserved memory.

Good to know before 10 + 10 is really usable: each run or recording needs its own MargBooks login (one session per
login, so 10 + 10 means 20 people each doing one thing), and two runs in a QA company of the same name still go one
after another until the run lock uses the company's MargBooks ID (section 8 of the 2-Jan-2027 plan).

**Roll out step by step (3 → 6 → 10):**

0. Deploy this version (`./deploy.sh`). It adds `init: true` (no zombies), 4 GB shared memory and the 32 GB / 16 CPU
   limits; the Studio still allows 3 + 3. Check:
   `docker inspect teststudio --format '{{.HostConfig.Init}} {{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.ShmSize}}'`
   shows `true 34359738368 16000000000 4294967296`, and after an hour of use `curl -s http://127.0.0.1:8780/healthz`
   shows `"zombies"` near 0 (193 after 90 minutes without init).
1. In `backend/deploy/docker/.env` set `STUDIO_MAX_BROWSERS=6` and `STUDIO_MAX_RECORDINGS=6`. Wait until no run is
   going (healthz `"running": 0`: a restart ends runs in progress), then `./deploy.sh --no-pull` (or
   `cd backend/deploy/docker && docker compose up -d`, which recreates the container with the new values). Check
   `docker exec teststudio env | grep STUDIO_MAX` and healthz `"max_browsers": 6` and
   `"screens": {"max_recording": 6, "max_run": 6, ...}`.
2. Watch a busy hour: `docker stats --no-stream teststudio` (about 16 GB at most at 6 + 6), `free -g` on the host,
   healthz (`zombies`, `screens`, `warnings`), and the live-screen lines of `logs/studio_access.log`
   (`docker exec teststudio grep 'screen end=' logs/studio_access.log | tail`: which side ended each connection,
   section 8).
3. All well: set 10 and 10 the same way and watch a busy hour again (about 27 GB at most).
   Roll back at any step: put the old numbers back in `.env` and `docker compose up -d`.

## 1. What the server needs

| | |
|---|---|
| OS | Windows 10/11 or Windows Server 2019+ (MargBooks passwords are encrypted with Windows DPAPI) |
| Python | 3.12 (`python --version`) |
| RAM | 2 GB + about 600 MB for every browser that may run at the same time (`STUDIO_MAX_BROWSERS`, default 3) |
| Disk | 10 GB+ for run screenshots / videos / traces (old ones are deleted after `STUDIO_KEEP_RUN_DAYS`, default 30) |
| Network | The server must reach the MargBooks URLs; QAs must reach the server's port (default 8778) |

## 2. Install (once)

1. Copy this project folder to the server, e.g. `D:\TestStudio` (or `git clone`).
2. Run `setup.bat` (makes `.venv`, installs the libraries and Chromium).
3. Start the Studio once in local mode (`studio.bat`) on the server, open **Settings > App under test**, and set
   the MargBooks URL, the company and *Allow tests that create or change data*. Writes are only ever allowed inside
   the QA test companies (the QA-company guard checks every save, whatever the setting).
4. Make the first Studio admin:

   ```
   .venv\Scripts\python -m ui_studio.accounts add you@margerp.net --admin --name "Your Name"
   ```

   From a script or a remote shell (no console), pipe the password in: add `--password-stdin`. Other commands:
   `reset`, `role <email> admin|qa`, `name <email> "Full Name"`, `email <old> <new email>`, `disable`, `enable`, `list`.

## 3. Start the server

```
studio-server.bat
```

It listens on `0.0.0.0:8778` and refuses to start until an admin exists. Settings (environment variables, set them
before the .bat or in the service):

| Variable | Default | Meaning |
|---|---|---|
| `STUDIO_MODE` | `server` (set by the .bat) | `local` = the single-PC Studio |
| `STUDIO_HOST` | `0.0.0.0` | address to listen on. Use `127.0.0.1` when a reverse proxy (HTTPS) is in front |
| `STUDIO_PORT` | `8778` | port |
| `STUDIO_MAX_BROWSERS` | `3` | browsers running at the same time on this machine |
| `STUDIO_MAX_RECORDINGS` | `3` | recording screens at the same time (Docker / Linux: recording inside the page) |
| `STUDIO_MAX_RUN_SCREENS` | = `STUDIO_MAX_BROWSERS` | runs shown live on the Run screen (Docker / Linux) |
| `STUDIO_SECURE_COOKIE` | off | set `1` when QAs reach the Studio over **HTTPS** (recommended) |
| `STUDIO_KEEP_RUN_DAYS` | `30` | run folders older than this are deleted; `0` keeps them forever (a folder younger than a day, of a run still going, or of a run named in a bug report is never deleted). Server mode also keeps only the last 2 runs of each test: Docker > *Run files kept* |
| `STUDIO_DB` | `backend\config\studio.db` | where users, sessions and run history are kept |

Health check for monitoring: `GET /healthz` or `HEAD /healthz` (no login) → `{"ok": true, "mode": "server",
"busy": n, "max_browsers": n, "running": n, "waiting": n, "zombies": n, "screens": {"recording": n, "run": n,
"max_recording": n, "max_run": n, "recordings": n}, "disk_used_pct": n, "warnings": [...]}`. Only counts: no usernames
or test names. `zombies`: finished processes nobody collected (near 0 with `init: true`; a warning from 100).
`screens.recording` counts recording, replay and company-creation screens, `screens.recordings` the recordings going.
`warnings` says when the disk of the run files is over 90% full (old videos of passed tests are then deleted).

### Run it as a Windows service (keeps running after logoff, restarts on boot)

With NSSM (https://nssm.cc):

```
nssm install TestStudio D:\TestStudio\.venv\Scripts\python.exe -m ui_studio.server
nssm set TestStudio AppDirectory D:\TestStudio
nssm set TestStudio AppEnvironmentExtra STUDIO_MODE=server STUDIO_HOST=127.0.0.1 STUDIO_SECURE_COOKIE=1
nssm set TestStudio ObjectName .\studio-svc <password>
nssm start TestStudio
```

**Important:** run the service as ONE fixed Windows account (`studio-svc` above). Saved MargBooks passwords are
encrypted for that account; if the account changes, every QA must enter their MargBooks password again
(Settings > My MargBooks login).

### HTTPS

Put a reverse proxy in front (IIS + URL Rewrite/ARR, nginx or Caddy) with your certificate, forward to
`http://127.0.0.1:8778`, keep the `Host` header (or send `X-Forwarded-Host`), set `STUDIO_HOST=127.0.0.1` and
`STUDIO_SECURE_COOKIE=1`. Open only the proxy's port (443) in the firewall. Without HTTPS, passwords cross the
network in clear text: use plain HTTP only on a trusted internal network.

## 4. Users

* **Admin**: Team > *Users & access*: add a user (their **e-mail address** is their login; name, first password, role), change a login e-mail, reset a password,
  disable a user (logs them out at once). The last admin cannot be disabled or demoted.
  Command line: `python -m ui_studio.accounts list | add | reset | disable | enable`.
* **Every QA, once**: log in, open **Settings > My MargBooks login**, enter their own MargBooks user id and
  password. Runs use it, so two QAs never log each other out. The password is stored encrypted; the field shows
  dots, and **Show** lets the person see their OWN saved password (never anyone else's, not even an admin's view;
  each look is written to the activity log as `mb_password_shown`). Change the Studio password in the same card.
* Roles: `qa` writes, records, runs, reads reports and may change the shared bulk data rules, recorder and AI usage
  settings. `admin` also changes App under test (the shared MargBooks URL, login, company, business type and the two
  switches: since 2-Jan-2027 the card is hidden from QAs and the server refuses their changes), runs Learn app / code
  reading / Python scripts, and manages users.
* 5 wrong passwords lock that login for 5 minutes. Sessions last 12 hours of inactivity.
* The session cookie is `SameSite=Lax` (2-Jan-2027; it was Strict, and the report link of a run mail, opened from the
  mail site, came without it: "Please log in" even when signed in). Opened without a session, such a link shows the
  login page and then the report. POSTs still need the Studio's own header and origin.

## 5. How runs are scheduled

Each run is a separate process with the QA's own MargBooks login. A run waits (the Run screen says why) when:

* all `STUDIO_MAX_BROWSERS` browsers are busy;
* the same MargBooks login is already running a test (a second login of one user logs the first one out);
* another run is in the **same company** (tests change that company's settings and data).

Waiting runs start first come, first served: when a browser, login or company frees up, the run that has waited
longest for it goes first.

The run timer counts only the time a test has a browser; the wait is shown next to it. After the last step the Run
screen says "Saving the video and the bug pack" while the trace and video are written. A QA can stop their own
run (**■ Stop run** on the Run screen; an admin can stop any run): tests that have not started are not run, the
running test stops at its next step and its clean-up steps and setting undo still run (the run process gets a stop
signal; it is ended by force only if it has not finished 4 minutes later). After a reload the Run screen picks the
run up again.

`GET /api/queue` (logged in) shows what is running and what waits. A QA sees only their own live runs; reports of
all runs are shared with the team. Admins see everything.

## 5b. Feedback from the team

Every QA can report a problem from where it happened; the details are added for them:

| Where | Button | Added automatically |
|---|---|---|
| Any screen | **Feedback** in the left menu > *+ Give feedback* | name, screen, environment |
| Run screen (a test failed / was not run) | *Report a problem* | test, run, failed step, error |
| Reports > a run | *Report a problem* | test, run, failed step, error, result |
| Test cases > a case | *Report a problem with this test case* | test, title |
| Record > replay failed | *Report a problem* | script line, error, AI fix |
| Record > Verify suggestion | *Wrong suggestion?* | the suggestion and its lines |
| Write > a line marked ✗ | *Studio is wrong?* | the line, module |
| Settings > My MargBooks login / App under test | *Login not working?* | (never the password) |

Kinds: app bug, test case wrong, Studio/runner problem, test data/company setup, login/access, suggestion.
Known MargBooks passwords are replaced by `***` before it is saved.

* **Admin**: the **Feedback** screen lists everything (filter by status, kind, text; *Only mine*), opens the run,
  the bug pack or the test, and sets a status (Open, In progress, Fixed, Won't fix) with a reply. The menu shows a
  red count of open feedback.
* **QA**: the Feedback screen shows their own feedback with the admin's status and reply.
* A test with open feedback shows **⚠ known issue** in Test cases and Run, and the run/case shows the last report,
  so others do not report it again.
* Stored in `backend\config\studio.db` (table `feedback`), included in the daily backup.

## 6. Backups

Back up daily: `backend\config\studio.db` (users, run history), `test-cases\`, `locators\`, `backend\config\qa_data.json`,
`backend\config\qa_baseline\`, `backend\config\environments.json`. Run screenshots/videos (`artifacts\studio\`) are optional.

## 7. Recording a test

The server's browser window is not on the QA's screen, so in server mode **Record** shows *Paste recorded code*:

1. On the QA's PC (Python + `setup.bat` once): `record.bat <URL>`, with the URL the Record screen shows (the app
   URL of the environment the Studio tests, Settings > App under test). With no URL, `record.bat` asks for it.
   Verify warns (and can fix) when the pasted code opens a different MargBooks address.
2. Test the screen by hand in the Chrome window; copy all code from the Playwright Inspector.
3. In the Studio: Record > paste > **Use this code** > Verify > Replay > Save, as before.

## 8. Logs and troubleshooting

* `logs\studio_access.log`: time, IP, user, method, path, status of every request (rotates at 20 MB, 3 old files kept).
* Live screens: one line per connection when it ends, `WS /api/replay/screen end=<why> secs=<s> down=<bytes>
  up=<bytes>` (`/api/record/screen` for a recording). `<why>` is what ended it first: the screen side
  (`screen-ended` = the screen closed it, `screen-reset:<errno>`, `send-to-screen-failed:<errno>`) or the page side
  (`send-to-page-failed:<errno>`, `page-gone`, `page-closed-<code>`, `read-from-page-failed:<errno>`). Before
  2-Jan-2027 `send-to-page-failed` was also written for screen-side errors.
* A run's own console output is in its run log (Run screen > log) and its bug pack.
* "Add your own MargBooks login first": the QA has not filled Settings > My MargBooks login.
* "Waiting: another run is using qa garment": normal; the run starts when the company is free.
* "Could not sign in": check the QA's MargBooks login (they can re-enter it), or the URL in App under test.
* After moving the server or changing the service account: QAs re-enter their MargBooks password.

## 9. Updating

Stop the service, replace the code (keep `backend\config\studio.db`, `backend\config\environments.json`, `test-cases\`, `locators\`,
`backend\config\qa_*`), run `setup.bat` if `requirements.txt` changed, run the unit tests
(`.venv\Scripts\python -m pytest backend\tests\unit -q`), start the service. The database is upgraded on first start.
