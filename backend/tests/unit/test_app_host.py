"""
Login ke baad app ka asli host pakadna -- browser ke bina test.

ASLI BUG: .env me books5 tha, company books4 pe khulti thi. Crawler har page
ke baad bp.goto("/dashboard") karta tha, jo books5 pe jaata tha (wahan session
nahi), Sign In page aata tha, aur crawler "app mar gayi" samajh ke dobara login
karta rehta tha.
"""
import pytest

from config.settings import Settings, settings
from framework import auth


class FakePage:
    def __init__(self, url):
        self.url = url


@pytest.fixture(autouse=True)
def _restore(monkeypatch):
    monkeypatch.setattr(Settings, "BASE_URL", "https://books5.margbooks.com")
    monkeypatch.setattr(settings, "BASE_URL", "https://books5.margbooks.com", raising=False)
    monkeypatch.setattr(Settings, "LOGIN_URL", "https://accounts.margbooks.com")
    monkeypatch.setattr(settings, "LOGIN_URL", "https://accounts.margbooks.com", raising=False)


def test_asli_host_alag_ho_to_BASE_URL_badal_jata_hai(monkeypatch):
    monkeypatch.delenv("STUDIO_STRICT_APP_HOST", raising=False)   # default since 31-Dec-2026: follow MargBooks
    new = auth.sync_app_host(FakePage("https://books4.margbooks.com/dashboard"))
    assert new == "https://books4.margbooks.com"
    assert settings.BASE_URL == "https://books4.margbooks.com"
    assert Settings.BASE_URL == "https://books4.margbooks.com", \
        "class par bhi lagna chahiye, warna naya Settings purani value dega"


def test_goto_ab_asli_host_par_jata_hai(monkeypatch):
    monkeypatch.setenv("STUDIO_STRICT_APP_HOST", "0")      # switched off by hand: same as the default
    """bp.goto('/dashboard') ka URL BASE_URL se bante hai -- wahi badalna tha."""
    auth.sync_app_host(FakePage("https://books4.margbooks.com/mstr/margsetup-controlroom"))
    path = "/dashboard"
    assert f"{settings.BASE_URL}{path}" == "https://books4.margbooks.com/dashboard"


def test_host_wahi_ho_to_kuch_nahi_badalta():
    assert auth.sync_app_host(FakePage("https://books5.margbooks.com/dashboard")) is None
    assert settings.BASE_URL == "https://books5.margbooks.com"


def test_login_ka_domain_app_ka_domain_nahi_maana_jata():
    """Agar abhi bhi accounts.margbooks.com par hain to wo app nahi hai."""
    assert auth.sync_app_host(FakePage("https://accounts.margbooks.com/user-company")) is None
    assert settings.BASE_URL == "https://books5.margbooks.com"


@pytest.mark.parametrize("url", ["", "about:blank", "data:text/html,x", None])
def test_ajeeb_url_par_kuch_nahi_badalta(url):
    assert auth.sync_app_host(FakePage(url)) is None
    assert settings.BASE_URL == "https://books5.margbooks.com"


def test_login_har_raste_se_host_sync_karta_hai():
    """Naya login aur saved-session dono -- koi bhi raasta chhoot na jaye."""
    import inspect
    src = inspect.getsource(auth._login_steps)          # the steps of login() (login() wraps them)
    assert src.count("sync_app_host(") >= 2, "login ke kisi raaste me host sync nahi hota"


def test_by_default_a_load_balanced_server_is_followed(monkeypatch):
    """31-Dec-2026: MargBooks is load-balanced; a login opened on another server (or pre-production's hand-off from
    accounts.premargbooks.com to premargbooks.com) is followed, not stopped."""
    monkeypatch.delenv("STUDIO_STRICT_APP_HOST", raising=False)
    auth.check_host("books4.margbooks.com")                  # no WrongAppHost
    assert auth.sync_app_host(FakePage("https://books4.margbooks.com/dashboard")) == "https://books4.margbooks.com"
    monkeypatch.setattr(Settings, "BASE_URL", "https://accounts.premargbooks.com")
    monkeypatch.setattr(settings, "BASE_URL", "https://accounts.premargbooks.com", raising=False)
    monkeypatch.setattr(Settings, "LOGIN_URL", "https://accounts.premargbooks.com/login")
    monkeypatch.setattr(settings, "LOGIN_URL", "https://accounts.premargbooks.com/login", raising=False)
    auth.sync_app_host(FakePage("https://premargbooks.com/dashboard"))
    assert settings.BASE_URL == "https://premargbooks.com"


def test_strict_when_switched_on_another_server_stops_the_run_and_nothing_switches(monkeypatch):
    monkeypatch.setenv("STUDIO_STRICT_APP_HOST", "1")
    with pytest.raises(auth.WrongAppHost) as e:
        auth.sync_app_host(FakePage("https://books4.margbooks.com/dashboard"))
    assert "books4.margbooks.com" in str(e.value) and "books5.margbooks.com" in str(e.value)
    assert "password" not in str(e.value).lower()           # the plain sign-in error must not read as a bad password
    assert settings.BASE_URL == "https://books5.margbooks.com"


@pytest.mark.parametrize("url", ["https://books5.margbooks.com/dashboard", "https://accounts.margbooks.com/login",
                                 "https://accountslogin.margbooks.com/x", "https://www.google.com/", "about:blank"])
def test_strict_check_lets_the_app_url_and_sign_in_pages_pass(monkeypatch, url):
    monkeypatch.setenv("STUDIO_STRICT_APP_HOST", "1")
    auth.check_app_host(FakePage(url))


def test_a_hand_off_to_another_server_is_opened_on_the_app_url(monkeypatch):
    monkeypatch.setattr(Settings, "BASE_URL", "https://books6.margbooks.com")
    monkeypatch.setattr(settings, "BASE_URL", "https://books6.margbooks.com", raising=False)
    assert auth.on_app_url("https://books1.margbooks.com/login?c=abc&x=1") == "https://books6.margbooks.com/login?c=abc&x=1"
    assert auth.on_app_url("https://books4.margbooks.com/dashboard") == "https://books6.margbooks.com/dashboard"
