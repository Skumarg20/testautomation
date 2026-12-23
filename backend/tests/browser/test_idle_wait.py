"""framework.net_wait.wait_idle and the page change counter on a local fake page (no MargBooks)."""
import time

import pytest

pw_api = pytest.importorskip("playwright.sync_api")
from framework import net_wait  # noqa: E402

HTML = """<html><body><header><span id=sp>10 Mb/s</span></header><div id=main>Bill</div>
<script>let n=0;setInterval(()=>{document.getElementById('sp').textContent=(n++%50)+' Mb/s'},200);</script></body></html>"""


@pytest.fixture()
def page():
    with pw_api.sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context()
        net_wait.arm(ctx)
        pg = ctx.new_page()

        def slow(r):
            time.sleep(1.5)
            r.fulfill(status=200, body="ok")
        pg.route("http://fake.test/slow", slow)
        pg.route("http://fake.test/", lambda r: r.fulfill(status=200, body=HTML, content_type="text/html"))
        pg.goto("http://fake.test/")
        pg.wait_for_timeout(500)
        yield pg
        b.close()


def test_ticking_top_bar_is_not_a_change_but_a_real_change_is(page):
    u0 = page.evaluate("() => window.__mbNet.ui")
    page.wait_for_timeout(1000)
    assert page.evaluate("() => window.__mbNet.ui") == u0
    page.evaluate("() => { document.getElementById('main').textContent = 'Bill saved'; }")
    page.wait_for_timeout(50)
    assert page.evaluate("() => window.__mbNet.ui") > u0


def test_idle_waits_for_drawing_and_requests_and_never_past_the_cap(page):
    t = time.time()
    assert net_wait.wait_idle(page, 3000, min_ms=400)["idle"] and time.time() - t < 1.2
    page.evaluate("() => { let k=0; const i=setInterval(()=>{ const d=document.createElement('p'); d.textContent='r'+k;"
                  " document.body.appendChild(d); if(++k>12) clearInterval(i); }, 100); }")
    t = time.time()
    assert net_wait.wait_idle(page, 3000, min_ms=400)["idle"] and time.time() - t >= 1.3
    page.evaluate("() => { fetch('http://fake.test/slow'); }")
    t = time.time()
    assert net_wait.wait_idle(page, 3000, min_ms=400)["idle"] and time.time() - t >= 1.5
    page.evaluate("() => { setInterval(()=>{ const d=document.createElement('p'); d.textContent='x';"
                  " document.body.appendChild(d); }, 100); }")
    t = time.time()
    r = net_wait.wait_idle(page, 2000, min_ms=400)
    assert not r["idle"] and 1.9 <= time.time() - t <= 2.6
