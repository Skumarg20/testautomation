// TC_MSTR_083: Delete a ledger that has no transactions
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-16 (KB careportal_enriched_v5.csv#f6bd22bb (process exists; steps truncated in the chunk))
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Ledger removed from the list. Confirmation dialog text UNVERIFIED
// Destructive: yes
// spec-hash: e8316d21ee85d404
import { test, expect } from '../../lib/fixtures';

test('Delete a ledger that has no transactions → in QA Billing General → pick QA_Del_083_ → save → Ledger removed from the list. Confirmation dialog text UNVERIFIED', { tag: ['@TC_MSTR_083', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_083', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Del_083_{now}');
  await app.click('#drpAccountGroup');
  await app.press('Control+A');
  await app.press('E');
  await app.press('x');
  await app.press('p');
  await app.press('e');
  await app.press('n');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(2);
  // Save the ledger
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Del_083_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_Del_083_{now}');
  await app.sleep(3);
  // Listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Del_083_{now}"]]');
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Del_083_{now}"]]');
  // Delete on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Del_083_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  // Confirmation dialog
  await app.waitText('Are you sure you want to delete the selected Record?');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(2);
  await app.screenshot('TC_MSTR_083');
  // Search QA_Del_083_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_Del_083_{now}');
  await app.sleep(3);
  // Ledger no longer listed
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Del_083_{now}"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
