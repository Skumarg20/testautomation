"""Record in the browser (team mode): the recording screen runs on the server and is shown in the Studio page over a
WebSocket that only its owner (or an admin) may open. The screen itself (Xvfb/x11vnc) is replaced by a fake here."""
from __future__ import annotations

import base64
import os
import socket
import threading

import pytest

from tests.unit.test_studio_server_mode import _call, _client, isolated, srv  # noqa: F401  (fixtures)
from ui_studio import recorder, remote_screen, server


class _Proc:
    def poll(self):
        return None

    def terminate(self):
        pass

    def wait(self, *_):
        return 0

    def kill(self):
        pass


def _echo_screen():
    """A fake VNC server: says hello, then echoes back what it gets."""
    ls = socket.socket()
    ls.bind(("127.0.0.1", 0))
    ls.listen(2)

    def serve():
        while True:
            try:
                c, _ = ls.accept()
            except OSError:
                return
            c.sendall(b"RFB 003.008\n")
            try:
                while True:
                    d = c.recv(4096)
                    if not d:
                        break
                    c.sendall(d)
            except OSError:
                pass
            c.close()
    threading.Thread(target=serve, daemon=True).start()
    return ls


def _session(owner, port):
    sid = "s" + os.urandom(3).hex()
    recorder.SESSIONS[sid] = {"id": sid, "proc": _Proc(), "file": None, "msg": "", "stopped": False,
                              "screen": {"port": port, "closed": False}, "owner": owner}
    return sid


def _login(base, user):
    op = _client()
    code, _, hdr = _call(op, base, "/api/auth/login", {"username": user, "password": "password123"})
    assert code == 200
    cookie = hdr.get("Set-Cookie").split(";")[0]
    return op, cookie


def _ws(base, sid, cookie):
    host, port = base.split("//")[1].split(":")
    s = socket.create_connection((host, int(port)), 5)
    key = base64.b64encode(os.urandom(16)).decode()
    s.sendall((f"GET /api/record/screen?session={sid} HTTP/1.1\r\nHost: {host}:{port}\r\nUpgrade: websocket\r\n"
               f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n"
               f"Sec-WebSocket-Protocol: binary\r\nCookie: {cookie}\r\n\r\n").encode())
    s.settimeout(5)
    head = b""
    while b"\r\n\r\n" not in head:
        head += s.recv(1)
    return s, head.decode()


def _frame(data: bytes) -> bytes:
    mask = os.urandom(4)
    return bytes([0x82, 0x80 | len(data)]) + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data))


def _read_frame(s) -> bytes:
    h = s.recv(2)
    n = h[1] & 0x7F
    if n == 126:
        n = int.from_bytes(s.recv(2), "big")
    out = b""
    while len(out) < n:
        out += s.recv(n - len(out))
    return out


def test_the_owner_sees_the_screen_through_the_websocket(srv):
    base, _ = srv
    scr = _echo_screen()
    sid = _session("qa1@qa.test", scr.getsockname()[1])
    try:
        _, cookie = _login(base, "qa1@qa.test")
        s, head = _ws(base, sid, cookie)
        assert head.startswith("HTTP/1.1 101") and "Sec-WebSocket-Protocol: binary" in head
        assert _read_frame(s) == b"RFB 003.008\n"                 # screen -> page
        s.sendall(_frame(b"click 10,20"))                           # page -> screen (masked, as browsers send)
        assert _read_frame(s) == b"click 10,20"
        s.close()
    finally:
        recorder.SESSIONS.pop(sid, None)
        scr.close()


def test_another_qa_cannot_open_someone_elses_screen_but_an_admin_can(srv):
    base, _ = srv
    from ui_studio import accounts
    accounts.create_user("qa2@qa.test", "password123", "qa", "QA Two")
    scr = _echo_screen()
    sid = _session("qa1@qa.test", scr.getsockname()[1])
    try:
        _, other = _login(base, "qa2@qa.test")
        s, head = _ws(base, sid, other)
        assert " 404 " in head.split("\r\n")[0]
        s.close()
        op2, _ = _login(base, "qa2@qa.test")
        assert _call(op2, base, f"/api/record/feed?session={sid}")[0] == 404
        _, boss = _login(base, "boss@qa.test")
        s, head = _ws(base, sid, boss)
        assert head.startswith("HTTP/1.1 101")
        s.close()
    finally:
        recorder.SESSIONS.pop(sid, None)
        scr.close()


def test_no_login_no_screen(srv):
    base, _ = srv
    scr = _echo_screen()
    sid = _session("qa1@qa.test", scr.getsockname()[1])
    try:
        s, head = _ws(base, sid, "ts_session=nope")
        assert " 401 " in head.split("\r\n")[0]
        s.close()
    finally:
        recorder.SESSIONS.pop(sid, None)
        scr.close()


