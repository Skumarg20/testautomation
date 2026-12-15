// TC_PUR_034: Return dated in the future
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-15 (edge-case checklist)
//   - Group: J14a Purchase return (Purchase > Return)
//   - Settings: Control Room > Purchase Future Date Billing = No (as found; asserted, not changed)
// Expected:
//   - With Purchase Future Date Billing = No, a future Entry Date is not accepted (cursor stays on Entry Date, no message); today is accepted
// spec-hash: 28c39c379e619781
import { test, expect } from '../../lib/fixtures';

test('Return dated in the future → in QA Mobile Trade → go to /dashboard → open Purchase Return → With Purchase Future Date Billing = No, a future Entry Date is not ac…', { tag: ['@TC_PUR_034', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_034', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Purchase Future Date Billing = No'] });
  // Precondition: Purchase Future Date Billing = No
  await app.ensureSetting('Purchase Future Date Billing = No', { optionalEnv: true });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Control Room: Purchase Future Date Billing = No (as found)
  await app.assertSetting('Purchase Future Date Billing = No');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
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
  // Entry Date = tomorrow
  await app.fill('input[id^="txtbillDate"]', '{today+1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // Future date is not accepted: the cursor stays on Entry Date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  // The return does not go on to the party
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  await app.screenshot('TC_PUR_034');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Control: today's date
  await app.fill('input[id^="txtbillDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  // With today's date the cursor moves on (Select Party opens)
  await app.waitText('Select Party', { note: 'With today\'s date the cursor moves on (Select Party opens)' });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Close the return without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
