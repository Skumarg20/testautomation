// TC_CMAS_008: Ledger Name Duplicate allowed? = No refuses the same name with a 'Ledger name' warning
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, settings, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ledger Name Duplicate allowed? = No
//   - Data: ledger QA_Dup_Party exists
//   - Manual steps: Ledger -> Create -> name 'qa_dup_party' (other case) -> Save
//   - KB: createledger.component.ts:1555 validate (case-insensitive compare, alert text starts 'Ledger name'); Ledger.cs:475 server check name + account group
// Expected:
//   - Warning naming 'Ledger name' as already existing; the ledger is not saved
// Destructive: yes
// spec-hash: 9db456f43271b102
import { test, expect } from '../../lib/fixtures';

test('Ledger Name Duplicate allowed? = No refuses the same name with a \'Ledger name\'… → in QA Billing General → Warning naming \'Ledger name\' as already existing; the ledger is not s…', { tag: ['@TC_CMAS_008', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_008', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Ledger Name Duplicate allowed? = No'] });
  // Precondition: Ledger Name Duplicate allowed? = No
  await app.ensureSetting('Ledger Name Duplicate allowed? = No', { optionalEnv: true });
  await app.setSetting('Ledger Name Duplicate allowed? = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Party name
  await app.fill('#txtlegername', 'QA_Dup_Party_008_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  // Mobile
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Party name
  await app.fill('#txtlegername', 'qa_dup_party_008_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  // Mobile
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Save the lower-case duplicate
  await app.press('F10');
  await app.sleep(2);
  // 'Ledger Name Already Exist' warning
  await app.waitText('Already Exist');
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_CMAS_008');
  // Close without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  // Discard? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search qa_dup_party_008
  await app.fill('input[placeholder="Search here.."]', 'qa_dup_party_008');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party_008_{now}"]]');
  // No lower-case copy
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="qa_dup_party_008_{now}"]]');
  await app.cleanup(async () => {
    // Search QA_Dup_Party_008_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_Dup_Party_008_{now}');
    await app.sleep(3);
    // Delete QA_Dup_Party_008_{now} (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party_008_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
