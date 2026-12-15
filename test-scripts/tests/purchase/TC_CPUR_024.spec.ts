// TC_CPUR_024: Purchase bill for the Cash party without Mode of Payment creates an automatic payment voucher
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Party 'Cash Account' and item QA_Item_GST12
//   3. Purchase bill setting 'Mode of Payment' (CR 4321 'Mode of Payment required in Purchase') = No
//   4. Note the Cash Book closing balance for today
//   5. Admin user;  6. DESTRUCTIVE: the bill is deleted afterwards
// Expected (sheet):
//   1. The bill saves without a Mode of Payment window
//   2. Cash Book shows a payment of 1,120.00 for this bill; the cash closing balance falls by 1,120.00
//   3. An automatic payment voucher of 1,120.00 is listed (record its number and type)
// Company / data notes:
//   - 1,120.00 = 1,000 + 12% GST, so the GST twin QA GST Billing General is used (QA Billing General has no GST).
//   - "Cash closing balance" is read from the Cash Account row of the Ledger list (Alt+L, selector of TC_CPUR_054)
//     before and after; the Cash Book report is opened for the payment row.
//   - Invoice No. QA-CPUR-024-<run> (unique per run); the bill is deleted in clean-up.
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Cash purchase without Mode of Payment posts an automatic payment → QA GST Billing General → Mode of Payment required in Purchase = No → note Cash balance → Purchase > Bill → Create (F2) → Cash Account → Invoice No. QA-CPUR-024 → QA_Item_GST12 Qty 10, Free 0, Rate 100 → F10 / End → saved without a Mode of Payment window → Cash Book: payment 1,120.00, cash falls by 1,120.00 → Payment list: automatic voucher 1,120.00', { tag: ['@TC_CPUR_024', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_024', createsData: true });
  // Step 1: open the company (GST twin, see header)
  await app.useCompany('QA GST Billing General');
  // Precondition 3: Mode of Payment = No (put back after the test)
  await app.ensureSetting('Mode of Payment required in Purchase = No');
  // Precondition 4: the cash closing balance before
  // TODO live: the balance cell may carry Dr/Cr; {ctx.cash-1120} below assumes a plain Dr number
  await pur.openLedgerList(app, 'Cash Account');
  await app.readValue(pur.ledgerBalance('Cash Account'), 'cash', { note: 'Cash Account balance before' });

  // Step 2: Purchase > Bill -> Create (F2)
  await pur.newPurchaseBill(app);
  // Step 3: 'Cash Account', Enter (Start Manual Entry when asked)
  await pur.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Step 4: Invoice No. QA-CPUR-024, Enter; Enter for Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-024-{now}');
  // Step 5: QA_Item_GST12, Qty 10, Free 0, Rate 100 (Batch Details: M.R.P. 150 when it opens)
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
  // Step 6: F10 / End; Save in a confirmation window
  await pur.savePurchaseBill(app);
  // Expected 1: saved, no Mode of Payment window
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment") or contains(.,"Mode of Payment")]', { note: 'No Mode of Payment window' });
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);

  // Step 7: Report > Cash Book for today
  // TODO live: route / menu of the Cash Book (backend/knowledge/accounts.yaml: /partymaster/cashbankbook-report, menu unverified)
  await app.goto('/partymaster/cashbankbook-report');
  await app.sleep(4);
  await app.waitText('Cash');
  // Expected 2: a payment of 1,120.00 for this bill
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"1,120.00") or contains(.,"1120.00")]', { note: 'Cash Book: payment 1,120.00' });
  await app.screenshot('TC_CPUR_024_cashbook');
  // Expected 2: the cash closing balance falls by 1,120.00
  await pur.openLedgerList(app, 'Cash Account');
  await app.assertValue(pur.ledgerBalance('Cash Account'), '{ctx.cash-1120}', { note: 'Cash balance fell by 1,120.00' });

  // Step 8: Accounting Trans. > Payment list for today
  await pur.home(app);
  await app.openScreen('payment');
  await app.sleep(3);
  await app.waitText('Payment');
  // Expected 3: an automatic payment voucher of 1,120.00 (its number and type go to the step log)
  const pv = 'xpath=(//div[@role="row"][contains(.,"1,120.00") or contains(.,"1120.00")])[1]';
  await app.assertVisible(pv, { note: 'Automatic payment voucher 1,120.00' });
  await app.readValue(pv, 'pv', { note: 'Payment voucher row (number and type recorded)' });
  await app.screenshot('TC_CPUR_024');

  await app.cleanup(async () => {
    // DESTRUCTIVE precondition 6: delete the bill
    // TODO live: check that deleting the bill also removes its automatic payment voucher
    await pur.deleteBill(app, 'QA-CPUR-024-{now}');
  });
});
