/**
 * Scripts that run inside the MargBooks page, copied verbatim from the Python framework so both runners see the
 * page the same way. Each one names its source. Change them there first, then here.
 *
 * Strings (not TS functions) on purpose: they are the exact text the Python passes to page.evaluate /
 * add_init_script. Playwright treats a string that is a function expression as that function.
 */

// ---------------------------------------------------------------- init scripts (every page of the context)

/** backend/framework/safety.py GUARD_JS: delete-type buttons disarmed, their clicks swallowed, delete confirmations
 *  answered "No". Only when ALLOW_DESTRUCTIVE is false. */
export const GUARD_JS = String.raw`
(() => {
  if (window.__mbQaGuard) return;
  window.__mbQaGuard = true;

  const DANGER = /(del(ete)?|trash|remove|discard|destroy|erase|purge|void)/i;
  const DANGER_TEXT = /^(delete|remove|discard|erase|delete all|remove all)$/i;

  const isDanger = (el) => {
    if (!el || !el.getAttribute) return false;
    const bag = [
      el.className && typeof el.className === 'string' ? el.className : '',
      el.id || '',
      el.getAttribute('title') || '',
      el.getAttribute('aria-label') || '',
      el.getAttribute('data-action') || '',
    ].join(' ');
    if (DANGER.test(bag)) return true;
    const txt = (el.innerText || '').trim();
    return txt.length < 20 && DANGER_TEXT.test(txt);
  };

  document.addEventListener('click', (e) => {
    let n = e.target;
    for (let i = 0; n && i < 5; i++, n = n.parentElement) {
      if (isDanger(n)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        console.warn('[MB-QA-GUARD] blocked click on', n.className || n.id || n.innerText);
        window.__mbQaBlocked = (window.__mbQaBlocked || 0) + 1;
        return;
      }
    }
  }, true);

  const DEL_CONFIRM = /\b(delete|remove|mitao|hataa?o)\b/i;
  window.__mbDeleteBlocked = 0;
  window.__mbDeleteLog = [];

  const answerNo = () => {
    const boxes = document.querySelectorAll(
      '.modal, [role="dialog"], ngb-modal-window, .swal2-popup, .confirm-box');
    for (const box of boxes) {
      if (!box.offsetHeight) continue;
      const txt = (box.innerText || '').replace(/\s+/g, ' ').trim();
      if (!DEL_CONFIRM.test(txt)) continue;
      const btns = [...box.querySelectorAll('button, a, .btn, input[type="button"]')]
        .filter(b => b.offsetHeight > 0);
      const no = btns.find(b => /^(no|cancel|nahi|close)$/i.test((b.innerText || b.value || '').trim()));
      if (!no) continue;
      window.__mbDeleteBlocked++;
      window.__mbDeleteLog.push({
        at: Date.now(),
        text: txt.slice(0, 150),
        buttons: btns.map(b => (b.innerText || b.value || '').trim()).slice(0, 5),
        recent: (window.__mbEvents || []).slice(-5),
      });
      console.warn('[MB-QA-GUARD] delete confirmation -> No dabaya');
      no.click();
      return;
    }
  };

  const disarm = () => {
    document.querySelectorAll('button, a, i, svg, span, td').forEach(el => {
      if (isDanger(el)) {
        el.style.pointerEvents = 'none';
        el.setAttribute('data-mb-qa-disarmed', '1');
      }
    });
  };
  const boot = () => {
    disarm();
    answerNo();
    new MutationObserver(() => { disarm(); answerNo(); }).observe(
      document.documentElement, {childList: true, subtree: true});
    setInterval(answerNo, 400);
  };
  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
`;

/** backend/framework/safety.py TOAST_JS (a function: called by the init script, as watch_toasts does). Records every
 *  toast and every short "app answer" text into window.__mbToasts = [{t, at}]. Always on. */
