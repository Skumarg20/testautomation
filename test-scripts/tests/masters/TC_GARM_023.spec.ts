// TC_GARM_023: Delete a parameter from a group and Update - it is really removed (MBC-4487)
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: group QA_Tmp with parameters Size and Fit, no items linked
//   - Manual steps: Edit group -> trash on Fit -> Update -> reopen the group
//   - KB: jira:MBC-4487 (Deleted Parameter not removed from the group in multi group - Done)
// Expected:
//   - Fit is no longer in the group's parameter grid
// Destructive: yes
// spec-hash: 1bda468087e2b550
import { test, expect } from '../../lib/fixtures';

test('Delete a parameter from a group and Update - it is really removed (MBC-4487) → in QA Garment → pick QA_Tmp_023_ → pick QA_Size → pick QA_Fit → save → Fit is no longer in the group\'s parameter grid', { tag: ['@TC_GARM_023', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_023', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Multi Group
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / Multi Group
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true });
  await app.waitText('Multi Group');
  await app.sleep(2);
  // Create
  await app.press('F2');
  await app.sleep(2);
  // Group Name
  await app.fill('#txtGroupname', 'QA_Tmp_023_{now}');
  // Parameter Wise
  await app.click('#txtisParameter', { optional: true });
  // Parameter 1
  await app.fill('xpath=(//input[starts-with(@id,"txtparamname")])[1]', 'QA_Size');
  await app.press('Enter');
  await app.sleep(1);
  // Parameter 2
  await app.fill('xpath=(//input[starts-with(@id,"txtparamname")])[2]', 'QA_Fit');
  await app.press('Enter');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp_023_{now}"]]');
  // Edit
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp_023_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(2);
  // Trash on Fit row
  await app.click('xpath=//*[self::tr or @role="row"][.//input[@value="QA_Fit"]]//*[contains(@class,"trash") or contains(@class,"delete")]');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.assertNoText('Error');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp_023_{now}"]]');
  // Edit
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp_023_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(2);
  // Size remains
  await app.assertVisible('xpath=//input[@value="QA_Size"]');
  // Fit removed
  await app.assertNotVisible('xpath=//input[@value="QA_Fit"]');
  await app.screenshot('TC_GARM_023');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp_023_{now}"]]');
    // Delete
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp_023_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
