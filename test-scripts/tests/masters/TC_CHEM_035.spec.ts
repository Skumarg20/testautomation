// TC_CHEM_035: Opening stock batch: purchase rate above MRP rejected when Control Room 4163 = No   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it only looked for any toast / window and never did the 'Yes'
// half of the case.
// Setting: 'Billing rate greater then M.R.P on purchase' (CR 4163) = No first (ensureSetting = the backup), Yes in step 6,
// back to No in step 8; journaled, so the fixture puts the company's own value back after the test.
// Data note: the sheet gives no expiry; the new row gets Expiry 12/2028 so that only the rate is under test.
// QUESTION: the message text (Global.PurchaseRateValidate) is UNVERIFIED (sheet ref 4): checked by its words (purchase rate
// + M.R.P / greater). 'Row not accepted' is checked as: after the message the Purchase Rate cell does not keep 120.
// Destructive: changes a Control Room setting (put back); nothing is saved (Esc without saving).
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


const RATE_MSG = /(purchase|pur\.?|p\.)\s*rate.{0,60}(m\.?\s*r\.?\s*p|greater|more|exceed)|(m\.?\s*r\.?\s*p).{0,60}(purchase|pur\.?|p\.)\s*rate/i;

/** Steps 1-4: the batch window, a new row: Batch, Qty 1, MRP 100, Purchase Rate 120, Enter. Returns [row, messages]. */
async function rowAboveMrp(app: App, batch: string): Promise<[string, string]> {
  await openBatchWindow(app);
  const r = await newRow(app);
  if (!app.failed) expect(r, 'a new (empty) row in the batch grid').not.toBeNull();
  const row = r ?? '0';
  const mark = (await getToasts(app.page)).length;
  await typeCell(app, row, 'batch', batch);
  await typeCell(app, row, 'expiry', '12/2028');
  await typeCell(app, row, 'qty', '1');
  await typeCell(app, row, 'mrp', '100');
  await typeCell(app, row, 'prate', '120');   // typed, then Enter
  await app.sleep(1);
  const said = await messages(app, mark);
  await app.note(`messages: ${said}`);
  return [row, said];
}

test('Opening stock batch: purchase rate above MRP rejected when Control Room 4163 = No',
  { tag: ['@TC_CHEM_035', '@p2', '@masters', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_035', createsData: true });
  const batch = os.freshName('QA_OS_MRP');
  const SETTING = 'Billing rate greater then M.R.P on purchase';

  try {
    await test.step('Precondition: company QA Pharma Distribution, item QA_BATCH_ITEM (created when missing)', async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting(`${SETTING} = No`);   // backup + the case's first value
      await ensureItem(app, ITEM);
    });

    await test.step("1-4. Go to Master > Opening Balance > Stock; Store List Main Store, Enter; QA_BATCH_ITEM, Enter; add a new row: Batch QA_OS_MRP; Qty 1; MRP 100; Purchase Rate 120; press Enter", async () => {
      await app.assertSetting(`${SETTING} = No`);
      const [row, said] = await rowAboveMrp(app, batch);
      await app.screenshot('TC_CHEM_035_no');
      await test.step('5. Read the message; press Esc', async () => {
        if (!app.failed) expect(said, 'With No: purchase-rate validation message (Global.PurchaseRateValidate)').toMatch(RATE_MSG);
        await closeAlert(app);
        const rate = await cellText(app, row, 'prate');
        if (!app.failed) expect(os.num(rate), 'With No: the row is not accepted (Purchase Rate 120 not kept)').not.toBe(120);
        await leaveWithoutSaving(app);
      });
    });

    await test.step("6. Set 'Billing rate greater then M.R.P on purchase' = Yes in Control Room (Esc > Save Changes Yes)", async () => {
      await app.setSetting(`${SETTING} = Yes`);
      await app.assertSetting(`${SETTING} = Yes`);
    });

    await test.step('7. Repeat steps 1-4', async () => {
      const [row, said] = await rowAboveMrp(app, batch);
      await app.screenshot('TC_CHEM_035_yes');
      const rate = await cellText(app, row, 'prate');
      if (!app.failed) {
        expect(said, 'With Yes: no purchase-rate validation message').not.toMatch(RATE_MSG);
        expect(os.num(rate), 'With Yes: the row is accepted (Purchase Rate 120 kept)').toBe(120);
      }
      await leaveWithoutSaving(app);
    });

    await test.step('8. Restore the setting', async () => {
      await app.setSetting(`${SETTING} = No`);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
    });
  }
});
