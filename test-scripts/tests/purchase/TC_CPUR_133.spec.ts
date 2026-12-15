// TC_CPUR_133: Mode of Payment window opens for a Purchase Return Debit Note when the setting is Yes
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, return, payment, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Mode of Payment required in Purchase = Yes
//   - Manual steps: Purchase > Return -> create return -> Save
//   - KB: codekb md sales-purchase/17 part-4 (MOP window appears for Purchase Bill and Purchase Return Debit Note), sales-purchase/01 J4/J5 (card/UPI for PurchaseReturnDebitNote only)
// Expected:
//   - Mode of Payment window opens on save of the debit note
// Destructive: yes
// spec-hash: 5af70a7cfa4878be
import { test, expect } from '../../lib/fixtures';

test('Mode of Payment window opens for a Purchase Return Debit Note when the setting… → in QA Mobile Trade → open Dashboard → open Purchase List → Mode of Payment window opens on save of the debit note', { tag: ['@TC_CPUR_133', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_133', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Mode of Payment required in Purchase = Yes'] });
  // Precondition: Mode of Payment required in Purchase = Yes
  await app.ensureSetting('Mode of Payment required in Purchase = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Purchase Bill List (today)
  await app.openScreen('purchase_list');
  await app.sleep(3);
  // Today's purchase count: makes this run's supplier invoice no. unique
  await app.readValue('xpath=//div[normalize-space(text())="No.Of Bills"]/following-sibling::div[1]', 'n');
  await app.openScreen('dashboard');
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
  // Supplier invoice no. QAPR<date>-<n>
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QAPR{today}-{ctx.n}');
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
  await app.sleep(2);
  // Take QA_Item_GST5
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 7
  await app.press('7', { target: '#txt-quantity-0' });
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
  // Purchase 7 x 41 = 287.00
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"287.00")][1]');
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
  // Set Yes only after the purchase bill is saved
  await app.setSetting('Mode of Payment required in Purchase = Yes');
  await app.openScreen('dashboard');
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
  await app.fill('#txtbillNo', 'QAPR{today}-{ctx.n}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  // Software picks the bill amount 287.00
  await app.assertValue('#txttotaliteminvoice', '287.00');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // The bill's item is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_GST5")]');
  await app.screenshot('TC_PUR_020_loading');
  // Qty of this bill: 7 + 0
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_GST5")]//div[@col-id][normalize-space(translate(.," "," "))="7 + 0"]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 7.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"7.00")]');
  // Return total = 287.00 (sum of returned lines)
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"287.00")][1]');
  await app.screenshot('TC_PUR_020');
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  // Mode of Payment window opens on save
  await app.waitText('Mode Of Payment');
  await app.screenshot('TC_CPUR_133_mop');
  // Mode Of Payment: SAVE (Credit)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(2);
  // Confirm New Ref (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Bill Adjustment Save if shown
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Saved: a new return opens
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put back (QA value No)
    await app.setSetting('Mode of Payment required in Purchase = No');
  });
});
