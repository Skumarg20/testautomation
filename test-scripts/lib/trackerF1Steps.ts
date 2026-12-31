/**
 * Steps of tracker fix agent F1 (30-Dec-2026): Priyanka Dixit's tracker cases TC_MSTR_001 / 016 / 017 / 023 / 024 / 026 /
 * 027 / 028 / 035 / 041 (SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team'), all in QA GST Billing
 * General. The item master steps themselves are M8's (lib/trackerM8Steps.ts: itemList, createForm, mandatory with the
 * 'Select Agency' Enter fix, saveNoOpening that reads the recorded toasts, removeItem ...); this file only adds what those
 * cases need on top.
 *
 * Live facts (30-Dec-2026, baseline run artifacts/tracker_2026-12-30/runs/base/anuj):
 *  - the page's toast recorder (lib/js.ts TOAST_JS) keeps a toast only when its class has "toast/alert/snack/notify" or its
 *    text has a keyword (saved, error, ...): MargBooks toasts are '.notifier__notification', so a refusal such as
 *    "Opening Available In Main Store" is NOT recorded. watchToasts of lib/outstandingSteps records every
 *    '.notifier__notification' text: said() below waits on it.
 *  - "Yes" on 'Do you want to add item Opening' opens a small window 'Opening' (Item Name, Store Name, Opening Qty. *,
 *    Save, Close) - ItemOpeningCreateItem, form control itemOpening.
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import * as m8 from './trackerM8Steps';

export { m8 };

/** Every '.notifier__notification' text from now on (lib/outstandingSteps watchToasts); only one watch is live at a time. */
export function toasts(app: App): () => Promise<string> {
  return os.watchToasts(app);
}

