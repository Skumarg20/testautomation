"""Move test cases and runs saved in the Studio by one person to another Studio user (by email), in studio.db.

    python -m tools.rename_author --from Babu --to anuj.r@margbooks.net            (from backend/; shows only)
    python -m tools.rename_author --from Babu --to anuj.r@margbooks.net --apply    (changes, after a backup copy)

On the server (Docker):  docker exec teststudio python -m tools.rename_author --from Babu --to anuj.r@margbooks.net [--apply]
Matches the tests.author / runs.author / runs.run_by values equal to the name (any case) or to the username of a user whose
name is that name. The user accounts themselves are not changed or deleted.
It also changes the "Created by <name> | <date>" line of the cases in test-cases/saved (the team's own saved tests, which a
deploy never touches), so the Studio shows them as the new user's.
"""
from __future__ import annotations

import argparse
import re
import shutil
import sqlite3
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ui_studio import state  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="old", required=True, help="the name (or username) now on the tests, e.g. Babu")
    ap.add_argument("--to", dest="new", required=True, help="the email (username) of the Studio user to link them to")
    ap.add_argument("--apply", action="store_true", help="change the database (default: only show what would change)")
    a = ap.parse_args()
    if "@" not in a.new:
        print("--to must be the user's email (Studio username)")
        return 2
    path = Path(state.DB_PATH) if hasattr(state, "DB_PATH") else None
    with state.db() as c:
        path = path or Path(c.execute("PRAGMA database_list").fetchone()[2])
        olds = {a.old.strip().lower()}
        try:
            olds |= {str(u[0]).lower() for u in c.execute("SELECT username FROM users WHERE lower(name)=?", (a.old.strip().lower(),))}
            known = c.execute("SELECT name FROM users WHERE lower(username)=?", (a.new.lower(),)).fetchone()
        except sqlite3.OperationalError:
            known = None
        print(f"database: {path}")
        print(f"names to move: {sorted(olds)} -> {a.new} ({'a Studio user: ' + known[0] if known else 'NOT a user in this Studio yet'})")
        cols = {"tests": ["author"], "runs": ["author", "run_by"]}
        plan = []
        for t, cs in cols.items():
            have = {r[1] for r in c.execute(f"PRAGMA table_info({t})")}
            for col in cs:
                if col not in have:
                    continue
                q = f"SELECT count(*) FROM {t} WHERE lower(trim({col})) IN ({','.join('?' * len(olds))})"
                n = c.execute(q, sorted(olds)).fetchone()[0]
                plan.append((t, col, n))
                print(f"  {t}.{col}: {n} row(s)")
    saved = Path(state.ROOT) / "test-cases" / "saved"
    line = re.compile(r"^(\s*- ['\"]?Created by )(" + "|".join(re.escape(o) for o in sorted(olds)) + r")(\s*\|)", re.I | re.M)
    files = [f for f in sorted(saved.glob("*.yaml")) if line.search(f.read_text(encoding="utf-8"))]
    print(f"  test-cases/saved: {len(files)} case file(s) with 'Created by {a.old}'")
    if not a.apply:
        print("nothing changed (add --apply to change)")
        return 0
    bak = path.with_name(f"{path.stem}.before-rename-{time.strftime('%Y%m%d-%H%M%S')}{path.suffix}")
    shutil.copy2(path, bak)
    print(f"backup: {bak}")
    with state.db() as c:
        for t, col, n in plan:
            if n:
                c.execute(f"UPDATE {t} SET {col}=? WHERE lower(trim({col})) IN ({','.join('?' * len(olds))})", [a.new, *sorted(olds)])
        c.commit()
    for f in files:
        f.write_text(line.sub(lambda m: m.group(1) + a.new + m.group(3), f.read_text(encoding="utf-8")), encoding="utf-8", newline="\n")
    print("done")
    return 0


if __name__ == "__main__":
    sys.exit(main())
