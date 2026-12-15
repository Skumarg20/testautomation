// TC_CMAS_023: Set a party Credit Limit from Others > Credit Limit > Add Details
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: party QA_Credit_Party
//   - Manual steps: Ledger -> QA_Credit_Party -> Edit -> Others tab -> Credit Limit -> Add Details -> Limit window: amount 5000 -> save -> Update
//   - KB: careportal:307274
// Expected:
//   - Ledger updated; reopening the Limit window shows 5000
// Destructive: yes
// spec-hash: df097d874cc3886c
import { test, expect } from '../../lib/fixtures';

test('Set a party Credit Limit from Others > Credit Limit > Add Details → in QA Billing General → pick QA_Credit_Party023 → save → Ledger updated; reopening the Limit window shows 5000', { tag: ['@TC_CMAS_023', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_023', createsData: true });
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
  await app.fill('#txtlegername', 'QA_Credit_Party023');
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
  // Search QA_Credit_Party023
  await app.fill('input[placeholder="Search here.."]', 'QA_Credit_Party023');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]');
  // Edit (F3)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Others tab
  await app.clickText('Others');
  await app.sleep(1);
  // Credit Limit + Add Details
  await app.clickText('Add Details');
  await app.sleep(2);
  // Credit Limit 5000
  await app.fill('xpath=(//ngb-modal-window)[last()]//label[contains(normalize-space(),"Credit Limit")]/following::input[1]', '5000', { insideModal: true });
  // Action Only Indicate
  await app.select('#CreditLimitAction', 'Only Indicate');
  // Update the window
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Update") or contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(2);
  // F10 Update ledger
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Credit_Party023
  await app.fill('input[placeholder="Search here.."]', 'QA_Credit_Party023');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]');
  // Edit (F3)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  await app.clickText('Others');
  await app.sleep(1);
  await app.clickText('Add Details');
  await app.sleep(2);
  await app.assertValue('xpath=(//ngb-modal-window)[last()]//label[contains(normalize-space(),"Credit Limit")]/following::input[1]', '5000');
  await app.assertValue('#CreditLimitAction', 'Only Indicate');
  await app.screenshot('TC_CMAS_023');
  await app.press('Escape');
  await app.sleep(1);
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
    // Search QA_Credit_Party023
    await app.fill('input[placeholder="Search here.."]', 'QA_Credit_Party023');
    await app.sleep(3);
    // Click the QA_Credit_Party023 row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]');
    // Delete QA_Credit_Party023
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA_Credit_Party023 gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Credit_Party023"]]');
  });
});
