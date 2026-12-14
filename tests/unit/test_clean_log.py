from ui_studio import executor

RAW = """  [safety] ALLOW_DESTRUCTIVE=true -- guard OFF. Data badal sakta hai!
  [netguard] ALLOW_DESTRUCTIVE=true -- delete requests JAANE DI JAYENGI
Signing in...
Entering the password and pressing CONTINUE
MargBooks server(s) not answering: books4.margbooks.com (network: this machine cannot reach them; not the test or the app)
Sign-in try 2 failed: 'MargBooks server(s) not answering: books4.margbooks.com'
Saving the trace and video
Traceback (most recent call last):
  File "/app/ui_studio/executor.py", line 80, in _sign_in
    return login(page, log=on_log)
           ^^^^^^^^^^^^^^^^^^^^^^^
framework.auth.LoginBlocked: MargBooks server(s) not answering: books4.margbooks.com
Anjaan screen pe atke hain: chrome-error://chromewebdata/
The above exception was the direct cause of the following exception:
Traceback (most recent call last):
  File "/app/ui_studio/worker.py", line 52, in main
ui_studio.executor.SignInFailed: MargBooks login failed: books4
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  File "/app/ui_studio/executor.py", line 1751, in _call_play
Run stopped: MargBooks login failed: books4 not answering
"""


def test_the_qa_sees_plain_lines_without_tracebacks_or_startup_notes():
    out = executor.clean_log(RAW)
    assert "Traceback" not in out and 'File "' not in out and "^^^" not in out
    assert "[safety]" not in out and "[netguard]" not in out
    assert "framework.auth.LoginBlocked" not in out and "ui_studio.executor.SignInFailed" not in out
    for keep in ("Signing in...", "MargBooks server(s) not answering: books4", "Sign-in try 2 failed",
                 "Run stopped: MargBooks login failed"):
        assert keep in out


def test_a_network_block_does_not_tell_the_qa_to_check_the_login():
    e = RuntimeError("MargBooks server(s) not answering: books4.margbooks.com (network: ...)")
    msg = executor._plain_login_error(e)
    assert "books4" in msg and "Settings" not in msg and "Try again" not in msg
