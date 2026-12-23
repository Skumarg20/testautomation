"""
What the MargBooks code says about a screen and its fields, for the AI fix of a replay.

The knowledge base in knowledge/*.yaml (and knowledge/extra/) was written from the three MargBooks repos through
code-kb: per screen its route, fields (id, label, type, required, rules, settings), flows, rules and messages. The
AI fix used to see only the screen at the failure and the locator registry, so it did not know, for example, that
Enter on an item opens the Batch window or that a field is switched on by a Control Room setting. context_for()
picks the few entries that belong to the failing line and the page it failed on. Read-only; cached by file time.
"""
from __future__ import annotations

import glob
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1] / "knowledge"            # backend/knowledge
_cache: dict = {"stamp": None, "fields": {}, "screens": []}
MAX_CHARS = 3000
_NOT_ID = {"formcontrolname", "cell", "grid", "keyed", "row", "tab", "the", "and", "ids", "per", "html", "spelling",
           "modal", "button", "input", "select", "list", "from", "with", "for", "name", "not", "only", "when"}


def _list(v) -> list[str]:
    """A knowledge value that is a list, one string, or nothing -> a list of strings."""
    if v is None:
        return []
    if isinstance(v, (list, tuple)):
        return [x.get("text") if isinstance(x, dict) and "text" in x else str(x) for x in v if x]
    return [str(v)]


def _stem(s: str) -> str:
    """An element id without the number that changes per row / per open: txt-itemLinkID-0 -> txt-itemlinkid,
    txtptmobile93 -> txtptmobile."""
    return re.sub(r"[-_]?\d+$", "", str(s or "").strip().lstrip("#")).lower()


def _with_bare(k: str) -> set[str]:
    """The id and the id without its txt / ddl / chk / btn prefix (#txtmrp and an entry 'mrp' meet)."""
    out = {k}
    bare = re.sub(r"^(txt|ddl|chk|btn)-?", "", k)
    if bare != k and len(bare) >= 3:
        out.add(bare)
    return out


def _id_keys(text: str) -> set[str]:
    """Every element id written in a knowledge entry: "itemLinkID (txt-itemLinkID<tab>)" -> itemlinkid,
    txt-itemlinkid; "txtmrp (mrp)" -> txtmrp, mrp."""
    out: set[str] = set()
    for tok in re.findall(r"[A-Za-z][\w-]{2,}", str(text or "")):
        k = _stem(tok)
        if len(k) >= 3 and k not in _NOT_ID:
            out |= _with_bare(k)
    return out


def _routes(text: str) -> list[str]:
    """The URL paths in a route entry; a path that starts with a parameter (/:type) names no screen."""
    return [r.rstrip("/") for r in re.findall(r"/[\w:/.-]+", str(text or "")) if len(r) > 1 and not r.startswith("/:")]


def _load() -> dict:
    files = sorted(glob.glob(str(ROOT / "*.yaml")) + glob.glob(str(ROOT / "extra" / "*.yaml")))
    stamp = tuple((f, Path(f).stat().st_mtime) for f in files)
    if _cache["stamp"] == stamp:
        return _cache
    fields: dict[str, list] = {}
    screens = []
    loader = getattr(yaml, "CSafeLoader", yaml.SafeLoader)
    for f in files:
        try:
            d = yaml.load(open(f, encoding="utf-8"), Loader=loader) or {}
        except Exception:  # noqa: BLE001  (one broken file must not stop the fix)
            continue
        for s in (d.get("screens") or []) if isinstance(d, dict) else []:
            if not isinstance(s, dict):
                continue
            scr = {"name": str(s.get("name") or ""), "route": str(s.get("route") or ""), "routes": _routes(s.get("route")),
                   "flows": _list(s.get("flows"))[:6], "rules": _list(s.get("rules"))[:4],
                   "messages": _list(s.get("messages"))[:5]}
            screens.append(scr)
            for fd in list(s.get("fields") or []) + list(s.get("grid_columns") or []):   # grid columns: same shape
                if not isinstance(fd, dict):
                    continue
                e = {"screen": scr["name"], "label": str(fd.get("label") or ""), "type": str(fd.get("type") or ""),
                     "required": fd.get("required") is True, "rules": _list(fd.get("rules"))[:4],
                     "settings": _list(fd.get("settings"))[:3]}
                for key in (_id_keys(fd.get("id") or "") | {e["label"].lower()}) - {""}:
                    fields.setdefault(key, []).append(e)
    _cache.update(stamp=stamp, fields=fields, screens=screens)
    return _cache


