// TC_CHEM_031: Opening stock batch: MFG date before 01-01-1901 is rejected   (P3; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it typed every value into 'the last input of the window', so
// what went where was not known, and it only checked that the batch name was not on the screen.
// QUESTION: the message text (Global.InvalidMfgData) is UNVERIFIED (sheet ref 3): checked as words 'invalid' + 'mfg' /
// 'manufacturing'. The Control Room label of the precondition 'MFG Date required = Yes' is not known: the step checks that
// the batch window has the Mfg. Date column. Dates are typed as the sheet writes them (12/1900, 12/2028).
// Destructive: nothing is saved when the app refuses the row (the case's expectation).
// Test data: the batch item QA_BATCH_ITEM is made by lib/testData ensureItem when the company does not have it (no stock
// needed: the case adds an opening batch to it). The batch name gets the run time (os.freshName) so an earlier run's row
// can never be taken for this run's.
// Screens: Store List > Main Store > item > batch window as sales/TC_MCAU_047 (passed live). The batch grid's column ids
// are not in any source: the columns are found by their header text (Batch / Qty / M.R.P / Purchase Rate / Mfg / Exp).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import { getToasts } from '../../lib/safety';

// ---- Opening Balance > Stock, local to this spec (lib/ has no batch-grid helper). Store List > Main Store > item: the
// proven path of sales/TC_MCAU_047 (passed). The batch grid's column ids are not in any source: each column is found by
// its header text, the cell of the new (empty) row is clicked and the value typed into the box that opens there.
const ITEM = 'QA_BATCH_ITEM';
const COLS = {
  batch: /^batch/i,
  qty: /qty|quantity/i,
  mrp: /^m\.?\s*r\.?\s*p/i,
  prate: /^pur(chase)?\.?\s*rate|^p\.?\s*rate/i,
  mfg: /^mfg|manuf/i,
  expiry: /^exp/i,
};
type Col = keyof typeof COLS;

/** Steps 1-3: Master > Opening Balance > Stock; 'Store List' Main Store, Enter; QA_BATCH_ITEM, Enter: the batch window. */
async function openBatchWindow(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText(ITEM);
  await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: ITEM });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertVisible('xpath=//*[contains(@class,"ag-header-cell")][starts-with(normalize-space(.),"Batch")]', { note: 'the Opening Stock (batch) window is open' });
}

/** col-id of the batch grid column whose header matches `re` ('' when there is none). The grid of the top window, else the page. */
async function colId(app: App, col: Col): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const h = [...root.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') || '' : '';
  }, COLS[col].source).catch(() => '');
}

/** row-index of the first row whose Batch cell is empty (the row for a new batch); null when there is none. */
async function newRow(app: App): Promise<string | null> {
  const b = await colId(app, 'batch');
  if (!b) return null;
  return app.page.evaluate((id) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const idx = [...new Set([...root.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index')))];
    for (const i of idx) {
      const c = root.querySelector(`[role=row][row-index="${i}"] [col-id="${id}"]`) as HTMLElement | null;
      if (c && !(c.innerText || '').trim() && !((c.querySelector('input') as HTMLInputElement | null)?.value || '').trim()) return i;
    }
    return null;
  }, b).catch(() => null);
}

/** Type `value` in column `col` of row `row` (empty value = clear the cell), then `leave` (Enter by default). */
async function typeCell(app: App, row: string, col: Col, value: string, leave = 'Enter'): Promise<void> {
  const id = await colId(app, col);
  if (!app.failed) expect(id, `the batch grid has a '${COLS[col].source}' column`).toBeTruthy();
  const cell = `xpath=(//div[@role="row"][@row-index="${row}"]//div[@col-id="${id}"])[last()]`;
  await app.click(cell, { note: `${col} cell of the new row` });
  await app.sleep(0.8);
  const editor = `#txt-${id}-${row}`;
  const hasEditor = !app.failed && await app.page.locator(editor).first().isVisible().catch(() => false);
  const tgt = hasEditor ? { target: editor } : {};
  await app.press('Control+a', tgt);
  if (!value) await app.press('Backspace', { ...tgt, note: `${col}: empty` });
  for (const ch of value) await app.press(ch, { ...tgt, note: `${col} = ${value}` });
  if (leave) await app.press(leave, tgt);
  await app.sleep(1.5);
}

/** Text of a cell of the row (the box's value while it is edited). */
async function cellText(app: App, row: string, col: Col): Promise<string> {
  const id = await colId(app, col);
  if (!id) return '';
  return app.page.evaluate(([r, c]) => {
    const cells = [...document.querySelectorAll(`[role=row][row-index="${r}"] [col-id="${c}"]`)] as HTMLElement[];
    const cell = cells.pop();
    if (!cell) return '';
    const inp = cell.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || cell.innerText || '').trim();
  }, [row, id] as [string, string]).catch(() => '');
}

/** Every message since `mark`: toasts, open windows (alerts) and error texts on the screen. */
async function messages(app: App, mark: number): Promise<string> {
  const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup, .invalid-feedback, .text-danger, .error')]
    .filter((e) => (e as HTMLElement).getClientRects().length && !(e as HTMLElement).querySelector('.ag-root'))
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')).catch(() => '');
  return `${toasts} | ${wins}`;
}

/** Close an alert (OK / Yes) when one is open. */
async function closeAlert(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes" or @id="btnOk"]',
    { insideModal: true, optional: true, note: 'Close the alert' });
  await app.sleep(1);
}