export const TOAST_JS = String.raw`
() => {
  if (window.__mbToastHook) return;
  window.__mbToastHook = true;
  window.__mbToasts = [];
  const last = new WeakMap();
  const grab = () => {
    document.querySelectorAll(
      '.toast, [class*="toast"], .alert, [class*="snack"], [class*="notify"]'
    ).forEach(e => {
      const t = (e.innerText||'').replace(/\s+/g,' ').trim();
      if (t && t.length < 200 && last.get(e) !== t) {
        last.set(e, t);
        window.__mbToasts.push({t, at: Date.now()});
        if (window.__mbToasts.length > 300) window.__mbToasts.splice(0, 100);
      }
    });
  };
  const said = /(saved|success|exist|error|invalid|required|fail|not allowed|already|please|cannot|can't|duplicate|deleted|updated|mandatory|wrong)/i;
  const shown = new WeakMap();
  const keep = e => {
    if (!e || e.nodeType !== 1) return;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const t = (e.innerText || '').replace(/\s+/g,' ').trim();
    if (t && t.length <= 120 && said.test(t) && shown.get(e) !== t) {
      shown.set(e, t);
      window.__mbToasts.push({t, at: Date.now()});
      if (window.__mbToasts.length > 300) window.__mbToasts.splice(0, 100);
    }
  };
  const changed = muts => {
    for (const m of muts) {
      if (m.type === 'childList') m.addedNodes.forEach(n => keep(n.nodeType === 1 ? n : n.parentElement));
      else if (m.type === 'attributes') keep(m.target);
      else if (m.type === 'characterData') keep(m.target.parentElement);
    }
  };
  new MutationObserver(muts => { grab(); changed(muts); }).observe(document,
      {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden']});
  if (document.body) grab();
}
`;

/** backend/framework/net_wait.py TRACK_JS: counts fetch/XHR in flight in window.__mbNet and when the page last changed. */
export const TRACK_JS = String.raw`
(() => {
  if (window.__mbNet) return;
  window.__mbNet = {inflight: 0, last: Date.now(), total: 0};

  const done = () => { window.__mbNet.inflight = Math.max(0, window.__mbNet.inflight - 1);
                       window.__mbNet.last = Date.now(); };
  const start = () => { window.__mbNet.inflight++; window.__mbNet.total++;
                        window.__mbNet.last = Date.now(); };

  const of = window.fetch;
  window.fetch = function (...a) {
    start();
    return of.apply(this, a).finally(done);
  };

  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...a) {
    this.addEventListener('loadstart', start);
    this.addEventListener('loadend', done);
    return open.apply(this, a);
  };
  window.__mbNet.dom = Date.now();
  const watchDom = () => {
    try {
      window.__mbNet.ui = 0;
      const top = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement);
        return !!(e && e.closest && e.closest('header, nav, .navbar, .header, app-header, [class*="topbar"], [class*="header-"]')); };
      const ticker = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement);
        const t = ((e && e.textContent) || '').trim();
        return t.length < 24 && /\d\s*[KMG]?b\/s|\b\d{1,2}:\d{2}\b/i.test(t); };
      new MutationObserver(recs => {
        if (recs.some(r => !top(r.target) && !ticker(r.target))) { window.__mbNet.ui++; window.__mbNet.dom = Date.now(); }
      }).observe(document.documentElement, {childList: true, subtree: true, characterData: true});
    } catch (e) {}
  };
  if (document.documentElement) watchDom(); else document.addEventListener('DOMContentLoaded', watchDom);
})();
`;

// ---------------------------------------------------------------- waits (net_wait.py, page_ready.py)

/** backend/framework/net_wait.py IDLE_JS: resolves when the app is idle (or at a.max ms). */
export const IDLE_JS = String.raw`(a) => new Promise(res => {
  const t0 = Date.now();
  const spin = () => a.sels.some(s => { try { return [...document.querySelectorAll(s)].some(e => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
    } catch (e) { return false; } });
  const tick = () => {
    const n = window.__mbNet || {inflight: 0, last: 0, dom: 0}, now = Date.now();
    const idle = !n.inflight && now - (n.last || 0) >= a.net && now - (n.dom || 0) >= a.dom && !spin();
    if ((idle && now - t0 >= a.min) || now - t0 >= a.max) { res({idle: idle, waited: now - t0}); return; }
    setTimeout(tick, 50);
  };
  tick();
})`;

