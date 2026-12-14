"""
A stable way to find an element that was recorded by its position ('the second +', .nth(1)), found in the live app.

The page is open at the moment the recorded click would happen. The element is described (id, form name, title,
label, the text right before it, ...), every candidate is tried in the page, and only one that finds exactly this
element (count 1, the same node) is kept. When none works, AI is asked with the element's HTML, and what it proposes
is tested the same way: nothing is suggested that was not checked in the app.

Result: {"ok": True, "kind": "css|xpath|role|label", "sel": ..., "plain": "the '+' right after 'Sale'", "how": ...}
     or {"ok": False, "why": ..., "html": ...}
"""
from __future__ import annotations

import json
import re

# ids that are made up by the app or the browser and change between builds / page loads
_AUTO_ID = re.compile(r"(^|[-_])(mat|cdk|ng|mdc|ngb|ag)[-_]|\d{4,}|^[a-f0-9]{8,}$|^\d", re.I)
# what an AI candidate may not use: the grid's own render numbers (comp-id 2029), a passing focus / hover, position
_MADE_UP = re.compile(r"comp-id|ag-cell-focus|ag-row-focus|ag-column-hover|ag-row-hover|:focus|:hover|"
                      r"nth-child|nth-of-type|:nth\(|>> ?nth=")
# a running number glued to the name: txtptmobile58 / 73 / 98 for the same box in three recordings
_RUNNING_NO = re.compile(r"[a-z]\d{2,}$")

_DESCRIBE = r"""
(e) => {
  const txt = n => ((n && (n.innerText || n.textContent)) || '').replace(/\s+/g, ' ').trim();
  const own = txt(e);
  let prev = e.previousElementSibling, prevText = '';
  while (prev && !prevText) { prevText = txt(prev); if (!prevText) prev = prev.previousElementSibling; }
  let label = '';
  if (e.id) { const l = document.querySelector('label[for="' + CSS.escape(e.id) + '"]'); if (l) label = txt(l); }
  if (!label && e.closest('label')) label = txt(e.closest('label'));
  const row = e.closest('li, tr, .form-group, .row, .col, td, div');
  // the menu it sits in: the first link of the list item one level up ("Sale" for Sale > Bill +)
  let group = '';
  const li1 = e.closest('li'), li2 = li1 && li1.parentElement ? li1.parentElement.closest('li') : null;
  if (li2) { const a = [...li2.children].find(c => c.tagName === 'A'); if (a) group = txt(a); }
  // a cell of a grid (ag-grid): its column id and its line, and the column's heading
  const cell = e.closest('[col-id]'), rowEl = e.closest('[row-index]');
  const colId = cell ? cell.getAttribute('col-id') || '' : '', rowIndex = rowEl ? rowEl.getAttribute('row-index') || '' : '';
  const head = colId ? document.querySelector('.ag-header-cell[col-id="' + CSS.escape(colId) + '"]') : null;
  return {
    colId, rowIndex, inCell: !!cell && cell !== e, colHead: txt(head).slice(0, 40),
    inPopup: !!e.closest('ngb-modal-window, .modal'),
    group: group.slice(0, 60),
    tag: e.tagName.toLowerCase(), id: e.id || '', name: e.getAttribute('name') || '',
    fcn: e.getAttribute('formcontrolname') || '', title: e.getAttribute('title') || '',
    aria: e.getAttribute('aria-label') || '', placeholder: e.getAttribute('placeholder') || '',
    type: e.getAttribute('type') || '', role: e.getAttribute('role') || '', cls: (e.className || '').toString(),
    own: own.slice(0, 60), prevTag: prev ? prev.tagName.toLowerCase() : '', prevText: prevText.slice(0, 60),
    label: label.slice(0, 60), rowText: txt(row).slice(0, 120),
    html: e.outerHTML.slice(0, 400), parentHtml: (e.parentElement ? e.parentElement.outerHTML : '').slice(0, 900),
  };
}
"""


def _xq(s: str) -> str:
    """A string literal for XPath."""
    if '"' not in s:
        return f'"{s}"'
    if "'" not in s:
        return f"'{s}'"
    return "concat(" + ", '\"', ".join(f'"{p}"' for p in s.split('"')) + ")"


