// TC_CPUR_012: 'Purchase Future Date Billing' = Yes allows a future-dated purchase bill
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Purchase Future Date Billing = Yes
//   - Manual steps: Create purchase bill dated tomorrow -> Save
//   - KB: registry setting 4514
// Expected:
//   - Bill saves with tomorrow's date
// Destructive: yes
// spec-hash: c3edc319069ba82e
import { test, expect } from '../../lib/fixtures';

test('\'Purchase Future Date Billing\' = Yes allows a future-dated purchase bill → in QA GST Billing General → open Dashboard → set Purchase Future Date Billing = Yes → Bill saves with tomorrow\'s date', { tag: ['@TC_CPUR_012', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_012', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Purchase Future Date Billing = Yes'] });
  // Precondition: Purchase Future Date Billing = Yes
  await app.ensureSetting('Purchase Future Date Billing = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Put back by the runner
  await app.setSetting('Purchase Future Date Billing = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Supplier invoice no.
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA-CPUR-012-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date
  await app.press('Enter');
  await app.sleep(1.5);
  // Close a pending order/challan window if one opens
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry Date = tomorrow
  await app.fill('input[id^="txtbillDate"]', '{today+1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // With Yes tomorrow is kept
  await app.assertValue('input[id^="txtbillDate"]', '{today+1}');
  await app.assertNoText('Future Date Billing Not Allowed');
  await app.screenshot('TC_CPUR_012_yes');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
  await app.setSetting('Purchase Future Date Billing = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Supplier invoice no.
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA-CPUR-012N-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date
  await app.press('Enter');
  await app.sleep(1.5);
  // Close a pending order/challan window if one opens
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry Date = tomorrow
  await app.fill('input[id^="txtbillDate"]', '{today+1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // With No the future date is refused
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('TC_CPUR_012_no');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
