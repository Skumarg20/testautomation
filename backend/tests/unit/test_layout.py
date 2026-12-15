"""The folder layout of 2026-12-15 (backend/, frontend/, test-cases/, test-scripts/) and the one-time move of what git
does not carry (database, settings, saved cases, recorded scripts) out of the old folders (config/layout.py)."""
import sqlite3

from config import layout
from config.settings import ROOT, settings


def test_the_project_root_and_the_four_parts():
    assert (ROOT / "backend" / "config" / "settings.py").is_file()
    assert (ROOT / "frontend" / "app.html").is_file()
    assert settings.TESTCASES == ROOT / "test-cases" and any(settings.TESTCASES.rglob("*.yaml"))
    assert (ROOT / "test-scripts" / "playwright.config.ts").is_file()
    assert settings.LOCATOR_FILE.is_file()
    # nothing of the code left in the old places
    for old in ("config", "framework", "pages", "ui", "ui_studio", "tools", "locators", "pw", "testcases", "tests_ts"):
        assert not (ROOT / old / "__init__.py").exists() and not (ROOT / old / "settings.py").exists(), old


def _old_layout(root):
    (root / "backend" / "config").mkdir(parents=True)
    (root / "test-cases" / "saved").mkdir(parents=True)
    (root / "test-scripts").mkdir()
    (root / "config" / "sessions").mkdir(parents=True)
    (root / "config" / "studio_settings.json").write_text('{"a": 1}')
    (root / "config" / "sessions" / "qa1.json").write_text("token")
    (root / "config" / "__pycache__").mkdir()
    (root / "config" / "__pycache__" / "settings.cpython-312.pyc").write_bytes(b"x")
    (root / "testcases" / "saved").mkdir(parents=True)
    (root / "testcases" / "saved" / "TC_090.yaml").write_text("- id: TC_090\n")
    (root / "pw" / "node_modules" / "@playwright").mkdir(parents=True)
    (root / "pw" / ".auth").mkdir(parents=True)
    (root / "pw" / ".auth" / "qa1.json").write_text("{}")


def test_what_git_does_not_carry_is_moved_to_the_new_folders(tmp_path):
    root = tmp_path / "proj"
    _old_layout(root)
    r = layout.migrate(root)
    assert (root / "backend" / "config" / "studio_settings.json").read_text() == '{"a": 1}'
    assert (root / "backend" / "config" / "sessions" / "qa1.json").read_text() == "token"
    assert (root / "test-cases" / "saved" / "TC_090.yaml").is_file()
    assert (root / "test-scripts" / "node_modules" / "@playwright").is_dir()
    assert (root / "test-scripts" / ".auth" / "qa1.json").is_file()
    assert not (root / "config").exists() and not (root / "pw").exists() and not (root / "testcases").exists()
    assert not r["kept"] and not r["busy"]
    assert layout.migrate(root) == {"moved": [], "kept": [], "busy": []}        # a second time: nothing to do


def test_a_file_in_both_places_is_never_overwritten(tmp_path):
    root = tmp_path / "proj"
    _old_layout(root)
    (root / "backend" / "config" / "studio_settings.json").write_text('{"new": 2}')
    (root / "backend" / "config" / "sessions").mkdir()
    (root / "backend" / "config" / "sessions" / "qa1.json").write_text("token")       # the same file: old copy goes
    r = layout.migrate(root)
    assert (root / "backend" / "config" / "studio_settings.json").read_text() == '{"new": 2}'
    assert (root / "config" / "studio_settings.json").read_text() == '{"a": 1}'           # kept for the user
    assert r["kept"] == ["config/studio_settings.json"]
    assert not (root / "config" / "sessions").exists()


def test_saved_studio_tests_point_at_the_new_recorded_folder(tmp_path, monkeypatch):
    root = tmp_path / "proj"
    (root / "backend" / "config").mkdir(parents=True)
    (root / "tests_ts" / "auth").mkdir(parents=True)
    (root / "tests_ts" / "auth" / "tc-001-login.spec.ts").write_text("test()")
    db = root / "backend" / "config" / "studio.db"
    con = sqlite3.connect(db)
    con.execute("CREATE TABLE tests (id TEXT, spec_file TEXT)")
    con.execute("INSERT INTO tests VALUES ('TC-001', ?)", (str(root / "tests_ts" / "auth" / "tc-001-login.spec.ts"),))
    con.execute("INSERT INTO tests VALUES ('TC-002', '')")
    con.commit(); con.close()
    monkeypatch.delenv("STUDIO_DB", raising=False)
    layout.migrate(root)
    new = root / "test-scripts" / "recorded" / "auth" / "tc-001-login.spec.ts"
    assert new.is_file()
    rows = dict(sqlite3.connect(db).execute("SELECT id, spec_file FROM tests").fetchall())
    assert rows == {"TC-001": str(new), "TC-002": ""}


def test_nothing_happens_in_a_project_without_old_folders(tmp_path):
    (tmp_path / "backend").mkdir()
    assert layout.migrate(tmp_path) == {"moved": [], "kept": [], "busy": []}


def test_the_recorder_folder_of_the_old_layout_means_the_new_one():
    from ui_studio import tests
    assert tests._is_old_default(str(ROOT / "tests_ts"))
    assert not tests._is_old_default(str(ROOT / "test-scripts" / "recorded"))
    assert tests.norm_spec("pw/tests/sale/TC_1.spec.ts") == "test-scripts/tests/sale/TC_1.spec.ts"
    assert tests.norm_spec("test-scripts/tests/sale/TC_1.spec.ts") == "test-scripts/tests/sale/TC_1.spec.ts"
