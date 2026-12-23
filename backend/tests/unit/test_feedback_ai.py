"""Feedback checked by AI: a verdict and reason for everybody, a change the admin approves before it is written
(checked, backed up, logged), never a change to another case, a real company or a regenerated file."""
from __future__ import annotations

import pytest

from config.settings import settings
from ui_studio import fb_ai, feedback, state

CASES = """- id: CASE_FB_ONE
  title: Free column in sale bill
  module: Sale
  preconditions:
  - 'Setting: Free Quantity Required in Sale = Yes'
  steps:
  - action: use_company
    value: QA Chemist
  - action: open_screen
    target: sale_bill
  expected:
  - Free column shown
- id: CASE_FB_TWO
  title: Other case
  module: Sale
  steps:
  - action: use_company
    value: QA Chemist
  expected:
  - nothing
"""


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    root = tmp_path / "root"
    tc = root / "test-cases" / "trades"
    tc.mkdir(parents=True)
    (tc / "x.yaml").write_text(CASES, encoding="utf-8")
    monkeypatch.setattr(fb_ai, "ROOT", root)
    monkeypatch.setattr(fb_ai, "BACKUP_DIR", root / "backups" / "feedback")
    monkeypatch.setattr(settings, "TESTCASES", root / "test-cases", raising=False)
    monkeypatch.setattr(feedback, "_secrets", lambda extra=None: [])
    from ui_studio import tests
    monkeypatch.setattr(tests, "invalidate_list", lambda: None)
    yield root


def _fb(test="CASE_FB_ONE"):
    return feedback.add({"kind": "test_wrong", "place": "case", "test": test,
                         "text": "Free column appears only when Sales Promotion is on"}, "qa1", "QA One")["id"]


def _ai(monkeypatch, ans):
    monkeypatch.setattr(state, "ai_json", lambda *a, **k: (ans, 42, False))


GOOD = {"verdict": "valid", "category": "test_case", "reason": "The case misses the Sales Promotion setting.",
        "old": "  - 'Setting: Free Quantity Required in Sale = Yes'",
        "new": "  - 'Setting: Free Quantity Required in Sale = Yes'\n  - 'Setting: Sales Promotion = Yes'"}


def test_a_check_stores_verdict_reason_and_a_change_waiting_for_approval(monkeypatch, isolated):
    _ai(monkeypatch, GOOD)
    r = fb_ai.analyze(_fb())
    assert r["verdict"] == "valid" and r["status"] == "proposed" and r["change_kind"] == "yaml"
    assert "Sales Promotion" in r["diff"]
    assert "Sales Promotion" not in (isolated / "test-cases/trades/x.yaml").read_text(encoding="utf-8")   # not yet


def test_approve_writes_only_that_case_keeps_a_backup_and_replies(monkeypatch, isolated):
    _ai(monkeypatch, GOOD)
    fid = _fb()
    fb_ai.analyze(fid)
    out = fb_ai.apply(fid, "Admin")
    text = (isolated / "test-cases/trades/x.yaml").read_text(encoding="utf-8")
    assert "Sales Promotion = Yes" in text and text.count("- id:") == 2
    assert (isolated / out["backup"]).exists()
    with state.db() as c:
        row = c.execute("SELECT status, reply FROM feedback WHERE id=?", (fid,)).fetchone()
    assert row["status"] == "fixed" and "approved by Admin" in row["reply"]
    assert fb_ai.report()["status"]["applied"] == 1
    with pytest.raises(fb_ai.FeedbackAIError):
        fb_ai.apply(fid, "Admin")                          # once


def test_a_file_changed_after_the_check_is_not_overwritten(monkeypatch, isolated):
    _ai(monkeypatch, GOOD)
    fid = _fb()
    fb_ai.analyze(fid)
    f = isolated / "test-cases/trades/x.yaml"
    f.write_text(f.read_text(encoding="utf-8") + "\n", encoding="utf-8")
    with pytest.raises(fb_ai.FeedbackAIError, match="changed since"):
        fb_ai.apply(fid, "Admin")


def test_a_change_to_a_real_company_is_refused(monkeypatch, isolated):
    _ai(monkeypatch, {**GOOD, "old": "    value: QA Chemist\n  - action: open_screen",
                      "new": "    value: Sharma Medical Store\n  - action: open_screen"})
    fid = _fb()
    fb_ai.analyze(fid)
    with pytest.raises(fb_ai.FeedbackAIError, match="not a QA test company"):
        fb_ai.apply(fid, "Admin")
    assert "Sharma" not in (isolated / "test-cases/trades/x.yaml").read_text(encoding="utf-8")


def test_text_that_is_not_in_the_case_gives_advice_only(monkeypatch):
    _ai(monkeypatch, {**GOOD, "old": "something that is not there"})
    r = fb_ai.analyze(_fb())
    assert r["change_kind"] == "none" and r["status"] == "advice" and "exactly once" in r["suggestion"]


def test_invalid_feedback_and_studio_code_are_never_applied(monkeypatch):
    _ai(monkeypatch, {"verdict": "invalid", "category": "studio_bug", "reason": "Works as intended.",
                      "suggestion": "executor.py: wait longer"})
    fid = _fb()
    r = fb_ai.analyze(fid)
    assert r["verdict"] == "invalid" and r["change_kind"] == "none"
    with pytest.raises(fb_ai.FeedbackAIError):
        fb_ai.apply(fid, "Admin")


def test_a_qa_sees_the_verdict_but_not_the_change(monkeypatch):
    from ui_studio import mode, server
    _ai(monkeypatch, GOOD)
    fid = _fb()
    fb_ai.analyze(fid)
    monkeypatch.setattr(server, "_is_admin", lambda: False)
    monkeypatch.setattr(mode, "SERVER", False)
    it = next(i for i in server.feedback_list({})["items"] if i["id"] == fid)
    assert it["ai"]["verdict"] == "valid" and "old" not in it["ai"] and "diff" not in it["ai"]