/** Wait up to `ms` until the toasts (and open windows) read by `read` match `re`; returns what was read last. */
export async function said(app: App, read: () => Promise<string>, re: RegExp, ms = 8000): Promise<string> {
  let out = '';
  for (let t = 0; t <= ms; t += 300) {
    out = `${await read()} ${await m8.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    if (re.test(out)) return out;
    await app.page.waitForTimeout(300);
  }
  return out;
}

/**
 * In the open Item List: select the row of `name`, its Delete button; when 'Are you sure ...' comes, Yes. Returns the
 * toasts and windows of the next `ms` (the refusal of an item with stock comes from the server after the Yes).
 */
export async function deleteAndRead(app: App, name: string, ms = 8000): Promise<{ asked: boolean; said: string }> {
  const read = toasts(app);
  await app.click(`xpath=${m8.itemRowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.click(`xpath=(${m8.itemRowX(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: 'Delete' });
  await app.sleep(1.5);
  const asked = await m8.seenWithin(app, 'Are you sure you want to delete', 2500);
  if (asked) await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { insideModal: true, note: 'Yes' });
  const out = await said(app, read, /deleted successfully|available|stock|transaction|used|cannot|can't|not allowed|prohibit/i, ms);
  await app.note(`Delete of ${name}: confirmation ${asked ? 'asked (Yes)' : 'not asked'}; app said: ${out || '(nothing)'}`);
  return { asked, said: out };
}

/**
 * The 'Opening' window that "Yes" on 'Do you want to add item Opening' opens: Opening Qty. = `qty`, Save. Returns the
 * toasts of the save.
 */
export async function openingWindow(app: App, item: string, qty: number): Promise<string> {
  const win = 'xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Opening Qty")]]';
  await app.assertVisible(win, { note: "the 'Opening' window" });
  if (app.failed) return '';
  // the Item Name: live 30-Dec-2026 (run F1_2) the window's first box read '' - all box values and the window text are
  // noted; the item the opening went to is proved afterwards by its stock (the callers read it), so this is a note only
  await app.sleep(1);
  const seen = await app.page.locator(win).first().evaluate((w) => ({
    values: [...w.querySelectorAll('input, select, textarea')].map((e) => (e as HTMLInputElement).value),
    text: ((w as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim(),
  })).catch(() => ({ values: [] as string[], text: '' }));
  const named = seen.values.some((v) => v.trim() === item) || seen.text.includes(item);
  await app.note(`Opening window (${named ? 'shows' : 'does NOT show'} ${item}): boxes ${JSON.stringify(seen.values)}; text '${seen.text.slice(0, 200)}'`);
  // the Opening Qty. box: the form control itemOpening, else the box in the row of the label 'Opening Qty.'
  const box = (await app.page.locator('ngb-modal-window input[formcontrolname="itemOpening"]').count().catch(() => 0))
    ? 'ngb-modal-window input[formcontrolname="itemOpening"]'
    : `${win}//*[contains(normalize-space(text()),"Opening Qty")]/following::input[1]`;
  await app.click(box, { insideModal: true, note: 'Opening Qty.' });
  await app.fill(box, qty, { insideModal: true, note: `Opening Qty. ${qty}` });
  await app.assertValue(box, String(qty));
  const read = toasts(app);
  await app.click(`${win}//button[normalize-space()="Save"]`, { insideModal: true, note: 'Save the opening' });
  const out = await said(app, read, /success|error|fail|invalid|required/i, 8000);
  await app.note(`Opening save: ${out || '(no toast)'}`);
  await app.sleep(1.5);
  return out;
}

/**
 * Selector of the item form's Prohibited box: a visible <select> whose label / form group says 'Prohibit' (id or
 * formcontrolname first), else the first visible <select> after the visible text 'Prohibited'. null when none is drawn.
 */
export async function prohibitedBox(app: App): Promise<string | null> {
  const byGroup = await app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const label = (s: Element) => {
      const l = s.id ? document.querySelector(`label[for="${s.id}"]`) : null;
      const near = (s.closest('.form-group') as HTMLElement | null)?.innerText || '';
      return `${l ? (l as HTMLElement).innerText : ''} ${near} ${s.id} ${s.getAttribute('formcontrolname') || ''}`;
    };
    const s = [...document.querySelectorAll('select')].filter(vis).find((x) => /prohibit/i.test(label(x)));
    if (!s) return null;
    if (s.id) return `#${s.id}`;
    const fc = s.getAttribute('formcontrolname');
    return fc ? `select[formcontrolname="${fc}"]` : null;
  }).catch(() => null);
  if (byGroup) return byGroup;
  // masters/TC_CMAS_062: the select after the label text
  const xp = 'xpath=(//*[normalize-space(text())="Prohibited" or normalize-space(text())="Prohibited?"][not(ancestor::*[contains(@style,"display: none")])]/following::select[1])[1]';
  const label = app.page.locator('xpath=//*[normalize-space(text())="Prohibited" or normalize-space(text())="Prohibited?"]').filter({ visible: true });
  if ((await label.count().catch(() => 0)) && (await app.page.locator(xp).first().isVisible().catch(() => false))) return xp;
  return null;
}

/**
 * The Prohibited box of the open item form, opening its Advance Info part first when the box is not drawn yet.
 * PROBE_F1_1 (30-Dec-2026): the label 'Prohibited' is in the form but hidden; ticking #moreInfo alone opened nothing
 * (as M8 saw for Visibility, TC_MSTR_034 run M8_3: the box showed after a click on the text 'Advance Info'), so the same
 * order is used here: tick #moreInfo, then the text 'Advance Info', then the tab 'Other Info'.
 */
export async function findProhibited(app: App): Promise<string | null> {
  let sel = await prohibitedBox(app);
  if (sel || app.failed) return sel;
  const adv = app.page.locator('input#moreInfo').first();
  if ((await adv.count().catch(() => 0)) && !(await adv.isChecked().catch(() => false))) {
    await app.click('#moreInfo', { note: 'Advance Info (tick)' });
    await app.sleep(2);
    sel = await prohibitedBox(app);
    if (sel) return sel;
  }
  for (const text of ['Advance Info', 'Other Info']) {
    const hit = app.page.locator(`xpath=//*[self::label or self::span or self::a or self::button or self::li or self::div][normalize-space()=${m8.xq(text)}]`).filter({ visible: true }).first();
    if (!(await hit.count().catch(() => 0))) continue;
    await hit.click().catch(() => undefined);
    await app.note(`Opened '${text}' of the item form`);
    await app.sleep(2);
    sel = await prohibitedBox(app);
    if (sel) return sel;
  }
  const where = await app.page.evaluate(() => [...document.querySelectorAll('*')]
    .filter((e) => e.children.length === 0 && /prohibit/i.test((e as HTMLElement).innerText || ''))
    .map((e) => `${e.tagName} "${((e as HTMLElement).innerText || '').trim().slice(0, 30)}" visible=${(e as HTMLElement).getClientRects().length > 0} moreInfo=${(document.querySelector('#moreInfo') as HTMLInputElement | null)?.checked}`)).catch(() => [] as string[]);
  await app.note(`Prohibited box not found; nodes: ${JSON.stringify(where)}`);
  return null;
}

/** Product cell texts (and Stock) of every row of the open Item List. */
export async function listRows(app: App): Promise<{ name: string; stock: string }[]> {
  return app.page.evaluate(() => {
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /^stock$/i.test(((h as HTMLElement).innerText || '').trim()));
    const sid = head?.getAttribute('col-id') || 'Opening';
    const idx = [...new Set([...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
      .filter((c) => ((c as HTMLElement).innerText || '').trim() !== '')
      .map((c) => c.closest('[role=row]')?.getAttribute('row-index')))];
    return idx.map((i) => {
      const cell = (col: string) => (([...document.querySelectorAll(`[role=row][row-index="${i}"] [col-id="${col}"]`)].pop() as HTMLElement | undefined)?.innerText || '').trim();
      return { name: cell('Product'), stock: cell(sid) };
    });
  }).catch(() => [] as { name: string; stock: string }[]);
}

/** A name with every run of white space (also no-break spaces) as one plain space, trimmed. */
export const norm = (s: string): string => s.replace(/[\s\u00a0\u2000-\u200b\u202f\u3000]+/g, ' ').trim();

/** Code points of the characters of `s` that are not plain ASCII letters / digits (evidence for name checks). */
export const oddChars = (s: string): string => [...s].filter((c) => !/[A-Za-z0-9]/.test(c))
  .map((c) => `${c === ' ' ? 'space' : c}=U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`).join(' ');

/**
 * Every row of the open Item List: the grid draws only the rows in view (live 30-Dec-2026, PROBE_F1_3: 17 of 19), so
 * its viewport is scrolled down step by step and the rows seen on the way are collected; scrolled back to the top after.
 */
export async function allRows(app: App): Promise<{ name: string; stock: string }[]> {
  const seen = new Map<string, { name: string; stock: string }>();
  const scroll = (to: 'down' | 'top') => app.page.evaluate((dir) => {
    const v = [...document.querySelectorAll('.ag-body-viewport, .ag-body-vertical-scroll-viewport, .ag-center-cols-viewport')]
      .map((e) => e as HTMLElement).find((e) => e.scrollHeight > e.clientHeight + 2 && e.offsetParent !== null);
    if (!v) return false;
    const before = v.scrollTop;
    v.scrollTop = dir === 'top' ? 0 : before + Math.max(80, v.clientHeight - 40);
    return dir === 'down' && v.scrollTop > before;
  }, to).catch(() => false);
  for (let i = 0; i < 40; i++) {
    for (const r of await listRows(app)) seen.set(r.name, r);
    if (!(await scroll('down'))) break;
    await app.page.waitForTimeout(500);
  }
  await scroll('top');
  await app.page.waitForTimeout(300);
  return [...seen.values()];
}

/** row-index of the open Item List row whose Product equals `name` (white space compared as one space), or null. */
export async function rowIndexOf(app: App, name: string): Promise<string | null> {
  return app.page.evaluate((want) => {
    const n = (s: string) => s.replace(/[\s\u00a0\u2000-\u200b\u202f\u3000]+/g, ' ').trim();
    const cell = [...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
      .find((c) => n((c as HTMLElement).innerText || '') === n(want));
    return cell?.closest('[role=row]')?.getAttribute('row-index') ?? null;
  }, name).catch(() => null);
}

/** Selects the Item List row of `name` (found by rowIndexOf, scrolling it into view first). False when not listed. */
export async function selectRow(app: App, name: string): Promise<boolean> {
  let idx = await rowIndexOf(app, name);
  if (idx === null) {
    // scroll until the row is drawn
    for (let i = 0; i < 40 && idx === null; i++) {
      idx = await rowIndexOf(app, name);
      if (idx !== null) break;
      const moved = await app.page.evaluate(() => {
        const v = [...document.querySelectorAll('.ag-body-viewport, .ag-body-vertical-scroll-viewport, .ag-center-cols-viewport')]
          .map((e) => e as HTMLElement).find((e) => e.scrollHeight > e.clientHeight + 2 && e.offsetParent !== null);
        if (!v) return false;
        const b = v.scrollTop; v.scrollTop = b + Math.max(80, v.clientHeight - 40); return v.scrollTop > b;
      }).catch(() => false);
      if (!moved) break;
      await app.page.waitForTimeout(500);
    }
  }
  if (idx === null) { await app.note(`Row ${name}: not listed`); return false; }
  await app.click(`xpath=(//div[@role="row"][@row-index="${idx}"]//div[@col-id="Product"])[last()]`, { note: `Select ${name}` });
  await app.sleep(1);
  return true;
}

/** As deleteAndRead, for a row found by selectRow (names with spaces / quotes); { asked:false, said:'' } when not listed. */
export async function deleteRowByName(app: App, name: string, ms = 8000): Promise<{ asked: boolean; said: string }> {
  if (!(await selectRow(app, name))) return { asked: false, said: '' };
  const idx = await rowIndexOf(app, name);
  const read = toasts(app);
  await app.click(`xpath=(//div[@role="row"][@row-index="${idx}"]//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: 'Delete' });
  await app.sleep(1.5);
  const asked = await m8.seenWithin(app, 'Are you sure you want to delete', 2500);
  if (asked) await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { insideModal: true, note: 'Yes' });
  const out = await said(app, read, /deleted successfully|available|stock|transaction|used|cannot|can't|not allowed|prohibit/i, ms);
  await app.note(`Delete of ${name}: confirmation ${asked ? 'asked (Yes)' : 'not asked'}; app said: ${out || '(nothing)'}`);
  return { asked, said: out };
}

/**
 * Clean-up of a spec's OWN rows left by earlier runs: search `search` (a prefix: the Item List search matches the start
 * of the name, live PROBE_F1_3) and delete every listed row whose name (white space normalised) matches `own` (the
 * spec's naming pattern) and, when `stockZero`, has Stock 0 (an item with stock or bills is refused by the app anyway).
 * `keep` names are left alone.
 */
export async function removeOwn(app: App, search: string, own: RegExp, opts: { stockZero?: boolean; keep?: string[] } = {}): Promise<string[]> {
  await m8.itemList(app, search);
  const keep = (opts.keep ?? []).map(norm);
  const rows = (await allRows(app)).filter((r) => own.test(norm(r.name)) && !keep.includes(norm(r.name)) && (!opts.stockZero || os.num(r.stock) === 0));
  await app.note(`Own rows to delete (search '${search}', ${own}): ${JSON.stringify(rows)}`);
  const done: string[] = [];
  for (const r of rows.slice(0, 6)) {
    await m8.itemList(app, search);
    const d = await deleteRowByName(app, r.name);
    if (/deleted successfully/i.test(d.said)) done.push(r.name);
  }
  return done;
}

/** In the bill's open Select Item window: search `name`; rows whose name (white space normalised) equals it. */
export async function billItemRows(app: App, name: string): Promise<{ rows: number; names: string[]; box: string; total: string }> {
  if (!(await app.page.locator('xpath=//ngb-modal-window[.//input[@id="searchItems"]]').filter({ visible: true }).count().catch(() => 0))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product cell' });
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
    await app.waitText('Select Item');
    await app.sleep(1.5);
  }
  await app.fill('input#searchItems', name, { insideModal: true, note: `Search ${name} in Select Item` });
  await app.sleep(3.5);
  const box = await app.page.locator('ngb-modal-window input#searchItems').first().inputValue().catch(() => '?');
  const names = await app.page.evaluate(() => [...new Set([...document.querySelectorAll('ngb-modal-window [role=row][row-index]')]
    .map((r) => (((r.querySelector('[role=gridcell]') as HTMLElement | null)?.innerText) || '').trim()).filter(Boolean))]).catch(() => [] as string[]);
  const total = ((await app.page.locator('xpath=//ngb-modal-window//*[contains(normalize-space(),"Total no of items")]').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return { rows: names.filter((x) => norm(x) === norm(name)).length, names, box, total };
}

/** Product cell texts of the open Item List whose text starts with `start`. */
export async function namesStarting(app: App, start: string): Promise<string[]> {
  return app.page.evaluate((s) => [...new Set([...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
    .map((c) => ((c as HTMLElement).innerText || '').trim()).filter((t) => t.startsWith(s)))], start).catch(() => [] as string[]);
}
