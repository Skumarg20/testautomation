// TC_GARM_043: Variant row with qty 0 in the purchase window   (P3)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA Garment ('Parameters wise Inventory' = Yes in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_043_<time>, in place of QA_Supplier_Reg) and Invoice No.
// QA-GARM-043-<time>. The item is QA_Shirt of group QA_Garment.
// Expected 2 asks only to record any message (refs: no rule; the sale side drops a qty-0 row silently): it is written to
// the report, not asserted. Expected 1 and 3 are asserted (no QA_Shirt line with qty 0; nothing saved).
// Selectors: the 'Selected Product' window was never recorded on the purchase side (rows / boxes as
// lib/barcodeSteps.garmentPurchase). TODO live.
// Destructive: no (the bill is closed without saving; checked in the Purchase Bill List).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SHIRT = 'QA_Shirt';
const WIN = '//ngb-modal-window[contains(.,"Selected Product")]';
const R0 = `${WIN}//div[@row-index="0"]`;

test('Variant row with qty 0 in the purchase window',
  { tag: ['@TC_GARM_043', '@p3', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_043', createsData: false });
  const supplier = os.freshName('QA_Supp_GARM_043');
  const inv = os.freshName('QA-GARM-043').replace('_', '-').slice(0, 16);

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany('QA Garment');
    });

    await test.step("2. Open Purchase > Bill and press Create (F2) - 'Purchase Bill' window opens", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. Party Name: press Enter, pick QA_Supplier_Reg in 'Select Party', Enter", async () => {
      await td.pickOrCreateSupplier(app, supplier);
    });

    await test.step("4. Type Invoice No. (e.g. QA-GARM-<case no>) and keep today's Invoice Date", async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. In the Product cell press Enter - 'Select Items' opens; pick QA_Shirt and press Enter - the 'Selected Product' variant window opens", async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Selected Product', { note: "'Selected Product' window" });
      await app.sleep(1.5);
    });

    await test.step('6. In the variant window fill Size S, Color Black, Qty 0, Purchase Rate 200, MRP 350', async () => {
      await app.select(`xpath=(${R0}//select)[1]`, 'S', { note: 'Size S' });
      await app.select(`xpath=(${R0}//select)[2]`, 'Black', { note: 'Color Black' });
      await app.fill(`xpath=${R0}//input[contains(@id,"qty") or contains(@id,"quantity")]`, 0, { insideModal: true, note: 'Qty 0' });
      await app.fill(`xpath=${R0}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, 200, { insideModal: true, note: 'Purchase Rate 200' });
      await app.fill(`xpath=${R0}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, 350, { insideModal: true, note: 'MRP 350' });
    });

    await test.step('7. Click OK and read any message', async () => {
      await app.click(`xpath=(${WIN}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]`, { insideModal: true, note: 'OK' });
      await app.sleep(2);
      await app.screenshot('TC_GARM_043_after_ok');
      const said = (await app.page.locator('.notifier__notification, ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      await app.note(`Message after OK (recorded, expected 2): ${JSON.stringify(said)}`);
      await app.click('xpath=//ngb-modal-window[not(contains(.,"Selected Product"))]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close a message (when shown)' });
      await app.press('Escape', { optional: true, ifText: 'Selected Product', note: 'Close the variant window (when still open)' });
      await app.sleep(1.5);
    });

    await test.step('8. Look at the bill grid', async () => {
      await app.screenshot('TC_GARM_043_grid');
      const lines = app.page.locator('.ag-row[row-index]', { has: app.page.locator('.ag-cell[col-id="itemLinkID"]', { hasText: SHIRT }) });
      const n = await lines.count();
      for (let i = 0; i < n; i++) {
        const qty = await lines.nth(i).locator('.ag-cell[col-id="quantity"]').innerText().catch(() => '');
        await app.note(`QA_Shirt line ${i + 1}: qty ${JSON.stringify(qty)}`);
        expect(os.num(qty), 'The 0-qty variant row is not accepted: no QA_Shirt line with qty 0').not.toBe(0);
      }
    });

    await test.step('9. Close the bill with Esc without saving', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'No zero-qty variant is stored (no bill saved)' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
