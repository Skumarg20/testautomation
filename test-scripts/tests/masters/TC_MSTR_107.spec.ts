// TC_MSTR_107: New party (own data), On Account, opening balance 1234.50 Dr, save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/opening-balance-entry.md OB-01 (KB #ae4f03c8; LIVE)
//   - Group: J18 Opening balance entry
// Expected:
//   - "Record saved successfully."; Opening Balance list shows the party with "1,234.500 Dr"
// Destructive: yes
// spec-hash: a47b2886ac6c0613
import { test, expect } from '../../lib/fixtures';

test('New party (own data), On Account, opening balance 1234.50 Dr, save → in QA Garment → pick QA_OB_Dr_107 → save → "Record saved successfully."; Opening Balance list shows the party wi…', { tag: ['@TC_MSTR_107', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_107', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Opening Balance
  await app.fill('input[placeholder="Type to search"]', 'Opening Balance', { insideModal: true, note: 'Menu search: Opening Balance' });
  await app.sleep(2);
  // Open Opening Balance / Ledger
  await app.click('xpath=//p[contains(normalize-space(),"Opening Balance / Ledger")]', { insideModal: true, note: 'Open Opening Balance / Ledger' });
  await app.sleep(3);
  await app.waitText('Opening Balance');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Party name
  await app.fill('#txtlegername', 'QA_OB_Dr_107');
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
  await app.select('#ddlBalancingMethod', 'On Account');
  // Opening Balance
  await app.fill('#txtOpeningBalance', '1234.50', { note: 'Opening Balance' });
  await app.select('#ddlIsDebitCredit', 'Dr');
  // F10 Save
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // No bill-wise Opening Balance window (On Account)
  await app.assertNoText('Bill No', { note: 'No bill-wise Opening Balance window (On Account)' });
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_OB_Dr_107');
  await app.sleep(3);
  // Row: Station Others, Balance 1,234.500 Dr
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_OB_Dr_107")][contains(.,"Others")][contains(.,"1,234.500 Dr")]', { note: 'Row: Station Others, Balance 1,234.500 Dr' });
  await app.screenshot('TC_MSTR_107');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_OB_Dr_107
    await app.fill('input[placeholder="Search here.."]', 'QA_OB_Dr_107');
    await app.sleep(3);
    // Click the QA_OB_Dr_107 row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_OB_Dr_107"]]');
    // Delete QA_OB_Dr_107
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_OB_Dr_107"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA_OB_Dr_107 gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_OB_Dr_107"]]');
  });
});
