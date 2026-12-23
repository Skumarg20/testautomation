"""Script Fixer agent (ui_studio/fixer.py): guard rails, reward-based learning, and the end-to-end loop with a fake
replay and a fake Claude. A fix learned once is used again for free (no AI) on the next script with the same issue."""
from __future__ import annotations

import time
from types import SimpleNamespace as NS

import pytest

from ui_studio import executor, fixer, state, verify


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    fixer.RUNS.clear()
    yield


def _code(*body):
    return "\n".join(["import { test, expect } from '@playwright/test';", "",
                      "test('t', async ({ page }) => {", *body, "});"])


def fake_play(bad=("txtRemark68", "txtRemark91", "getByRole('dialog').click")):
    """Fails at the first line that has a 'bad' text in it; passes when none is left."""
    calls = []

    def play(cases, opts, on_step, on_log, stop=None, on_case=None):
        code = cases[0]["direct_code"]
        calls.append(code)
        for k, ln in enumerate(code.split("\n"), 1):
            if any(b in ln for b in bad):
                return [{"outcome": "failed", "error": "TimeoutError: locator.fill: Timeout 15000ms exceeded.\n"
                         "waiting for locator('#txtRemark68')", "failed_step": 0, "direct_line": k}]
        return [{"outcome": "passed", "error": "", "failed_step": -1}]
    play.calls = calls
    return play


class FakeClaude:
    """Answers with the tool calls it was given, one list per turn."""

    def __init__(self, turns):
        self.turns, self.sent = list(turns), []
        self.beta = NS(messages=NS(create=self.create))

    def create(self, **kw):
        self.sent.append(kw)
        uses = self.turns.pop(0)
        content = [NS(type="tool_use", id=f"tu{len(self.sent)}_{i}", name=n, input=inp) for i, (n, inp) in enumerate(uses)]
        return NS(content=content, stop_reason="tool_use",
                  usage=NS(input_tokens=100, output_tokens=20, cache_read_input_tokens=0, cache_creation_input_tokens=0))


class NoClaude:
    beta = NS(messages=NS(create=lambda **kw: (_ for _ in ()).throw(AssertionError("Claude must not be asked"))))


def _job(tmp_path, code, line, jid="r1"):
    d = tmp_path / jid
    d.mkdir()
    executor.JOBS[jid] = {"id": jid, "state": "failed", "code": code, "dir": str(d), "_owner": None, "live": "",
                          "name": "t", "case_id": "",
                          "err": {"lineText": line.strip(), "err": "TimeoutError: waiting for locator", "direct": True}}
    return jid


def _wait(rid):
    for _ in range(200):
        if fixer.RUNS[rid]["state"] != "running":
            return fixer.status(rid)
        time.sleep(0.05)
    raise AssertionError("fixer did not finish")


# ------------------------------------------------------------------ guard rails

def test_guard_rails_keep_what_the_qa_recorded():
    err = "Timeout"
    ok = fixer.check_edit
    assert ok("replace", "  await page.locator('#txtRemark68').fill('abc');",
              "await page.locator('textarea[id^=\"txtRemark\"]').fill('abc');", err, False) == ""
    assert "typed value" in ok("replace", "await page.locator('#a').fill('abc');", "await page.locator('#b').fill('xyz');", err, False)
    assert "same action" in ok("replace", "await page.locator('#a').fill('abc');", "await page.locator('#a').click();", err, False)
    assert "changes every time" in ok("replace", "await page.locator('#a').click();", "await page.locator('#txtName12').click();", err, False)
    assert "position" in ok("replace", "await page.locator('#a').click();", "await page.locator('#a').first().click();", err, False)
    assert ok("replace", "await page.getByText('87').click();", "await page.getByText('87').first().click();",
              "strict mode violation: resolved to 2 elements", False) == ""
    assert "keep what it expects" in ok("replace", "await expect(page.getByText('Saved')).toBeVisible();",
                                       "await expect(page.getByText('Saved')).toHaveText('x');", err, False)
    assert "never removed" in ok("delete", "await expect(page.getByText('Saved')).toBeVisible();", "", err, False)
    assert "never removed" in ok("delete", "await page.getByRole('button', { name: 'Save' }).click();", "", err, False)
    assert "never removed" in ok("delete", "await page.locator('#party').fill('ABC');", "", err, False)
    assert ok("delete", "await page.getByRole('dialog').click();", "", err, False) == ""
    assert ok("delete", "await page.locator('#txtRemark68').fill('\\n');", "", err, False) == ""
    assert ok("replace", "await page.locator('#a').fill('\\n');", "await page.locator('#a').press('Enter');", err, False) == ""
    assert ok("insert", "", "await page.keyboard.press('Escape');", err, False) == ""
    assert "at most 5000" in ok("insert", "", "await page.waitForTimeout(20000);", err, False)
    assert "may not type" in ok("insert", "", "await page.locator('#a').fill('x');", err, False)
    assert ok("insert", "", "await page.locator('#a').fill('x');", err, True) == ""        # the QA's note asked
    assert "force" in ok("replace", "await page.locator('#a').click();", "await page.locator('#a').click({ force: true });", err, False)


