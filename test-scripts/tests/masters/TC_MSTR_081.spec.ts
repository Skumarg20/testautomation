// TC_MSTR_081: Create a second ledger with the same name as an existing one
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-14 (KB jira_vectordb.csv#b024d6a9 (hint only))
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - UNVERIFIED: duplicate allowed or blocked unknown. A Jira item mentions removing spaces in the ledger master table for a second customer, hinting at trimming/duplicate handling
// Destructive: yes
// spec-hash: 291339e240fa14dd
import { test, expect } from '../../lib/fixtures';

test('Create a second ledger with the same name as an existing one → in QA Billing General → pick QA_Dup_081_ → save → UNVERIFIED: duplicate allowed or blocked unknown. A Jira item mention…', { tag: ['@TC_MSTR_081', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_081', createsData: true });
  await app.useCompany('QA Billing General');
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
  // Party Name
  await app.fill('#txtlegername', 'QA_Dup_081_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_Dup_081_{now}');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob1' });
  await app.press('F10');
  // Ledger Already Exists!
  await app.waitText('Already Exists');
  await app.sleep(2);
  // upper case
  await app.fill('#txtlegername', 'QA_DUP_081_{now}');
  await app.press('F10');
  // case-blind
  await app.waitText('Already Exists');
  await app.screenshot('TC_MSTR_081');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Dup_081_{now}');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_081_{now}"]]');
  // exactly one row
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[@col-id="LedgerName"]])[2]');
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
    await app.fill('input[placeholder="Search here.."]', 'QA_Dup_081_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_081_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_081_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
