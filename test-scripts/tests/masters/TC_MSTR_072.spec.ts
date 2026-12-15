// TC_MSTR_072: Create a ledger from the sale bill: Sale > Bill > Party Name > Select Party > Create
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-05 (KB careportal_enriched_v5.csv#f680f130)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - "Create Ledger" window opens; after save the new ledger is selected on the bill
// Destructive: yes
// spec-hash: 4893a1f80406f576
import { test, expect } from '../../lib/fixtures';

test('Create a ledger from the sale bill: Sale > Bill > Party Name > Select Party > C… → in QA Billing General → save → "Create Ledger" window opens; after save the new ledger is selected o…', { tag: ['@TC_MSTR_072', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_072', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create in party list
  await app.press('F2', { target: 'input#SearchBox' });
  // window over the bill
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_BillCust_072_{now}', { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_BillCust_072_{now}', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#SearchBox', optional: true });
  await app.sleep(3);
  // new ledger in Party Name
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_BillCust_072_{now}');
  await app.screenshot('TC_MSTR_072');
  await app.cleanup(async () => {
    await app.click('#aControlRoomSetting', { optional: true });
    await app.waitText('Sale Bill Setting', { optional: true });
    // Ask Party back to Don't Ask
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask', { optional: true });
    await app.sleep(2);
    await app.press('Escape');
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_BillCust_072_{now}');
  await app.sleep(3);
  // listed in Ledger Master
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BillCust_072_{now}"]]');
  await app.cleanup(async () => {
    // Ledger list (Alt+L)
    await app.press('Alt+l', { optional: true });
    await app.waitText('Ledger Master', { optional: true });
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_BillCust_072_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BillCust_072_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BillCust_072_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
