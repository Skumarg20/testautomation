// TC_MSTR_089: Opening balance on the ledger shows in the ledger report / trial balance
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-22 (KB careportal_enriched_v5.csv#82cf84c4 (field exists); reconciliation UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Opening balance is reflected in the ledger balance. Report path and figure format UNVERIFIED
// Destructive: yes
// spec-hash: 855bea2c86594d90
import { test, expect } from '../../lib/fixtures';

test('Opening balance on the ledger shows in the ledger report / trial balance → in QA Billing General → pick QA_OB_089_ → save → Opening balance is reflected in the ledger balance. Report path and f…', { tag: ['@TC_MSTR_089', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_089', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('#txtlegername', 'QA_OB_089_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  // Opening balance 1500
  await app.fill('#txtOpeningBalance', '1500', { note: 'Opening balance 1500' });
  // Dr
  await app.select('#ddlIsDebitCredit', 'Dr');
  // Mobile
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Save: bill-by-bill Opening Balance window opens
  await app.press('F10', { note: 'Save: bill-by-bill Opening Balance window opens' });
  await app.waitText('Bill Value Total');
  await app.sleep(1);
  // Save the opening bill row
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Save the party
  await app.click('#btn-Save');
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
  // Search QA_OB_089_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_OB_089_{now}');
  await app.sleep(3);
  // Balance 1,500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_OB_089_{now}"]][.//div[contains(normalize-space(),"1,500.00") or contains(normalize-space(),"1500.00")]]', { note: 'Balance 1,500.00' });
  // Dr
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_OB_089_{now}"]][.//div[contains(normalize-space(),"Dr")]]');
  await app.screenshot('TC_MSTR_089');
  await app.cleanup(async () => {
    // Search QA_OB_089_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_OB_089_{now}');
    await app.sleep(3);
    // Delete QA_OB_089_{now} (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_OB_089_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
