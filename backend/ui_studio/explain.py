"""
Why a test failed, in simple words a manual QA understands: what happened, the likely reason, what to do next and
whose side it is on (the test, the app, the test data / setup, or the login / Studio).

Local rules first (free, instant), written from the failures this project really meets. They read the error text
and the step; nothing is guessed: an error no rule knows gets a plain generic summary, and the "Explain in simple
words" button can ask AI (explain_ai) for that one case.
"""
from __future__ import annotations

import re

SIDES = {"test": "Problem in the test (its steps or expected values need a change)",
         "app": "Possible problem in MargBooks (check it by hand and report it)",
         "setup": "Problem with the test data or the company setup, not the app",
         "login": "Problem with the login or the environment",
         "studio": "Problem in Test Studio itself (report it with the Feedback button)",
         "none": ""}


def _q(m: re.Match | None, i: int = 1) -> str:
    return (m.group(i) if m else "").strip()


def _readable_target(t: str) -> str:
    """xpath=//div[...="19,960.00 Cr"][...QA_Supplier_Reg...] -> "19,960.00 Cr" (QA_Supplier_Reg); #btnSave -> Save."""
    quoted = re.findall(r'=\s*\\?"([^"\\]{2,60})\\?"', t)
    words = [w for w in quoted if not re.fullmatch(r"[\w-]+", w) or re.search(r"[A-Z]", w)]
    if words:
        return ", ".join(f"“{w}”" for w in words[:3])
    m = re.search(r"role=(\w+):(.+)$|name=[\"']([^\"']+)", t)
    if m:
        return f"“{(m.group(2) or m.group(3) or '').strip()}”"
    m = re.search(r"#(?:btn|txt|ddl|chk)?([A-Za-z]+)", t)
    if m:
        return f"the “{re.sub(r'(?<!^)(?=[A-Z])', ' ', m.group(1))}” box/button"
    return f"“{t[:60]}”" if t else "it"


def _numbers(text: str) -> list[str]:
    return re.findall(r"\d[\d,]*\.\d{2}\s*(?:Cr|Dr)?", text or "")


# The one next step the Run screen offers as a button, per kind of problem (frontend run/parts.tsx ExplainBox):
# rerun = run the test again (the Studio puts settings and QA test data right before every run); login = open Settings
# > My MargBooks login; bug = download the bug pack to report it as a MargBooks bug; script = tell the automation team
# (the script needs a change); feedback = report a Test Studio problem.
ACTIONS = {"setup": "rerun", "login": "login", "app": "bug", "test": "script", "studio": "feedback", "none": ""}


def explain(err: str, step_text: str = "", result: str = "") -> dict:
    """{"what", "why", "next", "side", "side_text", "action"} for a failed / blocked / skipped test (empty for a pass)."""
    made = _explain(err, step_text, result)
    if made and "action" not in made:
        made["action"] = ACTIONS.get(made.get("side", ""), "")
    return made


