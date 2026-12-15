// TC_CPUR_053: Item with no store selected cannot be saved in a purchase bill
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Supplier QA_Supplier_Reg and item QA_Item_GST12
//   3. Control Room 'Multi Store' = Yes
//   4. Admin user
// Expected (sheet):
//   1. Save is stopped with a store error ('Store not selected ...') pointing to the row
//   2. Nothing is saved
// Notes: the sheet's company QA Billing General is used (the old script used QA GST Billing General; no GST amount is
//   checked here). The store message text is cut in the KB ('Store not selecte...', AlertMsg.StoreError).
//   Invoice No. QA-CPUR-053-<run>. Nothing is saved, so there is nothing to delete.
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Purchase line without a store is refused → QA Billing General → Multi Store = Yes → Purchase > Bill → Create (F2) → QA_Supplier_Reg → Invoice No. QA-CPUR-053 → QA_Item_GST12 Qty 10, Free 0, Rate 100 → clear the Store cell → F10 / End → "Store not selected" error for the row → Esc, Yes → nothing saved', { tag: ['@TC_CPUR_053', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_053', createsData: false });
  // Step 1: open QA Billing General
  await app.useCompany('QA Billing General');
  // Precondition 3: Multi Store = Yes (put back after the test)
  await app.ensureSetting('Multi Store = Yes');

  // Step 2: Purchase > Bill -> Create (F2)
  await pur.newPurchaseBill(app);
  // Step 3: QA_Supplier_Reg, Enter; Start Manual Entry; pending window closed
  await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  // Step 4: Invoice No. QA-CPUR-053, Enter; Enter for Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-053-{now}');
  // Step 5: QA_Item_GST12, Qty 10, Free 0, Rate 100 (Batch Details: M.R.P. 150 when it opens)
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  // Step 6: clear the Store cell of line 1
  // TODO live: col-id / editor id of the line Store cell (guessed storeLinkID, as in the old script)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="storeLinkID"]', { note: 'Line 1: Store cell' });
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('Delete', { note: 'Clear the Store' });
  await app.sleep(1);
  await app.press('Escape', { optional: true, ifText: 'Select Store', note: 'Close the store list if it opened' });
  await app.sleep(1);
  // Step 7: F10 / End
  await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save' });
  await app.sleep(2.5);
  await app.click('button[id^="btnSave"] >> visible=true', { optional: true, unlessText: 'Store not', note: 'F10 / End Save again (Bill Discount -> Bill Value -> save)' });
  await app.sleep(2.5);
  await app.click('button[id^="btnSave"] >> visible=true', { optional: true, unlessText: 'Store not', note: 'F10 / End Save again' });
  await app.sleep(2.5);
  // Step 8 / Expected 1: a store error for the row
  // TODO live: full message text (KB: 'Store not selecte...'); the row number in it
  await app.assertText('Store not selected', { note: "Save stopped: 'Store not selected ...'" });
  await app.assertNoText('Purchase Bill saved successfully!', { note: 'Not saved' });
  await app.screenshot('TC_CPUR_053');
  // Step 9: Esc (Close) and Yes: close the bill without saving
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
  // Expected 2: nothing saved
  await pur.purchaseBillList(app);
  await app.assertNotVisible(pur.billRow('QA-CPUR-053-{now}'), { note: 'No bill QA-CPUR-053 in the list' });
  await pur.home(app);
});
