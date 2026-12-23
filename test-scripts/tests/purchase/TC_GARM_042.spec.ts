// TC_GARM_042: Cancel / Esc on the purchase variant window adds no line   (P3)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA Garment ('Parameters wise Inventory' = Yes in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_042_<time>, in place of QA_Supplier_Reg) and Invoice No.
// QA-GARM-042-<time>. The item is QA_Shirt of group QA_Garment.
// Step 6 ('before the variant window') is done before step 5 opens it: the footer is read while the bill is empty.
// Selectors: the 'Selected Product' window was never recorded on the purchase side (Size / Color selects and Qty as
// lib/barcodeSteps.garmentPurchase; Cancel by caption). Footer 'Total : n Product' and the bill total: TODO live (read by
// caption: the text after 'Total :' and the box after 'Bill Amount' / 'Net Amount').
// Destructive: no (nothing is saved; checked in the Purchase Bill List).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as vs from '../../lib/variantSteps';

const SHIRT = 'QA_Shirt';
// live 21-Dec-2026 (run 2): the variant window is titled with the item name (a grid: Barcode, Design, Color, Size, Qty ...),
// not 'Selected Product' - lib/variantSteps (live-proven in TC_GARM_044/048) is used.
const WIN = vs.VWIN;
const R0 = `${WIN}//div[@row-index="0"]`;

/** Footer: 'Total : n Product' and the bill total (TODO live: captions). */
const footer = (app: App) => app.page.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, ' ');
  const products = (txt.match(/Total\s*:\s*(\d+)\s*Product/i) || [])[1] ?? null;
  // live 19-Dec-2026 (run 1): this build labels the footer total 'Bill Value \u20b9 0.00' - read that first
  const total = (txt.match(/(?:Bill Value|Bill Amount|Net Amount|Bill Total)\s*:?\s*\u20b9?\s*([\d,]+\.\d{2})/i) || [])[1] ?? null;
  return { products, total };
});

test('Cancel / Esc on the purchase variant window adds no line',
  { tag: ['@TC_GARM_042', '@p3', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_042', createsData: false });
  const supplier = os.freshName('QA_Supp_GARM_042');
  const inv = os.freshName('QA-GARM-042').replace('_', '-').slice(0, 16);
  let before = { products: null as string | null, total: null as string | null };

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

    await test.step("6. Before the variant window, note the footer ('Total : n Product' and bill total)", async () => {
      before = await footer(app);
      await app.note(`Footer before: ${JSON.stringify(before)}`);
      expect(before.products, "the footer shows 'Total : n Product'").not.toBeNull();
      expect(before.total, 'the footer shows the bill total').not.toBeNull();
    });

    await test.step("5. In the Product cell press Enter - 'Select Items' opens; pick QA_Shirt and press Enter - the 'Selected Product' variant window opens", async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await vs.waitVariantWindow(app, 'QA_Shirt');
      await app.sleep(1.5);
    });

    await test.step('7. In the variant window fill Size S, Color Black, Qty 2', async () => {
      await vs.variantRows(app, [{ size: 'S', color: 'Black', qty: 2 }]);
    });

    await test.step('8. Press Cancel (or Esc) on the variant window', async () => {
      // the window's cancel is the 'Esc Close' button
      await app.click(`xpath=(${WIN}//button[contains(normalize-space(),"Close") or contains(normalize-space(),"Cancel")])[last()]`, { insideModal: true, note: 'Close (Esc) - cancel the variant window' });
      await app.sleep(2);
      await app.assertNotVisible(`xpath=${WIN}`, { note: 'The variant window closes' });
    });

    await test.step('9. Look at the bill grid and footer', async () => {
      await app.screenshot('TC_GARM_042_after_cancel');
      expect(await app.page.locator('.ag-row .ag-cell[col-id="itemLinkID"]', { hasText: SHIRT }).count(), 'No QA_Shirt line is added to the bill grid').toBe(0);
      const after = await footer(app);
      await app.note(`Footer after: ${JSON.stringify(after)}`);
      expect(after, 'Footer product count and bill total are unchanged').toEqual(before);
    });

    await test.step('10. Close the bill with Esc without saving', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
