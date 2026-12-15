// TC_CPUR_057: The same additional ledger twice in one purchase bill stops the save
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Any QA test company, e.g. QA Billing General
//   2. Supplier QA_Supplier (or QA_Supplier_Reg) and item QA_Item_GST12 (GST 12%)
//   3. An additional (expense) ledger such as 'Freight - Inward' offered in Additional Details
//   4. Add / Modify rights on Purchase > Bill
// Expected (sheet):
//   1. On the first save an alert for the duplicate additional ledger (AlertMsg.DublicateAddLedger) appears and the bill
//      is NOT saved; the bill stays open
//   2. No new bill with this Invoice No. appears in Purchase > Bill list at that point
//   3. After removing the duplicate row the bill saves with one Freight row of 100 (Invoice Value = 1,220.00 if freight is not taxed)
// Notes:
//   - 1,220.00 needs GST -> QA GST Billing General. Invoice No. QA-CPUR-057-<run> (sheet example QA-2411-01).
//   - Expected 2 "at that point": leaving the bill to look at the list would lose it (one tab only), so it is checked
//     on the open bill: after the alert the same bill is still open with its Invoice No. and no saved toast came (a
//     save always opens a new bill). After the final save the list holds exactly one row of this Invoice No.
//   - The bill of this run is deleted in clean-up.
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Same additional ledger twice stops the save → QA GST Billing General → Alt+P → QA_Supplier → Start Manual Entry → Invoice No. QA-CPUR-057 → QA_Item_GST12 Qty 10, Rate 100 → Additional Details: Freight - Inward 100 → Freight - Inward again 50 → F10 → duplicate additional ledger alert, bill not saved and still open → delete the second Freight row → F10 → saved with one Freight row 100, Invoice Value 1,220.00', { tag: ['@TC_CPUR_057', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_057', createsData: true });
  // Step 1: open the QA company (GST twin of QA Billing General)
  await app.useCompany('QA GST Billing General');
  // Step 2: Alt+P -> new Purchase Bill
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Steps 3-4: QA_Supplier, Enter; 'Start Manual Entry'
  await pur.pickPartyOr(app, 'QA_Supplier', 'QA_Supplier_Reg');
  // Step 5: Invoice No. new, Enter; Enter keeps Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-057-{now}');
  // Steps 6-7: QA_Item_GST12, Qty 10, Free Enter, Rate 100, Disc Enter
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  // Step 8: Tab until 'Additional Details'
  await app.press('Tab', { note: 'Tab: Additional Details' });
  await app.sleep(1.5);
  // Step 9: Spacebar -> Freight - Inward -> Enter -> Amount 100 -> Enter
  await pur.additionalLedger(app, 2, 'Freight - Inward', { amount: 100 });
  // Step 10: next blank row: the SAME Freight ledger -> Amount 50
  await pur.additionalLedger(app, 3, 'Freight - Inward', { amount: 50 });
  await app.screenshot('TC_CPUR_057_second_row');
  // Step 11: F10 (or End)
  await app.press('F10', { note: 'F10: save' });
  await app.sleep(2.5);
  await app.press('F10', { optional: true, unlessText: 'Ledger', note: 'F10 again (Bill Discount -> Bill Value)' });
  await app.sleep(2.5);
  // Expected 1: alert for the duplicate additional ledger
  // TODO live: exact text of AlertMsg.DublicateAddLedger (KB: transactionin.component.ts:10442-10457; text not in the KB)
  await app.assertVisible('xpath=//ngb-modal-window[contains(translate(.,"LEDGR","ledgr"),"ledger")][not(contains(.,"Select Expense"))]', { note: 'Duplicate additional ledger alert' });
  await app.screenshot('TC_CPUR_057_alert');
  // Step 12: read the alert, close it
  await app.click('#btnOk', { optional: true, insideModal: true, note: 'Alert: OK' });
  await app.press('Escape', { optional: true, ifText: 'ledger', note: 'Close the alert' });
  await app.sleep(1.5);
  // Expected 1-2: not saved, the bill stays open with its Invoice No.
  await app.assertNoText('Purchase Bill saved successfully!', { note: 'Not saved' });
  await app.assertValue('input[id^="txtentryNo"]', 'QA-CPUR-057-{now}', { note: 'The same bill is still open' });
  // Step 12: delete the second Freight row (Delete key on the row) and F10 again
  // TODO live: which key removes an Additional Details row (sheet: Delete) and whether a confirm follows
  await app.click('xpath=(//div[@row-index="3"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Second Freight row' });
  await app.press('Delete', { note: 'Delete the duplicate row' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm row delete (when asked)' });
  await app.sleep(1.5);
  // Expected 3: one Freight row of 100, Invoice Value 1,220.00
  await app.assertNotVisible('xpath=//div[@row-index="3"]//div[@col-id="ledgerLinkID"][contains(.,"Freight")]', { note: 'Only one Freight row left' });
  await app.assertVisible(pur.invoiceValue('1,220.00'), { note: 'Invoice Value 1,220.00 (1,120.00 + 100)' });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
  await pur.findBill(app, 'QA-CPUR-057-{now}');
  await app.assertNotVisible(`xpath=(//div[@role="row"][.//div[@col-id="partyBillNo"][normalize-space(.)="QA-CPUR-057-{now}"]])[2]`, { note: 'Exactly one bill with this Invoice No.' });
  await app.assertVisible(`${pur.billRow('QA-CPUR-057-{now}')}[contains(.,"1,220.00")]`, { note: 'Bill listed with 1,220.00' });
  await app.screenshot('TC_CPUR_057');

  await app.cleanup(async () => {
    await pur.deleteBill(app, 'QA-CPUR-057-{now}');
  });
});
