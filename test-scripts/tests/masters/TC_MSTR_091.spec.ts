// TC_MSTR_091: Each trade account (chemist, pharma, retail, grocery) can create a ledger
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-24 (UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - UNVERIFIED: labels and mandatory fields (e.g. Station, GSTIN, drug licence) may differ by trade
// Destructive: yes
// spec-hash: b0e2ee91b908d8bd
import { test, expect } from '../../lib/fixtures';

test('Each trade account (chemist, pharma, retail, grocery) can create a ledger → in QA Chemist → save → in QA Pharma Distribution → UNVERIFIED: labels and mandatory fields (e.g. Station, GSTIN, drug li…', { tag: ['@TC_MSTR_091', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_091', createsData: true });
  await app.useCompany('QA Chemist');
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
  await app.fill('#txtlegername', 'QA_Led091_1');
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
  await app.screenshot('TC_MSTR_091_1_form');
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
  // Search QA_Led091_1
  await app.fill('input[placeholder="Search here.."]', 'QA_Led091_1');
  await app.sleep(3);
  // QA_Led091_1 saved in QA Chemist
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_1"]]');
  // Click the QA_Led091_1 row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_1"]]');
  // Delete QA_Led091_1
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_1"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Switch company and repeat
  await app.useCompany('QA Pharma Distribution');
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
  await app.fill('#txtlegername', 'QA_Led091_2');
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
  await app.screenshot('TC_MSTR_091_2_form');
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
  // Search QA_Led091_2
  await app.fill('input[placeholder="Search here.."]', 'QA_Led091_2');
  await app.sleep(3);
  // QA_Led091_2 saved in QA Pharma Distribution
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_2"]]');
  // Click the QA_Led091_2 row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_2"]]');
  // Delete QA_Led091_2
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_2"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Switch company and repeat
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
  await app.fill('#txtlegername', 'QA_Led091_3');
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
  await app.screenshot('TC_MSTR_091_3_form');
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
  // Search QA_Led091_3
  await app.fill('input[placeholder="Search here.."]', 'QA_Led091_3');
  await app.sleep(3);
  // QA_Led091_3 saved in QA Billing General
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_3"]]');
  // Click the QA_Led091_3 row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_3"]]');
  // Delete QA_Led091_3
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_3"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Switch company and repeat
  await app.useCompany('QA Grocery');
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
  await app.fill('#txtlegername', 'QA_Led091_4');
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
  await app.screenshot('TC_MSTR_091_4_form');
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
  // Search QA_Led091_4
  await app.fill('input[placeholder="Search here.."]', 'QA_Led091_4');
  await app.sleep(3);
  // QA_Led091_4 saved in QA Grocery
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_4"]]');
  // Click the QA_Led091_4 row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_4"]]');
  // Delete QA_Led091_4
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Led091_4"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
