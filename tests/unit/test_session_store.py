import json
import os
import time

from framework import session_store as ss


class Ctx:
    def __init__(self, body):
        self.body = body

    def storage_state(self, path):
        open(path, "w", encoding="utf-8").write(json.dumps(self.body))


def test_one_file_per_login_and_host_saved_and_loaded(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    monkeypatch.delenv("STUDIO_REUSE_SESSION", raising=False)
    assert ss.path_for("a@x", "https://b1") != ss.path_for("b@x", "https://b1") != ss.path_for("a@x", "https://b2")
    assert ss.load("a@x", "https://b1") is None
    assert ss.save(Ctx({"cookies": []}), "a@x", "https://b1")
    p = ss.load("A@X ", "https://b1/")                 # same login, written differently
    assert p and json.load(open(p))["cookies"] == []
    assert "a@x" not in os.path.basename(p)            # the login is not in the file name
    assert not list(tmp_path.joinpath("sessions").glob("*.tmp"))


def test_old_broken_or_switched_off_sessions_are_not_used(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    ss.save(Ctx({"cookies": []}), "a@x", "h")
    p = ss.path_for("a@x", "h")
    old = time.time() - (ss.MAX_AGE_H + 1) * 3600
    os.utime(p, (old, old))
    assert ss.load("a@x", "h") is None                 # too old
    p.write_text("{half", encoding="utf-8")
    assert ss.load("a@x", "h") is None                 # half written
    ss.save(Ctx({}), "a@x", "h")
    monkeypatch.setenv("STUDIO_REUSE_SESSION", "0")
    assert ss.load("a@x", "h") is None and not ss.save(Ctx({}), "a@x", "h")
