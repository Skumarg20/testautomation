// TC_MSTR_074: Search the ledger list for a just-created ledger name
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-07 (KB vimeo_transcripts_hinglish_english.csv#f2666820 (search then Enter shows the ledger); rule UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Ledger found. Search behaviour (prefix or contains, case) UNVERIFIED
// Destructive: yes
// spec-hash: 2e305a120f8477b7
import { test, expect } from '../../lib/fixtures';

test('Search the ledger list for a just-created ledger name → in QA Billing General → pick QA_Cust074 → save → Ledger found. Search behaviour (prefix or contains, case) UNVERIFIED', { tag: ['@TC_MSTR_074', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_074', createsData: true });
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
  // Party name
  await app.fill('#txtlegername', 'QA_Cust074');
  // Group Sundry Debtors (default)
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // F10 Save
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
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
  // Search QA_Cust074
  await app.fill('input[placeholder="Search here.."]', 'QA_Cust074');
  await app.sleep(3);
  // Match moved to the top
  await app.assertVisible('xpath=(//div[@role="row"][@row-index="0"])[1][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]');
  await app.fill('input[placeholder="Search here.."]', 'Cust074');
  await app.sleep(3);
  // Partial search finds it
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]');
  await app.fill('input[placeholder="Search here.."]', 'qa_cust074');
  await app.sleep(3);
  // Lower-case search finds it
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]');
  await app.screenshot('TC_MSTR_074_search');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]');
  // Open (Edit)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // That ledger opens
  await app.assertValue('#txtlegername', 'QA_Cust074');
  await app.screenshot('TC_MSTR_074');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_Cust074
    await app.fill('input[placeholder="Search here.."]', 'QA_Cust074');
    await app.sleep(3);
    // Click the QA_Cust074 row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]');
    // Delete QA_Cust074
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA_Cust074 gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust074"]]');
  });
});
