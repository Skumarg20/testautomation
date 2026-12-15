// TC_MCAU_026: Serial group: Sale Warranty Period (Month) accepts a number and is saved
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:mobile, trade:computer, masters, warranty, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group > edit 'Mobile Setup' -> Sale Warranty Period (Month) = 12 -> Save -> reopen
//   - KB: careportal:307993 ('Sale Warranty Period (Month)' numeric); GroupMaster columns Warranty, IsSalewarRequired (table:newmargDB:dbo.GroupMaster)
// Expected:
//   - Value 12 is kept after reopening
// Destructive: yes
// spec-hash: 9759ce5944fb1c8e
import { test, expect } from '../../lib/fixtures';

test('Serial group: Sale Warranty Period (Month) accepts a number and is saved → in QA Mobile Trade → save → Value 12 is kept after reopening', { tag: ['@TC_MCAU_026', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_026', createsData: true });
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
  await app.fill('input[placeholder="Search here.."]', 'Mobile Setup', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="Mobile Setup"]]');
  // Edit Mobile Setup
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="Mobile Setup"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Sale Warranty Period (Month) 12
  await app.fill('xpath=//label[contains(normalize-space(),"Sale Warranty Period")]/following::input[1]', '12');
  // Save / Update
  await app.press('F10');
  // Success message
  await app.waitText('Successfully');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'Mobile Setup', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="Mobile Setup"]]');
  // Edit again
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="Mobile Setup"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Kept after reopening
  await app.assertValue('xpath=//label[contains(normalize-space(),"Sale Warranty Period")]/following::input[1]', '12');
  await app.screenshot('TC_MCAU_026');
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
