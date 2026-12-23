// TC_GARM_037: Purchase bill opens the 'Selected Product' variant window after item selection   (P1; careportal 307766#7)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it did not check the
// Style text box or the Sale Rate field of expected 2).
// Company: QA Garment ('Parameters wise Inventory' is on in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_037_<time>, created from 'Select Party') and a fresh
// Invoice No.; the item is the QA data item QA_Shirt (group QA_Garment: Size / Color predefine, Style manual;
// backend/config/qa_data.json 'QA Garment').
// Selectors: purchase bill header from lib/purchaseSteps; 'Select Item' (#searchItems) as purchase/TC_GARM_047. The
// 'Selected Product' window itself was never recorded (the purchase side): its controls are looked up by their captions.
// Destructive: no (the bill is closed without saving).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SHIRT = 'QA_Shirt';
const WIN = '//ngb-modal-window[contains(.,"Selected Product")]';
/** A caption inside the variant window (header cell, label or placeholder). */
const caption = (t: string) => `xpath=(${WIN}//*[normalize-space(text())="${t}" or normalize-space(@placeholder)="${t}"])[1]`;

test("Purchase bill opens the 'Selected Product' variant window after item selection",
  { tag: ['@TC_GARM_037', '@p1', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_037', createsData: false });
  const supplier = os.freshName('QA_Supp_GARM_037');
  const inv = os.freshName('G037').replace('_', '-');

  try {
    await app.useCompany('QA Garment');

    await test.step("1. Open Purchase > Bill and click '+'", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step('2. Party: QA_Supplier; enter Date and Invoice No', async () => {
      await td.pickOrCreateSupplier(app, supplier);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
      await pur.billHeader(app, inv);
    });

    await test.step("3. In Product press Enter; 'Select Items' opens", async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Product cell' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Enter in Product' });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list (when Enter did not)' });
      await app.waitText('Select Item');
    });

    await test.step('4. Select QA_Shirt and press Enter', async () => {
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`, { note: `${SHIRT} found` });
      await app.press('Enter', { target: 'input#searchItems' });
      await app.sleep(3);
    });

    await test.step("5. Read the 'Selected Product' window", async () => {
      await app.waitText('Selected Product', { note: "'Selected Product' window opens" });
      await app.sleep(1.5);
      await app.screenshot('TC_GARM_037_window');
      // a dropdown per Predefine parameter (Size, Color)
      for (const p of ['Size', 'Color']) await app.assertVisible(caption(p), { note: `${p} is in the window` });
      expect(await app.page.locator(`xpath=${WIN}//select`).count(), 'Size and Color are dropdowns (2 or more select boxes)').toBeGreaterThanOrEqual(2);
      // a text box per Manual parameter (Style)
      await app.assertVisible(caption('Style'), { note: 'Style (Manual parameter) is in the window' });
      await app.assertVisible(`xpath=(${WIN}//*[normalize-space(text())="Style"]/following::input[not(@type="checkbox")][1])[1]`, { note: 'Style is a text box' });
      // Qty, Free, MRP, Sale Rate fields
      for (const f of ['Qty', 'Free', 'MRP', 'Sale Rate']) await app.assertVisible(caption(f), { note: `${f} field` });
    });

    await test.step('6. Esc and close the bill without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