/** backend/framework/page_ready.py SPINNER_SEL */
export const SPINNER_SEL = [
  '.loader', '.loading', '.spinner', '.ngx-spinner-overlay',
  "[class*='loader']:not([class*='loaded'])", "[class*='spinner']",
  '.mat-progress-spinner', '.overlay-loader', '#loader',
];

/** backend/framework/page_ready.py COUNT_JS */
export const COUNT_JS = String.raw`
() => ({
  els: document.querySelectorAll('input,select,textarea,button,[col-id]').length,
  text: (document.body ? document.body.innerText.length : 0),
})
`;

/** backend/framework/page_ready.py SPINNER_JS */
export const SPINNER_JS = String.raw`
(sels) => sels.some(s => {
  try {
    return [...document.querySelectorAll(s)].some(e => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0
             && getComputedStyle(e).visibility !== 'hidden';
    });
  } catch (e) { return false; }
})
`;

// ---------------------------------------------------------------- popups (safety.py)

/** safety.read_modal */
export const READ_MODAL_JS = String.raw`
  () => {
    const sels = 'ngb-modal-window, .modal, .modal-dialog, [role="dialog"], '
               + '.swal2-popup, .ui-dialog, .confirm-box, [class*="popup"]';
    // not a grid's own cell editor (ag-grid draws it as .ag-popup-editor: [class*="popup"] took an open Qty cell
    // "0.00" for a popup that would not close, 11-Dec-2026, TC_CHEM_045)
    const box = [...document.querySelectorAll(sels)]
      .find(e => e.offsetHeight > 0 && getComputedStyle(e).display !== 'none'
                 && !/(^|\s)ag-/.test(e.className || '') && !e.closest('.ag-root-wrapper, .ag-popup'));
    if (!box) return null;
    const btns = [...box.querySelectorAll('button, a.btn, input[type="button"]')]
      .filter(b => b.offsetHeight > 0)
      .map(b => (b.innerText || b.value || '').replace(/\s+/g,' ').trim())
      .filter(Boolean);
    return {text: (box.innerText||'').replace(/\s+/g,' ').trim().slice(0,200),
            buttons: btns};
  }
`;

/** safety.dismiss_modal: the button inside the popup whose text is the first preference */
export const MODAL_BUTTON_JS = String.raw`
  (prefs) => {
    const sels = 'ngb-modal-window, .modal, .modal-dialog, [role="dialog"], '
               + '.swal2-popup, .ui-dialog, .confirm-box, [class*="popup"]';
    const box = [...document.querySelectorAll(sels)]
      .find(e => e.offsetHeight > 0 && getComputedStyle(e).display !== 'none');
    if (!box) return null;
    const norm = t => (t || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const clickable = [...box.querySelectorAll(
      'button, a, input[type="button"], input[type="submit"], [role="button"], .btn')]
      .filter(b => b.offsetHeight > 0);
    for (const want of prefs) {
      const hit = clickable.find(b => norm(b.innerText || b.value) === want);
      if (hit) return hit;
    }
    return null;
  }
`;

/** safety._transaction_form_open */
export const FORM_OPEN_JS = `() => !!(
    document.querySelector('[id^="txtLedgerName"]') ||
    document.querySelector('[id^="btnSave"]') ||
    document.querySelector('[id^="btnEsc"]') ||
    document.querySelector('[id^="txt-itemLinkID"]')
)`;

/** safety.describe */
export const DESCRIBE_JS = String.raw`
  e => ({
    tag: e.tagName.toLowerCase(),
    id: e.id || '',
    cls: (typeof e.className === 'string' ? e.className : '') || '',
    title: e.getAttribute('title') || '',
    aria: e.getAttribute('aria-label') || '',
    text: (e.innerText || e.value || '').trim().slice(0, 40),
    disarmed: e.getAttribute('data-mb-qa-disarmed') === '1',
  })
`;

/** safety.safe_clear: empty a box WITHOUT the Delete key (on list screens Delete deletes the selected row). */
export const SAFE_CLEAR_JS = String.raw`
  (e) => {
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) {
      const inner = e.querySelector('input, textarea');
      if (!inner) return;
      e = inner;
    }
    const proto = e.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype
                : e.tagName === 'SELECT' ? window.HTMLSelectElement.prototype
                : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(e, '');
    e.dispatchEvent(new Event('input',  {bubbles: true}));
    e.dispatchEvent(new Event('change', {bubbles: true}));
    e.dispatchEvent(new KeyboardEvent('keyup',
      {bubbles: true, key: 'a', code: 'KeyA'}));
  }
`;

