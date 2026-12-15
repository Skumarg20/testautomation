#!/usr/bin/env bash
# Test Studio - deploy or update on the server (Docker, compose project "teststudio").
#
# Run it from the git checkout on the server (e.g. ~/teststudio):
#
#   ./deploy.sh                    pull the latest code, back up, rebuild, restart, check health
#   ./deploy.sh --no-pull          deploy the code as it is in this folder (no git pull)
#   ./deploy.sh --branch NAME      pull this branch (default: the branch checked out)
#   ./deploy.sh --sync-cases       also bring the built-in test cases (test-cases/library, test-cases/trades, ...) and
#                                  backend/locators/ in the code into the Studio (they live in Docker volumes; a rebuild alone
#                                  does not update them). A file the team changed in the Studio is never overwritten:
#                                  it is listed and skipped.
#   ./deploy.sh --skip-backup      no backup before the restart (not recommended)
#   ./deploy.sh --yes              don't ask (also when tests are running: the restart stops them)
#   ./deploy.sh --help
#
# What it never touches: the team's data. Users, run history, settings, saved tests, the key that encrypts the
# MargBooks passwords are in Docker volumes (data, testcases, locators, ...), and the secrets in
# backend/deploy/docker/studio.env (chmod 600, never in git).
#
# Steps: checks -> git pull --ff-only -> are tests running? -> backup (backend/deploy/backup.py, in the "backups" volume)
#        -> docker compose build + up -d -> wait for /healthz -> [--sync-cases] -> write DEPLOYED_COMMIT.
set -euo pipefail

cd "$(dirname "$0")"
ROOT="$(pwd)"
COMPOSE_DIR="$ROOT/backend/deploy/docker"
CONTAINER="teststudio"
HEALTH_WAIT=120            # seconds to wait for the new container to answer /healthz

PULL=1; YES=0; BACKUP=1; SYNC=0; BRANCH=""
while [ $# -gt 0 ]; do
  case "$1" in
    --no-pull)     PULL=0 ;;
    --yes|-y)      YES=1 ;;
    --skip-backup) BACKUP=0 ;;
    --sync-cases)  SYNC=1 ;;
    --branch)      shift; BRANCH="${1:-}"; [ -n "$BRANCH" ] || { echo "--branch needs a name" >&2; exit 2; } ;;
    -h|--help)     sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)             echo "Unknown option: $1 (see ./deploy.sh --help)" >&2; exit 2 ;;
  esac
  shift
done

