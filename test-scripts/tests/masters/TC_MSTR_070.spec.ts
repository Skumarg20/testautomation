// TC_MSTR_070: Create a supplier ledger with account group Sundry Creditors
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-03 (KB vimeo_transcripts_hinglish_english.csv#45d0f78f, careportal_enriched_v5.csv#085d1e1b)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Ledger saved under Sundry Creditors and selectable in a purchase bill
// Destructive: yes
// spec-hash: c78bd9e72ae03f7f
import { test, expect } from '../../lib/fixtures';

test('Create a supplier ledger with account group Sundry Creditors → in QA Billing General → save → open Purchase Bill → Ledger saved under Sundry Creditors and selectable in a purchase bill', { tag: ['@TC_MSTR_070', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_070', createsData: true });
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
  await app.fill('#txtlegername', 'QA_Supp_070_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Account Group
  await app.click('#drpAccountGroup');
  await app.press('Control+a');
  await app.press('S');
  await app.press('u');
  await app.press('n');
  await app.press('d');
  await app.press('r');
  await app.press('y');
  await app.press(' ');
  await app.press('C');
  await app.press('r');
  await app.sleep(2.5);
  // Sundry Creditors
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Sundry Creditors"]');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Sundry Creditors');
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
  // Search QA_Supp_070_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_Supp_070_{now}');
  await app.sleep(3);
  // Ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Supp_070_{now}"]]');
  // Edit/F3 on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Supp_070_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Supp_070_{now}');
  await app.assertValue('#drpAccountGroup', 'Sundry Creditors');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('purchase_bill');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supp_070_{now}', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supp_070_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // supplier picked on purchase bill
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supp_070_{now}');
  await app.screenshot('TC_MSTR_070');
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
    await app.fill('input[placeholder="Search here.."]', 'QA_Supp_070_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Supp_070_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Supp_070_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
