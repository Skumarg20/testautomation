// TC_CPUR_011: 'Purchase Future Date Billing' = No blocks a future-dated purchase bill
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, settings, negative, passed
// Preconditions:
//   - Settings: Control Room > search 'Future' > Purchase Future Date Billing = No (setting 4514)
//   - Manual steps: Create purchase bill dated tomorrow -> Save
//   - KB: registry setting 4514, codekb md sales-purchase/02 M12 (alert 'Future Date Billing Not Allowed')
// Expected:
//   - Alert 'Future Date Billing Not Allowed' and nothing is saved
// spec-hash: a8cd12087089ce2f
import { test, expect } from '../../lib/fixtures';

test('\'Purchase Future Date Billing\' = No blocks a future-dated purchase bill → in QA Automobile → Alert \'Future Date Billing Not Allowed\' and nothing is saved', { tag: ['@TC_CPUR_011', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_011', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Purchase Future Date Billing = No'] });
  // Precondition: Purchase Future Date Billing = No
  await app.ensureSetting('Purchase Future Date Billing = No', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Precondition (already No)
  await app.assertSetting('Purchase BackDate BIlling = No');
  // Precondition (already No)
  await app.assertSetting('Purchase Future Date Billing = No');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the supplier list
  await app.press('Escape');
  await app.sleep(1.5);
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry date yesterday
  await app.fill('input[id^="txtbillDate"]', '{today-1}', { insideModal: true });
  await app.assertValue('input[id^="txtbillDate"]', '{today-1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  // Alert for a back date
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_CPUR_008_back');
  await app.sleep(1.5);
  // Blocked: the cursor stays on the date, the bill cannot go on
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  // No supplier could be chosen
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry date tomorrow
  await app.fill('input[id^="txtbillDate"]', '{today+1}', { insideModal: true });
  await app.assertValue('input[id^="txtbillDate"]', '{today+1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  // Alert for a future date
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('TC_CPUR_011_future');
  await app.sleep(1.5);
  // Blocked: the cursor stays on the date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  await app.cleanup(async () => {
    // Leave without saving
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('role=button:Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape');
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
