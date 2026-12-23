// TC_CSAL_113: Counter Sale converts a customer id's entries into one Sale Bill   (P1)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Counter Sale screens as seen live in TC_CSAL_114
// (18-Nov-2026, passed): Alt+A 'Counter Sale [Multi Customers]', F10 = Convert To Bill, window 'Bill Conversion' with
// #fromCustId (4 digits at most) and #btn-Save, message 'Customer Id <id> not found!'. Line entry (customer box
// #txt-Customer-<row>, Enter on Barcode opens Select Item, gridcell col-id Product) from the YAML's recorded selectors.
// Test data the script makes itself: two counter sale lines (QA_Item_GST12 qty 1, QA_Item_GST5 qty 1) under a customer
// id no other run uses (4 digits from the clock) instead of the sheet's '1', so lines left by other runs under id 1
// cannot mix into the bill; the converted sale bill (Cash ledger).
// Data notes: company QA Billing General (the YAML's company); Control Room 'Counter Sale' = Yes for the test (put back
// by the fixture). The 'unknown id' check uses the sheet's 99.
// Destructive: creates two counter sale lines and the sale bill made from them (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const ITEMS = ['QA_Item_GST12', 'QA_Item_GST5'];
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');

async function openCounterSale(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+A', { note: 'Sale > Counter Sale (Alt+A)' });
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
}

/** Rows of the counter sale grid: row-index, customer id, item, amount. */
async function counterRows(app: App): Promise<{ idx: number; cust: string; item: string; amount: number }[]> {
  const raw = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && !r.closest('.ag-header'))
    .map((r) => {
      const c = (id: string) => (((r.querySelector(`[col-id="${id}"]`) as HTMLElement | null)?.innerText) || '').trim();
      return { idx: Number(r.getAttribute('row-index')), cust: c('Customer'), item: c('itemLinkID'), amount: c('Amount') };
    }));
  return raw.map((r) => ({ ...r, amount: os.num(r.amount) }));
}

/** One counter sale line: customer id `cust`, `item`, qty 1 (on the first empty row). */
async function counterLine(app: App, cust: string, item: string): Promise<void> {
  const row = (await counterRows(app)).filter((r) => r.item).length;
  const box = `#txt-Customer-${row}`;
  if (!(await app.page.locator(`${box}:visible`).count())) await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="Customer"])[1]`, { note: `Customer cell of line ${row + 1}` });
  await app.press('Control+A', { target: box });
  for (const ch of cust) await app.press(ch, { target: box, note: `Customer ${cust}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${item}"]`, { insideModal: true });
  await app.press('Enter', { note: `Take ${item} (qty 1)` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) { await app.press('Enter', { note: 'Lot window: take the lot' }); await app.sleep(2); }
}

/** F10 Convert To Bill > Bill Conversion > customer id > Save. */
async function convert(app: App, cust: string): Promise<void> {
  await app.press('F10', { note: 'Convert To Bill' });
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', cust, { insideModal: true, note: `Customer Id ${cust}` });
  await app.click('#btn-Save', { insideModal: true, note: 'Save' });
  await app.sleep(4);
}

test("Counter Sale converts a customer id's entries into one Sale Bill",
  { tag: ['@TC_CSAL_113', '@p1', '@sales', '@counter-sale'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_113', createsData: true });
  const cust = String(1000 + (Math.floor(Date.now() / 1000) % 8999));
  let lines: { item: string; amount: number }[] = [];

  await test.step('Precondition: Counter Sale = Yes; two counter sale entries with one Customer id', async () => {
    await app.useCompany(COMPANY);
    await app.setSetting('Counter Sale = Yes');
    await openCounterSale(app);
    for (const it of ITEMS) await counterLine(app, cust, it);
    await app.press('Escape', { note: 'Leave the empty next line' });
    await app.clickText('No', { insideModal: true, optional: true, note: 'No: stay in Counter Sale (lines are stored)' });
    await app.sleep(1);
  });

  await test.step('1. Open Sale > Counter Sale and check the two lines of customer 1', async () => {
    const mine = (await counterRows(app)).filter((r) => r.cust === cust);
    await app.note(`Counter lines of customer ${cust}: ${JSON.stringify(mine)}`);
    expect(mine.map((r) => r.item), `two lines of customer ${cust}`).toEqual(ITEMS.map((i) => expect.stringContaining(i)));
    lines = mine.map((r) => ({ item: r.item, amount: r.amount }));
  });

  await test.step("2-3. Click 'Convert to Bill'; in the 'Bill Conversion' window type 1 in customer id and click Save (or F10)", async () => {
    await convert(app, cust);
  });

  await test.step('4. In the Sale Bill that opens press Enter in Party and select the Cash ledger', async () => {
    if (/Select Party/.test(await modalsText(app))) await os.pickParty(app, 'Cash Account');
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'party = Cash ledger' });
  });

  await test.step('5. Check the items and click Save', async () => {
    for (const [i, it] of ITEMS.entries()) {
      await app.assertVisible(`xpath=//div[@row-index="${i}"]//div[@col-id="itemLinkID"][contains(.,"${it}")]`, { note: `line ${i + 1} is ${it}` });
      await app.assertVisible(`xpath=//div[@row-index="${i}"]//div[@col-id="quantity"][starts-with(normalize-space(.),"1")]`, { note: `line ${i + 1} qty 1` });
    }
    const total = lines.reduce((s, l) => s + l.amount, 0);
    const shown = os.num((await app.page.locator('div.bill-value-text').first().innerText().catch(() => '')).replace(/^[^:]*:/, ''));
    expect(Math.abs(shown - total), `the bill amount = the two counter entries ${total.toFixed(2)} (shown ${shown})`).toBeLessThanOrEqual(0.01);
    await app.screenshot('TC_CSAL_113_bill');
    const toasts = os.watchToasts(app);
    for (let i = 0; i < 6 && !/Saved Successfully/.test(await toasts()); i++) {
      if (/Mode Of Payment/i.test(await modalsText(app))) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
      else await app.press('F10', { note: 'Save' });
      await app.sleep(2.5);
    }
    expect(await toasts(), 'the converted Sale Bill is saved').toMatch(/Sale Bill Saved Successfully/);
    await os.home(app);
  });

  await test.step('6. Re-open Sale > Counter Sale', async () => {
    await openCounterSale(app);
    const left = (await counterRows(app)).filter((r) => r.cust === cust);
    expect(left, `the customer-${cust} counter entries are converted and not shown again`).toEqual([]);
    // and they are not offered again for conversion
    await convert(app, cust);
    await app.waitText(`Customer Id ${cust} not found!`, { note: 'converted entries are not offered again' });
    await app.press('Escape', { note: 'Close Bill Conversion' });
    await app.sleep(1.5);
  });

  await test.step("7. Try 'Convert to Bill' with a customer id that has no entries (e.g. 99)", async () => {
    await convert(app, '99');
    await app.waitText('Customer Id 99 not found!');
    await app.screenshot('TC_CSAL_113');
    await app.assertNoText('Sale Bill 1', { note: 'nothing converted' });
    await app.press('Escape');
    await os.home(app);
  });
});
