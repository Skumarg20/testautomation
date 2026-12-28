"""A run that cannot reach MargBooks while signing in says so, not "check your login" (27-Dec-2026 QA pass:
"Page.goto: net::ERR_ABORTED at https://books6.margbooks.com/login" was shown as a wrong URL / user / password)."""
from ui_studio import executor


def test_network_abort_at_the_login_page_is_a_network_problem():
    e = Exception("Page.goto: net::ERR_ABORTED at https://books6.margbooks.com/login")
    msg = executor.start_error(e)
    assert "did not answer" in msg and "net::ERR_ABORTED" in msg and "password in Settings" not in msg


def test_a_real_sign_in_problem_still_points_to_settings():
    msg = executor.start_error(Exception("login failed: wrong password"))
    assert "Check the URL, user and password in Settings" in msg
