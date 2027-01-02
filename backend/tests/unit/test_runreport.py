"""The final report of a whole run, the plain-English failure reasons with a next step, and the run video
(24-Dec-2026: a run of 43 cases gave no video, almost no screenshots and no report)."""
from __future__ import annotations

import io
from pathlib import Path

import openpyxl
import pytest

from ui_studio import direct, executor, explain, runreport, state


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    monkeypatch.setattr(executor, "RUNS_DIR", tmp_path / "studio")
    yield


def _job(tmp_path, cases_res):
    d = tmp_path / "studio" / "run_R-abc123"
    d.mkdir(parents=True)
    job = {"id": "R-abc123", "dir": str(d), "_owner": {"username": "qa@x.net", "mb_user": "qa.login@x.net"},
           "created": 1_798_000_000, "seconds": 125, "total": len(cases_res) + 1, "done": len(cases_res), "state": "done",
           "data": [{"company": "QA Chemist", "have": ["QA_Party1"], "created": ["QA_Bank_Contra"], "failed": {}}]}
    for i, (res, err) in enumerate(cases_res):
        cid = f"RR_CASE_{i:03d}"
        cd = d / cid
        cd.mkdir()
        c = {"id": cid, "display_id": cid, "name": f"Case {i}", "module": "Accounts", "author": "x", "steps": [{}]}
        steps = [{"text": "Run the Playwright script", "status": "ok" if res == "passed" else "bad", "secs": 3}]
        executor._save_run(job, c, {"outcome": res, "error": err, "failed_step": 0 if res != "passed" else -1,
                                    "seconds": 30}, steps, 1 if res == "passed" else 0)
        if res == "failed":
            (cd / "pw_01_test-failed-1.png").write_bytes(b"\x89PNG fake")
            (cd / "run.webm").write_bytes(b"webm")
    runreport.save_meta(job)
    return job


QA_MISSING = ('StepFailed: Step 38 failed: click xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()='
              '"QA_Bank_Contra"] locator.waitFor: Timeout 5000ms exceeded.')
COUNT = "Error: no new row in the list\n\nexpect(received).toBe(expected)\n\nExpected: 24\nReceived: 25\n\n  475 |"


def test_report_has_totals_reasons_screenshot_and_video(tmp_path):
    _job(tmp_path, [("passed", ""), ("failed", QA_MISSING), ("failed", COUNT)])
    mo = runreport.model("R-abc123")
    assert mo["count"]["Passed"] == 1 and mo["count"]["Failed"] == 2 and mo["not_run"] == 1
    bad = [x for x in mo["cases"] if x["result"] == "Fail"]
    assert "QA_Bank_Contra" in bad[0]["what"] and bad[0]["action"].startswith("Run it again")
    assert "expected 24" in bad[1]["what"] and "MargBooks had 25" in bad[1]["what"]
    page = runreport.html("R-abc123", "https://studio.example/testautomation")
    assert "data:image/png;base64," in page                       # the screenshot is inside the downloaded page
    assert "https://studio.example/testautomation/api/download?kind=video&amp;id=" in page
    assert "QA Chemist" in page and "QA_Bank_Contra" in page        # the test data made before the tests
    wb = openpyxl.load_workbook(io.BytesIO(runreport.xlsx("R-abc123")))
    rows = list(wb["Tests"].iter_rows(values_only=True))
    assert rows[0][:5] == ("#", "Test", "Title", "Module", "Result") and len(rows) == 4
    assert [r[4] for r in rows[1:]].count("Failed") == 2
    assert dict(wb["Summary"].iter_rows(values_only=True))["Passed"] == 1


def test_report_owner_and_mail_text(tmp_path):
    _job(tmp_path, [("failed", COUNT)])
    assert runreport.owner("R-abc123") == "qa@x.net"
    subject, text = runreport.mail_text("R-abc123", "https://s/x")
    assert subject == "Test run R-abc123: 0 passed, 1 failed" and "https://s/x" in text and "What to do:" in text
    with pytest.raises(KeyError):
        runreport.run_dir("../../etc")


