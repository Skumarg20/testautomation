"""The Studio behind a proxy under a sub-path (https://radar.../testautomation): links must not jump to the root."""
import importlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent


def test_the_page_calls_the_api_relative_to_where_it_is_opened():
    html = (ROOT / "ui_studio" / "app.html").read_text(encoding="utf-8")
    assert not re.findall(r"""["'`]/api/""", html), "use 'api/...' (relative), not '/api/...'"
    for f in ("tests.py", "e2e.py", "team.py", "feedback.py"):
        src = (ROOT / "ui_studio" / f).read_text(encoding="utf-8")
        assert not re.findall(r"""["']/api/[a-z/]+\?""", src), f


def test_base_path_from_the_environment(monkeypatch):
    from ui_studio import mode
    try:
        for raw, want in (("", ""), ("/", ""), ("testautomation", "/testautomation"), ("/testautomation/", "/testautomation")):
            monkeypatch.setenv("STUDIO_BASE_PATH", raw)
            assert importlib.reload(mode).BASE_PATH == want
    finally:
        monkeypatch.delenv("STUDIO_BASE_PATH", raising=False)
        importlib.reload(mode)


def test_cookie_path_follows_the_base_path(monkeypatch):
    from ui_studio import mode, server
    h = server.Handler.__new__(server.Handler)
    monkeypatch.setattr(mode, "BASE_PATH", "/testautomation")
    assert "Path=/testautomation;" in h._cookie("t", 60)["Set-Cookie"]
    monkeypatch.setattr(mode, "BASE_PATH", "")
    assert "Path=/;" in h._cookie("t", 60)["Set-Cookie"]