say()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m!!\033[0m  %s\n' "$*" >&2; }
die()  { printf '\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }
ask()  { [ "$YES" = 1 ] && return 0; read -r -p "$1 [y/N] " a; [ "$a" = "y" ] || [ "$a" = "Y" ] || [ "$a" = "yes" ]; }
running() { docker ps --format '{{.Names}}' | grep -qx "$CONTAINER"; }
# /healthz from inside the container: {"ok":true,"running":N,"waiting":N,...} (counts only, no names)
health() {
  docker exec "$CONTAINER" python -c "import json,urllib.request; d=json.load(urllib.request.urlopen('http://127.0.0.1:8778/healthz', timeout=8)); print(d.get('running',0), d.get('waiting',0))" 2>/dev/null
}

# The project's folders were rearranged on 2026-12-15 (deploy/ -> backend/deploy/ ...). The secrets next to the compose
# file are not in git, so a pull leaves them in the old folder: move them to the new one (never over an existing file).
migrate_secrets() {
  for f in studio.env .env; do
    if [ -f "$ROOT/deploy/docker/$f" ] && [ ! -e "$COMPOSE_DIR/$f" ] && [ -d "$COMPOSE_DIR" ]; then
      mv "$ROOT/deploy/docker/$f" "$COMPOSE_DIR/$f" && say "Moved deploy/docker/$f -> backend/deploy/docker/$f"
    fi
  done
  rmdir "$ROOT/deploy/docker" "$ROOT/deploy" 2>/dev/null || true
}

# ---------------------------------------------------------------- checks
command -v git >/dev/null    || die "git is not installed"
command -v docker >/dev/null || die "docker is not installed"
docker compose version >/dev/null 2>&1 || die "'docker compose' (v2) is not available"
[ -d .git ] || die "$ROOT is not a git checkout. See DEPLOY_GUIDE.txt (one-time setup) to turn it into one."
migrate_secrets
[ -f "$COMPOSE_DIR/docker-compose.yml" ] || die "backend/deploy/docker/docker-compose.yml is missing"
if [ -f "$COMPOSE_DIR/studio.env" ]; then
  perm="$(stat -c '%a' "$COMPOSE_DIR/studio.env" 2>/dev/null || echo '')"
  [ "$perm" = "600" ] || warn "backend/deploy/docker/studio.env should be chmod 600 (it is $perm): chmod 600 backend/deploy/docker/studio.env"
else
  warn "backend/deploy/docker/studio.env is missing: the MargBooks login and AI keys must then be set in the Studio's Settings."
fi
if git ls-files --error-unmatch backend/deploy/docker/studio.env >/dev/null 2>&1; then
  die "backend/deploy/docker/studio.env is tracked by git - it holds secrets. Remove it from git first."
fi

# ---------------------------------------------------------------- code
OLD_COMMIT="$(cat DEPLOYED_COMMIT 2>/dev/null || true)"
if [ "$PULL" = 1 ]; then
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    warn "This folder has local changes to tracked files - not pulling (deploying the folder as it is):"
    git status --short --untracked-files=no >&2
    ask "Deploy these local changes?" || die "Stopped. Commit/stash them, or use 'git checkout -- .' to drop them."
  else
    if [ -n "$BRANCH" ] && [ "$(git rev-parse --abbrev-ref HEAD)" != "$BRANCH" ]; then
      say "Switching to branch $BRANCH"
      git fetch origin "$BRANCH"
      git checkout "$BRANCH"
    fi
    say "git pull --ff-only ($(git rev-parse --abbrev-ref HEAD))"
    git pull --ff-only || die "git pull failed (the branch has diverged?). Fix it by hand, then run again."
    migrate_secrets
  fi
fi
NEW_COMMIT="$(git rev-parse --short HEAD)"
say "Deploying $NEW_COMMIT: $(git log -1 --format=%s | cut -c1-100)"
if [ -n "$OLD_COMMIT" ] && [ "$OLD_COMMIT" != "$NEW_COMMIT" ] && git cat-file -e "$OLD_COMMIT^{commit}" 2>/dev/null; then
  say "Changes since the last deploy ($OLD_COMMIT):"
  git log --oneline "$OLD_COMMIT..HEAD" | head -20 | sed 's/^/      /'
fi

# ---------------------------------------------------------------- tests running?
if running; then
  if h="$(health)"; then
    set -- $h
    if [ "${1:-0}" -gt 0 ] || [ "${2:-0}" -gt 0 ]; then
      warn "The Studio has ${1} test run(s) running and ${2} waiting. The restart stops them."
      ask "Restart anyway?" || die "Stopped. Run again when the runs have finished (or with --yes)."
    fi
  else
    warn "The running Studio does not answer /healthz (it will be restarted anyway)."
  fi
fi

# ---------------------------------------------------------------- backup
if [ "$BACKUP" = 1 ]; then
  if running; then
    say "Backup (database, test cases, locators, settings, key) -> backups volume"
    # the running container may still be of the layout before 2026-12-15 (deploy/backup.py)
    docker exec "$CONTAINER" sh -c 'if [ -f backend/deploy/backup.py ]; then exec python backend/deploy/backup.py; else exec python deploy/backup.py; fi' \
      || die "Backup failed - not deploying. (--skip-backup to force)"
  else
    warn "The Studio container is not running: no backup made (first install?)."
  fi
else
  warn "No backup (--skip-backup)."
fi

# ---------------------------------------------------------------- build + restart
say "docker compose build"
( cd "$COMPOSE_DIR" && docker compose build -q )
say "docker compose up -d"
( cd "$COMPOSE_DIR" && docker compose up -d )

say "Waiting for the Studio to answer (up to ${HEALTH_WAIT}s)"
ok=0
for _ in $(seq 1 $((HEALTH_WAIT / 3))); do
  if health >/dev/null; then ok=1; break; fi
  sleep 3
done
if [ "$ok" != 1 ]; then
  warn "The Studio did not answer /healthz. Last log lines:"
  docker logs --tail 40 "$CONTAINER" >&2 || true
  die "Deploy of $NEW_COMMIT is not healthy. Roll back: git checkout $OLD_COMMIT && ./deploy.sh --no-pull --skip-backup"
fi

# ---------------------------------------------------------------- built-in test cases / locators (optional)
# For each file in the code: copy it into the container when the Studio has no copy, or its copy is still the one of
# the last deploy. A copy the team changed in the Studio (an approved feedback fix, a learned locator) is kept.
if [ "$SYNC" = 1 ]; then
  say "Bringing built-in test cases and locators into the Studio"
  copied=0; same=0; kept=0
  while IFS= read -r f; do
    case "$f" in test-cases/saved/*) continue ;; esac       # the team's saved tests: never from git
    inbox="$(docker exec "$CONTAINER" sh -c "cat '/app/$f' 2>/dev/null | sha1sum" | cut -d' ' -f1)"
    new="$(sha1sum < "$f" | cut -d' ' -f1)"
    empty="$(printf '' | sha1sum | cut -d' ' -f1)"
    if [ "$inbox" = "$new" ]; then same=$((same + 1)); continue; fi
    old=""
    # the file at the last deploy; before 2026-12-15 it was in testcases/ or locators/
    of="$f"; git cat-file -e "$OLD_COMMIT:$of" 2>/dev/null || of="$(printf '%s' "$f" | sed -e 's#^test-cases/#testcases/#' -e 's#^backend/locators/#locators/#')"
    if [ -n "$OLD_COMMIT" ] && git cat-file -e "$OLD_COMMIT:$of" 2>/dev/null; then
      old="$(git show "$OLD_COMMIT:$of" | sha1sum | cut -d' ' -f1)"
    fi
    if [ "$inbox" = "$empty" ] || [ "$inbox" = "$old" ]; then
      docker exec "$CONTAINER" mkdir -p "/app/$(dirname "$f")"
      docker exec -i "$CONTAINER" sh -c "cat > '/app/$f'" < "$f"
      echo "      updated  $f"; copied=$((copied + 1))
    else
      echo "      KEPT     $f  (changed in the Studio since the last deploy - compare by hand)"; kept=$((kept + 1))
    fi
  done < <(git ls-files test-cases backend/locators)
  say "Test cases/locators: $copied updated, $same already the same, $kept kept (changed in the Studio)"
  [ -n "$OLD_COMMIT" ] || warn "No DEPLOYED_COMMIT from an earlier deploy: files that differ were kept, not overwritten."
fi

echo "$NEW_COMMIT" > DEPLOYED_COMMIT
say "Done: Test Studio runs $NEW_COMMIT."
docker ps --filter "name=^${CONTAINER}$" --format '      {{.Names}}  {{.Status}}'
