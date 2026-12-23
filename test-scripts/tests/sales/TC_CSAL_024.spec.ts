// TC_CSAL_024: Chemist company does not offer free quantity in the sale bill   (P3)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Bill steps as the live specs do them: Alt+N, the party
// window / Cash Account, Select Item (input#searchItems), the batch / lot window 'Closing Qty.' (Enter takes it); the
// chemist quantity box is #txt-unitToEnteredValue-<row> (lib/invoiceTemplateSteps.chemistDoc), other trades #txt-quantity-<row>.
// Setting: Control Room 'Free Quantity Required in Sale' (the crawl shows 3 rows with that label: ddl3019, ddl3050,
// ddl3071; '#1' is taken as the Sale Bill one). Changed settings are put back by the fixture.
// QUESTION: which of the three 'Free Quantity Required in Sale' rows is the Sale Bill one (#1 assumed).
// Test data: none made; nothing is saved (both bills are closed with Esc > Yes). Item QA_Item_GST12 (sheet's item).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ITEM = 'QA_Item_GST12';
const SETTING = 'Free Quantity Required in Sale #1';

/** Alt+N; Cash Account (first row of Select Party, or the date + Enter when no party window opens). */
async function newCashBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > + (Alt+N)' });
  await app.waitText('Bill No.');
  await app.sleep(3);
  if (await os.seen(app, 'Select Party')) {
    await app.press('Enter', { note: 'Select Party: first row (Cash Account)' });
  } else {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill Date' });
    await app.press('Enter', { note: 'Accept the date: Cash Account fills in' });
  }
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close an item list that opened by itself' });
  await app.assertVisible('[formcontrolname="ledgerName"]', { note: 'the bill has a party' });
}

/** Line 1 = ITEM (batch / lot window taken with Enter), qty 1. Returns the id of the qty box used. */
async function addItemQty1(app: App): Promise<string> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(2.5);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Batch / lot window: take the first' });
    await app.sleep(2);
  }
  const qty = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
  await app.press('Control+a', { target: qty });
  await app.fill(qty, '1', { note: 'Qty 1' });
  return qty;
}

/** Is a Free column / Free qty box shown in the sale grid? (header col-id or header text 'Free', or a free editor) */
async function freeColumnShown(app: App): Promise<boolean> {
  return app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const heads = [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window') && vis(h));
    if (heads.some((h) => /free/i.test(h.getAttribute('col-id') || '') || /^\s*free/i.test((h as HTMLElement).innerText || ''))) return true;
    return [...document.querySelectorAll('input[id^="txt-free"]')].some(vis);
  });
}

/** Tab from Qty through the row: the ids of the boxes the cursor visits (at most 4 Tabs). */
async function tabThroughRow(app: App, qtyBox: string): Promise<string[]> {
  const ids: string[] = [];
  await app.click(qtyBox, { note: 'Cursor in Qty' });
  for (let i = 0; i < 4; i++) {
    await app.press('Tab', { note: 'Tab' });
    await app.sleep(0.8);
    ids.push(await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || ''));
  }
  await app.note(`Tab from Qty visits: ${ids.join(' > ')}`);
  return ids;
}

async function closeUnsaved(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true, note: 'Esc Close the bill' });
  await app.sleep(1.5);
  await app.click('#btnYes', { insideModal: true, optional: true, note: 'Close without saving: Yes' });
  await app.sleep(2);
  await os.home(app);
}

test('Chemist company does not offer free quantity in the sale bill',
  { tag: ['@TC_CSAL_024', '@p3', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_024', createsData: false });

  await test.step("1. In QA Chemist open Settings (gear icon) > Control Room > Configure, search the setting by name 'Free Quantity Required in Sale', set Yes and save (F10)", async () => {
    await app.useCompany('QA Chemist');
    await app.setSetting(`${SETTING} = Yes`);
    await app.assertSetting(`${SETTING} = Yes`);
  });

  let qty = '';
  await test.step('2-3. Open Sale > Bill > + (Create); select Cash or a QA party, add QA_Item_GST12 Qty 1', async () => {
    await newCashBill(app);
    qty = await addItemQty1(app);
  });

  await test.step('4. Look at the item grid column headers and press Tab from Qty through the row', async () => {
    expect(await freeColumnShown(app), "QA Chemist: no 'Free' column / Free qty box in the sale bill grid").toBe(false);
    const ids = await tabThroughRow(app, qty);
    expect(ids[0] || '', 'QA Chemist: the cursor goes from Qty to the next field, not to a Free box').not.toMatch(/free/i);
    await app.screenshot('TC_CSAL_024_chemist');
  });

  await test.step('5. Press Esc and answer Yes to close without saving', async () => {
    await closeUnsaved(app);
  });

  await test.step('6. Switch to QA Billing General (same setting = Yes) and repeat steps 2-4', async () => {
    await app.useCompany('QA Billing General');
    await app.setSetting(`${SETTING} = Yes`);
    await newCashBill(app);
    qty = await addItemQty1(app);
    expect(await freeColumnShown(app), 'QA Billing General: the Free column is shown').toBe(true);
    await app.screenshot('TC_CSAL_024_billing');
    await closeUnsaved(app);
  });

  await test.step('Nothing is saved', async () => {
    await app.assertNoText('Sale Bill Saved Successfully');
  });
});