def _css_q(s: str) -> str:
    return s.replace("\\", "\\\\").replace('"', '\\"')


def candidates(d: dict) -> list[dict]:
    """Stable ways to find the element, the most stable first (only what describes it, not where it sits)."""
    out: list[dict] = []
    tag, own = d.get("tag") or "*", d.get("own") or ""
    if d.get("id") and re.search(r"[A-Za-z]\d+$", d["id"]) and not _RUNNING_NO.search(d["id"]):
        # txtptmobile9 now, txtptmobile58 when recorded: the part that stays first; it is kept only when it finds
        # this one box, else the full id below (txtQty1 / txtQty2 are two boxes)
        stem = re.sub(r"\d+$", "", d["id"])
        out.append({"kind": "css", "sel": f'{tag}[id^="{_css_q(stem)}"]', "plain": f"its id that starts with “{stem}”"})
        out.append({"kind": "css", "sel": f'{tag}[id^="{_css_q(stem)}"] >> visible=true',
                    "plain": f"its id that starts with “{stem}” (on screen)"})
    if d.get("id") and not _AUTO_ID.search(d["id"]) and not _RUNNING_NO.search(d["id"]):
        out.append({"kind": "css", "sel": f"#{d['id']}" if re.fullmatch(r"[A-Za-z][\w-]*", d["id"])
                    else f'[id="{_css_q(d["id"])}"]', "plain": f"its id “{d['id']}”"})
    if d.get("fcn"):
        out.append({"kind": "css", "sel": f'[formcontrolname="{_css_q(d["fcn"])}"]', "plain": f"its form name “{d['fcn']}”"})
    if d.get("id") and _RUNNING_NO.search(d["id"]):
        stem = re.sub(r"\d+$", "", d["id"])            # txtptmobile58 -> txtptmobile (the part that stays)
        out.append({"kind": "css", "sel": f'{tag}[id^="{_css_q(stem)}"]', "plain": f"its id that starts with “{stem}”"})
        out.append({"kind": "css", "sel": f'{tag}[id^="{_css_q(stem)}"] >> visible=true',
                    "plain": f"its id that starts with “{stem}” (on screen)"})
    if d.get("name") and not _AUTO_ID.search(d["name"]):
        out.append({"kind": "css", "sel": f'{tag}[name="{_css_q(d["name"])}"]', "plain": f"its name “{d['name']}”"})
    for attr, word in (("aria", "aria-label"), ("title", "title"), ("placeholder", "placeholder")):
        if d.get(attr):
            out.append({"kind": "css", "sel": f'{tag}[{word}="{_css_q(d[attr])}"]', "plain": f"its {word} “{d[attr]}”"})
    if d.get("label"):
        out.append({"kind": "label", "sel": d["label"], "plain": f"its label “{d['label']}”"})
    # a symbol / short text ('+', '×', 'Add') is the same for many: take the text right before it
    if d.get("prevText") and d.get("prevTag"):
        me = f"[normalize-space()={_xq(own)}]" if own else ""
        after = f"{d['prevTag']}[normalize-space()={_xq(d['prevText'])}]/following-sibling::{tag}{me}"
        if d.get("group") and d["group"] != d["prevText"]:
            # the same label is in other menus too (Bill in Sale, Purchase, Sale Return...): name the menu
            out.append({"kind": "xpath", "sel": f"//li[a[normalize-space()={_xq(d['group'])}]]//{after}",
                        "plain": f"the “{own or tag}” right after “{d['prevText']}” in “{d['group']}”"})
        out.append({"kind": "xpath",
                    "sel": f"//{d['prevTag']}[normalize-space()={_xq(d['prevText'])}]/following-sibling::{tag}{me}",
                    "plain": f"the “{own or tag}” right after “{d['prevText']}”"})
        out.append({"kind": "xpath",
                    "sel": f"//*[normalize-space()={_xq(d['prevText'])}]/following-sibling::{tag}{me}",
                    "plain": f"the “{own or tag}” right after “{d['prevText']}”"})
    if own and len(own) > 2:
        out.append({"kind": "xpath", "sel": f"//{tag}[normalize-space()={_xq(own)}]", "plain": f"its text “{own}”"})
    # (not in a popup list: Select Item / the batch window show other lines every time, a line number there is a
    # position again; such a line stays as recorded)
    if d.get("colId") and d.get("rowIndex") not in (None, "") and not _AUTO_ID.search(d["colId"])             and not d.get("inPopup"):
        # a grid cell (often empty, no text of its own): the column by its id and the line by its number
        col = d.get("colHead") or d["colId"]
        cell = f'[row-index="{_css_q(d["rowIndex"])}"] [col-id="{_css_q(d["colId"])}"]'
        sel = cell + (f" {tag}" if d.get("inCell") else "")
        line = int(d["rowIndex"]) + 1 if str(d["rowIndex"]).isdigit() else d["rowIndex"]
        out.append({"kind": "css", "sel": sel, "plain": f"the “{col}” cell in line {line}"})
        out.append({"kind": "css", "sel": sel + " >> visible=true", "plain": f"the “{col}” cell in line {line} (on screen)"})
    if d.get("prevText") and d.get("prevTag"):
        # last: only what is on screen now (the menu the test has just opened); hidden menus do not count
        out.append({"kind": "xpath", "sel": f"//{after} >> visible=true",
                    "plain": f"the “{own or tag}” right after “{d['prevText']}” (on screen)"})
    return out


