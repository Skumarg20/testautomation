// TC_CSAL_118: Default of Ask Party/Cash on Bill Conversion from Counter Sale is Cash for Billing and Chemist   (P3)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Counter Sale screens as in TC_CSAL_114 (passed 18-Nov-2026,
// QA Grocery): Alt+A 'Counter Sale [Multi Customers]', F10 Convert To Bill, 'Bill Conversion' #fromCustId + #btn-Save.
// Test data the script makes itself: one counter sale line (QA_Item_GST12 qty 1) in QA Grocery and one in QA Chemist,
// each under a customer id no other run uses (4 digits from the clock).
// Data notes: 'Fresh' companies are not made by the script: the QA companies' current value is read, which is the
// default unless a run changed it (settings are put back by every test). Control Room 'Counter Sale' = Yes for the test
// in each company (put back by the fixture).
// QUESTION: in the Control Room crawl this setting's row is labelled '308' (select#ddl3439, options Ask Party / Cash);
// the sheet's label 'Ask Party/Cash on Bill Conversion from Counter Sale' is used.
// Destructive: creates two counter sale lines (left unconverted); nothing is saved in the bills.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SETTING = 'Ask Party/Cash on Bill Conversion from Counter Sale';
const ITEM = 'QA_Item_GST12';
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');

async function openCounterSale(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+A', { note: 'Sale > Counter Sale (Alt+A)' });
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
}

/** One counter sale line (customer `cust`, ITEM qty 1) on the first empty row, then stay in Counter Sale. */
async function counterLine(app: App, cust: string): Promise<void> {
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
  await app.press('Escape', { note: 'Leave the empty next line' });
  await app.clickText('No', { insideModal: true, optional: true, note: 'No: stay in Counter Sale (lines are stored)' });
  await app.sleep(1);
}

/** Counter Sale line + Convert to Bill with its id; returns the open windows' text right after the conversion. */
async function convertLine(app: App, cust: string): Promise<string> {
  await app.setSetting('Counter Sale = Yes');
  await openCounterSale(app);
  await counterLine(app, cust);
  await app.press('F10', { note: 'Convert To Bill' });
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', cust, { insideModal: true, note: `Customer Id ${cust}` });
  await app.click('#btn-Save', { insideModal: true, note: 'Save' });
  await app.sleep(5);
  return modalsText(app);
}

test('Default of Ask Party/Cash on Bill Conversion from Counter Sale is Cash for Billing and Chemist',
  { tag: ['@TC_CSAL_118', '@p3', '@sales', '@counter-sale'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_118', createsData: true });
  const base = 1000 + (Math.floor(Date.now() / 1000) % 8000);

  await test.step("1. In each company open Settings (gear icon) > Control Room > Configure, search the setting by name 'Ask Party/Cash on Bill Conversion from Counter Sale' and read the value", async () => {
    await app.useCompany('QA Billing General');
    await app.assertSetting(`${SETTING} = Cash`, { note: 'QA Billing General: default Cash' });
    await app.useCompany('QA Chemist');
    await app.assertSetting(`${SETTING} = Cash`, { note: 'QA Chemist: default Cash' });
    await app.useCompany('QA Grocery');
    await app.assertSetting(`${SETTING} = Ask Party`, { note: 'QA Grocery: default Ask party' });
  });

  let grocery = '';
  await test.step("2. In QA Grocery open Sale > Counter Sale, Convert to Bill with the line's customer id", async () => {
    grocery = await convertLine(app, String(base));
  });

  await test.step('3. See whether a party is asked; Esc out', async () => {
    await app.screenshot('TC_CSAL_118_grocery');
    expect(grocery, 'Ask party: the conversion asks to select a party').toMatch(/Select Party/);
    await app.press('Escape', { note: 'Esc out of Select Party' });
    await app.sleep(1.5);
    await os.home(app);
  });

  await test.step('4. In QA Chemist repeat step 2', async () => {
    await app.useCompany('QA Chemist');
    const t = await convertLine(app, String(base + 1));
    await app.screenshot('TC_CSAL_118_chemist');
    expect(t, 'Cash: no party is asked').not.toMatch(/Select Party/);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Cash: the Cash ledger is used directly' });
    await os.home(app);                          // the bill is left without saving
  });
});
