// TC_CPUR_020: Purchase bill paid fully in cash through Mode of Payment leaves no supplier outstanding   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); F10 through 'GST Summary' / Bill
// Value to the 'Mode of Payment' window and its Cash amount cell (purchase/TC_CPUR_019 reruns of 15-Dec-2026: the cell
// is opened by a click and the focused input is filled); payable outstanding (omore.outstandingPayable, FE_OS_041);
// ledger balances from the Ledger list (omore.ledgerBalance); Cash Book = /partymaster/cashbankbook-report, Cash Account
// row + Enter (purchase/TC_CPUR_024, rerun 15-Dec-2026).
// QUESTION: the supplier's ledger REPORT (credit and debit rows) was never recorded; expected 4 is checked as the
// supplier's closing balance moving by 0 (credit 1,120.00 and debit 1,120.00), read from the Ledger list.
// Setting: Control Room 'Mode of Payment required in Purchase' (CR 4321) = Yes (put back by the fixture).
// Company: QA GST Billing General (os.COMPANY) - 1,120.00 needs GST; the sheet's QA Billing General has none.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_020_<time>, test GSTIN), balance 0.
// Destructive: saves a purchase bill (with its cash payment) and deletes it at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const MOP = 'xpath=//ngb-modal-window[contains(.,"Mode Of Payment") or contains(.,"Mode of Payment")]';
/** signed balance: Dr positive, Cr negative ('1,120.00 Cr' -> -1120) */
const dr = (s: string) => (/Cr/i.test(s) ? -os.num(s) : os.num(s));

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

/** Mode of Payment: the Cash row's amount = `amount` (the cell is opened, then its input filled). */
async function mopCash(app: App, amount: string): Promise<void> {
  await app.click(`${MOP}//div[@role="row"][.//*[contains(normalize-space(.),"Cash")]]//div[@col-id="amount" or @col-id="Amount"]`, { note: 'Cash row: amount cell' });
  await app.sleep(1);
  const id = await app.page.evaluate(() => { const e = document.activeElement as HTMLInputElement | null; return e && e.tagName === 'INPUT' ? e.id : ''; });
  if (id) await app.fill(`#${id}`, amount, { note: `Cash ${amount}` });
  else { await app.press('Control+a'); for (const k of amount) await app.press(k, { note: `Cash ${amount}` }); }
  await app.press('Enter');
  await app.sleep(1.5);
}

test('Purchase bill paid fully in cash through Mode of Payment leaves no supplier outstanding → Mode of Payment required in Purchase = Yes → new supplier → QA_Item_GST12 10 x 100 = 1,120.00 → F10: Mode of Payment → Cash 1120 → Save → saved → Outstanding of the bill 0.00 → Cash Book payment 1,120.00, cash down by 1,120.00 → supplier net change 0',
  { tag: ['@TC_CPUR_020', '@p1', '@purchase', '@mode-of-payment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_020', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_020');
  const inv = os.freshName('QA020');
  let saved = false;
  let cash0 = 0; let sup0 = 0;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await app.ensureSetting('Mode of Payment required in Purchase = Yes');
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      // precondition: note the Cash balance and the supplier balance
      cash0 = dr(await omore.ledgerBalance(app, 'Cash Account'));
      sup0 = dr(await omore.ledgerBalance(app, supplier));
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('4. Invoice No.: type QA-CPUR-020 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Line 1: Product = QA_Item_GST12 (Enter), Qty 10 (Enter), Free 0 (Enter), Rate 100 (Enter); if the 'Batch Details' window opens for a new batch, type M.R.P. 150 and press Enter (Invoice Value 1,120.00)", async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
    });

    await test.step("6. Press F10 / End: the 'Mode of Payment' window opens", async () => {
      await reachMop(app);
      await app.screenshot('TC_CPUR_020_mop');
    });

    await test.step('7. In the Cash row type 1120, press Enter and click Save', async () => {
      const toasts = os.watchToasts(app);
      await mopCash(app, '1120');
      await app.click(`${MOP}//button[contains(translate(normalize-space(),"save","SAVE"),"SAVE")]`, { insideModal: true, note: 'Mode of Payment: Save' });
      await app.sleep(2.5);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, unlessText: 'Select Party' });
      await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, unlessText: 'Select Party' });
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      saved = /Purchase Bill saved successfully/i.test(await toasts());
      expect(await toasts(), "The bill saves with 'Purchase Bill saved successfully!'").toMatch(/Purchase Bill saved successfully!/i);
      await pur.leaveBill(app);
    });

    await test.step('8. Open Report > Outstanding (payables) for QA_Supplier_Reg and find QA-CPUR-020', async () => {
      const r = await omore.outstandingPayable(app, supplier, 'TC_CPUR_020_payable');
      const mine = r.rows.filter((x) => x.text.includes(inv.slice(0, 16)));
      // a fully paid bill is either listed with 0.00 or not listed at all
      expect(mine.every((x) => x.Outstanding === 0), 'Outstanding of the bill = 0.00 (fully paid)').toBe(true);
      expect(os.num(r.balance), 'the supplier owes nothing').toBe(0);
    });

    await test.step('9. Open Report > Cash Book for today', async () => {
      await os.home(app);
      await app.goto('/partymaster/cashbankbook-report');
      await app.sleep(4);
      await app.click('xpath=//div[@role="row"][.//div[normalize-space()="Cash Account"]]', { note: 'Cash Bank Book: Cash Account row' });
      await app.press('Enter', { note: 'Open the Cash Account book' });
      const row = `xpath=(//div[@role="row"][contains(.,"${supplier}")][contains(.,"1,120.00") or contains(.,"1120.00")])[1]`;
      for (let t = 0; t < 30 && !(await app.page.locator(row).count()); t++) await app.sleep(1);
      await app.screenshot('TC_CPUR_020_cashbook');
      await app.assertVisible(row, { note: `Cash Book: payment 1,120.00 against ${supplier}` });
      expect(dr(await omore.ledgerBalance(app, 'Cash Account')), 'the cash balance falls by 1,120.00 (credit)').toBeCloseTo(cash0 - 1120, 2);
    });

    await test.step('10. Open the ledger report of QA_Supplier_Reg for today', async () => {
      expect(dr(await omore.ledgerBalance(app, supplier)), 'supplier: credit 1,120.00 (bill) and debit 1,120.00 (payment): net change 0').toBeCloseTo(sup0, 2);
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
