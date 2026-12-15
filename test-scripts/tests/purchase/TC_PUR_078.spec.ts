// TC_PUR_078: Same supplier + same Invoice No. twice
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-14 (question)
//   - Data: each run saves one purchase of QA_Item_GST5 (7 pcs) from QA_Supplier
// Expected:
//   - Same supplier + same Invoice No.: on Enter in Invoice No. the app shows "<invoice no> Already Exists ForPurchaseBill" and the cursor stays on Invoice No. (duplicate blocked)
// Destructive: yes
// spec-hash: 616f4e55dbcee051
import { test, expect } from '../../lib/fixtures';

test('Same supplier + same Invoice No. twice → in QA Mobile Trade → go to /dashboard → open Purchase List → save → Same supplier + same Invoice No.: on Enter in Invoice No. the app sho…', { tag: ['@TC_PUR_078', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_078', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase Bill List (today)
  await app.openScreen('purchase_list');
  await app.sleep(3);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  // Supplier invoice no.: random QA_ batch-style number
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', '{{batch_no}}', { note: 'Supplier invoice no.: random QA_ batch-style number' });
  // Remember this run's invoice no.
  await app.readValue('xpath=//input[starts-with(@id,"txtentryNo")]', 'inv');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date today
  await app.press('Enter');
  await app.sleep(1.5);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(3.5);
  // Take QA_Item_GST5
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('4', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 41
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '41');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Purchase 2 x 41 = 82.00
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"82.00")][1]');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save (Bill Adjustment)
  await app.press('F10');
  await app.sleep(2);
  // Confirm 'amount will be transferred into New Ref' (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save in Bill Adjustment if it is still open
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Proceed (if asked again)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty bill that opened after save
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Second new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Second bill: QA_Supplier again
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  // Same Invoice No. as the bill just saved
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', '{ctx.inv}');
  // Enter on Invoice No.
  await app.press('Enter');
  await app.sleep(1.5);
  await app.screenshot('TC_PUR_078');
  // KB MBC-12557: 'Bill No already exists' alert when the same supplier bill no. is entered
  await app.waitText('already exist');
  // Cursor stays on Invoice No.
  await app.assertVisible('input[id^="txtentryNo"]:focus');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