def test_record_starts_on_a_server_screen_when_remote_record_is_on(srv, monkeypatch):
    base, _ = srv
    opened, closed, started = [], [], {}
    monkeypatch.setattr(remote_screen, "available", lambda: True)
    monkeypatch.setattr(remote_screen, "open_screen", lambda owner: opened.append(owner) or {"env": {}, "port": 1})
    monkeypatch.setattr(remote_screen, "close_screen", lambda scr: closed.append(scr))
    monkeypatch.setattr(recorder, "start", lambda url, reuse, login, screen=None, owner="", signed_in=None: started.update(
        screen=screen, owner=owner) or {"session": "abc", "command": "x"})
    op, _ = _login(base, "qa1@qa.test")
    assert _call(op, base, "/api/auth/state")[1]["remote_record"] is True
    code, d, _ = _call(op, base, "/api/record/start", {"url": "https://books6.margbooks.com"},
                       {"X-Forwarded-For": "10.0.0.5"})
    assert code == 200 and d["screen"] is True and d["session"] == "abc"
    assert opened == ["qa1@qa.test"] and started["owner"] == "qa1@qa.test" and not closed

    monkeypatch.setattr(recorder, "start", lambda *a, **k: (_ for _ in ()).throw(ValueError("bad url")))
    code, d, _ = _call(op, base, "/api/record/start", {"url": "https://x.y"}, {"X-Forwarded-For": "10.0.0.5"})
    assert code == 400 and len(closed) == 1                         # the screen of a failed start is closed


def test_without_remote_record_the_server_still_asks_to_paste(srv, monkeypatch):
    base, _ = srv
    monkeypatch.setattr(remote_screen, "available", lambda: False)
    op, _ = _login(base, "qa1@qa.test")
    code, d, _ = _call(op, base, "/api/record/start", {"url": "https://books6.margbooks.com"},
                       {"X-Forwarded-For": "10.0.0.5"})
    assert code == 400 and "Record on your own PC" in d["error"]


def test_novnc_files_never_leave_their_folder(tmp_path, monkeypatch):
    (tmp_path / "core").mkdir()
    (tmp_path / "core" / "rfb.js").write_text("export default 1;")
    (tmp_path.parent / "secret.txt").write_text("x")
    monkeypatch.setattr(remote_screen, "NOVNC_DIR", tmp_path)
    data, ctype = remote_screen.novnc_file("core/rfb.js")
    assert data == b"export default 1;" and ctype == "text/javascript"
    for bad in ("../secret.txt", "core/../../secret.txt", "/etc/passwd", "nope.js"):
        with pytest.raises(KeyError):
            remote_screen.novnc_file(bad)


def test_remote_record_is_off_on_windows_and_without_the_flag(monkeypatch):
    monkeypatch.delenv("STUDIO_REMOTE_RECORD", raising=False)
    assert remote_screen.available() is False
    monkeypatch.setenv("STUDIO_REMOTE_RECORD", "1")
    if os.name == "nt":
        assert remote_screen.available() is False


def test_stop_closes_the_screen_and_cleans_the_qas_password(monkeypatch, tmp_path):
    closed = []
    monkeypatch.setattr(remote_screen, "close_screen", lambda scr: closed.append(scr))
    f = tmp_path / "rec.spec.ts"
    f.write_text("import { test } from '@playwright/test';\ntest('t', async ({ page }) => {\n"
                 "  await page.goto('https://books6.margbooks.com/');\n"
                 "  await page.getByRole('button', { name: 'Sale' }).click();\n"
                 "  await page.getByPlaceholder('Search').fill('MyOwnPass#123');\n});\n", encoding="utf-8")
    recorder.SESSIONS["zz"] = {"id": "zz", "proc": _Proc(), "file": f, "msg": "", "stopped": False,
                               "screen": {"port": 1}, "owner": "qa1@qa.test", "login_test": False}
    r = recorder.stop("zz", ["MyOwnPass#123"], [])
    assert closed and "MyOwnPass#123" not in r["code"] and "zz" not in recorder.SESSIONS
    assert server._my_recording.__doc__


def test_password_key_can_come_from_a_file(tmp_path, monkeypatch):
    """Docker: `docker exec` commands do not get the entrypoint's environment; they read the key file instead."""
    pytest.importorskip("cryptography")
    from cryptography.fernet import Fernet
    from ui_studio import accounts
    kf = tmp_path / "secret.key"
    kf.write_text(Fernet.generate_key().decode() + "\n")
    monkeypatch.delenv("STUDIO_SECRET_KEY", raising=False)
    monkeypatch.setenv("STUDIO_SECRET_KEY_FILE", str(kf))
    f = accounts._fernet()
    assert f.decrypt(f.encrypt(b"x")) == b"x"
