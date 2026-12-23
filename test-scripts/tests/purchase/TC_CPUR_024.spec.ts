// TC_CPUR_024: Purchase bill for the Cash party without Mode of Payment creates an automatic payment voucher   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the earlier script (from the 'Ten Points' sheet).
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); Cash Book = route
// /partymaster/cashbankbook-report, Cash Account row + Enter (rerun 15-Dec-2026 of the earlier TC_CPUR_024); Payment
// voucher list by app.openScreen('payment') (earlier TC_CPUR_024); Cash balance from the Ledger list (omore.ledgerBalance).
// USER DECISION 15-Dec-2026: MargBooks charges no GST on a purchase from 'Cash Account' (un-registered: 0%), so the
// bill, the cash payment and the automatic payment voucher are 1,000.00, not the sheet's 1,120.00 (1,000 + 12% GST).
// Setting: Control Room 'Mode of Payment required in Purchase' (CR 4321) = No (put back by the fixture).
// Company: QA GST Billing General (os.COMPANY) - the sheet's QA Billing General has no GST.
// Test data: the party is the company's own 'Cash Account' (the case is about the Cash party); Invoice No. QA024_<time>.
// Destructive: saves a purchase bill and deletes it at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const AMOUNT = '1,000.00';   // user decision 15-Dec-2026 (sheet: 1,120.00)
const MOP = 'xpath=//ngb-modal-window[contains(.,"Mode Of Payment") or contains(.,"Mode of Payment")]';
/** signed balance: Dr positive, Cr negative */
const dr = (s: string) => (/Cr/i.test(s) ? -os.num(s) : os.num(s));

test('Purchase bill for the Cash party without Mode of Payment creates an automatic payment voucher → Mode of Payment required in Purchase = No → Cash Account → QA_Item_GST12 10 x 100 → F10: saved without a Mode of Payment window → Cash Book payment 1,000.00, cash balance down by 1,000.00 → automatic payment voucher 1,000.00 listed',
  { tag: ['@TC_CPUR_024', '@p2', '@purchase', '@mode-of-payment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_024', createsData: true });
  const inv = os.freshName('QA024');
  let saved = false;
  let cash0 = 0;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await app.ensureSetting('Mode of Payment required in Purchase = No');
      await td.ensureItem(app, ITEM);
      cash0 = dr(await omore.ledgerBalance(app, 'Cash Account'));   // precondition: note the cash balance
    });

    await test.step('2. Open Purchase > Bill and click Create (F2)', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick 'Cash Account' and press Enter", async () => {
      await pur.pickParty(app, 'Cash Account');
      await pur.closePendingWindow(app);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
    });

    await test.step('4. Invoice No.: QA-CPUR-024, Enter; Enter for Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Line 1: Product = QA_Item_GST12 (Enter), Qty 10 (Enter), Free 0 (Enter), Rate 100 (Enter); if the 'Batch Details' window opens for a new batch, type M.R.P. 150 and press Enter", async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
      await app.assertVisible(pur.invoiceValue(AMOUNT), { note: `Invoice Value ${AMOUNT}` });
    });

    await test.step('6. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      const toasts = os.watchToasts(app);
      let mopSeen = false;
      const watch = setInterval(() => { app.page.locator(MOP).count().then((n) => { if (n) mopSeen = true; }).catch(() => undefined); }, 500);
      try {
        await pur.savePurchaseBill(app);
        for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      } finally {
        clearInterval(watch);
      }
      saved = /Purchase Bill saved successfully/i.test(await toasts());
      expect(mopSeen, 'the bill saves without a Mode of Payment window').toBe(false);
      expect(await toasts(), 'Purchase Bill saved successfully!').toMatch(/Purchase Bill saved successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('7. Open Report > Cash Book for today', async () => {
      await os.home(app);
      await app.goto('/partymaster/cashbankbook-report');
      await app.sleep(4);
      await app.click('xpath=//div[@role="row"][.//div[normalize-space()="Cash Account"]]', { note: 'Cash Bank Book: Cash Account row' });
      await app.press('Enter', { note: 'Open the Cash Account book' });
      const row = `xpath=(//div[@role="row"][contains(.,"${AMOUNT}")])[1]`;
      for (let t = 0; t < 30 && !(await app.page.locator(row).count()); t++) await app.sleep(1);
      await app.screenshot('TC_CPUR_024_cashbook');
      await app.assertVisible(row, { note: `Cash Book: a payment of ${AMOUNT} for this bill` });
      expect(dr(await omore.ledgerBalance(app, 'Cash Account')), `the cash closing balance falls by ${AMOUNT}`).toBeCloseTo(cash0 - 1000, 2);
    });

    await test.step('8. Open the Payment voucher list (Accounting Trans. > Payment) for today', async () => {
      await os.home(app);
      await app.openScreen('payment');
      await app.waitText('Payment');
      await app.sleep(3);
      const pv = `xpath=(//div[@role="row"][contains(.,"${AMOUNT}")][contains(.,"{today}")])[1]`;
      await app.screenshot('TC_CPUR_024_payments');
      await app.assertVisible(pv, { note: `An automatic payment voucher of ${AMOUNT} today` });
      const row = await app.readValue(pv, 'pv', { note: 'Payment voucher row (its number and type)' });
      await app.note(`Automatic payment voucher: ${row}`);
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