def test_explain_gives_one_next_step_per_kind():
    assert explain.explain(QA_MISSING, "", "Fail")["action"] == "rerun"
    assert explain.explain(COUNT, "", "Fail")["action"] == "bug"
    saved = explain.explain('Error: the Journal Voucher is saved\n\nExpected pattern: /Saved/i\nReceived string:  ""\n', "", "Fail")
    assert "nothing showed" in saved["what"] and saved["action"] == "script"
    home = explain.explain('StepFailed: Step 194 failed: wait_text  Net Sale none of ["Last Sync","Net Sale"] visible after 60 s', "", "Fail")
    assert "home screen" in home["what"]
    assert explain.explain("Could not sign in: wrong password", "", "Fail")["action"] == "login"


def test_run_video_kept_on_failure_and_dropped_on_a_pass_without_video(tmp_path):
    out = tmp_path / "case"
    vdir = out / "video"
    vdir.mkdir(parents=True)
    (vdir / "short.webm").write_bytes(b"x")
    (vdir / "long.webm").write_bytes(b"x" * 50)
    direct._keep_video(vdir, out, keep=True)
    assert (out / "run.webm").read_bytes() == b"x" * 50 and not vdir.exists()
    out2 = tmp_path / "case2"
    (out2 / "video").mkdir(parents=True)
    (out2 / "video" / "a.webm").write_bytes(b"x")
    direct._keep_video(out2 / "video", out2, keep=False)
    assert not (out2 / "run.webm").exists() and not (out2 / "video").exists()


def test_mail_goes_to_the_runner_the_reviewers_and_the_copy_list(tmp_path, monkeypatch):
    from ui_studio import accounts, mailer, mode
    _job(tmp_path, [("passed", ""), ("failed", COUNT)])
    monkeypatch.setattr(runreport, "_reviewers", lambda ids: {"RR_CASE_001": "priyanka.d@margerp.net"})
    to, cc = runreport.recipients("R-abc123", "qa@x.net")
    assert to == "qa@x.net" and cc == ["priyanka.d@margerp.net", "ajay.aj@margerp.net", "sanjeev.k@margerp.net"]
    # Ajay running it himself: he is not mailed twice
    to, cc = runreport.recipients("R-abc123", "ajay.aj@margerp.net")
    assert to == "ajay.aj@margerp.net" and cc.count("ajay.aj@margerp.net") == 0
    # the copy list comes from the Mail settings once they are saved
    accounts.set_mail_settings({"host": "smtp.x.net", "sender": "s@x.net", "studio_url": "https://s.x/ta",
                                "report_cc": "boss@x.net; sanjeev.k@margerp.net"})
    assert accounts.report_cc() == ["boss@x.net", "sanjeev.k@margerp.net"]
    with pytest.raises(accounts.AuthError):
        accounts.set_mail_settings({"report_cc": "not-an-email"})
    sent = []
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(mailer, "send", lambda to, subject, text, cc=None, attachments=None: sent.append((to, subject, text, cc)))
    runreport.send_mail({"id": "R-abc123", "_owner": {"username": "qa@x.net"}})
    to, subject, text, cc = sent[0]
    assert to == "qa@x.net" and cc == ["priyanka.d@margerp.net", "boss@x.net", "sanjeev.k@margerp.net"]
    assert "Cases reviewed by priyanka.d@margerp.net: 0 of 1 passed." in text
    assert "https://s.x/ta/api/download?kind=runreport&id=R-abc123" in text
    # who may open the report: the runner, an admin, and everyone it was mailed to - nobody else
    assert runreport.can_read("R-abc123", {"username": "priyanka.d@margerp.net", "role": "qa"})
    assert runreport.can_read("R-abc123", {"username": "x@y.net", "role": "admin"})
    assert not runreport.can_read("R-abc123", {"username": "other@x.net", "role": "qa"})