// ---------------------------------------------------------------- locators (base_page.py)

/** base_page.NEAR_LABEL_JS: marks the input next to a label with data-mb-near="1". */
export const NEAR_LABEL_JS = String.raw`
(label) => {
  const norm = t => (t || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const want = norm(label);

  const visible = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0;
  };

  for (const l of document.querySelectorAll('label[for]')) {
    if (norm(l.innerText) === want) {
      const t = document.getElementById(l.getAttribute('for'));
      if (t && visible(t)) { t.setAttribute('data-mb-near', '1'); return true; }
    }
  }
  const leaves = [...document.querySelectorAll('label, span, div, td, th')]
    .filter(e => e.children.length === 0 && e.offsetHeight > 0);
  const hit = leaves.filter(visible).find(e => norm(e.innerText) === want)
           || leaves.filter(visible).find(e => norm(e.innerText).startsWith(want));
  if (!hit) return false;

  const onScreen = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0
        && r.bottom > 0 && r.top < innerHeight
        && r.right > 0 && r.left < innerWidth;
  };

  let box = hit.parentElement;
  for (let i = 0; box && i < 4; i++, box = box.parentElement) {
    const all = [...box.querySelectorAll(
      'input:not([type=hidden]):not([type=checkbox]):not([type=radio]), '
      + 'textarea, select')].filter(onScreen);
    if (!all.length) continue;
    const pick = all.find(e => e.tagName !== 'SELECT') || all[0];
    pick.setAttribute('data-mb-near', '1');
    return true;
  }
  return false;
}
`;

/** base_page._LOOKUP_SEARCH_JS */
export const LOOKUP_SEARCH_JS = `(want) => {
    const box = [...document.querySelectorAll('ngb-modal-window input, .modal.show input')]
        .find(e => e.getClientRects().length && e.type !== 'checkbox' && e.type !== 'radio' && !e.readOnly);
    if (!box) return null;
    return box.value;
}`;

/** base_page.FIELDS_JS (the visible fields, for a LocatorNotFound message) */
export const FIELDS_JS = String.raw`
() => {
  const norm = t => (t || '').replace(/\s+/g, ' ').trim();
  const nearLabel = (e) => {
    let box = e.parentElement;
    for (let i = 0; box && i < 3; i++, box = box.parentElement) {
      const l = [...box.querySelectorAll('label, span, td, div')]
        .find(x => x.children.length === 0 && norm(x.innerText).length
                   && norm(x.innerText).length < 30 && !x.contains(e));
      if (l) return norm(l.innerText);
    }
    return '';
  };
  return [...document.querySelectorAll('input, select, textarea')]
    .filter(e => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0
             && !['hidden'].includes(e.type);
    })
    .slice(0, 40)
    .map(e => ({
      tag: e.tagName.toLowerCase(),
      type: e.getAttribute('type') || '',
      id: e.id || '',
      name: e.getAttribute('name') || '',
      fcn: e.getAttribute('formcontrolname') || '',
      ph: e.getAttribute('placeholder') || '',
      label: nearLabel(e),
    }));
}
`;

// ---------------------------------------------------------------- Control Room (control_room.py)

