// TC_CMAS_009: Duplicate Alternate code blocks the ledger save even when duplicate names are allowed
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Ledger Name Duplicate allowed? = Yes; Ledger Alias? = Yes (shows the alternate code field)
//   - Data: ledger QA_Alias_1 with Alternate code QAALT1
//   - Manual steps: create QA_Alias_2 with Alternate code QAALT1 -> Save
//   - KB: ledger-flow.md#i-business-rules (16: duplicate Alternatecode always blocks); createledger.component.ts:1555
// Expected:
//   - Warning naming 'Alternate code' as already existing; the second ledger is not saved
// Destructive: yes
// spec-hash: fad150652d8fee1b
import { test, expect } from '../../lib/fixtures';

test('Duplicate Alternate code blocks the ledger save even when duplicate names are a… → in QA Billing General → Warning naming \'Alternate code\' as already existing; the second ledge…', { tag: ['@TC_CMAS_009', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_009', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Ledger Name Duplicate allowed? = Yes', 'Ledger Alias? = Yes'] });
  // Precondition: Ledger Name Duplicate allowed? = Yes
  await app.ensureSetting('Ledger Name Duplicate allowed? = Yes', { optionalEnv: true });
  // Precondition: Ledger Alias? = Yes
  await app.ensureSetting('Ledger Alias? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Ledger Name Duplicate allowed? = Yes');
  await app.setSetting('Ledger Alias? = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_Alias1_009_{now}');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  await app.fill('#txtMobile', '{{mobile}}');
  // Alternate code
  await app.fill('xpath=//label[contains(normalize-space(),"Alternate")]/following::input[1]', 'QAALT009');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_Alias2_009_{now}');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  await app.fill('#txtMobile', '{{mobile}}');
  // Alternate code
  await app.fill('xpath=//label[contains(normalize-space(),"Alternate")]/following::input[1]', 'QAALT009');
  await app.press('F10');
  await app.sleep(2);
  // Alternate code exists warning
  await app.waitText('already exist');
  await app.screenshot('TC_CMAS_009');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Alias');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Alias1_009_{now}"]]');
  // second not saved
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Alias2_009_{now}"]]');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Ledger list (Alt+L)
    await app.press('Alt+l', { optional: true });
    await app.waitText('Ledger Master', { optional: true });
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Alias1_009_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Alias1_009_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Alias1_009_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