# ------------------------------------------------------------------ learning

def test_a_learned_fix_generalises_the_changing_number_and_rewards_move_it():
    pid = fixer.learn_edit("  await page.locator('#txtRemark68').fill('abc');",
                           "  await page.locator('textarea[id^=\"txtRemark\"]').fill('abc');", "replace",
                           "TimeoutError: waiting for", "find the remark box without its number")
    assert pid
    lines = ["  await page.locator('#txtRemark91').fill('zzz');"]
    got = fixer.candidates(lines, 0, "Timeout 15000ms exceeded")
    assert got and got[0][1][0] == "  await page.locator('textarea[id^=\"txtRemark\"]').fill('zzz');"
    assert not fixer.candidates(lines, 0, "strict mode violation")      # another kind of error: not used
    # one win is not enough for Verify; a second one is
    assert fixer.verify_fixes(_code(*lines))[0] == []
    fixer.reward(pid, True)
    old, neu, fixed = fixer.verify_fixes(_code(*lines))
    assert old == lines and "txtRemark91" not in fixed
    # losses retire it
    fixer.reward(pid, False, 8)
    assert not fixer.candidates(lines, 0, "Timeout") and fixer.patterns(include_retired=True)[0]["retired"]


def test_verify_offers_a_learned_fix():
    pid = fixer.learn_edit("await page.getByRole('dialog').click();", None, "delete", "Timeout", "stray click")
    fixer.reward(pid, True, 2)
    code = _code("  await page.locator('#a').click();", "  await page.getByRole('dialog').click();")
    f = next(x for x in verify.run(code)["findings"] if x["id"] == "learned")
    assert f["old"] == ["  await page.getByRole('dialog').click();"]
    assert "getByRole('dialog')" not in verify.apply(code, ["learned"])


# ------------------------------------------------------------------ the whole loop

def test_agent_fixes_replays_learns_and_the_next_script_needs_no_ai(tmp_path):
    bad = "  await page.locator('#txtRemark68').fill('abc');"
    code = _code("  await page.locator('#party').fill('ABC');", bad, "  await page.getByRole('button', { name: 'Save' }).click();")
    jid = _job(tmp_path, code, bad)
    play = fake_play()
    claude = FakeClaude([
        [("look_at_screen", {}), ("read_script", {})],
        [("edit_script", {"edits": [{"op": "replace", "line": 5, "text": "await page.locator('#party').fill('XYZ');"}],
                          "why": "try"})],                                   # rejected: changes the typed value
        [("edit_script", {"edits": [{"op": "replace", "line": 5,
                                     "text": "await page.locator('textarea[id^=\"txtRemark\"]').fill('abc');"}],
                          "why": "The remark box gets a new number each time: find it by the start of its id."})],
        [("run_replay", {})],
    ])
    rid = fixer.start(jid, play=play, client=claude)
    st = _wait(rid)
    assert st["state"] == "passed", st
    assert "txtRemark68" not in st["code"] and "fill('abc')" in st["code"] and "fill('ABC')" in st["code"]
    assert any(x["kind"] == "reject" for x in st["log"])
    assert st["learned"] and st["tokens"]["in"] > 0
    assert state.tokens_used() == 0                     # the fixer is not counted against the monthly limit
    # the QA accepts: the replay job now holds the fixed script and counts as passed
    assert fixer.feedback(rid, True)["code"] == st["code"]
    assert executor.JOBS[jid]["state"] == "passed" and executor.JOBS[jid]["code"] == st["code"]
    assert fixer.patterns()[0]["wins"] == 2

    # another script, same issue with another number: fixed from what was learned, Claude is not asked
    bad2 = "  await page.locator('#txtRemark91').fill('note');"
    jid2 = _job(tmp_path, _code(bad2), bad2, "r2")
    rid2 = fixer.start(jid2, play=play, client=NoClaude())
    st2 = _wait(rid2)
    assert st2["state"] == "passed" and "no AI" in st2["why"]
    assert "textarea[id^=\"txtRemark\"]" in st2["code"] and "fill('note')" in st2["code"]
    assert fixer.patterns()[0]["wins"] == 3