/** control_room.SCAN_JS: every setting control with its label, css, value, options. */
export const SCAN_JS = String.raw`
() => {
  const norm = t => (t || '').replace(/\s+/g, ' ').trim();

  const valueOf = (el) => {
    const t = (el.getAttribute('type') || '').toLowerCase();
    if (el.tagName === 'SELECT') {
      const o = el.options[el.selectedIndex];
      return o ? norm(o.text) : '';
    }
    if (t === 'checkbox' || t === 'radio') return el.checked ? 'Yes' : 'No';
    return el.value || '';
  };

  const labelFor = (el) => {
    if (el.id) {
      const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (l && norm(l.innerText)) return norm(l.innerText);
    }
    let box = el.parentElement;
    for (let i = 0; box && i < 5; i++, box = box.parentElement) {
      const cands = [...box.querySelectorAll('label, span, div, td, p')]
        .filter(x => x.children.length === 0 && !x.contains(el));
      const hit = cands.find(x => {
        const s = norm(x.innerText);
        return s.length > 2 && s.length < 60 && !/^(yes|no|on|off)$/i.test(s);
      });
      if (hit) return norm(hit.innerText);
    }
    return '';
  };

  const cssOf = (el) => {
    if (el.id && /^[A-Za-z][\w-]*$/.test(el.id))
      return el.tagName.toLowerCase() + '#' + el.id;
    const fcn = el.getAttribute('formcontrolname');
    if (fcn) return el.tagName.toLowerCase() + '[formcontrolname="' + fcn + '"]';
    const nm = el.getAttribute('name');
    if (nm) return el.tagName.toLowerCase() + '[name="' + nm + '"]';
    return '';
  };

  const out = [];
  const seen = new Set();
  document.querySelectorAll(
    'select, input[type=checkbox], input[type=radio], input[type=text], '
    + '[role=switch], .toggle, [class*="switch"]'
  ).forEach(el => {
    const r = el.getBoundingClientRect();
    const hidden = r.width === 0 && r.height === 0;
    const label = labelFor(el);
    if (!label) return;
    const css = cssOf(el);
    const key = css || label;
    if (seen.has(key)) return;
    seen.add(key);
    const options = el.tagName === 'SELECT'
      ? [...el.options].map(o => norm(o.text)).slice(0, 12) : [];
    out.push({
      label, css, id: el.id || '',
      kind: el.tagName === 'SELECT' ? 'choice'
          : (el.getAttribute('type') || '').toLowerCase() === 'checkbox'
            ? 'toggle' : 'text',
      value: valueOf(el), options, hidden,
    });
  });
  return {url: location.href, count: out.length, settings: out};
}
`;

/** control_room.FIND_CARD_JS: marks the Configure button of the "Control Room" card with data-mb-cfg. */
export const FIND_CARD_JS = String.raw`
(title) => {
  const norm = t => (t || '').replace(/\s+/g, ' ').trim();
  const want = norm(title).toLowerCase();
  const leaves = [...document.querySelectorAll('h1,h2,h3,h4,h5,span,div,p,label,a,td')]
    .filter(e => e.children.length === 0 && e.offsetHeight > 0);
  const hit = leaves.find(e => norm(e.innerText).toLowerCase() === want)
           || leaves.find(e => norm(e.innerText).toLowerCase().startsWith(want));
  if (!hit) return {found: false, reason: "'" + title + "' page pe nahi mila"};
  let box = hit.parentElement;
  for (let i = 0; box && i < 5; i++, box = box.parentElement) {
    const btns = [...box.querySelectorAll('button, a, .btn, [role=button]')]
      .filter(b => b.offsetHeight > 0);
    const cfg = btns.find(b => /configure|settings|open|manage/i.test(norm(b.innerText)))
             || (btns.length === 1 ? btns[0] : null);
    if (cfg) {
      if (!norm(box.innerText).toLowerCase().includes(want)) continue;
      cfg.setAttribute('data-mb-cfg', '1');
      return {found: true, text: norm(cfg.innerText),
              card: norm(box.innerText).slice(0, 90)};
    }
  }
  return {found: false, reason: "'" + title + "' ke paas koi Configure button nahi mila"};
}
`;

/** control_room.KIND_JS */
export const KIND_JS = String.raw`
(sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  return {tag: el.tagName.toLowerCase(),
          type: (el.getAttribute('type') || '').toLowerCase(),
          checked: !!el.checked,
          options: el.tagName === 'SELECT'
            ? [...el.options].map(o => (o.text || '').trim()) : [],
          now: el.tagName === 'SELECT'
            ? ((el.options[el.selectedIndex] || {}).text || '').trim()
            : (el.checked ? 'Yes' : 'No')};
}
`;

