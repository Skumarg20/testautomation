// TC_MSTR_069: Create a customer ledger with only mandatory fields (name, account group Sundry Debtors, station if enabled) and Save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-02 (KB careportal_enriched_v5.csv#5fe16050, #085d1e1b)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Ledger is created; it appears in the ledger list and in the sale bill party picker. Mandatory fields are marked with a red asterisk (*); exact set UNVERIFIED
// Destructive: yes
// spec-hash: 344c3827b1be0e53
import { test, expect } from '../../lib/fixtures';

test('Create a customer ledger with only mandatory fields (name, account group Sundry… → in QA Billing General → save → Ledger is created; it appears in the ledger list and in the sale bill…', { tag: ['@TC_MSTR_069', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_069', createsData: true });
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
  // Heading Create Party
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Create Party")]');
  await app.fill('#txtlegername', 'QA_Cust_069_{now}');
  await app.readValue('#txtlegername', 'pty');
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  // Mobile
  await app.fill('#txtMobile', '{{mobile}}');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Form stays on Create Party, cleared
  await app.assertValue('#txtlegername', '');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Cust_069_{now}');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust_069_{now}"]]');
  // Station Others
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust_069_{now}"]][contains(.,"Others")]', { optional: true });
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
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Cust_069_{now}', { insideModal: true });
  await app.sleep(2.5);
  // party offered
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Cust_069_{now}"]');
  await app.screenshot('TC_MSTR_069');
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
    await app.fill('input[placeholder="Search here.."]', 'QA_Cust_069_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust_069_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust_069_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