def _explain(err: str, step_text: str = "", result: str = "") -> dict:
    e, step = err or "", (step_text or "").strip()
    stepn = _q(re.search(r"Step (\d+)", e))
    at = f"Step {stepn}" if stepn else "A step"
    lo = e.lower()

    def out(what, why, nxt, side, action=""):
        d = {"what": what, "why": why, "next": nxt, "side": side, "side_text": SIDES[side]}
        if action:
            d["action"] = action
        return d

    if not e and result in ("", "Pass", "passed"):
        return {}
    if result in ("Skip", "skipped") or lo.startswith("not run"):
        if "create or change data" in lo:
            return out("The test was not run, because it saves data and saving is switched off.",
                       "Settings > App under test > “Allow tests that create or change data” is off.",
                       "Turn it on if this test may save data in the QA test company, then run it again.", "setup")
        if "precondition" in lo or "4426" in lo:
            return out("The test was not run: the company does not have what this test needs.",
                       _q(re.search(r"precondition:?\s*(.+)", e, re.I | re.S))[:220] or e[:220],
                       "Run it in a company that has this setting, or ask the admin to set it up.", "setup")
        return out("The test was not run (skipped).", e[:220] or "The test said it does not apply here.",
                   "Read the reason; usually the company or a setting is not right for this test.", "setup")

    if "[studio-guard] blocked" in lo or "not a qa test company" in lo or "refused to run" in lo:
        return out(f"{at} was stopped before it could save anything.",
                   "The test tried to save or change data in a company that is not a QA test company. Real "
                   "companies are read-only for tests, so nothing was written.",
                   "Choose a QA test company in “Run this test in” (Record screen: “Fix without code”), then run "
                   "it again.", "test")
    if "rok diya gaya (suraksha)" in lo or "unsafeclick" in lo:
        return out(f"{at} was stopped by the safety check.",
                   "The step would click something dangerous (for example Delete) that the test is not allowed to.",
                   "Check the step: it should not delete real data. Change the step if it is wrong.", "test")
    if re.search(r"registered mobile no|waiting for locator\(\"input#password\"\)|could not sign in|signinfailed|"
                 r"sign-in try|login(?:blocked)?\b.*fail", lo):
        return out("The test could not log in to MargBooks.",
                   "The MargBooks user id or password in Settings is wrong, or the login page changed.",
                   "Press Settings > Test login. Fix the login there and run again.", "login")
    shown = re.search(r"The app showed: (.+)$", e, re.M)
    shown_txt = shown.group(1).strip() if shown else ""
    if shown and re.search(r"already exist|duplicate", shown_txt, re.I):
        msg = next((t.strip(" '") for t in shown_txt.split(" / ") if re.search(r"already exist|duplicate", t, re.I)), "")
        return out(f"MargBooks did not save: it said “{msg}”.",
                   "The name the test types was already saved by an earlier run, and MargBooks does not allow the "
                   "same name twice.",
                   "Press “Make … new every run” below: the name gets a new number every run. Or change the name "
                   "in the test by hand.", "test")
    if shown and "expected text not on page" in lo:
        want = _q(re.search(r"Expected text not on page: '([^']*)'", e))
        need = next((t.strip(" '") for t in shown_txt.split(" / ")
                     if re.search(r"please (enter|select|choose)|required|mandatory|cannot be (empty|blank)", t, re.I)), "")
        if need:      # MargBooks refused to save: a box it needs is empty (Patient Name, Mode of Payment...)
            return out(f"{at}: MargBooks did not save. It asked: “{need}”.",
                       "A box MargBooks needs is empty in this company, so the bill / form was not saved and the "
                       "success message never came.",
                       "Record the test again and fill that box before Save (or choose the QA company where it "
                       "is not needed).", "test")
        return out(f"{at}: the test looks for “{want}”, but MargBooks showed {shown_txt}.",
                   "The message the test checks is not the one MargBooks shows (or the action did not work).",
                   "If MargBooks' message is the right one, press “Use the app's message” below (when it is "
                   "offered) or record the check again. If it is an error, the steps before need a change.", "test")
    if re.search(r"(page\.goto|navigating to).{0,200}(timeout|exceeded)|timeout.{0,40}exceeded.{0,300}navigating to",
                 lo, re.S):
        return out("The Studio could not open MargBooks: the page did not load in time.",
                   "The computer that runs the Studio cannot reach the MargBooks address in Settings (network, "
                   "firewall or VPN), or MargBooks was down.",
                   "Open the MargBooks address from the Studio's computer. If it opens elsewhere but not there, ask "
                   "the network team to allow it. Then run again.", "login")
    if re.search(r"net::err_|err_name_not_resolved|err_connection|err_internet", lo):
        return out("The browser could not reach MargBooks.",
                   "The internet / VPN was down or MargBooks did not answer.",
                   "Check the network and open MargBooks in your own browser, then run again.", "login")
    if re.search(r"target page, context or browser has been closed|browser has been closed|session ended", lo):
        return out(f"{at} could not finish: the browser page closed in the middle.",
                   "MargBooks logged the test out (the same login was used somewhere else at the same time) or the "
                   "browser was closed.",
                   "Do not use the same MargBooks login elsewhere during a run. Run the test again.", "login")
    if lo.startswith("test data missing:"):          # testdata.explain_failure: a record the data step could not make
        names = _q(re.search(r"Test data missing:\s*(.+?) could not be created", e))
        return out(f"{at} failed: the test data {names or 'it needs'} is not in the company.",
                   "Before the run the Studio tried to create it and could not: " +
                   (_q(re.search(r"before the run \((.+?)\)\.", e)) or "see the run log") + ".",
                   "Create it by hand in the QA company (same name), or tell the automation team, then run again.",
                   "setup", "rerun")
    if "blocked (environment)" in lo or "environmentnotready" in lo:
        return out("The test could not start: the company is not ready for it.",
                   _q(re.search(r"BLOCKED \(environment\):\s*(.+?)(?:\n|$)", e)) or e[:220],
                   "Run it again: the Studio puts the company settings right first. If it stays blocked, tell the "
                   "automation team what the message says.", "setup", "rerun")
    qa = re.search(r'(?:normalize-space\(\)\s*=\s*|hasText:\s*|text=|name=)\\?["\']((?:QA|qa)_[A-Za-z0-9_]+)', e)
    if qa and re.search(r"timeout|not visible|waiting for|not found|no visible", lo):
        name = qa.group(1)
        return out(f"{at} failed: the test data “{name}” was not in the list on the screen.",
                   f"“{name}” is a party, item or ledger the test expects to be in the QA company already. It is not "
                   "there (never created in this company, or renamed / deleted by someone).",
                   f"Run the test again: before each run the Studio creates the QA test data it knows. If it fails the "
                   f"same way, tell the automation team that “{name}” must be added to the test data list (or create "
                   "it by hand with that exact name).", "setup", "rerun")
    m = re.search(r"wait_text\s+(.+?)\s+none of \[(.+?)\] visible", e)
    if m:
        return out(f"{at} failed: MargBooks did not come back to its home screen.",
                   "At the end the test goes back to the dashboard, but a window of the test stayed open (a popup, "
                   "a form or a print window), so the home screen never showed.",
                   "Look at the screenshot: the window that is still open is the one the script must close. Tell the "
                   "automation team; the test's own checks before this step had passed.", "test")
    m = re.search(r"Error:\s*([^\n]+?)\s*\n(?:.|\n)*?Expected(?: pattern)?:\s*([^\n]+)\n\s*Received(?: string)?:\s*([^\n]*)", e)
    if m:
        check, want, got = _q(m, 1)[:120], _q(m, 2).strip()[:80], _q(m, 3).strip().strip('"')[:80]
        if not got:
            return out(f"{at} failed: the test checked “{check}”, but nothing showed.",
                       "The message the test waits for (for example “Saved Successfully”) never came: MargBooks did "
                       "not save, or a popup asked something first.",
                       "Look at the screenshot. If a popup asks for something, the script needs that step (tell the "
                       "automation team). If MargBooks showed an error, report it as a MargBooks bug.", "test")
        nums = re.fullmatch(r"-?[\d.,]+", want.replace(" ", "")) and re.fullmatch(r"-?[\d.,]+", got.replace(" ", ""))
        return out(f"{at} failed: the test checked “{check}”: it expected {want}, MargBooks had {got}.",
                   ("A count or amount was different. Often an earlier test (or an earlier try of this one) left an "
                    "extra record behind, or the app counted differently.") if nums else
                   "MargBooks showed a different value than the test expects.",
                   "Check it by hand in MargBooks. If MargBooks is right, the test needs a change (tell the automation "
                   "team); if MargBooks is wrong, report it as a MargBooks bug.", "app")
    if "stock" in lo and ("not enough" in lo or "negative" in lo):
        return out(f"{at} failed: the item did not have enough stock.",
                   "Other tests sold this item's stock before this test ran.",
                   "Add stock to the item in the QA company (or let Studio put test data back) and run again.", "setup")
    if "is not in this company any more" in lo or "test data" in lo and "used" in lo:
        return out(f"{at} failed: the test data it needs is missing.",
                   "Another test used or deleted the party / item / bill this test needs.",
                   "Create the missing data in the QA company again, then run the test again.", "setup")
    if re.search(r"settinglocked|featureoff|module.*not enabled|control room|precondition", lo):
        return out(f"{at} failed because of a company setting.",
                   "A Control Room setting this test needs is not set (or may not be changed by tests).",
                   "Ask the admin to set the setting named above in the QA company, then run again.", "setup")
    if re.search(r"disabled|not enabled|readonly", lo):
        return out(f"{at} failed: the box or button was greyed out (disabled).",
                   "A Control Room setting decides whether this field can be used, and it is off in this company.",
                   "Turn the setting on in the QA company (or use a company where it is on) and run again.", "setup")
    if re.search(r"intercepts pointer|covered by", lo):
        return out(f"{at} failed: a popup window was covering the screen.",
                   "A window (for example a batch, discount or confirmation popup) opened and was not closed by the "
                   "test.",
                   "Add a step that answers / closes that popup before this step.", "test")
    if "strict mode violation" in lo:
        return out(f"{at} failed: more than one thing on the screen matched.",
                   "The step points at a button / box that appears more than once, so the test cannot tell which.",
                   "Make the step more exact (name the screen or the row).", "test")

    m = re.search(r"expected to have (?:text|value) ['\"]?(.+?)['\"]?\s*\n?\s*Actual value:\s*(.+?)(?:\n|$)", e, re.S)
    if m:
        want, got = _q(m, 1)[:80], _q(m, 2)[:80]
        return out(f"{at} failed: MargBooks showed “{got}”, the test expected “{want}”.",
                   "Either the app shows a different value than it should, or the test expects an old / fixed value "
                   "(numbers like totals and balances change every time other tests run).",
                   "Check the value by hand in MargBooks. If the app is right, change the expected value in the test; "
                   "if the app is wrong, report it as an app bug.", "app")
    m = re.search(r"Not the same:\s*'?(.+?)'?\s+vs\s+'?(.+?)'?(?:\n|$)", e)
    if m:
        return out(f"{at} failed: two figures that should match did not ({_q(m, 1)[:50]} and {_q(m, 2)[:50]}).",
                   "The amount changed by a different value than the test expects.",
                   "Check both figures by hand. A real difference is an app bug; else fix the expected change.",
                   "app")
    m = re.search(r"Page URL expected to be .*?\n?\s*Actual value:\s*(\S+)", e, re.S)
    if m:
        url = _q(m)
        where = "the login page" if "/login" in url else "the company list" if "user-company" in url else url
        return out(f"{at} failed: the expected screen did not open; MargBooks stayed on {where}.",
                   "The previous step did not finish (for example the login or company choice did not go through).",
                   "Open the screenshot of the failing step to see where it stopped.", "login" if "/login" in url else "test")
    m = re.search(r"Not visible:\s*(.+)", e)
    if m or "no visible text" in lo:
        target = _readable_target(_q(m)) if m else \
            f"“{_q(re.search(r'no visible text ([^\n]+?) after', e)).strip(chr(39) + chr(34))}”"
        nums = _numbers(target)
        if nums:
            return out(f"{at} failed: the screen did not show {', '.join(nums)}.",
                       "The test expects a fixed amount, but amounts like balances and totals change every time a "
                       "bill is saved (by this test or others).",
                       "Change the test to read the amount before and after, and check the difference instead.", "test")
        return out(f"{at} failed: the screen did not show {target}.",
                   "The screen was different from what the test expects: it opened late, a popup was in the way, "
                   "or the label / data is different in this company.",
                   "Look at the screenshot of this step. If the screen is right, change the step; if MargBooks is "
                   "wrong, report it.", "test")
    if re.search(r"timeout|waiting for|not found|nahi mila", lo):
        raw = _q(re.search(r"waiting for (?:locator\()?(.+)", e))
        target = _readable_target(raw)
        row = re.search(r"get_by_role\(\s*[\"'](gridcell|row|option|cell|listitem)[\"']|role=(?:gridcell|row|option|cell)", raw)
        name = _q(re.search(r"name=[\"']([^\"']+)", raw)) or _q(re.search(r"role=\w+:([^>]+?)(?:\s*>>|$)", raw))
        if row and name and not re.match(r"QA[_ ]", name, re.I):
            # a row of a list (a party, an item) that is not QA test data: the test was recorded elsewhere
            return out(f"{at} failed: “{name}” was not in the list on the screen.",
                       f"“{name}” is a row of a list (a party, an item...) that is not part of the QA test data "
                       "(QA_Party_..., QA_Item_...). The test was probably recorded in another company: in this "
                       "company that row does not exist, or the list did not open by itself.",
                       "Choose the QA test company you recorded in (Run this test in), or record the test again in a "
                       "QA test company using its parties and items.", "setup")
        return out(f"{at} failed: {target} was not found on the screen in time.",
                   "The screen was slow, a popup was in the way, or the button / box has a different name now.",
                   "Look at the screenshot of this step. If the screen looks right, the step must be updated.",
                   "test")
    first = next((ln.strip() for ln in e.split("\n") if ln.strip()), "")
    return out(f"{at} failed." + (f" ({step[:80]})" if step else ""),
               f"The message from the test was: {first[:200]}" if first else "No message was given.",
               "Open the screenshot and the video of the run. Use “Explain in simple words” for an AI explanation.",
               "test")


