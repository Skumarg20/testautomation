// TC_MSTR_092: A ledger created in company A does not appear in company B's ledger list or party picker
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-25 (CODE module MargBooks.LedgerAPI; rule UNVERIFIED (see auth.md CO-07, Q8))
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - UNVERIFIED live; test idea: create in A, switch company, search by unique name. The API module serving this is MargBooks.LedgerAPI
// Destructive: yes
// spec-hash: 2ec04290cda73369
import { test, expect } from '../../lib/fixtures';

test('A ledger created in company A does not appear in company B\'s ledger list or par… → in QA GST Billing General → save → UNVERIFIED live; test idea: create in A, switch company, search by un…', { tag: ['@TC_MSTR_092', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_092', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  await app.fill('#txtlegername', 'QA_Iso_092_{now}');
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
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Iso_092_{now}');
  await app.sleep(3);
  // Company A: found
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Iso_092_{now}"]]');
  // Company B
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Iso_092_{now}');
  await app.sleep(3);
  // Company B: not in list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Iso_092_{now}"]]');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter', { optional: true });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search the party
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Iso_092_{now}', { insideModal: true });
  await app.sleep(2.5);
  // party NOT offered
  await app.assertNotVisible('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Iso_092_{now}"]');
  await app.screenshot('TC_MSTR_092');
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
    await app.useCompany('QA GST Billing General');
    // Ledger list (Alt+L)
    await app.press('Alt+l', { optional: true });
    await app.waitText('Ledger Master', { optional: true });
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Iso_092_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Iso_092_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Iso_092_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
