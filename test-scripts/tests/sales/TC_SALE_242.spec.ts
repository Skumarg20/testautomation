// TC_SALE_242: Check back date bill conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-005 (Sale checklist row 5)
//   - Group: General
//   - Needs: any trade
//   - Settings: Ask Party in Retail Billing #1 = Ask; Sale BackDate Billing changed No -> Yes by the steps (ends at Yes)
// Expected:
//   - Sale BackDate Billing = No: a back date in the bill date is refused with "Back Date Billing Not Allowed"
//   - Sale BackDate Billing = Yes: the bill opens on Date and a back date is accepted
// Destructive: yes
// spec-hash: 688ae34355b9c75e
import { test, expect } from '../../lib/fixtures';

test('Check back date bill conditions → in QA Pharma Distribution → set Ask Party in Retail Billing #1 = Ask → Sale BackDate Billing = No: a back date in the bill date is refused w…', { tag: ['@TC_SALE_242', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_242', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask');
  // Condition 1: back date not allowed
  await app.setSetting('Sale BackDate Billing = No');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  // With back date off the bill opens on the party
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Close the pending challan window
  await app.press('Escape');
  await app.sleep(2);
  // Date is today
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '{today}');
  // Go to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.press('Control+A');
  // Type yesterday
  await app.fill('xpath=//input[starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.press('Enter', { target: 'xpath=//input[starts-with(@id,"txtbillDate")]' });
  // Back date refused
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_SALE_242a');
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Condition 2: back date allowed (setting put back as it was)
  await app.setSetting('Sale BackDate Billing = Yes');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // With back date on, the bill opens on the date (today)
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '{today}');
  await app.press('Control+A');
  // Type yesterday
  await app.fill('xpath=//input[starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.press('Enter', { target: 'xpath=//input[starts-with(@id,"txtbillDate")]' });
  // Date accepted: the cursor moves on to the party
  await app.waitText('Select Party');
  await app.assertNoText('Back Date Billing Not Allowed');
  // Bill date stays yesterday
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.screenshot('TC_SALE_242');
  // Close the party window
  await app.press('Escape');
  await app.sleep(1);
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
