// TC_CHEM_012: Save a customer with DL No. and DL expiry; values reload on edit
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, ledger, drug-licence, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: D.L. No. Required? = Yes
//   - Data: QA_DL_PARTY under Sundry Debtors, DL No. 'QA-20B-0001', DL expiry one year ahead
//   - KB: table dbo.LedgerMaster columns DLNoHeading, DLNo, DLExpiryDate
// Expected:
//   - Record saved; reopening the ledger shows the same DL No. and DL expiry date
// Destructive: yes
// spec-hash: a834e1c2be327226
import { test, expect } from '../../lib/fixtures';

test('Save a customer with DL No. and DL expiry; values reload on edit → in QA Pharma Distribution → pick QA_DL012_ → save → Record saved; reopening the ledger shows the same DL No. and DL expir…', { tag: ['@TC_CHEM_012', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_012', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['D.L. No. Required? = Yes'] });
  // Precondition: D.L. No. Required? = Yes
  await app.ensureSetting('D.L. No. Required? = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_DL012_{now}');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Licence Info tab
  await app.clickText('Licence Info');
  await app.sleep(2);
  // DL. No.
  await app.fill('xpath=//label[contains(normalize-space(),"DL. No.")]/following::input[1]', 'QA-20B-0001');
  // Exp. Date
  await app.fill('xpath=//label[contains(normalize-space(),"Exp")]/following::input[1]', '24/11/2027');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_DL012_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL012_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL012_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_DL012_{now}');
  await app.clickText('Licence Info');
  await app.sleep(2);
  await app.assertValue('xpath=//label[contains(normalize-space(),"DL. No.")]/following::input[1]', 'QA-20B-0001');
  await app.assertValue('xpath=//label[contains(normalize-space(),"Exp")]/following::input[1]', '24/11/2027');
  await app.screenshot('TC_CHEM_012');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
