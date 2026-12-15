// TC_CHEM_011: Ledger save blocked when the DL expiry date is invalid
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, ledger, drug-licence, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: D.L. No. Required? = Yes
//   - Data: new ledger QA_DL_PARTY, DL No. typed, DL expiry date typed as an impossible date (31/02/2027)
//   - KB: ledger-flow.md Diagram 10 (validate() blocks on 'bad DL date'); jira:MBC-14273 (invalid DL date: error when the Control Room setting is enabled, ledger saves when it is disabled); jira:MBC-14113 / MBC-549 (alert text 'Invalid DL Expiry date')
//   - Answered from KB: jira:MBC-14273 says an error message is displayed for an invalid DL date while the setting is enabled; the alert is reported as 'Invalid DL Expiry date' (MBC-14113)
// Expected:
//   - Error 'Invalid DL Expiry date' is shown and the ledger is not saved
//   - With D.L. No. Required? = No the same ledger saves successfully (jira:MBC-14273)
// Destructive: yes
// spec-hash: e0608367b38e8e26
import { test, expect } from '../../lib/fixtures';

test('Ledger save blocked when the DL expiry date is invalid → in QA Pharma Distribution → set D.L. No. Required? = Yes → save → Error \'Invalid DL Expiry date\' is shown and the ledger is not saved', { tag: ['@TC_CHEM_011', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_011', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['D.L. No. Required? = Yes'] });
  // Precondition: D.L. No. Required? = Yes
  await app.ensureSetting('D.L. No. Required? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Control Room (runner puts it back after the run)
  await app.setSetting('D.L. No. Required? = Yes');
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
  await app.fill('#txtlegername', 'QA_DL_PARTY011');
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
  // Licence Info tab
  await app.clickText('Licence Info');
  await app.sleep(1);
  // DL No.
  await app.fill('#txtDLNo', 'QA-20B-0001');
  // Exp. Date invalid
  await app.fill('xpath=//label[contains(normalize-space(),"Exp")]/following::input[1]', '31/02/2027');
  // Save
  await app.press('F10');
  await app.waitText('Invalid DL Expiry date');
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_CHEM_011_alert');
  // Close the alert
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Search QA_DL_PARTY011
  await app.fill('input[placeholder="Search here.."]', 'QA_DL_PARTY011');
  await app.sleep(3);
  // Not saved
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_PARTY011"]]');
  await app.press('Alt+h');
  await app.sleep(2);
  // Control Room (runner puts it back after the run)
  await app.setSetting('D.L. No. Required? = No');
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
  await app.fill('#txtlegername', 'QA_DL_PARTY011');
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
  // Search QA_DL_PARTY011
  await app.fill('input[placeholder="Search here.."]', 'QA_DL_PARTY011');
  await app.sleep(3);
  // Saved with D.L. No. Required? = No
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_PARTY011"]]');
  await app.screenshot('TC_CHEM_011');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_DL_PARTY011
    await app.fill('input[placeholder="Search here.."]', 'QA_DL_PARTY011');
    await app.sleep(3);
    // Click the QA_DL_PARTY011 row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_PARTY011"]]');
    // Delete QA_DL_PARTY011
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_PARTY011"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA_DL_PARTY011 gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_PARTY011"]]');
    await app.press('Alt+h');
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('D.L. No. Required? = Yes');
  });
});