/** Esc without saving (every window), back to the dashboard. */
async function leaveWithoutSaving(app: App): Promise<void> {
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

/** Opens the batch window again and tells whether a row with batch `batch` is in it (the row was stored). */
async function stored(app: App, batch: string): Promise<boolean> {
  await openBatchWindow(app);
  const n = await app.page.locator(`xpath=//div[@role="row"]//div[@col-id][normalize-space()="${batch}"]`).count().catch(() => 0);
  await leaveWithoutSaving(app);
  return n > 0;
}


test('Opening stock batch: MFG date before 01-01-1901 is rejected',
  { tag: ['@TC_CHEM_031', '@p3', '@masters', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_031', createsData: true });
  const batch = os.freshName('QA_OS_MFG');
  let row = '0';
  let mark = 0;

  try {
    await test.step('Precondition: company QA Pharma Distribution, item QA_BATCH_ITEM (created when missing)', async () => {
      await app.useCompany('QA Pharma Distribution');
      await ensureItem(app, ITEM);
    });
    await test.step("1-3. Go to Master > Opening Balance > Stock; in 'Store List' select Main Store and press Enter; select QA_BATCH_ITEM and press Enter; the Opening Stock (batch) window opens", async () => {
      await openBatchWindow(app);
    });

    await test.step('4. Add a new row: Batch QA_OS_MFG; Qty 1; MRP 100; Purchase Rate 70', async () => {
      if (!app.failed) expect(await colId(app, 'mfg'), 'the batch window has the Mfg. Date column (MFG Date required = Yes)').toBeTruthy();
      const r = await newRow(app);
      if (!app.failed) expect(r, 'a new (empty) row in the batch grid').not.toBeNull();
      row = r ?? '0';
      mark = (await getToasts(app.page)).length;
      await typeCell(app, row, 'batch', batch);
      await typeCell(app, row, 'qty', '1');
      await typeCell(app, row, 'mrp', '100');
      await typeCell(app, row, 'prate', '70');
    });

    await test.step('5. Mfg. Date: 12/1900; Expiry: 12/2028', async () => {
      await typeCell(app, row, 'mfg', '12/1900');
      await typeCell(app, row, 'expiry', '12/2028');
    });

    await test.step('6. Press Enter / Save and read the message', async () => {
      await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true >> nth=-1', { note: 'Save' });
      await app.sleep(3);
      const said = await messages(app, mark);
      await app.note(`messages: ${said}`);
      await app.screenshot('TC_CHEM_031');
      if (!app.failed) expect(said, 'Invalid MFG date message (Global.InvalidMfgData)').toMatch(/invalid.{0,30}(mfg|manuf)|(mfg|manuf).{0,40}invalid/i);
      await closeAlert(app);
    });

    await test.step('7. Press Esc without saving', async () => {
      await leaveWithoutSaving(app);
      const kept = await stored(app, batch);
      if (!app.failed) expect(kept, 'the row is not saved').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
    });
  }
});