/** control_room.CONFIG_FIELDS_JS: the fields of the last visible Configure window. */
export const CONFIG_FIELDS_JS = String.raw`() => {
  const m = [...document.querySelectorAll('ngb-modal-window, .modal.show')].filter(e => e.getClientRects().length).pop();
  if (!m) return null;
  const title = ((m.querySelector('.modal-title, .modal-header, h4, h5') || {}).innerText || '').trim();
  const out = [];
  [...m.querySelectorAll('select, input[type=checkbox]')].filter(e => e.getClientRects().length).forEach((e, i) => {
    let r = e, label = '';
    for (let k = 0; k < 5 && r.parentElement; k++) {
      r = r.parentElement;
      label = (r.innerText || '').replace(e.innerText || '', '').trim();
      if (label) break;
    }
    if (!e.id) e.setAttribute('data-mbcfg', String(i));
    out.push({css: e.id ? '#' + e.id : '[data-mbcfg="' + i + '"]', tag: e.tagName.toLowerCase(), label: (label.split(/[\n\t]/).map(x => x.trim()).filter(x => x && !/^\d+\.?$/.test(x))[0] || label.split('\n')[0].trim()),
              value: e.tagName === 'SELECT' ? ((e.options[e.selectedIndex] || {}).text || '') : (e.checked ? 'Yes' : 'No'),
              options: e.tagName === 'SELECT' ? [...e.options].map(o => o.text) : ['No', 'Yes']});
  });
  return {title, fields: out};
}`;

/** backend/framework/cr_api.py LS_GET_JS: the app's own copy of the Control Room settings in localStorage. */
export const LS_GET_JS = String.raw`() => {
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); let n = k;
    try { const o = JSON.parse(k); if (o && typeof o === 'object' && o.key) n = o.key; } catch (e) {}
    if (n === 'controlRoomData') return {k: k, v: localStorage.getItem(k)};
  }
  return null;
}`;

// ---------------------------------------------------------------- menu (nav.py)

/** nav.section_state */
export const SECTION_STATE_JS = String.raw`
(label) => {
  const norm = t => (t || '').replace(/\s+/g, ' ').trim();
  const nodes = [...document.querySelectorAll('a, button, div, span')];
  const node = nodes.find(e => norm(e.innerText).startsWith(label)
                            && norm(e.innerText).length < label.length + 25);
  if (!node) return 'notfound';

  const aria = node.getAttribute('aria-expanded');
  if (aria === 'true') return 'open';
  if (aria === 'false') return 'closed';

  const cls = (typeof node.className === 'string' ? node.className : '');
  if (/\bcollapsed\b/.test(cls)) return 'closed';
  if (/\bshow\b|\bopen\b|\bactive\b/.test(cls)) return 'open';

  let sib = node.nextElementSibling;
  for (let i = 0; sib && i < 3; i++, sib = sib.nextElementSibling) {
    const c = (typeof sib.className === 'string' ? sib.className : '');
    if (/collapse|submenu|dropdown-menu|nav/i.test(c)) {
      const vis = sib.offsetHeight > 0 && getComputedStyle(sib).display !== 'none';
      return vis ? 'open' : 'closed';
    }
  }
  return 'closed';
}
`;

/** nav.click_submenu_plus: the "+" in the same menu row as the label */
export const SUBMENU_PLUS_JS = String.raw`
(label) => {
  const norm = t => (t || '').replace(/\s+/g, ' ').trim();
  const nodes = [...document.querySelectorAll('a, span, li, div')];
  const node = nodes.find(e => norm(e.innerText) === label
                             && e.children.length <= 2);
  if (!node) return null;
  const row = node.closest('li, tr, .menu-item, .nav-item')
              || node.parentElement;
  if (!row) return null;
  const plus = [...row.querySelectorAll('a, span, i, button, svg')]
    .find(e => norm(e.innerText) === '+'
            || /(^|[-_ ])(plus|add|new)([-_ ]|$)/i.test(e.className || '')
            || /plus|add/i.test(e.getAttribute('title') || ''));
  if (!plus) return null;
  const plusRow = plus.closest('li, tr, .menu-item, .nav-item');
  if (plusRow && plusRow !== row) return null;
  return plus;
}
`;

// ---------------------------------------------------------------- step runner helpers (step_runner.py)