def _try(page, el, c: dict) -> bool:
    """True when the candidate finds exactly this element (one match, the same node)."""
    try:
        if c["kind"] == "label":
            loc = page.get_by_label(c["sel"], exact=True)
        elif c["kind"] == "xpath":
            loc = page.locator("xpath=" + c["sel"])
        elif c["kind"] == "role":
            loc = page.get_by_role(c["role"], name=c["sel"], exact=True)
        else:
            loc = page.locator(c["sel"])
        if loc.count() != 1:
            return False
        return bool(loc.first.evaluate("(a, b) => a === b", el.element_handle()))
    except Exception:  # noqa: BLE001
        return False


def _ai(d: dict) -> list[dict]:
    """Ask AI for more candidates, from the element's HTML (they are tested in the page before use)."""
    try:
        from framework import ai
        if not ai.available().get("active"):
            return []
        sys_ = ("You write Playwright selectors for one element of a web page. Never use position (nth-child, "
                "nth-of-type, :nth, index) and never ids that look generated (long numbers, mat-input-N). Prefer "
                "text that a user sees next to the element. Answer JSON: {\"candidates\": [{\"kind\": \"css\" or "
                "\"xpath\", \"sel\": \"...\", \"plain\": \"short words for a tester\"}]}, at most 4.")
        user = json.dumps({k: d.get(k) for k in ("html", "parentHtml", "own", "prevText", "label", "rowText")})
        r = ai.ask_json(sys_, user) or {}
        return [c for c in (r.get("candidates") or []) if isinstance(c, dict) and c.get("kind") in ("css", "xpath")
                and isinstance(c.get("sel"), str) and c["sel"].strip()]
    except Exception:  # noqa: BLE001
        return []


def stable_for(page, el) -> dict:
    """Find a stable way to the element `el` (a Locator for exactly one element on the open page)."""
    el.wait_for(state="visible", timeout=20000)
    d = el.evaluate(_DESCRIBE)
    for c in candidates(d):
        if _try(page, el, c):
            return {"ok": True, **c, "how": "app"}
    for c in _ai(d):
        if d.get("inPopup") and re.search(r"row-index|aria-rowindex|nth|:first|:last", c["sel"]):
            continue                                  # a line of a popup list is a position again
        if _MADE_UP.search(c["sel"]):
            continue                                  # numbers the grid makes up / a passing focus or hover
        if _try(page, el, c):
            return {"ok": True, **c, "plain": c.get("plain") or "found by AI, checked in the app", "how": "ai"}
    return {"ok": False, "why": "No way to find this element was found that does not depend on its position.",
            "html": d.get("html", "")[:300], "near": d.get("prevText") or d.get("rowText", "")[:60]}
