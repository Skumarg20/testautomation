import time

from framework import auth


class Req:
    def __init__(self, url, failure=None):
        self.url, self.failure = url, failure


class Page:
    def __init__(self):
        self.h = {}

    def on(self, ev, fn):
        self.h[ev] = fn


def test_a_server_that_never_answers_is_named_and_long_polls_are_not():
    pg = Page()
    w = auth._HostWatch(pg)
    poll, login = Req("https://sync.margbooks.com/status"), Req("https://gateway4.margbooks.com/v4.2/Loginuser/LoginNew")
    ok = Req("https://sync.margbooks.com/other")
    for r in (poll, login, ok):
        pg.h["request"](r)
    pg.h["requestfinished"](ok)                           # sync answered once: reachable, its long poll is fine
    pg.h["request"](Req("https://www.google.com/x"))      # not MargBooks: ignored
    w.open = {k: (h, t - 30) for k, (h, t) in w.open.items()}
    assert w.stuck() == ["gateway4.margbooks.com"]
    assert "gateway4.margbooks.com" in w.words() and "network" in w.words()


def test_a_failed_connection_counts_and_a_quiet_sign_in_says_nothing():
    pg = Page()
    w = auth._HostWatch(pg)
    assert w.words() == ""
    r = Req("https://books4.margbooks.com/main.js", "net::ERR_CONNECTION_TIMED_OUT")
    pg.h["request"](r)
    pg.h["requestfailed"](r)
    pg.h["requestfailed"](Req("https://books6.margbooks.com/x.js", "net::ERR_ABORTED"))   # a cancelled load: not a block
    assert w.stuck() == ["books4.margbooks.com"]
