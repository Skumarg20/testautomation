// TC_CPUR_019: 'Mode of Payment' = Yes opens the Mode of Payment window when the purchase bill is saved
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Supplier QA_Supplier_Reg (registered, same state) and item QA_Item_GST12 (GST 12%)
//   3. Admin user (Add / Modify on Purchase Bill)
//   4. Purchase bill setting 'Mode of Payment' (#txtModeOfPaymentPurchase; Control Room 4321 'Mode of Payment required in Purchase') = Yes
//   5. DESTRUCTIVE: the bills are deleted afterwards (Purchase > Bill list > row Action > Delete > Yes)
// Expected (sheet):
//   1. With Yes: the 'Mode of Payment' window opens before the bill is finished, listing Cash / bank ledgers with amount cells and the bill amount 1,120.00
//   2. After Save in it the bill saves ('Purchase Bill saved successfully!')
//   3. With No: no Mode of Payment window; the bill saves straight away as a credit purchase
// Company / data notes:
//   - The bill amount 1,120.00 is 1,000 + 12% GST: it needs a GST company, so QA GST Billing General is used (QA Billing
//     General has no GST, like QA Pharma Distribution, seen live 11-Dec). QA_Supplier is used when QA_Supplier_Reg is missing.
//   - CR 4321 is first set through Control Room (app.setSetting: recorded and put back after the test), then set again
//     in the bill's Settings (cog) window as the validated steps 5-6 say (no change there, the value is already the same).
//   - Invoice Nos. are QA-CPUR-019-<run> and QA-CPUR-019B-<run> (unique per run); both bills are deleted in clean-up.
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

const MOP = 'xpath=//ngb-modal-window[contains(.,"Mode Of Payment") or contains(.,"Mode of Payment")]';

test('Mode of Payment = Yes opens the payment window at save → QA GST Billing General → Mode of Payment required in Purchase = Yes → Purchase > Bill → Create (F2) → QA_Supplier_Reg → Start Manual Entry → Invoice No. QA-CPUR-019 → Settings (cog): Mode of Payment = Yes → QA_Item_GST12 Qty 10, Free 0, Rate 100 → F10 / End → Mode of Payment window with Cash / bank rows and 1,120.00 → Cash 1120 → Save → "Purchase Bill saved successfully!" → repeat with Mode of Payment = No (QA-CPUR-019B) → no window, saved as credit purchase', { tag: ['@TC_CPUR_019', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_019', createsData: true });
  // Step 1: open company QA Billing General (GST twin, see header)
  await app.useCompany('QA GST Billing General');
  // Precondition 4: Mode of Payment = Yes (Control Room; put back after the test)
  await app.setSetting('Mode of Payment required in Purchase = Yes');

  // Step 2: Purchase > Bill -> Create (F2): new Purchase Bill with 'Select Party'
  await pur.newPurchaseBill(app);
  // Step 3: QA_Supplier_Reg, Enter; Start Manual Entry; pending order / challan window closed
  const party = await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  // Step 4: Invoice No. QA-CPUR-019, Enter; Enter keeps Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-019-{now}');
  // Steps 5-6: Settings (cog) -> 'Purchase Bill Setting' -> Mode of Payment = Yes -> Esc
  await app.formSetting('Mode of Payment = Yes');
  // Step 7: line 1 QA_Item_GST12, Qty 10, Free 0, Rate 100 (Batch Details: M.R.P. 150 when it opens)
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00 (1,000 + 12% GST)' });
  // Step 8: F10 / End (the button walks Bill Discount -> Bill Value -> save)
  await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save' });
  await app.sleep(2.5);
  for (let i = 0; i < 2; i++) {
    await app.click('button[id^="btnSave"] >> visible=true', { optional: true, unlessText: 'Mode Of Payment', note: 'F10 / End Save again (until the Mode of Payment window opens)' });
    await app.sleep(2.5);
  }
  // Step 9 / Expected 1: the Mode of Payment window, Cash / bank rows with amount cells, the bill amount 1,120.00
  await app.assertVisible(MOP, { note: 'Mode of Payment window opens before the bill is finished' });
  await app.assertVisible(`${MOP}//*[contains(normalize-space(.),"Cash")]`, { note: 'Cash row' });
  // TODO live: confirm a bank ledger row is listed in QA GST Billing General (no bank ledger -> only Cash)
  await app.assertVisible(`${MOP}[contains(.,"1,120.00") or contains(.,"1120.00")]`, { note: 'Bill amount 1,120.00 in the window' });
  await app.screenshot('TC_CPUR_019_mop');
  // Step 10: Cash row amount 1120 -> Save
  // TODO live: amount cell of the Cash row (col-id guessed 'amount'; the old script only knew #BalanceAdjusted)
  await app.click(`${MOP}//div[@role="row"][.//*[contains(normalize-space(.),"Cash")]]//div[@col-id="amount" or @col-id="Amount"]`, { note: 'Cash row: amount cell' });
  for (const k of '1120') await app.press(k, { note: 'Cash 1120' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click(`${MOP}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Mode of Payment: Save' });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'Proceed (when asked)' });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'Bill Adjustment: Save (when shown)' });
  // Expected 2: the bill saves
  await app.assertText('Purchase Bill saved successfully!');
  await app.screenshot('TC_CPUR_019_saved');
  await pur.leaveBill(app);

  // Step 11: repeat with Mode of Payment = No (Invoice No. QA-CPUR-019B) and press F10
  await app.setSetting('Mode of Payment required in Purchase = No');
  await pur.newPurchaseBill(app);
  await pur.pickParty(app, party);
  await pur.billHeader(app, 'QA-CPUR-019B-{now}');
  await app.formSetting('Mode of Payment = No');
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
  await pur.savePurchaseBill(app);
  // Expected 3: no Mode of Payment window; the bill saves straight away as a credit purchase
  await app.assertNotVisible(MOP, { note: 'No Mode of Payment window' });
  await app.assertText('Purchase Bill saved successfully!');
  await app.screenshot('TC_CPUR_019');

  await app.cleanup(async () => {
    // DESTRUCTIVE precondition 5: delete both bills; the fixture then puts CR 4321 back
    await pur.deleteBill(app, 'QA-CPUR-019-{now}');
    await pur.deleteBill(app, 'QA-CPUR-019B-{now}');
  });
});
