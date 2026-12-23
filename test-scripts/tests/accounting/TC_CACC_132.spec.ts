// TC_CACC_132: Deleting a payment linked to a purchase bill then modifying the bill shows the right pending amount   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Written 16-Dec-2026 from the sheet steps; NOT run yet. Bug: jira MBC-17928.
// Built on the purchase-side steps of lib/outstandingMoreSteps.ts (purchaseBill / paymentAgainst / purchaseList /
// outstandingPayable, used by FE_OS_041-043): purchase bill, payment adjusted against it, the bill list's pencil.
// Company: QA GST Billing General (os.COMPANY: the company those steps ran in; the sheet says QA Billing General).
// Test data the script makes itself: a NEW Bill-By-Bill supplier per run (QA_Supp_CACC_132_<time>, created from the
// purchase bill's Select Party window), a purchase bill of 1,000 (QA_Item_Exempt 20 x 50, 0% GST: the sheet's QA_Item_GST12
// bill of 1,120 would carry GST the script cannot derive) and a payment of 500 adjusted against it.
// Expected 'pending' = the full bill amount 1,000 once the payment is deleted.
// Destructive: creates a supplier, a purchase bill and a payment (deleted by the case); the bill is left unchanged (Esc).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const BILL = 1000;
const PAID = 500;

test('Deleting a payment linked to a purchase bill then modifying the bill shows the right pending amount',
  { tag: ['@TC_CACC_132', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_132', createsData: true });
  const supplier = os.freshName('QA_Supp_CACC_132');
  const inv = os.freshName('QA132').replace('QA132_', 'P132-');
  let opened = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    // precondition: the purchase bill and a payment of 500 adjusted against it
    await om.purchaseBill(app, supplier, inv, BILL);
    await om.paymentAgainst(app, supplier, PAID, inv);
    const before = await om.outstandingPayable(app, supplier, 'TC_CACC_132_before');
    const row = before.rows.find((r) => r.text.includes(inv));
    expect(row, 'the bill is in the payable outstanding').toBeTruthy();
    expect(row!.Outstanding, 'before the delete: 1,000 - 500 = 500 pending').toBe(BILL - PAID);
  });

  await test.step('2. Open Accounting Trans. > Payment, select the 500 payment, Delete > Yes', async () => {
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.click(`xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${supplier}"]])[1]//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${supplier}` });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
    await app.waitText('deleted successfully');
  });

  await test.step('3. Open Purchase > Bill list, select the purchase bill and open it in Modify', async () => {
    await om.purchaseList(app, 'Bill');
    await app.waitText('Purchase Bill List');
    await app.click(`xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="${inv}"]])[1]//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit purchase bill ${inv}` });
    await app.sleep(6);
  });

  await test.step('4. Read the alert / pending amount shown when the bill opens or when you save it', async () => {
    opened = (await os.okAlerts(app)).trim();
    if (!/pending/i.test(opened)) {
      // no alert on opening: the save shows it (F10 until a window opens; nothing is changed or saved after it)
      for (let i = 0; i < 3 && !(await app.page.locator('ngb-modal-window:visible').count()); i++) {
        await app.press('F10', { note: 'F10 (save) to see the pending amount' });
        await app.sleep(2.5);
      }
      opened = `${opened} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    }
    await app.note(`Alert / pending shown: ${opened || '(none)'}`);
    await app.screenshot('TC_CACC_132_pending');
    const m = opened.match(/pending[^\d]{0,40}([\d,]+(?:\.\d+)?)/i) || opened.match(/([\d,]+(?:\.\d+)?)[^\d]{0,40}pending/i);
    expect(m, 'the alert shows a pending amount').toBeTruthy();
    expect(os.num(m![1]), 'the alert shows the full bill amount as pending (1,000), not 0').toBe(BILL);
  });

  await test.step('5. Esc without changes', async () => {
    await os.home(app);   // Esc; 'Transaction data will be loss' Yes: the bill is not saved
    const after = await om.outstandingPayable(app, supplier, 'TC_CACC_132_after');
    const row = after.rows.find((r) => r.text.includes(inv));
    expect(row, 'the bill is still in the payable outstanding').toBeTruthy();
    expect(row!.Adjustment, 'no adjustment of the deleted payment is shown on the bill').toBe(0);
    expect(row!.Outstanding, 'the whole bill is pending').toBe(BILL);
  });

  await os.home(app);
});
