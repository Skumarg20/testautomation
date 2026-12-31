/**
 * Steps of tracker fix agent F4 (30-Dec-2026): the item Min/Max/Reorder boxes (TC_CMAS_060/061), a new sale bill whose
 * party may already be Cash Account (TC_MSTR_099) and the opening-stock batch window (TC_CHEM_031..035).
 * Own file of agent F4 (BRIEF rule 7): shared lib files are not changed.
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import { getToasts } from './safety';

// ------------------------------------------------------------------------------------------- page boxes (item form)

/**
 * Value of the VISIBLE input of form control `control` (id or formcontrolname on the input itself or on a wrapper
 * around it), else the input next to the label `label`. Live 30-Dec-2026 (TC_CMAS_060 base run) the CSS union
 * '#MinimumQuantity, [formcontrolname="MinimumQuantity"]' -> .first().inputValue() failed although the box was on the
 * screen with 2: the first node of the union is not the visible input. Returns null when no such box is visible.
 */
export async function boxValue(app: App, control: string, label = ''): Promise<{ value: string; how: string } | null> {
  if (app.failed) return null;
  return app.page.evaluate(([c, lab]) => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0 && getComputedStyle(e as HTMLElement).visibility !== 'hidden';
    const asInput = (e: Element): HTMLInputElement | null => (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT')
      ? e as HTMLInputElement : (e.querySelector('input, textarea, select') as HTMLInputElement | null);
    const nodes = [...document.querySelectorAll(`[id="${c}"], [formcontrolname="${c}"]`)];
    for (const n of nodes) {
      const i = asInput(n);
      if (i && vis(i)) return { value: i.value, how: `${n.tagName.toLowerCase()}#${n.id}[${n.getAttribute('formcontrolname') ?? ''}] -> ${i.tagName.toLowerCase()}#${i.id}` };
    }
    if (lab) {
      const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
      const want = norm(lab);
      const labels = [...document.querySelectorAll('label, span, div, td, p')].filter((e) => vis(e) && e.children.length === 0 && norm((e as HTMLElement).innerText || '') === want);
      for (const l of labels) {
        let p: Element | null = l;
        for (let k = 0; k < 4 && p; k++) {
          p = p.parentElement;
          const i = p ? [...p.querySelectorAll('input')].find((x) => vis(x)) : null;
          if (i) return { value: (i as HTMLInputElement).value, how: `label '${lab}' -> input#${i.id}[${i.getAttribute('formcontrolname') ?? ''}]` };
        }
      }
    }
    return null;
  }, [control, label] as [string, string]).catch(() => null);
}

/** The css that reaches the visible input of `control` (for typing into it). */
export const BOX_INPUT = (c: string) => `input#${c}:visible, [formcontrolname="${c}"] input:visible, input[formcontrolname="${c}"]:visible`;

// ------------------------------------------------------------------------------------------- sale bill

/**
 * Sale > Bill (Alt+N) with party `party` (a ledger name prefix, e.g. 'Cash'). Live 30-Dec-2026 (TC_MSTR_099 base run)
 * QA Billing General opened the new bill with Party Name already 'Cash Account' and the cursor on Product (no 'Select
 * Party' window); other runs open the 'Select Party' window first, or 'Select Unsaved Bills' when a bill was left
 * unsaved. All three are handled; the party is read back.
 */
