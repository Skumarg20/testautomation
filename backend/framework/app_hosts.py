"""Which hosts belong to the MargBooks environment under test (1-Jan-2027, phase 2 of "Stable tests across many
environments"). Mirrors test-scripts/lib/envHosts.ts.

Rules that named margbooks.com by hand missed other environments: on pre-production the app is premargbooks.com and
its API gateway.premargbooks.com. The environment's own domain comes from its App URL and login URL; production's
margbooks.com always counts too, so nothing changes on production.
"""
from __future__ import annotations

import re
from urllib.parse import urlsplit

_IP = re.compile(r"^\d{1,3}(\.\d{1,3}){3}$")
_GATEWAY = re.compile(r"^(https?://(gateway[\w-]*\.[\w.-]+?)(?::\d+)?/v[\d.]+)/", re.I)


def _hostname(url: str) -> str:
    try:
        return (urlsplit(str(url or "")).hostname or "").lower()
    except ValueError:
        return ""


def site_domain(host: str) -> str:
    """books6.margbooks.com -> margbooks.com, accounts.premargbooks.com -> premargbooks.com; an IP address or a
    one-word host (localhost) stays as it is."""
    h = re.sub(r":\d+$", "", str(host or "").lower())
    if not h or _IP.match(h) or h.startswith("[") or "." not in h:
        return h
    p = h.split(".")
    keep = 3 if len(p) >= 3 and p[-2] in ("co", "com", "net", "org", "gov", "ac", "edu") and len(p[-1]) == 2 else 2
    return ".".join(p[-keep:])


def app_domains(*urls: str) -> list[str]:
    """The domains of the environment: of the given URLs (default: the settings' App URL and login URL), plus
    production's margbooks.com."""
    if not urls:
        from config.settings import settings
        urls = (settings.BASE_URL, settings.LOGIN_URL)
    out = ["margbooks.com"]
    for u in urls:
        d = site_domain(_hostname(u))
        if d and d not in out:
            out.append(d)
    return out


def is_app_host(host: str, *urls: str) -> bool:
    """The host is one of the environment's domains or a sub-host of one."""
    h = re.sub(r":\d+$", "", str(host or "").lower())
    return bool(h) and any(h == d or h.endswith("." + d) for d in app_domains(*urls))


def gateway_base(url: str, *urls: str) -> str:
    """'https://gatewayN.<domain>/v4.2' when `url` is a call to the environment's API gateway, else ''."""
    m = _GATEWAY.match(str(url or ""))
    return m.group(1) if m and is_app_host(m.group(2), *urls) else ""