_ID = re.compile(r"""#([A-Za-z][\w-]*)|\[id\^?=\\?["']?([A-Za-z][\w-]*)|formcontrolname=\\?["']([\w-]+)|name:\s*'([^']{2,40})'""")


def _keys(line: str) -> list[str]:
    """The ids, form names and accessible names a Playwright line finds its element by."""
    out: list[str] = []
    for m in _ID.finditer(line or ""):
        k = next(g for g in m.groups() if g)
        if m.group(4):
            out.append(k.lower())
        else:
            out += sorted(_with_bare(_stem(k)), key=len, reverse=True)
    return out


def _route_score(path: str, routes: list[str]) -> int:
    """How much of the page path a route of the screen matches (the whole route; a :param matches one part)."""
    best = 0
    for r in routes:
        rx = "^" + re.sub(r":\w+", r"[^/]+", re.escape(r).replace(r"\:", ":")) + "(/|$)"
        if path and re.match(rx, path):
            best = max(best, len(r))
    return best


def _title(screen: dict) -> str:
    """The screen's name without its note in brackets: 'Sale Bill (editor, ...)' -> 'sale bill'."""
    return re.sub(r"\s*\(.*", "", screen["name"]).strip().lower()


def screen_for(path: str, seen: str = "") -> dict | None:
    """The screen whose route matches the page path best (the longest route); None for a path no screen has.
    Several screens can share one path (Sale Bill and Purchase Bill both open at /transaction): then the one whose
    name is written on the page (seen: the texts of the screen, e.g. the tab 'Sale Bill 1') is taken. When the page
    names none of them, the first is taken only if they are all about one thing (a word in every name); otherwise, and
    when it names two different ones, None (a wrong screen misleads the AI more than none)."""
    kb = _load()
    scored = [(_route_score(path, s["routes"]), s) for s in kb["screens"]]
    top = max((sc for sc, _ in scored), default=0)
    tied = [s for sc, s in scored if sc == top] if top else []
    if len({_title(s) for s in tied}) <= 1:
        return tied[0] if tied else None
    seen = str(seen or "").lower()
    named = [(sum(seen.count(alt.strip()) for alt in _title(s).split("/") if alt.strip()), s) for s in tied]
    best = max(n for n, _ in named)
    if best:
        winners = {_title(s) for n, s in named if n == best}
        return next(s for n, s in named if n == best) if len(winners) == 1 else None
    shared = set.intersection(*(set(re.findall(r"[a-z]{3,}", _title(s))) for s in tied))
    return tied[0] if shared else None          # all about one thing (item create / modify): any of them will do


def context_for(line: str, err: str = "", path: str = "", near: list[str] | None = None, seen: str = "") -> str:
    """Short notes for the AI: the fields named in the failing line (and the lines just before it) and the screen the
    replay failed on (by its URL path). '' when the knowledge base has nothing for them."""
    kb = _load()
    scr = screen_for(path, seen) if path else None
    parts: list[str] = []
    seen = set()
    for ln in [line] + list(near or []):
        for k in _keys(ln):
            hits = kb["fields"].get(k, [])
            if scr and any(e["screen"] == scr["name"] for e in hits):
                hits = [e for e in hits if e["screen"] == scr["name"]]    # the same id on the screen it failed on
            for e in hits[:2]:
                sig = (e["screen"], e["label"])
                if sig in seen:
                    continue
                seen.add(sig)
                head = f"Field '{e['label']}' ({e['screen']})" + (f", {e['type']}" if e["type"] else "") + \
                       (", required" if e["required"] else "")
                parts.append(head)
                parts += [f"  rule: {r}" for r in e["rules"]]
                parts += [f"  setting: {x}" for x in e["settings"]]
    if scr:
        parts.append(f"Screen: {scr['name']} ({scr['route']})")
        parts += [f"  flow: {x}" for x in scr["flows"]]
        parts += [f"  rule: {x}" for x in scr["rules"]]
        parts += [f"  message: {x}" for x in scr["messages"]]
    return "\n".join(parts)[:MAX_CHARS]
