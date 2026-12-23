// TC_CSAL_100: Convert a Sale Quotation into a Sale Order via the Pending Quotation window   (P1)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Windows as seen live: 'Pending Quotation' with the
// quotation no. in a grid cell (TC_CSAL_101, 18-Nov-2026); pending-document pattern of TC_CSAL_093 (tick the row in
// col 0, F10 Save, then the '... Item' window, F10 Save). Bill / party / item steps: lib/outstandingSteps.
// Test data the script makes itself: a NEW party per run (QA_Party_100_<time>) and ONE Sale Quotation for it
// (QA_Item_Exempt qty 2 x 50 = 100.00).
// Data notes: company QA GST Billing General; Control Room 'Sale Quotation' and 'Sale Order' = Yes for the test (put
// back by the fixture).
// Destructive: creates a party, a quotation and the sale order made from it (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const AMOUNT = 100;            // QA_Item_Exempt 2 x 50
const QTY = AMOUNT / os.RATE;
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');
const SAVE_IN_WINDOW = 'xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Save")]';

/** F10 on the open document until a 'Successfully' toast; returns the toasts. */
async function saveDoc(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 3 && !/Successfully/.test(await toasts()); i++) {
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(3);
    if (/Mode Of Payment/i.test(await modalsText(app))) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, optional: true });
  }
  return toasts();
}

/** Sale > Order list (side menu Sale > Order). */
async function saleOrderList(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]', { note: 'Side menu: fold (Purchase)' });
  await app.sleep(1);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]', { note: 'Side menu: Sale' });
  await app.sleep(1);
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-") and not(contains(@class,"addLInks"))]', { note: 'Sale > Order' });
  await app.sleep(4);
}

test('Convert a Sale Quotation into a Sale Order via the Pending Quotation window',
  { tag: ['@TC_CSAL_100', '@p1', '@sales', '@quotation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_100', createsData: true });
  const party = os.freshName('QA_Party_100');
  let quotation = '';

  await test.step('Precondition: a saved Sale Quotation (SQ...) for QA_Party1', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Sale Quotation = Yes');
    await app.setSetting('Sale Order = Yes');
    await os.home(app);
    await app.openScreen('sale_quotation', { note: 'Sale > Quotation > +' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.createParty(app, party);
    await os.itemLine(app, AMOUNT);
    quotation = await app.readValue('[formcontrolname="entryNo"]', 'quotationNo', { note: 'Quotation No.' });
    expect(await saveDoc(app), 'the quotation is saved').toMatch(/Quotation Saved Successfully|Saved Successfully/i);
    await os.home(app);
  });

  await test.step('1. Open Sale > Order > + (Create)', async () => {
    await app.openScreen('sale_order', { note: 'Sale > Order > +' });
    await app.waitText('Select Party');
    await app.sleep(2);
  });

  await test.step("2. Press Enter in the Party field; in 'Select Party' pick QA_Party1", async () => {
    await os.pickParty(app, party);
  });

  await test.step("3. In the 'Pending Quotation of QA_Party1' window select the quotation no. and click Save", async () => {
    await app.waitText('Pending Quotation');
    expect(await modalsText(app), `the window lists ${quotation}`).toContain(quotation);
    await app.click(`xpath=(//ngb-modal-window//div[@role="row"][contains(.,"${quotation}")]//div[@col-id="0"])[1]`, { insideModal: true, note: `Select ${quotation}` });
    await app.click(SAVE_IN_WINDOW, { insideModal: true, note: 'Save' });
  });

  await test.step("4. In the 'Pending Quotation Item' window click Save", async () => {
    await app.waitText('Pending Quotation Item');
    await app.click(SAVE_IN_WINDOW, { insideModal: true, note: 'Save' });
    await app.sleep(2);
  });

  await test.step('5. Check the items in the order grid and click Save (F10)', async () => {
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: 'Quotation item loaded into the Sale Order' });
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(.,"${QTY}")]`, { note: `with the quotation quantity ${QTY}` });
    expect(await saveDoc(app), 'the order saves').toMatch(/Order Saved Successfully|Saved Successfully/i);
    await saleOrderList(app);
    await app.assertVisible(`xpath=//div[@role="row"][contains(.,"${party}")]`, { note: 'the order is listed in Sale > Order' });
  });

  await test.step('6. Start another Sale > Order for QA_Party1 and see if the quotation is still offered', async () => {
    await os.home(app);
    await app.openScreen('sale_order', { note: 'Sale > Order > +' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, party);
    await app.sleep(3);
    expect(await modalsText(app), 'the converted quotation is not offered again as pending').not.toContain(quotation);
    await app.screenshot('TC_CSAL_100');
    await os.home(app);
  });
});
