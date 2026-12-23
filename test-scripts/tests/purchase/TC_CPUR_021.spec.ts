// TC_CPUR_021: Modify a purchase bill with Mode of Payment shows the MOP window again (no Bad Request)   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill, list find / open (pur.findBill / pur.openBill) from lib/purchaseSteps.ts (TC_CPUR_061, live
// 15-Dec-2026); F10 to the 'Mode of Payment' window and its Cash amount cell as purchase/TC_CPUR_019 (reruns 15-Dec-2026);
// payable outstanding of the bill (omore.outstandingPayable, FE_OS_041 live 14-Dec-2026).
// QUESTION: the sheet expects 'Purchase Bill saved successfully!' on the MODIFY save (lib/outstandingMoreSteps expects
// 'Purchase Bill Updated Successfully' for a modify); the sheet's text is asserted.
// Setting: Control Room 'Mode of Payment required in Purchase' (CR 4321) = Yes (put back by the fixture).
// Company: QA GST Billing General (os.COMPANY) - 1,120.00 needs GST; the sheet's QA Billing General has none.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_021_<time>, test GSTIN) and its purchase
// bill QA021_<time> of 1,120.00 paid Cash 500 in Mode of Payment (outstanding 620.00) - the sheet's QA-CPUR-021.
// Destructive: saves and re-saves a purchase bill, deleted at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const MOP = 'xpath=//ngb-modal-window[contains(.,"Mode Of Payment") or contains(.,"Mode of Payment")]';
const CASH_ROW = `${MOP}//div[@role="row"][.//*[contains(normalize-space(.),"Cash")]]`;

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

/** Mode of Payment: Save, then Proceed / Bill Adjustment Save when asked; returns the toasts and windows seen. */
async function mopSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(`${MOP}//button[contains(translate(normalize-space(),"save","SAVE"),"SAVE")]`, { insideModal: true, note: 'Mode of Payment: Save' });
  await app.sleep(2.5);
  const win = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, unlessText: 'Select Party' });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, unlessText: 'Select Party' });
  for (let t = 0; t < 20 && !/successfully|Bad Request/i.test(await toasts()); t++) await app.sleep(0.5);
  return `${await toasts()} ${win}`.replace(/\s+/g, ' ').trim();
}

/** Outstanding of the bill `inv` in the supplier's payable outstanding. */
async function billOutstanding(app: App, supplier: string, inv: string, shot: string): Promise<number | null> {
  const r = await omore.outstandingPayable(app, supplier, shot);
  const row = r.rows.find((x) => x.text.includes(inv.slice(0, 16)));
  return row ? row.Outstanding : null;
}

test('Modify a purchase bill with Mode of Payment shows the MOP window again (no Bad Request) → Mode of Payment = Yes → bill 1,120.00 paid Cash 500 → Edit → F10 without changes → the Mode of Payment window shows Cash 500.00 → Save: saved, no "Bad Request" → outstanding stays 620.00',
  { tag: ['@TC_CPUR_021', '@p2', '@purchase', '@mode-of-payment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_021', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_021');
  const inv = os.freshName('QA021');
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await app.ensureSetting('Mode of Payment required in Purchase = Yes');
      await td.ensureItem(app, ITEM);
      // live 21-Dec-2026 run 1: the bill charged CGST 25 + SGST 25 on 1,000 (5%), not 12%: the item's Tax Category is
      // checked (and set to 12% when it is another one) before the bill is made
      await td.ensureItemTax(app, ITEM, 'GST Sale - 12%');
      await app.useCompany(os.COMPANY);
      await newRegisteredSupplier(app, supplier);
      // precondition: the bill of 1,120.00 paid partly - Cash 500 in Mode of Payment
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, supplier);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
      await reachMop(app);
      await app.click(`${CASH_ROW}//div[@col-id="amount" or @col-id="Amount"]`, { note: 'Cash row: amount cell' });
      await app.sleep(1);
      const id = await app.page.evaluate(() => { const e = document.activeElement as HTMLInputElement | null; return e && e.tagName === 'INPUT' ? e.id : ''; });
      if (id) await app.fill(`#${id}`, '500', { note: 'Cash 500' });
      else { await app.press('Control+a'); for (const k of '500') await app.press(k, { note: 'Cash 500' }); }
      await app.press('Enter');
      await app.sleep(1.5);
      const said = await mopSave(app);
      saved = /Purchase Bill saved successfully/i.test(said);
      expect(said, `precondition bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
      await pur.leaveBill(app);
      expect(await billOutstanding(app, supplier, inv, 'TC_CPUR_021_before'), 'precondition: outstanding of the bill 620.00').toBe(620);
    });

    await test.step('2. Open Purchase > Bill and search QA-CPUR-021', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('3. Select the row and click the Edit icon', async () => {
      await pur.openBill(app, inv);
    });

    await test.step('4. Without changing anything press F10 / End', async () => {
      await reachMop(app);
    });

    await test.step('5. Look at the Mode of Payment window and read the Cash amount', async () => {
      await app.screenshot('TC_CPUR_021_mop');
      // live 21-Dec-2026: the 500.00 sits in the row's edit box (its value, not an attribute or text) - read text + box values
      const cash = await app.page.locator(`xpath=${CASH_ROW.replace(/^xpath=/, '')}`).first().evaluate((row) =>
        [(row as HTMLElement).innerText, ...[...row.querySelectorAll('input')].map((i) => (i as HTMLInputElement).value)].join(' ')).catch(() => '');
      await app.note(`Cash row of Mode of Payment: ${cash.replace(/\s+/g, ' ').trim()}`);
      expect(cash, 'The Mode of Payment window shows the earlier Cash 500.00').toMatch(/(^|\D)500(\.00)?(\D|$)/);
    });

    await test.step('6. Click Save in it', async () => {
      const said = await mopSave(app);
      await app.note(`Re-save: ${said || '(no message)'}`);
      expect(said, "no 'Bad Request' error").not.toMatch(/Bad Request/i);
      // a modified bill answers 'Purchase Bill Updated Successfully!' (live 22-Dec-2026; same as TC_CPUR_017)
      expect(said, "the save succeeds ('Purchase Bill saved / Updated successfully!')").toMatch(/Purchase Bill (saved|Updated) successfully!/i);
      await pur.leaveBill(app);
      expect(await billOutstanding(app, supplier, inv, 'TC_CPUR_021_after'), 'Outstanding of the bill stays 620.00').toBe(620);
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
