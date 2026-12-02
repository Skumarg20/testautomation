"""Record-tab tracker: what a QA did while testing by hand, kept per person and day, with problems marked."""
from ui_studio import tracker


def test_events_are_kept_per_person_and_problems_marked(tmp_path, monkeypatch):
    monkeypatch.setattr(tracker, "DIR", tmp_path)
    tracker.add("asha@qa.test", [
        {"type": "click", "what": "Verify script", "view": "record"},
        {"type": "server said no", "call": "api/replay", "error": "Fix the red lines first."},
        {"type": "record stage", "to": "failed", "problem": True},
        {"type": "typed", "box": "lgPass", "password": "secret123", "chars": 9},
        "not an event",
    ])
    tracker.add("ravi@qa.test", [{"type": "click", "what": "Record"}])
    r = tracker.read("asha@qa.test")
    assert len(r["events"]) == 4 and r["problems"] == 2
    assert all("secret123" not in str(e) for e in r["events"])          # a password field is never kept
    assert [e["type"] for e in tracker.read("asha@qa.test", only_problems=True)["events"]] == ["server said no", "record stage"]
    assert set(tracker.users()) == {"asha@qa.test", "ravi@qa.test"}


def test_big_or_bad_batches_are_cut(tmp_path, monkeypatch):
    monkeypatch.setattr(tracker, "DIR", tmp_path)
    assert tracker.add("x@qa.test", [{"type": "click", "what": "a" * 5000}] * 1000)["kept"] == tracker.MAX_EVENTS
    assert len(tracker.read("x@qa.test")["events"][0]["what"]) == tracker.MAX_TEXT
    try:
        tracker.add("x@qa.test", {"type": "click"})
        raise AssertionError("a dict is not a list of events")
    except ValueError:
        pass


def test_the_page_tracks_record_stages_calls_messages_and_errors():
    from pathlib import Path
    html = (Path(__file__).resolve().parents[2] / "ui_studio" / "app.html").read_text(encoding="utf-8")
    for needle in ("track('record stage'", "track('server said no'", "track('message'", "track('popup'",
                   "track('page error'", "id=\"btnTracker\"", "api/track"):
        assert needle in html, needle
    assert "el.value" not in html.split("document.addEventListener('change'", 1)[1].split("}, true);", 1)[0].replace(
        "String(el.value || '').length", "").replace("String(el.value || '').split", "")   # typed text is never sent
