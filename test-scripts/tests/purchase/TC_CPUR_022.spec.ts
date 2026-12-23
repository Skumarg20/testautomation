// TC_CPUR_022: Modify an unpaid purchase bill - MOP window shows no payment adjusted   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill, list find / open (pur.findBill / pur.openBill) from lib/purchaseSteps.ts (TC_CPUR_061, live
// 15-Dec-2026); F10 to the 'Mode of Payment' window and its amount cells (col-id amount) as purchase/TC_CPUR_019 (reruns
// 15-Dec-2026); payable outstanding of the bill (omore.outstandingPayable, FE_OS_041 live 14-Dec-2026).
// Data note: live 15-Dec-2026 (TC_CPUR_019) the Mode of Payment window of a NEW bill fills the Cash row with the bill
// amount by itself, so the unpaid precondition bill is saved with the Cash row set to 0.
// Setting: Control Room 'Mode of Payment required in Purchase' (CR 4321) = Yes (put back by the fixture).
// Company: QA GST Billing General (os.COMPANY) - 1,120.00 needs GST; the sheet's QA Billing General has none.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_022_<time>, test GSTIN) and its unpaid
// purchase bill QA022_<time> of 1,120.00 (no payment voucher) - the sheet's QA-CPUR-022.
// Destructive: saves a purchase bill (deleted at the end); the modify is closed without saving.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const MOP = 'xpath=//ngb-modal-window[contains(.,"Mode Of Payment") or contains(.,"Mode of Payment")]';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** F10 / End until the Mode of Payment window is open (GST Summary Save / Enter on Bill Value on the way). */
async function reachMop(app: App): Promise<void> {
  for (let i = 0; i < 4 && !(await app.page.locator(MOP).count()); i++) {
    await app.click('button[id^="btnSave"] >> visible=true', { optional: true, note: 'F10 / End Save' });
    await app.sleep(2.5);
    await pur.gstSummarySave(app);
    await pur.enterOnBillValue(app);
    await app.sleep(1.5);
  }
  await app.assertVisible(MOP, { note: "The 'Mode of Payment' window opens" });
}

/** Every amount cell of the Mode of Payment window (cell text, or its input's value). */
async function mopAmounts(app: App): Promise<string[]> {
  return app.page.locator(`${MOP}//div[@col-id="amount" or @col-id="Amount"][ancestor::div[@role="row"]]`).evaluateAll((cells) => cells.map((c) => {
    const i = c.querySelector('input') as HTMLInputElement | null;
    return (i ? i.value : (c as HTMLElement).innerText || '').trim();
  })).catch(() => [] as string[]);
}

/** Outstanding of the bill `inv` in the supplier's payable outstanding. */
async function billOutstanding(app: App, supplier: string, inv: string, shot: string): Promise<number | null> {
  const r = await omore.outstandingPayable(app, supplier, shot);
  const row = r.rows.find((x) => x.text.includes(inv.slice(0, 16)));
  return row ? row.Outstanding : null;
}

test('Modify an unpaid purchase bill - MOP window shows no payment adjusted → Mode of Payment = Yes → unpaid bill 1,120.00 → Edit → F10 → every amount in the Mode of Payment window is 0 / blank, no partial payment by itself → Esc, Esc + Yes → outstanding stays 1,120.00',
  { tag: ['@TC_CPUR_022', '@p2', '@purchase', '@mode-of-payment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_022', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_022');
  const inv = os.freshName('QA022');
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await app.ensureSetting('Mode of Payment required in Purchase = Yes');
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      // precondition: the unpaid bill of 1,120.00 (Cash row 0 in Mode of Payment, see the data note)
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, supplier);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
      await reachMop(app);
      await app.click(`${MOP}//div[@role="row"][.//*[contains(normalize-space(.),"Cash")]]//div[@col-id="amount" or @col-id="Amount"]`, { note: 'Cash row: amount cell' });
      await app.sleep(1);
      const id = await app.page.evaluate(() => { const e = document.activeElement as HTMLInputElement | null; return e && e.tagName === 'INPUT' ? e.id : ''; });
      if (id) await app.fill(`#${id}`, '0', { note: 'Cash 0 (nothing paid)' });
      await app.press('Enter');
      await app.sleep(1.5);
      const toasts = os.watchToasts(app);
      await app.click(`${MOP}//button[contains(translate(normalize-space(),"save","SAVE"),"SAVE")]`, { insideModal: true, note: 'Mode of Payment: Save' });
      await app.sleep(2.5);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, unlessText: 'Select Party' });
      await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, unlessText: 'Select Party' });
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      saved = /Purchase Bill saved successfully/i.test(await toasts());
      expect(saved, `precondition bill ${inv} is saved`).toBe(true);
      await pur.leaveBill(app);
      expect(await billOutstanding(app, supplier, inv, 'TC_CPUR_022_before'), 'precondition: nothing paid, outstanding 1,120.00').toBe(1120);
    });

    await test.step('2. Open Purchase > Bill and search QA-CPUR-022', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('3. Select the row and click the Edit icon', async () => {
      await pur.openBill(app, inv);
    });

    await test.step('4. Press F10 / End to reach the Mode of Payment window', async () => {
      await reachMop(app);
    });

    await test.step('5. Read every amount cell in the window', async () => {
      await app.screenshot('TC_CPUR_022_mop');
      const cells = await mopAmounts(app);
      await app.note(`Mode of Payment amounts: ${JSON.stringify(cells)}`);
      expect(cells.length, 'the window has payment amount cells').toBeGreaterThan(0);
      expect(cells.filter((c) => os.num(c) !== 0), 'all payment amounts are 0 / blank: nothing adjusted, no half / partial payment by itself').toEqual([]);
    });

    await test.step('6. Press Esc to leave the window, then Esc and Yes to close the bill without saving', async () => {
      await app.press('Escape', { note: 'Leave the Mode of Payment window' });
      await app.sleep(1.5);
      await pur.leaveBill(app);
      expect(await billOutstanding(app, supplier, inv, 'TC_CPUR_022_after'), 'Bill outstanding stays 1,120.00').toBe(1120);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) {
        const r = await omore.deletePurchaseBill(app, inv);
        expect(r.stillListed, `clean-up: ${inv} deleted`).toBe(false);
      }
      await os.home(app);
    });
  }
});