# The failed check in plain words (2-Jan-2027), shown at the top of a failure (drawer, Run screen, report, Excel,
# mail) above the technical message: a Playwright expect() error says "Expected: X" / "Received: Y", and a check
# written as expect(x, 'Bill A amount is ₹1,000') puts that message on the line above the expect(...) line.
_ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
_EXPECT_LINE = re.compile(r"^\s*(?:Error:\s*)?(?:Timed out \d+ms waiting for )?expect(?:\.soft)?\((?:received|locator|page)\)", re.M)
_WANT = re.compile(r"^\s*Expected(?: pattern| string| substring| value| length| count)?:\s*(.+?)\s*$", re.M)
_GOT = re.compile(r"^\s*Received(?: string| value| length| array| object| count)?:\s*(.*?)\s*$", re.M)


def _said(v: str) -> str:
    v = re.sub(r"\s*\(line \d+ of [^)]+\)\s*$", "", v).strip()    # direct._play_spec adds where the check is
    if v in ('""', "''", ""):
        return "nothing (empty)"
    if v in ("<element(s) not found>", "<element not found>"):
        return "nothing: it was not on the screen"
    return v[:120]


def failed_check(err: str) -> str:
    """'Check failed: <its message> — expected X, got Y' for a failed expect() in a test's error; '' for any other
    error (a click that timed out, a login problem...), which explain() puts in words instead."""
    e = _ANSI.sub("", err or "")
    m = _EXPECT_LINE.search(e)
    if not m:
        return ""
    msg = ""
    before = [ln.strip() for ln in e[:m.start()].split("\n") if ln.strip()]
    if before and before[-1].startswith("Error:"):       # expect(x, 'message'): Playwright's "Error: message" line
        msg = before[-1][len("Error:"):].strip()
    rest = e[m.start():]
    cut = rest.find("Call log:")
    rest = rest[:cut] if cut > 0 else rest
    want, got = _WANT.search(rest), _GOT.search(rest)
    values = ", ".join(x for x in (f"expected {_said(want.group(1))}" if want else "",
                                   f"got {_said(got.group(1))}" if got else "") if x)
    if not (msg or values):
        return ""
    return "Check failed: " + " — ".join(x for x in (msg[:200], values) if x)


def explain_ai(err: str, step_text: str = "", test_name: str = "") -> dict:
    """AI explanation for an error the rules do not know. Cached and metered like every Studio AI call."""
    from ui_studio import state
    ans, _tok, _cached = state.ai_json(
        "explain.failure",
        "You explain an automated UI test failure of MargBooks (an accounting web app) to a manual QA who does not "
        "read code. Simple English, short sentences, no code, no selectors. Reply JSON {\"what\": \"what happened, "
        "one sentence\", \"why\": \"the most likely reason\", \"next\": \"what the QA should do next\", \"side\": "
        "\"test|app|setup|login\"}.",
        f"test: {test_name[:120]}\nstep: {step_text[:200]}\nerror: {err[:1200]}", 400)
    side = str((ans or {}).get("side") or "test")
    side = side if side in SIDES else "test"
    return {"what": str(ans.get("what") or ""), "why": str(ans.get("why") or ""), "next": str(ans.get("next") or ""),
            "side": side, "side_text": SIDES[side], "ai": True}
