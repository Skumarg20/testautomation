// TC_ACC_064: Verify purchase return with invalid date (past financial year)
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md PR-005
//   - Group: purchase / return (7)
//   - Active: yes
// Destructive: yes
// spec-hash: 1e2485239c833130
import { test, expect } from '../../lib/fixtures';

test('Verify purchase return with invalid date (past financial year) → in QA Billing General → set Purchase BackDate BIlling = No → open Purchase Return', { tag: ['@TC_ACC_064', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_064', createsData: false });
  await app.useCompany('QA Billing General');
  // Back dates blocked
  await app.setSetting('Purchase BackDate BIlling = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Close the party list
  await app.press('Escape');
  await app.sleep(1.2);
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry Date in the previous financial year
  await app.fill('input[id^="txtbillDate"]', '{today-400}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // Back / out-of-year date not accepted: cursor stays on Entry Date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  // The return does not go on with that date
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  await app.screenshot('TC_ACC_064');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Control: today
  await app.fill('input[id^="txtbillDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  // With today's date the cursor moves on
  await app.waitText('Select Party');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