/** step_runner._REVEAL_COL_JS */
export const REVEAL_COL_JS = `([col, step]) => {
    const has = () => [...document.querySelectorAll('.ag-row [col-id="' + col + '"]')].length > 0;
    if (has()) return 'found';
    const vps = [...document.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-body-viewport')]
        .filter(v => v.scrollWidth > v.clientWidth + 2 && v.offsetParent !== null);
    if (!vps.length) return 'no-scroll';
    let moved = false;
    for (const v of vps) {
        const before = v.scrollLeft;
        v.scrollLeft = Math.min(v.scrollLeft + step, v.scrollWidth);
        v.dispatchEvent(new Event('scroll'));
        if (v.scrollLeft !== before) moved = true;
    }
    return moved ? 'moved' : 'end';
}`;

/** step_runner._SCROLL_FIND_JS */
export const SCROLL_FIND_JS = `async (texts) => {
    const modals = [...document.querySelectorAll('ngb-modal-window, .modal.show')].filter(m => m.getClientRects().length);
    const has = m => [...m.querySelectorAll('[role=row] *')].some(e => texts.includes((e.textContent || '').trim()));
    for (const m of modals) {
        for (const vp of m.querySelectorAll('.ag-body-viewport')) {
            if (vp.scrollHeight <= vp.clientHeight + 2) continue;
            vp.scrollTop = 0;
            for (let k = 0; k < 400; k++) {
                await new Promise(r => setTimeout(r, 120));
                if (has(m)) {
                    const hit = [...m.querySelectorAll('[role=row] *')].find(e => texts.includes((e.textContent || '').trim()));
                    if (hit) hit.scrollIntoView({block: 'center'});
                    return true;
                }
                if (vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 1) break;
                vp.scrollTop += Math.max(20, vp.clientHeight * 0.8);
            }
        }
    }
    return false;
}`;

/** step_runner._BATCH_OPEN_JS */
export const BATCH_OPEN_JS = String.raw`() => [...document.querySelectorAll('ngb-modal-window, .modal.show')].some(m =>
    m.getClientRects().length && m.querySelector('[col-id="batchName"], [col-id="BatchName"]'))`;

/** backend/pages/transaction_form.py TransactionForm.get_totals */
export const TOTALS_JS = String.raw`
  () => {
    const num = s => {
      const m = (s || '').replace(/,/g, '').match(/-?\d+(\.\d+)?/);
      return m ? parseFloat(m[0]) : null;
    };
    const after = (label) => {
      const nodes = [...document.querySelectorAll('td, label, span, div, a')];
      const hit = nodes.find(e => (e.innerText||'').trim()
                                   .toLowerCase().startsWith(label.toLowerCase()));
      if (!hit) return null;
      const own = num(hit.innerText);
      if (own !== null && !/^[a-z% .]+$/i.test(hit.innerText.trim())) return own;
      let sib = hit.nextElementSibling;
      for (let i = 0; sib && i < 3; i++, sib = sib.nextElementSibling) {
        const v = num(sib.innerText);
        if (v !== null) return v;
      }
      return null;
    };
    return {
      goods_value:   after('Goods Value'),
      cgst:          after('CGST'),
      sgst:          after('SGST'),
      igst:          after('IGST'),
      total_disc:    after('Total Disc'),
      invoice_value: after('Invoice Value'),
      balance:       after('Balance'),
    };
  }
`;

/** backend/pages/form_profile.py PROBE_JS */
export const PROBE_JS = String.raw`
(spec) => {
  const out = {};
  for (const [key, sel] of Object.entries(spec)) {
    const el = document.querySelector(sel);
    if (!el) { out[key] = null; continue; }
    const r = el.getBoundingClientRect();
    out[key] = {
      present: true,
      visible: r.width > 0 && r.height > 0,
      disabled: !!el.disabled || el.getAttribute('readonly') !== null,
      value: (el.value || '').trim(),
      id: el.id || '',
      tag: el.tagName.toLowerCase(),
    };
  }
  return out;
}
`;

/** backend/pages/transaction_form.py TransactionForm._find_suffix */
export const FORM_SUFFIX_JS = String.raw`
(anchors) => {
  for (const a of anchors) {
    const el = [...document.querySelectorAll('[id^="' + a + '"]')]
      .find(e => e.offsetHeight > 0 && /\d+$/.test(e.id));
    if (el) return el.id.slice(a.length);
  }
  return null;
}
`;