export async function newSaleBillWithParty(app: App, party: string): Promise<string> {
  await os.home(app);
  await watchNotifier(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  let state = '';
  for (let i = 0; i < 60 && !state; i++) {
    await app.page.waitForTimeout(500);
    if (await os.seen(app, 'Select Unsaved Bills')) state = 'unsaved';
    else if (await os.seen(app, 'Select Party')) state = 'party';
    else if (i > 6 && await app.page.locator('[formcontrolname="ledgerName"]:visible').count()) {
      const v = (await app.page.locator('[formcontrolname="ledgerName"]:visible').first().inputValue().catch(() => '')).trim();
      if (v) state = 'filled';
    }
  }
  if (state === 'unsaved') {
    await app.press('Escape', { note: "Close 'Select Unsaved Bills' (start a new bill)" });
    await app.sleep(2);
    if (await os.seen(app, 'Select Party')) state = 'party';
    else state = 'filled';
  }
  await app.note(`the new bill opened with: ${state === 'party' ? "the 'Select Party' window" : state === 'filled' ? 'Party Name already filled' : 'nothing seen in 30 s'}`);
  const box = '[formcontrolname="ledgerName"]';
  let now = (await app.page.locator(`${box}:visible`).first().inputValue().catch(() => '')).trim();
  if (state === 'party' || !new RegExp(`^${party}`, 'i').test(now)) {
    if (state !== 'party') {
      await app.click(box, { note: 'Party Name' });
      await app.press('Space', { note: 'Space: Select Party' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
    }
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][starts-with(normalize-space(),"${party}")])[1]`, { insideModal: true, note: `${party} ledger` });
    await app.press('Enter', { note: `Take ${party}` });
    await app.sleep(3);
    now = (await app.page.locator(`${box}:visible`).first().inputValue().catch(() => '')).trim();
  }
  return now;
}

// ------------------------------------------------------------------------------------------- toasts / windows

/** Every message since `mark`: toasts, open windows (alerts) and error texts on the screen. */
/**
 * MargBooks shows most short answers ('Batch Expired', ...) as angular-notifier cards (.notifier__notification). The
 * always-on recorder (lib/js.ts TOAST_JS) records them only when the text has a word like 'error' / 'invalid', so 'Batch
 * Expired' was never recorded (F4_3 30-Dec-2026: the card is on the screenshot, the recorder list was empty). This adds
 * every notifier card text to the same list (window.__mbToasts), so a mark taken with getToasts() still works.
 * Idempotent; lasts until the page reloads.
 */
export async function watchNotifier(app: App): Promise<void> {
  await app.page.evaluate(() => {
    const w = window as unknown as { __f4Notifier?: boolean; __mbToasts?: { t: string; at: number }[] };
    if (w.__f4Notifier) return;
    w.__f4Notifier = true;
    const seen = new WeakMap<Element, string>();
    const grab = () => {
      document.querySelectorAll('.notifier__notification, .notifier__notification-message').forEach((e) => {
        const t = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t && t.length < 300 && seen.get(e) !== t) {
          seen.set(e, t);
          (w.__mbToasts ??= []).push({ t, at: Date.now() });
        }
      });
    };
    new MutationObserver(grab).observe(document.body, { childList: true, subtree: true, characterData: true });
    grab();
  }).catch(() => undefined);
}

export async function messagesSince(app: App, mark: number): Promise<string> {
  const toasts = [...new Set((await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')))].join(' | ');
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup, .invalid-feedback, .text-danger, .notifier__notification')]
    .filter((e) => (e as HTMLElement).getClientRects().length && !(e as HTMLElement).querySelector('.ag-root'))
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')).catch(() => '');
  return `${toasts} | ${wins}`;
}

// ------------------------------------------------------------------------------------------- Control Room copy

/**
 * ActionData[idx].action of Control Room field `fieldId` from the app's own copy of the company's settings
 * (localStorage controlRoomData, as lib/crApi reads it); '' when the copy has no such field.
 */
export async function profilerAction(app: App, fieldId: number, idx: number): Promise<string> {
  const { LS_GET_JS } = await import('./js');
  const got = (await app.page.evaluate(LS_GET_JS).catch(() => null)) as { v?: string } | null;
  if (!got?.v) return '';
  try {
    const data = JSON.parse(got.v) as { profilerModel?: { FieldsData?: { fieldId: unknown; ActionData?: { action?: unknown }[] }[] } };
    const f = (data.profilerModel?.FieldsData ?? []).find((x) => Number(x.fieldId) === fieldId);
    const a = f?.ActionData?.[idx]?.action;
    return a === undefined || a === null ? '' : String(a).trim();
  } catch {
    return '';
  }
}

// ------------------------------------------------------------------------------------------- opening stock batch window

/**
 * Master > Opening Balance > Stock > Main Store > item: the batch window (ItemBatchComponent). Its grid columns are
 * the fields of ItemBatchComponent.columnDefs (KB opening-balance-and-ecommerce.md 2.4): batchName, OpeningQuantity,
 * mrp, pRate, costPerPcs, value, rateA..rateH, mfgDate, barcode, expiryDate; the col-id is the field (live 30-Dec-2026
 * the editors were #txt-batchName-<row> and #txt-OpeningQuantity-<row>). Headers carry the currency sign ('₹  Value'),
 * so a column is found by its col-id, not by the header text. Columns off the screen are not drawn (ag-grid column
 * virtualisation): the grid is scrolled sideways until the column is drawn; a column that never comes is hidden by the
 * company's settings (e.g. mfgDate: Control Room 165 isMfgDateRequired = F).
 */
export const BATCH_COL = {
  batch: 'batchName', qty: 'OpeningQuantity', mrp: 'mrp', prate: 'pRate', mfg: 'mfgDate', expiry: 'expiryDate', value: 'value',
} as const;
export type BatchCol = keyof typeof BATCH_COL;

export async function openBatchWindow(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText(item);
  await app.click(`xpath=//*[normalize-space(text())="${item}"]`, { note: item });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertVisible('xpath=//*[contains(@class,"ag-header-cell")][@col-id="batchName"]', { note: 'the Opening Stock (batch) window is open (Batch column)' });
  await watchNotifier(app);
}

/** Scroll the batch grid sideways to `left` (px; 1e6 = the far right). */
async function scrollGrid(app: App, left: number): Promise<void> {
  await app.page.evaluate((x) => {
    document.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-header-viewport').forEach((v) => {
      (v as HTMLElement).scrollLeft = x;
      v.dispatchEvent(new Event('scroll'));
    });
  }, left).catch(() => undefined);
  await app.page.waitForTimeout(400);
}

