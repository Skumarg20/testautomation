// TC_CPUR_009: 'Purchase BackDate BIlling' = Yes allows a back-dated purchase bill
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, settings, positive, passed
// Preconditions:
//   - Settings: Control Room > Purchase BackDate BIlling = Yes
//   - Manual steps: Create purchase bill dated yesterday -> Save
//   - KB: careportal:308483#0, registry setting 4201
//   - Data: each run saves one back-dated purchase of QA_Item_GST5 (2 pcs) from QA_Supplier
// Expected:
//   - Bill saves with yesterday's date and appears in the list under that date
// Destructive: yes
// spec-hash: e2e187a1adeca575
import { test, expect } from '../../lib/fixtures';

test('\'Purchase BackDate BIlling\' = Yes allows a back-dated purchase bill → in QA Mobile Trade → go to /dashboard → Bill saves with yesterday\'s date and appears in the list under that d…', { tag: ['@TC_CPUR_009', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_009', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Purchase BackDate BIlling = Yes'] });
  // Precondition: Purchase BackDate BIlling = Yes
  await app.ensureSetting('Purchase BackDate BIlling = Yes', { optionalEnv: true });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Control Room: Purchase BackDate BIlling = Yes (was No; put back at the end)
  await app.setSetting('Purchase BackDate BIlling = Yes');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('How would you like to create');
  await app.sleep(1);
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Select Party opens
  await app.waitText('Select Party', { note: 'Select Party opens' });
  await app.sleep(1);
  // QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  // Supplier invoice no.: random QA_ batch-style number
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', '{{batch_no}}', { note: 'Supplier invoice no.: random QA_ batch-style number' });
  // Remember this run's invoice no.
  await app.readValue('xpath=//input[starts-with(@id,"txtentryNo")]', 'inv');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date
  await app.press('Enter');
  await app.sleep(1.5);
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Type yesterday's date
  await app.fill('input[id^="txtbillDate"]', '{today-1}');
  await app.sleep(0.5);
  // Entry Date = yesterday
  await app.assertValue('input[id^="txtbillDate"]', '{today-1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(1.5);
  // Yesterday's date is accepted
  await app.assertValue('input[id^="txtbillDate"]', '{today-1}');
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
  await app.press('Escape');
  await app.sleep(1);
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase Bill List
  await app.openScreen('purchase_list');
  await app.sleep(3);
  // Period drop-down
  await app.clickText('Today');
  await app.sleep(1);
  // Yesterday
  await app.clickText('Yesterday');
  await app.sleep(3);
  // The bill is in yesterday's purchase list
  await app.assertVisible('xpath=//div[@role="row" and @row-index and contains(.,"{ctx.inv}")]');
  await app.screenshot('TC_CPUR_009');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.goto('/dashboard');
    await app.waitText('Net Sale');
    // Put the setting back to No
    await app.setSetting('Purchase BackDate BIlling = No');
  });
});
