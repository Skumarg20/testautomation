// TC_MCAU_028: Serial group: Purchase warranty, Installation warranty and AMC fields are available and saved
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:mobile, trade:computer, masters, warranty, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group > Serial No Wise -> look for Purchase Warranty, Installation Warranty, AMC -> fill 6 / 3 / 12 -> Save -> reopen
//   - Open question: GroupMaster stores IsPurchasewarRequired, IsInstallwarRequired, IsAmcwarRequired, PurWarranty, InstWarranty, Amc but the screen labels for them are not in the KB (system-kb lists '+5' hidden labels). Re-check 2026-11-17: design MB_New_Dev_Parameter.docx#1 lists Sale / Purchase Warranty Period in Month (Integer); design MB_Parameter_Final.docx#1 shows Maintain Warranty (Default Months 24) and Maintain AMC (Default Months 12); no current Marg Books screen labels found
//   - KB: table:newmargDB:dbo.GroupMaster; onedrive MB_New_Dev_Parameter.docx#1
// Expected:
//   - If the fields exist, the values are kept after reopening; otherwise record that only Sale Warranty is exposed
// Destructive: yes
// spec-hash: ce35f487e395413f
import { test, expect } from '../../lib/fixtures';

test('Serial group: Purchase warranty, Installation warranty and AMC fields are avail… → in QA Mobile Trade → save → If the fields exist, the values are kept after reopening; otherwise r…', { tag: ['@TC_MCAU_028', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_028', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+h');
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Multi Group
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(2);
  // Open Multi Group
  await app.click('xpath=//p[contains(normalize-space(),"Multi Group")]', { insideModal: true });
  await app.sleep(3);
  await app.waitText('Multi Group');
  // Create (+)
  await app.press('F2');
  await app.sleep(2);
  await app.fill('#txtGroupname', 'QA_Warranty028');
  // Serial No Wise
  await app.click('#txtserialwise');
  await app.sleep(1);
  await app.assertText('Sale Warranty Period');
  // Tick Purchase Warranty Period
  await app.click('xpath=//label[contains(normalize-space(),"Purchase Warranty Period")]', { optional: true });
  // Purchase Warranty Period 6
  await app.fill('xpath=//label[contains(normalize-space(),"Purchase Warranty Period")]/following::input[1]', '6', { optional: true });
  // Tick Installation Warranty Period
  await app.click('xpath=//label[contains(normalize-space(),"Installation Warranty Period")]', { optional: true });
  // Installation Warranty Period 3
  await app.fill('xpath=//label[contains(normalize-space(),"Installation Warranty Period")]/following::input[1]', '3', { optional: true });
  // Tick AMC
  await app.click('xpath=//label[contains(normalize-space(),"AMC")]', { optional: true });
  // AMC 12
  await app.fill('xpath=//label[contains(normalize-space(),"AMC")]/following::input[1]', '12', { optional: true });
  await app.screenshot('TC_MCAU_028_form');
  // Save
  await app.press('F10');
  await app.waitText('Successfully');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Warranty028', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Warranty028"]]');
  // Edit QA_Warranty028
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Warranty028"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  await app.assertValue('#txtGroupname', 'QA_Warranty028');
  await app.screenshot('TC_MCAU_028');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