/** Is the header of col-id `id` drawn now? */
const drawn = (app: App, id: string) => app.page.locator(`.ag-header-cell[col-id="${id}"]`).count().catch(() => 0);

/**
 * Bring column `col` on the screen; true when the grid has it. The grid is scrolled sideways in steps from the left to
 * the far right until the header is drawn.
 */
export async function showCol(app: App, col: BatchCol): Promise<boolean> {
  if (app.failed) return false;
  const id = BATCH_COL[col];
  if (await drawn(app, id)) return true;
  const width = await app.page.evaluate(() => {
    const v = document.querySelector('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    return v ? { w: v.scrollWidth, c: v.clientWidth } : { w: 0, c: 0 };
  }).catch(() => ({ w: 0, c: 0 }));
  const step = Math.max(200, Math.floor(width.c * 0.6));
  for (let x = 0; x <= width.w + step; x += step) {
    await scrollGrid(app, x);
    if (await drawn(app, id)) return true;
  }
  return false;
}

/** Every header of the batch grid (col-id=text), the whole width, then back to the left. */
export async function batchHeaders(app: App): Promise<string[]> {
  const seen = new Map<string, string>();
  const width = await app.page.evaluate(() => {
    const v = document.querySelector('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    return v ? { w: v.scrollWidth, c: v.clientWidth } : { w: 0, c: 0 };
  }).catch(() => ({ w: 0, c: 0 }));
  const step = Math.max(200, Math.floor(width.c * 0.6));
  for (let x = 0; x <= width.w + step; x += step) {
    await scrollGrid(app, x);
    const hs = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
      .map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()])).catch(() => [] as string[][]);
    for (const [id, t] of hs) if (id && !seen.has(id)) seen.set(id, t);
  }
  await scrollGrid(app, 0);
  return [...seen.entries()].map(([id, t]) => `${id}=${t}`);
}

