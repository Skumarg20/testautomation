"""Daily backup (deploy/backup.py): the database, the team's files and, in Docker, the password key."""
import importlib.util
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def _load():
    spec = importlib.util.spec_from_file_location("studio_backup", ROOT / "backend" / "deploy" / "backup.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def test_backup_has_the_database_files_and_the_password_key(tmp_path, monkeypatch):
    m = _load()
    app = tmp_path / "app"
    (app / "backend" / "config").mkdir(parents=True)
    (app / "test-cases" / "saved").mkdir(parents=True)
    (app / "test-cases" / "saved" / "TC_1.yaml").write_text("id: TC_1\n")
    (app / "backend" / "config" / "environments.json").write_text("{}")
    db = tmp_path / "data" / "studio.db"
    db.parent.mkdir()
    c = sqlite3.connect(db)
    c.execute("create table users(username text)")
    c.execute("insert into users values('qa1@qa.test')")
    c.commit()
    c.close()
    key = tmp_path / "data" / "secret.key"
    key.write_text("k" * 44)
    monkeypatch.setattr(m, "ROOT", app)
    monkeypatch.setenv("STUDIO_DB", str(db))
    monkeypatch.setenv("STUDIO_SECRET_KEY_FILE", str(key))

    out = m.backup(tmp_path / "backups")
    assert sqlite3.connect(out / "backend" / "config" / "studio.db").execute("select username from users").fetchone() == ("qa1@qa.test",)
    assert (out / "backend" / "config" / "environments.json").exists()
    assert (out / "test-cases" / "saved" / "TC_1.yaml").read_text() == "id: TC_1\n"
    assert (out / "backend" / "config" / "secret.key").read_text() == "k" * 44


def test_backup_keeps_only_the_newest_14(tmp_path, monkeypatch):
    m = _load()
    dest = tmp_path / "backups"
    for i in range(20):
        (dest / f"2026-01-{i + 1:02d}_0000").mkdir(parents=True)
    monkeypatch.setattr(m, "ROOT", tmp_path / "app")
    monkeypatch.delenv("STUDIO_SECRET_KEY_FILE", raising=False)
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "none.db"))
    m.backup(dest)
    assert len([x for x in dest.iterdir() if x.is_dir()]) == 14
