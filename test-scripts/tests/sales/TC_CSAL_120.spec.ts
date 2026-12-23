// TC_CSAL_120: Default counter sale billing rate is A-Rate, M.R.P. for Chemist   (P3)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Counter Sale screens as in TC_CSAL_114 (passed 18-Nov-2026):
// Alt+A 'Counter Sale [Multi Customers]', line entry from the YAML's recorded selectors. Item master read as in
// TC_066 (Alt+I, search, row, Edit, 'Modify Item'; #txtmrp / #txtratea seen live in TC_INV_024).
// Test data: one counter sale line per company under a customer id no other run uses (left unconverted). The item is
// QA_Item_GST12; its M.R.P. and Rate A are READ from the item master of each company, so the expected rate is derived
// from the data (the sheet's 120 / 100 are an example).
// QUESTION: in QA Chemist the batch can carry its own M.R.P. (Rates Pick from Item Master or Batch); the item master
// M.R.P. is the one compared. The sheet needs M.R.P. different from Rate A: checked first.
// Control Room 'Counter Sale' = Yes for the test in each company (put back by the fixture).
// Destructive: two counter sale lines are stored (not converted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ITEM = 'QA_Item_GST12';

/** Master > Item: M.R.P. and Rate A of `item` (form left without saving). */
async function itemRates(app: App, item: string): Promise<{ mrp: number; rateA: number }> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill('input#searchItems', item, { optional: true, note: `Search ${item}` });
  await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="${item}"]]`;
  await app.click(row, { note: `Row ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${item}` });
  await app.waitText('Modify Item');
  await app.sleep(3);
  await app.assertValue('#txtProduct', item);
  const mrp = os.num(await app.readValue('#txtmrp', 'mrp', { note: 'M.R.P.' }));
  const rateA = os.num(await app.readValue('#txtratea', 'rateA', { note: 'Rate A' }));
  await app.press('Escape', { note: 'Leave the item form' });
  await app.sleep(1.5);
  await app.click('#btnYes', { insideModal: true, optional: true, note: 'Close without saving: Yes' });
  await app.sleep(1.5);
  await os.home(app);
  return { mrp, rateA };
}

/** Counter Sale: line for `cust`, ITEM qty 1; returns the Rate shown on that line. */
async function counterRate(app: App, cust: string): Promise<number> {
  await app.setSetting('Counter Sale = Yes');
  await os.home(app);
  await app.press('Alt+A', { note: 'Sale > Counter Sale (Alt+A)' });
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  const row = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && ((r.querySelector('[col-id="itemLinkID"]') as HTMLElement | null)?.innerText || '').trim()).length);
  const box = `#txt-Customer-${row}`;
  if (!(await app.page.locator(`${box}:visible`).count())) await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="Customer"])[1]`, { note: `Customer cell of line ${row + 1}` });
  await app.press('Control+A', { target: box });
  for (const ch of cust) await app.press(ch, { target: box, note: `Customer ${cust}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${ITEM}"]`, { insideModal: true });
  await app.press('Enter', { note: `Take ${ITEM} (qty 1)` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) { await app.press('Enter', { note: 'Batch / lot window: take the first' }); await app.sleep(2); }
  // the Rate cell of that line, found by its column heading
  const rate = await app.page.evaluate((idx) => {
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /^\s*rate\s*$/i.test((h as HTMLElement).innerText || '') || /salePurchaseRate/i.test(h.getAttribute('col-id') || ''));
    if (!head) return '';
    const cell = document.querySelector(`[role=row][row-index="${idx}"] [col-id="${head.getAttribute('col-id')}"]`) as HTMLElement | null;
    const inp = cell?.querySelector('input') as HTMLInputElement | null;
    return (inp ? inp.value : cell?.innerText || '').trim();
  }, row);
  await app.note(`Counter Sale rate of ${ITEM}: ${rate || '(not read)'}`);
  await app.screenshot(`TC_CSAL_120_${cust}`);
  await app.press('Escape', { note: 'Leave the line' });
  await app.clickText('No', { insideModal: true, optional: true, note: 'No: stay (line stored)' });
  await os.home(app);
  return os.num(rate);
}

test('Default counter sale billing rate is A-Rate, M.R.P. for Chemist',
  { tag: ['@TC_CSAL_120', '@p3', '@sales', '@counter-sale'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_120', createsData: true });
  const base = 1000 + (Math.floor(Date.now() / 1000) % 8000);
  const rates: Record<string, { mrp: number; rateA: number; got: number }> = {};

  await test.step('1-3. In each company open Sale > Counter Sale; add the item Qty 1; read the rate picked', async () => {
    for (const [i, co] of ['QA Chemist', 'QA Billing General'].entries()) {
      await app.useCompany(co);
      const r = await itemRates(app, ITEM);
      expect(r.mrp, `${co}: precondition - ${ITEM} has an M.R.P. different from Rate A`).not.toBe(r.rateA);
      const got = await counterRate(app, String(base + i));
      rates[co] = { ...r, got };
    }
    await app.note(`rates: ${JSON.stringify(rates)}`);
  });

  await test.step('QA Chemist: rate = MRP; QA Billing General: rate = Rate A', async () => {
    expect(rates['QA Chemist'].got, `QA Chemist: rate = MRP (${rates['QA Chemist'].mrp})`).toBe(rates['QA Chemist'].mrp);
    expect(rates['QA Billing General'].got, `QA Billing General: rate = Rate A (${rates['QA Billing General'].rateA})`).toBe(rates['QA Billing General'].rateA);
  });
});
