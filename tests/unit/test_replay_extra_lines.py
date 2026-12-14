"""A recorded test must be saved as the QA recorded it: lines added by replay fixes are kept only when they made the
replay pass (08-Dec-2026: closePopup / waitForTimeout lines showed up in recorded tests after a failed replay)."""
import contextlib

from ui_studio import executor, remote_screen, state

CODE = ("test('t', async ({ page }) => {\n  await page.locator('#txtProduct').fill('anuj');\n"
        "  await page.locator('#txtPacking').fill('pcs');\n});")


def _run(monkeypatch, tmp_path, outcomes):
    monkeypatch.setattr(executor, "RUNS_DIR", tmp_path)
    monkeypatch.setattr(executor, "_slot", lambda job, case: contextlib.nullcontext())
    monkeypatch.setattr(executor, "_live_screen", lambda job, o: None)
    monkeypatch.setattr(executor, "note_company", lambda *a, **k: None)
    monkeypatch.setattr(executor, "_screen", lambda job: {"popup": "Batch", "elements": []})
    monkeypatch.setattr(state, "load_settings", lambda: {"fix_attempts": 3})
    monkeypatch.setattr(executor.threading, "Thread", lambda **k: type("T", (), {"start": lambda self: None})())
    jid = executor.start_replay(CODE, "t", "Masters", "qa")
    seq = iter(outcomes)

    def play(cases, opts, on_step, log, stop):
        out = next(seq)
        return [{"outcome": out, "error": "" if out == "passed" else "Timeout 30000ms exceeded waiting for locator",
                 "failed_step": len(cases[0]["steps"]) - 1}]
    executor._replay_thread(jid, play=play)
    return executor.JOBS[jid]


def test_a_failed_replay_gives_back_the_script_as_recorded(monkeypatch, tmp_path):
    job = _run(monkeypatch, tmp_path, ["failed"] * 6)
    assert job["state"] == "failed"
    assert job["code"] == CODE and job["fixedLines"] == []                # nothing nobody recorded is left
    assert "await closePopup(page);" in job["triedFixes"]                # the QA can still see what was tried


def test_a_fix_that_made_the_replay_pass_is_kept(monkeypatch, tmp_path):
    job = _run(monkeypatch, tmp_path, ["failed", "passed"])
    assert job["state"] == "passed"
    assert "await closePopup(page);" in job["code"] and job["code"] != CODE


def test_replay_status_sends_the_tried_fixes():
    import inspect
    assert '"triedFixes"' in inspect.getsource(executor.replay_status)


def test_the_recording_screen_turns_numlock_on_after_x11vnc_started():
    import inspect
    src = inspect.getsource(remote_screen.start_screen if hasattr(remote_screen, "start_screen") else remote_screen)
    assert src.index("numlock_on(n)") > src.index('"The recording screen did not start (x11vnc)."')
    assert remote_screen.numlock_on(987) is False                         # no such display: no error, just False
