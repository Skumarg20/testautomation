"""The React Studio (frontend/web, built to dist/) is the default page since 23-Dec-2026: / and /assets/...; the old
page stays at /old; /new (its earlier address) redirects to / (backend/ui_studio/server.py Handler._react)."""
import threading
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

import pytest

from config.settings import ROOT
from ui_studio import server

DIST = ROOT / "frontend" / "web" / "dist"


@pytest.fixture(scope="module")
def srv():
    s = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_address[1]}"
    s.shutdown()


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def _get(url):
    try:
        r = urllib.request.build_opener(_NoRedirect).open(url, timeout=10)
        return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def test_new_redirects_to_the_default_address(srv):
    code, h, _ = _get(srv + "/new")
    assert code == 301 and h["Location"] == "./"
    code, h, _ = _get(srv + "/new/")
    assert code == 301 and h["Location"] == "../"


def test_old_page_stays_at_old(srv):
    code, h, body = _get(srv + "/old")
    assert code == 200 and h["Content-Type"].startswith("text/html") and body == (ROOT / "frontend" / "app.html").read_bytes()
    code, h, _ = _get(srv + "/old/")          # its calls are relative (api/...): only /old, without the slash, works
    assert code == 301 and h["Location"] == "../old"


@pytest.mark.skipif(not (DIST / "index.html").is_file(), reason="the React build is not made")
def test_index_and_built_files_are_served(srv):
    for page in ("/", "/index.html"):
        code, h, body = _get(srv + page)
        assert code == 200 and h["Content-Type"].startswith("text/html") and b'id="root"' in body
    js = next((DIST / "assets").glob("*.js")).name
    for prefix in ("/assets/", "/new/assets/"):          # /new/assets/: a page opened before the switch
        code, h, body = _get(srv + prefix + js)
        assert code == 200 and h["Content-Type"].startswith("text/javascript") and body


@pytest.mark.parametrize("bad", ["/new/../app.html", "/new/..%2f..%2fbackend/config/settings.py", "/new/assets/../../../backend/config/settings.py",
                                 "/assets/../../../backend/config/settings.py", "/assets/..%2f..%2f..%2fbackend/config/settings.py"])
def test_nothing_outside_dist_is_served(srv, bad):
    code, _, body = _get(srv + bad)
    assert code != 200 or b"import " not in body
