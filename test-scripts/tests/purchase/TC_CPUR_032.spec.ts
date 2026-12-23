// TC_CPUR_032: Free deal is filled from the last purchase deal when 'Auto calculate Purchase Free Deal' = Yes   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. New spec (the case had no script).
// Selectors: purchase bill / item line cells (#txt-<col>-0, col-id free) from lib/purchaseSteps.ts (TC_CPUR_061, live
// 15-Dec-2026).
// Setting: 'Auto calculate Purchase Free Deal Quantity as per last deal' (CR 191, default Yes) is not a row the Control
// Room map knows (backend/config/control_room.json) nor in the bill's Settings window list (backend/knowledge/
// purchase.yaml), so it cannot be set by the script: the company's default (Yes) is relied on.
// QUESTION: expected 2 ('with the setting No the Free cell stays 0') is not run - no step of the sheet sets No and the
// setting has no known place to change it.
// Company: QA GST Billing General (os.COMPANY: the purchase company of the live specs; the sheet allows any QA trade).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_032_<time>, test GSTIN) and its earlier
// purchase of QA_Item_GST12 Qty 10, Free 1 (Invoice No. QA032_<time>) - the 'last deal'.
// Destructive: saves the earlier purchase (deleted at the end); the case's own bill is closed unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Free cell of line 1 as shown (its input's value when it is being edited, else the cell text). */
async function freeCell(app: App): Promise<string> {
  const input = app.page.locator('#txt-free-0');
  if (await input.isVisible().catch(() => false)) return (await input.inputValue().catch(() => '')).trim();
  return (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="free"])[1]').innerText().catch(() => '')).trim();
}

test("Free deal is filled from the last purchase deal when 'Auto calculate Purchase Free Deal' = Yes → earlier purchase of the supplier: QA_Item_GST12 Qty 10, Free 1 → new bill: Qty 20 + Enter → the Free cell fills by itself with 2 (the last deal's 1 per 10) → nothing saved",
  { tag: ['@TC_CPUR_032', '@p2', '@purchase', '@free-deal'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_032', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_032');
  const earlier = os.freshName('QA032');
  const inv = `${earlier}B`.slice(0, 16);
  let savedEarlier = false;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      // precondition: an earlier saved purchase of the item from the supplier with Qty 10, Free 1
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, supplier);
      await pur.billHeader(app, earlier);
      await pur.itemLine(app, 0, ITEM, 10, 1, 100);
      const t = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let i = 0; i < 20 && !/Purchase Bill saved successfully/i.test(await t()); i++) await app.sleep(0.5);
      savedEarlier = /Purchase Bill saved successfully/i.test(await t());
      expect(savedEarlier, `the earlier purchase ${earlier} (Qty 10, Free 1) is saved`).toBe(true);
      await pur.leaveBill(app);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
    });

    await test.step('4. Invoice No.: type QA-CPUR-032 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('5. Line 1: Product QA_Item_GST12, type Qty 20 and press Enter', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 20);
    });

    await test.step('6. Read the Free cell without typing in it', async () => {
      const free = await freeCell(app);
      await app.note(`Free cell after Qty 20: '${free}'`);
      await app.screenshot('TC_CPUR_032_free');
      // the last deal is 1 free per 10 -> 2 free for 20
      expect(os.num(free), 'the Free cell is filled automatically in the last deal\'s ratio: 2 free for 20').toBe(2);
    });
  } finally {
    await test.step('7. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        await pur.leaveBill(app);
      });
      if (!app.failed) {
        // expected 3: nothing is saved - the case's own bill is not in the list
        await pur.purchaseBillList(app);
        await app.fill('#SearchBox >> visible=true', inv, { optional: true, note: `Search ${inv}` });
        await app.sleep(2.5);
        expect(await app.page.locator(pur.billRow(inv)).count(), 'nothing is saved').toBe(0);
      }
      await app.cleanup(async () => {
        if (savedEarlier) {
          const r = await omore.deletePurchaseBill(app, earlier);
          expect(r.stillListed, `clean-up: the earlier purchase ${earlier} deleted`).toBe(false);
        }
        await os.home(app);
      });
    });
  }
});
