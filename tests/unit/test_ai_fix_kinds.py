"""The replay fix: a covering window or a switched-off field is fixed without AI; the AI may add one safe line
before the failing one; a rejected answer is sent back with the reason; a failing check can be fixed."""
from __future__ import annotations

import json

import pytest

from ui_studio import executor, script, state


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    yield


def _job(code, tmp_path, screen=None):
    d = tmp_path / "replay"
    d.mkdir(exist_ok=True)
    if screen is not None:
        (d / "REPLAY_SCREEN.json").write_text(json.dumps(screen), encoding="utf-8")
    return {"id": "r1", "code": code, "fixedLines": [], "tokens": {"local": 0, "ai": 0}, "case_id": "", "fixText": "",
            "dir": str(d)}


def _code(*body):
    return "\n".join(["test('t', async ({ page }) => {", "  await login(page);", *body, "});"])


class FakeAI:
    def __init__(self, answers):
        self.answers, self.asked = list(answers), []

    def __call__(self, feature, system, user, max_tokens=700, case_id=""):
        self.asked.append(user)
        return self.answers.pop(0), 10, False


def test_the_two_helper_lines_replay():
    conv = script.to_steps(_code("  await closePopup(page);", "  await ensureSetting(page, 'Batch Required = Yes');"))
    assert not conv["unknown"]
    assert [s["action"] for s in conv["steps"]][-2:] == ["close_popup", "ensure_setting"]
    assert conv["steps"][-1]["value"] == "Batch Required = Yes"


def test_a_covering_window_is_closed_without_ai(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "ai_json", lambda *a, **k: pytest.fail("no AI needed"))
    job = _job(_code("  await page.locator('[formcontrolname=\"ptname\"]').fill('Ravi');"), tmp_path,
               {"popup": "Batch Details", "elements": []})
    ok, line = executor.auto_fix(job, 2, "Element <div> intercepts pointer events", "fill PatientName")
    assert ok and line.strip() == "await closePopup(page);"
    assert job["code"].split("\n")[2].strip() == "await closePopup(page);"
    # not twice in a row
    assert executor.auto_fix(job, 3, "intercepts pointer events", "fill PatientName") == (False, "")


def test_a_switched_off_field_gets_its_setting_at_the_start(tmp_path, monkeypatch):
    from framework import control_room
    monkeypatch.setattr(control_room, "KNOWN", {"batch_required": {"labels": ["Batch Required"], "aliases": ["batch"],
                                                                   "enable": "Yes"}})
    job = _job(_code("  await page.locator('#txtbatch').fill('B1');"), tmp_path, {"elements": []})
    ok, line = executor.auto_fix(job, 2, "element is not enabled", "fill Batch")
    assert ok and "ensureSetting(page, 'Batch Required = Yes')" in line
    assert job["code"].split("\n")[2].strip() == line.strip()          # right after the login


def test_ai_may_add_a_close_popup_before_the_step(tmp_path, monkeypatch):
    ai = FakeAI([{"kind": "insert_before", "line": "await closePopup(page);", "why": "Sale Challan is still open"}])
    monkeypatch.setattr(state, "ai_json", ai)
    job = _job(_code("  await page.getByRole('link', { name: 'Bill' }).click();"), tmp_path, {"elements": []})
    ok, _ = executor.ai_fix(job, 2, "Timeout 8000ms exceeded")
    lines = job["code"].split("\n")
    assert ok and lines[2].strip() == "await closePopup(page);" and "Bill" in lines[3]


def test_a_rejected_answer_is_sent_back_and_the_next_one_used(tmp_path, monkeypatch):
    screen = {"elements": [{"tag": "input", "fcn": "ptname", "text": ""}]}
    ai = FakeAI([{"kind": "insert_before", "line": "await page.locator('#x').click();", "why": "?"},
                 {"kind": "replace", "line": "await page.locator('[formcontrolname=\"ptname\"]').fill('Ravi');",
                  "why": "stable form name"}])
    monkeypatch.setattr(state, "ai_json", ai)
    job = _job(_code("  await page.locator('#txtptname4').fill('Ravi');"), tmp_path, screen)
    ok, new = executor.ai_fix(job, 2, "Timeout")
    assert ok and "ptname" in new and len(ai.asked) == 2
    assert "was rejected" in ai.asked[1]


def test_a_check_never_changes_what_it_expects(tmp_path, monkeypatch):
    # a different expected text would hide a real bug: rejected, sent back, and after that AI says it cannot fix
    screen = {"elements": [{"tag": "div", "text": "Saved successfully"}]}
    ai = FakeAI([{"kind": "replace", "line": "await expect(page.getByText('Saved successfully')).toBeVisible();",
                  "why": "the message reads differently"},
                 {"kind": "cannot_fix", "line": "", "why": "the save before this check did not show the message"}])
    monkeypatch.setattr(state, "ai_json", ai)
    job = _job(_code("  await expect(page.getByText('Record saved successfully')).toBeVisible();"), tmp_path, screen)
    ok, msg = executor.ai_fix(job, 2, "expect failed")
    assert not ok and "did not show the message" in msg and "was rejected" in ai.asked[1]
    assert "Record saved successfully" in job["code"]


def test_an_action_is_never_turned_into_a_check(tmp_path, monkeypatch):
    ai = FakeAI([{"kind": "replace", "line": "await expect(page.getByText('Bill')).toBeVisible();", "why": "x"}] * 3)
    monkeypatch.setattr(state, "ai_json", ai)
    job = _job(_code("  await page.getByText('Bill').click();"), tmp_path, {"elements": [{"tag": "a", "text": "Bill"}]})
    ok, msg = executor.ai_fix(job, 2, "Timeout")
    assert not ok and "check" in msg and len(ai.asked) == executor.AI_TRIES


def test_cannot_fix_is_told_in_plain_words(tmp_path, monkeypatch):
    ai = FakeAI([{"kind": "cannot_fix", "line": "", "why": "the save before this check did not work"}])
    monkeypatch.setattr(state, "ai_json", ai)
    job = _job(_code("  await expect(page.getByText('Record saved successfully')).toBeVisible();"), tmp_path, {})
    ok, msg = executor.ai_fix(job, 2, "expect failed")
    assert not ok and "save before this check" in msg
