// FE_OS_038: Cash sale goes to cash book, not to receivable outstanding   (P2, Functional; was TC_COTH_189)
// Expected (sheet "Outstanding", D:/TestCases.xlsx, Status BY SANYOG "Verified" 21-Dec-2026): no receivable row for the
// cash bill; cash book up by the bill amount. A cash bill cannot be saved with tender less than the bill
// ('In cash bill, Tender Amount Should not be less than Billing Amount').
// Code (codekb sales-purchase/12 J8, ModeOfPaymentComponent :603-607): accountfixedid 6 (cash party) && total < bill
// amount -> AlertMsg.TotalPayment. The Mode Of Payment window is on only with Control Room 'Mode of Payment required
// in Sale' = Yes: the test sets it and the fixture puts it back.
// Data: party 'Cash Account' (the company's cash ledger); item QA_Item_Exempt 1 x 50 (os.itemLine; made when missing).
// The sheet's QA_Item_Nil is not used: its stock / rate are not known in the new orgs, and the checks use the Invoice
// Value read from the bill, so the item does not change what is checked. Company QA GST Billing General.
// Steps 1-3 and the Cash / outstanding reads as TC_COTH_189. Destructive: one cash sale bill, only in the QA company.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

const PARTY = 'Cash Account';
const CASH = 'Cash Account';
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);
const MOP_CASH = '.modal.show #txt-amount-0 >> nth=0';

test('Cash sale not in receivable outstanding → Mode of Payment required in Sale = Yes → Alt+N, Cash Account, 1 x QA_Item_Exempt → F10 → Mode Of Payment: cash below the bill → SAVE refused (Tender Amount Should not be less than Billing Amount) → cash = bill → saved → Cash + Invoice Value → Outstanding Receivable: no row for the bill',
  { tag: ['@FE_OS_038', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_038', createsData: true });
  let cash0 = 0;
  let value = 0;
  let bill = '';

  await test.step("Precondition: company QA GST Billing General; Control Room 'Mode of Payment required in Sale' = Yes; note the Cash Account closing balance", async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
    cash0 = signed(await om.ledgerBalance(app, CASH));
    await app.note(`Cash before: ${cash0}`);
  });

  await test.step("1. Sale > Bill > Create (Alt+N); in 'Select Party' pick 'Cash Account'; line 1 QA_Item_Exempt Qty 1; note the Invoice Value and Bill No.", async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, PARTY);
    await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party is ${PARTY}` });
    await os.itemLine(app, os.RATE);   // 1 x 50 (checks the Invoice Value 50.00)
    const txt = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText();
    value = os.num(txt.split(':').pop() || txt);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await app.note(`Invoice Value ${value}, Bill No. ${bill}`);
    expect(value, 'Invoice Value = 1 x 50 (0% GST)').toBe(os.RATE);
  });

  await test.step('2. F10; in the Mode Of Payment window type Cash = Invoice Value - 10 and press SAVE: refused with "In cash bill, Tender Amount Should not be less than Billing Amount"', async () => {
    await om.mopOpen(app);
    const toasts = os.watchToasts(app);
    const dialogs = rs.watchDialogs(app);
    await om.mopCash(app, value - 10);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment (tender below the bill)' });
    let said = '';
    for (let t = 0; t < 16; t++) {
      await app.sleep(0.5);
      said = `${await toasts()} | ${dialogs().join(' | ')} | ${await rs.modalText(app)}`;
      if (/Tender Amount Should not be less/i.test(said) || /Saved Successfully/i.test(said)) break;
    }
    await app.note(`After SAVE with tender ${value - 10}: ${said.slice(0, 600)}`);
    await app.screenshot('FE_OS_038_tender_short');
    expect(said, 'not saved').not.toMatch(/Sale Bill Saved Successfully/i);
    expect(said, "message 'In cash bill, Tender Amount Should not be less than Billing Amount'").toMatch(/In cash bill,?\s*Tender Amount Should not be less than Billing Amount/i);
  });

  await test.step('3. Close the message; type Cash = Invoice Value and SAVE: the bill is saved', async () => {
    // the alert is a window with OK (or a toast): close it, the Mode Of Payment window stays
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, timeoutMs: 3000, note: 'OK on the message' });
    await app.sleep(1);
    if (!(await app.page.locator(MOP_CASH).isVisible().catch(() => false))) await om.mopOpen(app);
    await om.mopCash(app, value);
    await om.mopSave(app);
    await app.waitText('Sale Bill Saved Successfully');
    await app.sleep(3);
    await os.home(app);
  });

  await test.step("4. Cash Book (Cash Account closing): up by the Invoice Value", async () => {
    const cash1 = signed(await om.ledgerBalance(app, CASH));
    expect(Math.round((cash1 - cash0) * 100) / 100, 'Cash closing = noted figure + Invoice Value').toBe(value);
  });

  await test.step('5. Outstanding Receivable (Alt+O): no receivable row for the cash bill', async () => {
    const r = await os.outstanding(app, PARTY, 'FE_OS_038_receivable');
    expect(r.rows.filter((x) => x.BillNo === bill).length, 'no receivable outstanding row for the cash bill').toBe(0);
  });

  await os.home(app);
});
