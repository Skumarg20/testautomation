"""Settings > My MargBooks login > Show: a person sees their OWN saved MargBooks password, never anyone else's."""
from tests.unit.test_studio_server_mode import _call, _client, isolated, srv  # noqa: F401  (fixtures)
from ui_studio import accounts, state


def _login(base, user):
    op = _client()
    assert _call(op, base, "/api/auth/login", {"username": user, "password": "password123"})[0] == 200
    return op


def test_show_gives_only_your_own_password_and_is_logged(srv):
    base, _ = srv
    accounts.set_margbooks_login("qa1@qa.test", "qa1.mb@margerp.net", "Qa1-Secret-123")
    accounts.set_margbooks_login("boss@qa.test", "boss.mb@margerp.net", "Boss-Secret-456")
    qa = _login(base, "qa1@qa.test")
    code, d, _ = _call(qa, base, "/api/me/margbooks/reveal", {})
    assert code == 200 and d == {"password": "Qa1-Secret-123"}
    # asking for someone else does nothing: the answer is always the session's own password
    code, d, _ = _call(qa, base, "/api/me/margbooks/reveal", {"username": "boss@qa.test"})
    assert code == 200 and d["password"] == "Qa1-Secret-123"
    with state.db() as c:
        rows = c.execute("SELECT who, kind, ref FROM activity WHERE kind='mb_password_shown'").fetchall()
    assert [tuple(r) for r in rows] == [("qa1@qa.test", "mb_password_shown", "qa1.mb@margerp.net")] * 2


def test_show_needs_a_login_a_saved_password_and_the_studio_page(srv):
    base, _ = srv
    assert _call(_client(), base, "/api/me/margbooks/reveal", {})[0] == 401
    qa = _login(base, "qa1@qa.test")
    code, d, _ = _call(qa, base, "/api/me/margbooks/reveal", {})
    assert code == 400 and "No MargBooks password" in d["error"]
    accounts.set_margbooks_login("qa1@qa.test", "qa1.mb@margerp.net", "Qa1-Secret-123")
    # a request from another site (no X-Studio header) is refused like every other POST
    code, d, _ = _call(qa, base, "/api/me/margbooks/reveal", {}, {"X-Studio": "0"})
    assert code == 403 and "password" not in d
