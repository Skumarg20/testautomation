// TC_CMAS_010: Non-numeric mobile number stops the ledger save with no message
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, defect, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: Ledger -> Create -> QA_Mob_Party, Sundry Debtors, Contact Info mobile '98AB76' -> Save
//   - KB: ledger-flow.md#i-business-rules (17: a non-numeric mobile silently aborts the save, validate() returns false with no alert)
//   - Open question: should a message be shown? Current code shows none
// Expected:
//   - Ledger is not saved (KB says no alert appears; record whether any message is shown)
// Destructive: yes
// spec-hash: b26fbd04e28cf8eb
import { test, expect } from '../../lib/fixtures';

test('Non-numeric mobile number stops the ledger save with no message → in QA Billing General → pick QA_Mob_Party010 → save → Ledger is not saved (KB says no alert appears; record whether any mes…', { tag: ['@TC_CMAS_010', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_010', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', 'QA_Mob_Party010');
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Contact Info tab if Mobile is there
  await app.clickText('Contact Info', { optional: true });
  // Non-numeric mobile
  await app.fill('#txtMobile', '98AB76');
  // Save
  await app.press('F10');
  await app.sleep(5);
  // Not saved
  await app.assertNoText('Record Saved Successfully');
  // Still on Create Party
  await app.assertVisible('#txtlegername');
  await app.screenshot('TC_CMAS_010');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Mob_Party010
  await app.fill('input[placeholder="Search here.."]', 'QA_Mob_Party010');
  await app.sleep(3);
  // QA_Mob_Party010 not listed
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Mob_Party010"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
