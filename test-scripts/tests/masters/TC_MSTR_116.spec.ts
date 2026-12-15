// TC_MSTR_116: Delete own party with an opening balance only
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/opening-balance-entry.md OB-10 (LIVE)
//   - Group: J18 Opening balance entry
// Expected:
//   - "Record deleted successfully."
// Destructive: yes
// spec-hash: 186545aa2df02234
import { test, expect } from '../../lib/fixtures';

test('Delete own party with an opening balance only → in QA Garment → pick QA_OB_Del_116_ → save → "Record deleted successfully."', { tag: ['@TC_MSTR_116', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_116', createsData: true });
  await app.useCompany('QA Garment');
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
  await app.fill('#txtlegername', 'QA_OB_Del_116_{now}');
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
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  // Opening balance
  await app.fill('#txtOpeningBalance', '500', { note: 'Opening balance' });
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
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Opening
  await app.fill('input[placeholder="Type to search"]', 'Opening', { insideModal: true });
  await app.sleep(2);
  // Open Master / Opening Balance / Ledger
  await app.click('xpath=//p[normalize-space()="Master / Opening Balance / Ledger"]', { insideModal: true, note: 'Open Master / Opening Balance / Ledger' });
  await app.waitText('Opening');
  await app.sleep(2);
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_OB_Del_116_{now}');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_OB_Del_116_{now}"]]');
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_OB_Del_116_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Record deleted successfully');
  await app.sleep(2);
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_OB_Del_116_{now}"]]');
  await app.screenshot('TC_MSTR_116');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
