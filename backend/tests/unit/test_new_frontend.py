"""The React Studio (frontend/web, built to dist/) is served side by side with the old page under /new/
(backend/ui_studio/server.py Handler._new_frontend)."""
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


def test_new_redirects_to_its_folder(srv):
    code, h, _ = _get(srv + "/new")
    assert code == 301 and h["Location"] == "new/"


@pytest.mark.skipif(not (DIST / "index.html").is_file(), reason="the React build is not made")
def test_index_and_built_files_are_served(srv):
    code, h, body = _get(srv + "/new/")
    assert code == 200 and h["Content-Type"].startswith("text/html") and b'id="root"' in body
    js = next((DIST / "assets").glob("*.js")).name
    code, h, body = _get(srv + "/new/assets/" + js)
    assert code == 200 and h["Content-Type"].startswith("text/javascript") and body


@pytest.mark.parametrize("bad", ["/new/../app.html", "/new/..%2f..%2fbackend/config/settings.py", "/new/assets/../../../backend/config/settings.py"])
def test_nothing_outside_dist_is_served(srv, bad):
    code, _, body = _get(srv + bad)
    assert code != 200 or b"import " not in body