def test_a_learned_fix_that_does_not_help_loses_and_claude_takes_over(tmp_path):
    pid = fixer.learn_edit("await page.getByRole('dialog').click();", None, "delete", "Timeout", "stray click")
    bad = "  await page.getByRole('dialog').click();"
    jid = _job(tmp_path, _code(bad), bad)
    # this time the dialog click is needed: removing it fails the replay at the same place (the next step)
    play = fake_play(bad=("getByRole('dialog')", "});x"))

    def play2(cases, opts, on_step, on_log, stop=None, on_case=None):
        code = cases[0]["direct_code"]
        if "dialog" not in code:
            return [{"outcome": "failed", "error": "Timeout", "failed_step": 0, "direct_line": 3}]
        return play(cases, opts, on_step, on_log, stop)
    claude = FakeClaude([[("give_up", {"reason": "The party is missing in the company."})]])
    st = _wait(fixer.start(jid, play=play2, client=claude))
    assert st["state"] == "gave_up" and "party" in st["why"]
    p = fixer.patterns(include_retired=True)[0]
    assert p["id"] == pid and p["losses"] == 1


def test_reject_marks_what_was_learned_wrong(tmp_path):
    bad = "  await page.locator('#txtRemark68').fill('abc');"
    jid = _job(tmp_path, _code(bad), bad)
    claude = FakeClaude([[("edit_script", {"edits": [{"op": "replace", "line": 4,
                                                      "text": "await page.locator('[id^=\"txtRemark\"]').fill('abc');"}],
                                           "why": "x"})], [("run_replay", {})]])
    rid = fixer.start(jid, play=fake_play(), client=claude)
    assert _wait(rid)["state"] == "passed"
    fixer.feedback(rid, False)
    p = fixer.patterns(include_retired=True)[0]
    assert p["wins"] == 1 and p["losses"] == 2
    assert executor.JOBS[jid]["state"] == "failed"


def test_a_learned_locator_fix_keeps_the_lines_own_numbers_and_matches_only_that_locator():
    """Seen live 14-Dec-2026: a pattern made from a few changed characters (' page.') matched every line, and one
    learned on 87.000 would have typed 87.000 into another script's 150.000 row."""
    fixer.learn_edit("  await page.getByRole('gridcell', { name: '87.000' }).press('Enter');",
                     "  await page.locator('[id^=\"voucherGrid-\"]').getByRole('gridcell', { name: '87.000' }).press('Enter');",
                     "replace", "strict mode violation: resolved to 2 elements", "use the main grid")
    row = ["  await page.getByRole('gridcell', { name: '150.000' }).click();"]
    got = fixer.candidates(row, 0, "strict mode violation")
    assert got[0][1][0] == "  await page.locator('[id^=\"voucherGrid-\"]').getByRole('gridcell', { name: '150.000' }).click();"
    assert not fixer.candidates(["  await page.getByRole('button', { name: 'Save' }).click();"], 0, "strict mode violation")


def test_a_slow_screen_at_a_step_that_passed_before_is_replayed_again_not_blamed_on_the_script(tmp_path):
    bad = "  await page.locator('#txtRemark68').fill('abc');"
    code = _code("  await page.locator('#account').click();", bad)
    jid = _job(tmp_path, code, bad)
    n = {"k": 0}

    def play(cases, opts, on_step, on_log, stop=None, on_case=None):
        n["k"] += 1
        if n["k"] == 1:                       # the first replay after the edit: the account list did not open
            return [{"outcome": "failed", "error": "Timeout", "failed_step": 0, "direct_line": 4}]
        return fake_play()(cases, opts, on_step, on_log, stop)
    claude = FakeClaude([[("edit_script", {"edits": [{"op": "replace", "line": 5,
                                                      "text": "await page.locator('[id^=\"txtRemark\"]').fill('abc');"}],
                                           "why": "x"})], [("run_replay", {})]])
    st = _wait(fixer.start(jid, play=play, client=claude))
    assert st["state"] == "passed" and st["replays"] == 2
    assert any("MargBooks was slow" in x["text"] for x in st["log"])
