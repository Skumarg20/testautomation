// TC_PUR_023: Return qty greater than current stock on hand (stock already sold)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-04 (KB support_tickets_vectordb.csv#54eda7b9, #c78b2dfe (symptoms only))
//   - Group: J14a Purchase return (Purchase > Return)
//   - Settings: Purchase Return settings panel > Stock Negative = No (as found)
//   - Data: each run creates a purchase (random QA_B#### invoice) and a sale of QA_Item_NoStock
// Expected:
//   - With Stock Negative = No the return of already-sold qty is not saved (KB: stock-negative setting restricts)
//   - Loading Bills offers only this bill qty
// Known issue: yes
// Destructive: yes
// spec-hash: 169015af1305a775
import { test, expect } from '../../lib/fixtures';

test('Return qty greater than current stock on hand (stock already sold) → in QA Mobile Trade → go to /dashboard → open Purchase List → With Stock Negative = No the return of already-sold qty is not saved…', { tag: ['@TC_PUR_023', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_023', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Stock Negative = No'] });
  // Precondition: Stock Negative = No
  await app.ensureSetting('Stock Negative = No', { optionalEnv: true, note: 'Precondition: Stock Negative = No' });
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
  await app.press('N');
  await app.press('o');
  await app.press('S');
  await app.press('t');
  await app.press('o');
  await app.press('c');
  await app.press('k');
  await app.sleep(3.5);
  // Take QA_Item_NoStock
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
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1);
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Space in Party Name opens the Select Party window
  await app.press('Space', { note: 'Space in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_NoStock');
  // Pick QA_Item_NoStock in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_NoStock"]', { insideModal: true, note: 'Pick QA_Item_NoStock in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 2 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Sale 2 (all the purchased stock)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.00")]', { note: 'Sale 2 (all the purchased stock)' });
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the sale: QA_Item_NoStock stock back to 0
  await app.press('F10', { note: 'Save the sale: QA_Item_NoStock stock back to 0' });
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date
  await app.press('Enter');
  await app.sleep(2);
  // Close Bill Details opened for the default party
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details step
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  await app.assertValue('#returnOfBill', 'Single');
  // Bill No. = this run's purchase
  await app.fill('#txtbillNo', '{ctx.inv}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  // Software picks the bill amount 287.00
  await app.assertValue('#txttotaliteminvoice', '82.00');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  await app.screenshot('TC_PUR_023_loading');
  // Loading Bills offers this bill's qty 2 + 0 (seen: the sum over the supplier's bills of the item, e.g. 4 + 0; jira MBC-15938)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_NoStock")]//div[@col-id][normalize-space(translate(.," "," "))="2 + 0"]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Return line: QA_Item_NoStock 2.00 (stock on hand is 0: both sold)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.00")]', { note: 'Return line: QA_Item_NoStock 2.00 (stock on hand is 0: both sold)' });
  // Settings icon on the return
  await app.click('#aControlRoomSetting');
  await app.waitText('Purchase Return Debit Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Stock Negative = No
  await app.assertValue('#negativeAllowed', 'No', { note: 'Stock Negative = No' });
  // Close the settings panel
  await app.click('xpath=//control-room//button[contains(@class,"itemcontrolClose")]');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  // Try to save
  await app.press('F10');
  await app.sleep(2);
  // Click Save as well
  await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]');
  await app.sleep(3);
  // Save does not go on (no Bill Adjustment window)
  await app.assertNotVisible('xpath=//*[contains(text(),"Bill Adjustment")]');
  // No new return opened: the return was not saved
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Still on the unsaved return
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.00")]');
  await app.screenshot('TC_PUR_023');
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
