// TC_MSTR_085: Ledger name: very long, special characters (& ' / -), unicode, leading/trailing spaces
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-18 (UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - UNVERIFIED: max length and allowed set unknown. Questions Q3, Q4
// Destructive: yes
// spec-hash: 2666fa29de551e6e
import { test, expect } from '../../lib/fixtures';

test('Ledger name: very long, special characters (& \' / -), unicode, leading/trailing… → in QA Billing General → save → UNVERIFIED: max length and allowed set unknown. Questions Q3, Q4', { tag: ['@TC_MSTR_085', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_085', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // 150-character name
  await app.fill('#txtlegername', 'QA_085_LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL');
  await app.readValue('#txtlegername', 'long_name');
  await app.screenshot('TC_MSTR_085_long');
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
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Party name
  await app.fill('#txtlegername', 'QA_085_{now} A&B\'s Co/-1');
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
  await app.fill('#txtlegername', 'QA_085_{now}_राम');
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
  await app.fill('#txtlegername', '  QA_085_{now}_Sp  ');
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
  // Search QA_085_{now} A&B's Co/-1
  await app.fill('input[placeholder="Search here.."]', 'QA_085_{now} A&B\'s Co/-1');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now} A&B\'s Co/-1"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now} A&B\'s Co/-1"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Special chars kept
  await app.assertValue('#txtlegername', 'QA_085_{now} A&B\'s Co/-1');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search QA_085_{now}_राम
  await app.fill('input[placeholder="Search here.."]', 'QA_085_{now}_राम');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now}_राम"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now}_राम"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Unicode kept
  await app.assertValue('#txtlegername', 'QA_085_{now}_राम');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search QA_085_{now}_Sp
  await app.fill('input[placeholder="Search here.."]', 'QA_085_{now}_Sp');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now}_Sp"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now}_Sp"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Spaces trimmed
  await app.assertValue('#txtlegername', 'QA_085_{now}_Sp');
  await app.screenshot('TC_MSTR_085');
  await app.press('Escape');
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list (Alt+L)
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(2);
    // Search QA_085_{now} A&B's Co/-1
    await app.fill('input[placeholder="Search here.."]', 'QA_085_{now} A&B\'s Co/-1');
    await app.sleep(3);
    // Delete QA_085_{now} A&B's Co/-1 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now} A&B\'s Co/-1"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Search QA_085_{now}_राम
    await app.fill('input[placeholder="Search here.."]', 'QA_085_{now}_राम');
    await app.sleep(3);
    // Delete QA_085_{now}_राम (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now}_राम"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Search QA_085_{now}_Sp
    await app.fill('input[placeholder="Search here.."]', 'QA_085_{now}_Sp');
    await app.sleep(3);
    // Delete QA_085_{now}_Sp (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_085_{now}_Sp"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