/** row-index of the first row whose Batch cell is empty (the row for a new batch); null when there is none. */
export async function newBatchRow(app: App): Promise<string | null> {
  if (app.failed) return null;
  await scrollGrid(app, 0);
  return app.page.evaluate(() => {
    const idx = [...new Set([...document.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index')))]
      .sort((a, b) => Number(a) - Number(b));
    for (const i of idx) {
      const c = document.querySelector(`[role=row][row-index="${i}"] [col-id="batchName"]`) as HTMLElement | null;
      if (c && !(c.innerText || '').trim() && !((c.querySelector('input') as HTMLInputElement | null)?.value || '').trim()) return i;
    }
    return null;
  }).catch(() => null);
}

/** Type `value` in column `col` of row `row` (empty value = clear the cell), then `leave` (Enter by default). */
export async function typeBatchCell(app: App, row: string, col: BatchCol, value: string, leave = 'Enter'): Promise<boolean> {
  if (app.failed) return false;
  const id = BATCH_COL[col];
  expect(await showCol(app, col), `the batch grid has the ${col} column (col-id ${id})`).toBe(true);
  const editor = `#txt-${id}-${row}`;
  const cell = `xpath=(//div[@role="row"][@row-index="${row}"]//div[@col-id="${id}"])[last()]`;
  const open = async () => !app.failed && await app.page.locator(editor).first().isVisible().catch(() => false);
  if (!(await open())) {
    await app.click(cell, { note: `${col} cell of row ${row}` });
    await app.sleep(0.8);
  }
  if (!(await open())) {
    await app.dblclick(cell, { optional: true, note: `${col} cell of row ${row}: double click` });
    await app.sleep(0.8);
  }
  if (!(await open())) {
    // never type blind: with no editor the keys go to whatever has the focus (F4_3 30-Dec-2026, TC_CHEM_034: the
    // Opening Qty. / M.R.P keys of an empty-batch row landed elsewhere and Save stored them)
    const focus = await app.page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      const c = a?.closest('[col-id]');
      return a ? `${a.tagName.toLowerCase()}${a.id ? '#' + a.id : ''}${c ? ' in cell ' + c.getAttribute('col-id') + ' row ' + (c.closest('[row-index]')?.getAttribute('row-index') ?? '?') : ''}` : '(none)';
    }).catch(() => '(unknown)');
    await app.note(`NOT TYPED: no editor opened for ${col} (col-id ${id}) in row ${row}; the focus is on ${focus}`);
    return false;
  }
  const tgt = { target: editor };
  await app.press('Control+a', tgt);
  if (!value) await app.press('Backspace', { ...tgt, note: `${col}: empty` });
  for (const ch of value) await app.press(ch, { ...tgt, note: `${col} = ${value}` });
  if (leave) await app.press(leave, tgt);
  await app.sleep(1.5);
  return true;
}

/** Text of a cell of the row (the box's value while it is edited). */
export async function batchCellText(app: App, row: string, col: BatchCol): Promise<string> {
  if (!(await showCol(app, col))) return '';
  return app.page.evaluate(([r, c]) => {
    const cells = [...document.querySelectorAll(`[role=row][row-index="${r}"] [col-id="${c}"]`)] as HTMLElement[];
    const cell = cells.pop();
    if (!cell) return '';
    const inp = cell.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || cell.innerText || '').trim();
  }, [row, BATCH_COL[col]] as [string, string]).catch(() => '');
}

/**
 * Where the cursor of the batch grid is: the cell whose editor has the focus (#txt-<colId>-<row>), else the focused
 * ag-grid cell. `editing` = an editor box has the focus (the grid holds the cursor in that cell).
 */
export async function batchCursor(app: App): Promise<{ col: string; row: string; editing: boolean } | null> {
  return app.page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    const m = /^txt-(.+)-(\d+)$/.exec(a?.id ?? '');
    if (m) return { col: m[1], row: m[2], editing: true };
    const cell = (a?.closest('.ag-cell') ?? document.querySelector('.ag-cell-focus')) as HTMLElement | null;
    if (!cell) return null;
    const row = cell.closest('[row-index]')?.getAttribute('row-index') ?? '';
    return { col: cell.getAttribute('col-id') ?? '', row, editing: !!cell.querySelector('input:focus') };
  }).catch(() => null);
}

/** Close an alert (OK / Yes) when one is open. */
export async function closeAlert(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes" or @id="btnOk"]',
    { insideModal: true, optional: true, note: 'Close the alert' });
  await app.sleep(1);
}

/** Esc without saving (every window), back to the dashboard. */
export async function leaveBatchWithoutSaving(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true, note: 'Esc without saving' });
    await app.sleep(1.5);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Don\'t Save" or normalize-space()="No"]',
      { optional: true, insideModal: true, ifText: 'Save Changes', note: "'Save Changes ?' Don't Save" });
    await app.click('#btnYes', { optional: true, insideModal: true, unlessText: 'Save Changes', note: 'Leave without saving: Yes (when asked)' });
    await app.sleep(1);
  }
  await os.home(app);
}

