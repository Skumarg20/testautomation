// TC_CPUR_077: Supplier of a purchase bill with adjustments cannot be changed on modify   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the case had no script).
// Selectors: purchase bill (QA_Item_Exempt) and the Payment voucher adjusted to it from lib/outstandingMoreSteps.ts
// (purchaseBill / paymentAgainst, FE_OS_041-043, 14-Dec-2026); list, Date Filter, search from lib/purchaseSteps.ts;
// Edit icon (Grideditbtn) as omore.openPurchaseBill; Party Name box [formcontrolname="ledgerName"].
// Test data the script makes itself: NEW supplier A (QA_Sup_CPUR_077A_<time>) with a purchase bill of 500.00
// (10 x QA_Item_Exempt at 50, Invoice No. QA077_<time>) fully adjusted in a Payment of 500.00, and NEW supplier B
// (QA_Sup_CPUR_077B_<time>) in the place of the sheet's QA_Supplier_Reg.
// Data notes: company QA GST Billing General (os.COMPANY). The amount does not matter to the case, so the proven 0% item is used.
// QUESTION: the sheet does not know whether the Party Name box is locked or a message is shown (refs: UNVERIFIED);
// either one passes, and in both cases the bill must keep supplier A.
// Destructive: creates two suppliers, a purchase bill and a payment; they are left (the payment adjusts the bill, so
// the bill cannot be deleted; the sheet asks for no clean-up). The modify is left WITHOUT saving.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const AMOUNT = 500;
const PARTY = '[formcontrolname="ledgerName"]';
const REFUSED = /adjust|can'?t|cannot|not allowed|not be changed/i;

/** Edit icon of the bill in the open (searched) Purchase Bill list; the bill opens for modify. */
async function editBill(app: App, inv: string): Promise<void> {
  await app.click(`xpath=${pur.listRow(inv, 'partyBillNo')}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")]`, { note: `Edit icon of ${inv}` });
  await app.sleep(5);
  await os.okAlerts(app);                           // "... Adjusted in Vch No. ..." alerts: OK
  await app.assertValue('input[id^="txtentryNo"]', inv, { note: `Bill ${inv} is open for modify` });
}

test('Supplier of a purchase bill with adjustments cannot be changed on modify → new supplier A, purchase bill 500.00 adjusted in a payment → list, Date Filter, search, Edit → Party Name: try supplier B → F10 → locked or a message; the bill keeps supplier A',
  { tag: ['@TC_CPUR_077', '@p2', '@purchase', '@modify'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_077', createsData: true });
  const supA = os.freshName('QA_Sup_CPUR_077A');
  const supB = os.freshName('QA_Sup_CPUR_077B');
  const inv = os.freshName('QA077');
  let locked = false;
  let said = '';

  // Preconditions: the bill of supplier A adjusted against a payment; a second supplier B
  await app.useCompany(os.COMPANY);
  await omore.purchaseBill(app, supA, inv, AMOUNT);         // creates supplier A in Select Party (it is new)
  await omore.paymentAgainst(app, supA, AMOUNT, inv);        // Payment 500, Bill Adjustment: the bill ticked
  await pur.newPurchaseBill(app);
  await omore.createSupplier(app, supB);
  await pur.leaveBill(app);

  await test.step('1. Open Purchase > Bill (the Purchase Bill List)', async () => {
    await pur.purchaseBillList(app);
  });

  await test.step("2-3. Use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row", async () => {
    await pur.findBill(app, inv);
  });

  await test.step('4. Click the Edit icon (or Enter + F3) to modify the bill', async () => {
    await editBill(app, inv);
    await app.assertValue(PARTY, supA, { note: `Party Name is ${supA}` });
  });

  await test.step('5. Go to Party Name and try to change it to QA_Supplier_Reg', async () => {
    const box = app.page.locator(PARTY).first();
    const editable = await box.isEditable().catch(() => false);
    await app.note(`Party Name box editable: ${editable}`);
    const toasts = os.watchToasts(app);
    if (editable) {
      await app.click(PARTY, { note: 'Party Name' });
      await app.press('Enter', { target: PARTY, note: 'Open the party list' });
      await app.sleep(2);
      if (await os.seen(app, 'Select Party')) {
        await pur.pickParty(app, supB);           // the sheet's QA_Supplier_Reg = the new supplier B
      }
    }
    said = `${await toasts()} ${await omore.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    const now = await box.inputValue().catch(() => '');
    await app.note(`After the change attempt: Party Name '${now}'; said: ${said || '(nothing)'}`);
    locked = !editable || now === supA;
  });

  await test.step('6. Press F10', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10' });
    await app.sleep(3);
    said = `${said} ${await toasts()} ${await omore.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    await app.note(`F10 said: ${said || '(nothing)'}`);
    await app.screenshot('TC_CPUR_077');
    // expected: the party cannot be changed while adjustments exist (field locked or a message)
    expect(locked || REFUSED.test(said), `Party Name locked (${locked}) or a message about the adjustment ('${said.slice(0, 200)}')`).toBe(true);
    await pur.leaveBill(app);                       // leave the modify without saving
  });

  // expected: the bill keeps supplier A
  await pur.findBill(app, inv);
  await editBill(app, inv);
  await app.assertValue(PARTY, supA, { note: `The bill keeps ${supA}` });
  await pur.leaveBill(app);
  await os.home(app);
});
