// TC_GARM_041: Manual parameter values must be unique - same Design typed twice in one purchase   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script before).
// Company: QA Garment ('Parameters wise Inventory' = Yes in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_041_<time>, in place of QA_Supplier_Reg), Invoice No.
// QA-GARM-041-<time>, and a NEW design D101<time> in place of D101 (so the Stock Summary rows of older runs are not
// counted). The item is QA_Shirt of group QA_Garment.
// The sheet allows two outcomes (expected 1): the window refuses the second identical row with a message (the text is
// recorded; refs: message text unknown), or the two rows become ONE variant S/Black/<design> with qty 2. The test asserts
// one of them, and in both cases expected 2 in Stock Summary Parameter wise.
// Selectors: the 'Selected Product' window was never recorded on the purchase side (rows / boxes as
// lib/barcodeSteps.garmentPurchase; the Design / Style box by its id). Stock Summary Parameter wise = /report/stock-parameter
// (reports/TC_GARM_114, whose filter window was never recorded). TODO live.
// Destructive: saves a purchase bill in QA Garment (only if the window accepts the rows); it is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SHIRT = 'QA_Shirt';
const WIN = '//ngb-modal-window[contains(.,"Selected Product")]';

/** Variant row `i`: Size, Color, Design, Qty, Purchase Rate, MRP (boxes as lib/barcodeSteps.garmentPurchase). */
async function variantRow(app: App, i: number, design: string): Promise<void> {
  const r = `${WIN}//div[@row-index="${i}"]`;
  await app.select(`xpath=(${r}//select)[1]`, 'S', { note: `Row ${i + 1}: Size S` });
  await app.select(`xpath=(${r}//select)[2]`, 'Black', { note: `Row ${i + 1}: Color Black` });
  // TODO live: the Design / Style text box of the row
  await app.fill(`xpath=(${r}//input[contains(translate(@id,"STYLE","style"),"style") or contains(translate(@id,"DESIGN","design"),"design")])[1]`, design, { insideModal: true, note: `Design ${design}` });
  await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, 1, { insideModal: true, note: 'Qty 1' });
  await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, 200, { insideModal: true, note: 'Purchase Rate 200' });
  await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, 350, { insideModal: true, note: 'MRP 350' });
  // TODO live: a new variant row - Enter on the last box of the row is assumed to add it
  await app.press('Enter', { note: 'Next variant row' });
  await app.sleep(1);
}

test('Manual parameter values must be unique - same Design typed twice in one purchase',
  { tag: ['@TC_GARM_041', '@p2', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_041', createsData: true });
  const supplier = os.freshName('QA_Supp_GARM_041');
  const inv = os.freshName('QA-GARM-041').replace('_', '-').slice(0, 16);
  const design = os.freshName('D101').replace('_', '');
  let saved = false;
  let refused = false;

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

    await test.step('6-7. Row 1: Size S, Color Black, Design D101, Qty 1, Purchase Rate 200, MRP 350; Row 2: the same values again', async () => {
      await variantRow(app, 0, design);
      await variantRow(app, 1, design);
    });

    await test.step('8. Click OK / Save on the variant window and read any message', async () => {
      await app.click(`xpath=(${WIN}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]`, { insideModal: true, note: 'OK / Save' });
      await app.sleep(2);
      await app.screenshot('TC_GARM_041_after_ok');
      const toasts = (await app.page.locator('.notifier__notification, ngb-modal-window:not(:has-text("Selected Product"))').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      refused = (await app.page.locator(`xpath=${WIN}`).count()) > 0;
      await app.note(`Variant window ${refused ? 'still open' : 'closed'}; message: ${JSON.stringify(toasts)}`);
      if (refused) {
        // outcome 1: the second identical row is refused with a message
        expect(toasts.trim(), 'the window refuses the second identical row WITH a message').not.toBe('');
      } else {
        // outcome 2: the two rows are one variant S/Black/<design> with qty 2
        const qty = await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="quantity"]').first().innerText().catch(() => '');
        expect(os.num(qty), 'the two identical rows become ONE variant with qty 2').toBe(2);
        expect(await app.page.locator('.ag-row[row-index="1"] .ag-cell[col-id="itemLinkID"]', { hasText: SHIRT }).count(), 'no second QA_Shirt line').toBe(0);
      }
    });

    await test.step('9. Press F10 (or End) to save the bill; note the bill no. from the save message (only if the window accepted the rows)', async () => {
      if (refused) {
        await app.note('The window refused the rows: the bill is not saved');
        await pur.leaveBill(app);
        return;
      }
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('10. Open Report > Stock Summary Parameter wise and look at QA_Shirt S/Black/D101', async () => {
      await os.home(app);
      await app.goto('/report/stock-parameter');
      await app.waitText('Parameter');
      await app.sleep(2);
      // TODO live: the filter window (item / group / store / dates) - kept as offered, OK
      await app.click('xpath=//ngb-modal-window//button[@id="btn-Ok" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Filter window: OK (when shown)' });
      await app.sleep(3);
      await app.fill('input[placeholder="Search here.."] >> visible=true', design, { optional: true, note: `Search ${design}` });
      await app.sleep(2.5);
      await app.screenshot('TC_GARM_041_stock');
      const rows = app.page.locator(`xpath=//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${design}"]]`);
      const n = await rows.count();
      await app.note(`Stock Summary rows for S/Black/${design}: ${n}`);
      expect(n, `Never two separate stock rows for S/Black/${design}`).toBeLessThanOrEqual(1);
      if (saved) {
        expect(n, `the saved variant S/Black/${design} has one stock row`).toBe(1);
        const text = (await rows.first().innerText()).replace(/\s+/g, ' ');
        expect(text, 'the row is S / Black').toMatch(/(^|\s)S(\s|$)/);
        expect(text, 'the row is S / Black').toContain('Black');
        expect(text, 'its qty is 2').toMatch(/(^|\s)2(\.00)?(\s|$)/);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
