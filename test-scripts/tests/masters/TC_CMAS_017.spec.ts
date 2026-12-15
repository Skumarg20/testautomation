// TC_CMAS_017: Change ledger Balancing Method from Bill by Bill to On Account
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: party QA_BBB_Party with Balancing Method Bill By Bill
//   - Manual steps: Ledger -> select QA_BBB_Party -> F3 -> Balancing Method 'On Account' -> Update
//   - KB: careportal:308672
// Expected:
//   - Ledger updated; reopening shows On Account
// Destructive: yes
// spec-hash: 81cc7b2e9e07b447
import { test, expect } from '../../lib/fixtures';

test('Change ledger Balancing Method from Bill by Bill to On Account → in QA Billing General → pick QA_BBB017_ → save → Ledger updated; reopening shows On Account', { tag: ['@TC_CMAS_017', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_017', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('#txtlegername', 'QA_BBB017_{now}');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Balancing Method = Bill By Bill
  await app.select('xpath=//label[contains(normalize-space(),"Balancing Method")]/following::select[1]', 'Bill By Bill');
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_BBB017_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BBB017_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BBB017_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_BBB017_{now}');
  await app.assertValue('xpath=//label[contains(normalize-space(),"Balancing Method")]/following::select[1]', 'Bill By Bill');
  // On Account
  await app.select('xpath=//label[contains(normalize-space(),"Balancing Method")]/following::select[1]', 'On Account');
  // F10 Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_BBB017_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BBB017_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BBB017_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_BBB017_{now}');
  // Reopen shows On Account
  await app.assertValue('xpath=//label[contains(normalize-space(),"Balancing Method")]/following::select[1]', 'On Account');
  await app.screenshot('TC_CMAS_017');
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