/** Row index and batch name of every row of the open batch grid that has a batch name. */
export async function batchRowNames(app: App): Promise<{ row: string; batch: string }[]> {
  await scrollGrid(app, 0);
  return app.page.evaluate(() => {
    const out: { row: string; batch: string }[] = [];
    const idx = [...new Set([...document.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index') ?? ''))];
    for (const i of idx) {
      const c = document.querySelector(`[role=row][row-index="${i}"] [col-id="batchName"]`) as HTMLElement | null;
      const t = ((c?.querySelector('input') as HTMLInputElement | null)?.value || c?.innerText || '').trim();
      if (t) out.push({ row: i, batch: t });
    }
    return out.sort((a, b) => Number(a.row) - Number(b.row));
  }).catch(() => []);
}

/**
 * Opens the batch window again and reads the cells `cols` of the stored row `batch` ({} when it is not stored; the
 * window is left without saving).
 */
export async function storedBatchCells(app: App, item: string, batch: string, cols: BatchCol[]): Promise<Partial<Record<BatchCol, string>>> {
  await openBatchWindow(app, item);
  const r = (await batchRowNames(app)).find((x) => x.batch === batch);
  const out: Partial<Record<BatchCol, string>> = {};
  if (r) for (const c of cols) out[c] = await batchCellText(app, r.row, c);
  await leaveBatchWithoutSaving(app);
  return out;
}

/** Row index, batch name and Opening Qty of every row of the open batch grid that has a batch name. */
export async function batchRowsWithQty(app: App): Promise<{ row: string; batch: string; qty: number }[]> {
  const out: { row: string; batch: string; qty: number }[] = [];
  for (const r of await batchRowNames(app)) out.push({ ...r, qty: os.num(await batchCellText(app, r.row, 'qty')) });
  return out;
}

/**
 * Puts the Opening Qty of the stored batches of `item` picked by `pick` (records made by this case's own runs) back to 0
 * and saves ('Record Updated Successfully.'): the window has no row delete we could use (the Delete key on a selected row
 * asks nothing; F4 31-Dec-2026), and Qty 0 takes the item's opening stock back (PROBE_F4_3: opening 203 -> 0, stock 254
 * -> 51). The batch record stays with 0. Read back by opening the window again. Runs also in clean-up after a failure.
 */
export async function zeroBatchRows(app: App, item: string, pick: (r: { batch: string; qty: number }) => boolean): Promise<{ zeroed: string[]; left: string[] }> {
  await openBatchWindow(app, item);
  const targets = (await batchRowsWithQty(app)).filter((r) => r.qty !== 0 && pick(r));
  if (!targets.length) { await leaveBatchWithoutSaving(app); return { zeroed: [], left: [] }; }
  const mark = (await getToasts(app.page)).length;
  for (const r of targets) {
    const was = app.failed;
    // typeBatchCell skips when the test has already failed: in clean-up the editor is driven here directly
    if (!was) await typeBatchCell(app, r.row, 'qty', '0');
    else {
      await showCol(app, 'qty');
      await app.click(`xpath=(//div[@role="row"][@row-index="${r.row}"]//div[@col-id="OpeningQuantity"])[last()]`, { optional: true, note: `qty cell of row ${r.row}` });
      await app.sleep(0.8);
      const ed = `#txt-OpeningQuantity-${r.row}`;
      if (await app.page.locator(ed).first().isVisible().catch(() => false)) {
        await app.press('Control+a', { target: ed });
        await app.press('0', { target: ed, note: 'qty = 0' });
        await app.press('Enter', { target: ed });
        await app.sleep(1.5);
      } else await app.note(`NOT TYPED: no Opening Qty editor in row ${r.row}`);
    }
  }
  await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true >> nth=-1', { optional: true, note: 'Save' });
  await app.sleep(3);
  await app.note(`Opening Qty 0 + Save: ${await messagesSince(app, mark)}`);
  await leaveBatchWithoutSaving(app);
  await openBatchWindow(app, item);
  const now = await batchRowsWithQty(app);
  await leaveBatchWithoutSaving(app);
  const names = new Set(targets.map((t) => t.batch));
  const left = now.filter((r) => names.has(r.batch) && r.qty !== 0).map((r) => `${r.batch} (${r.qty})`);
  const zeroed = targets.map((t) => `${t.batch} (${t.qty} -> 0)`);
  await app.note(`TEST DATA: opening batches of ${item} set to 0 [${zeroed.join(', ')}]; still not 0 [${left.join(', ')}]`);
  return { zeroed, left };
}

/** Opens the batch window again and tells whether a row with batch `batch` is in it (the row was stored). */
export async function batchStored(app: App, item: string, batch: string): Promise<boolean> {
  await openBatchWindow(app, item);
  const n = await app.page.locator(`xpath=//div[@role="row"]//div[@col-id="batchName"][normalize-space()="${batch}"]`).count().catch(() => 0);
  await leaveBatchWithoutSaving(app);
  return n > 0;
}

export { expect };
