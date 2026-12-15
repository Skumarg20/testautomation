// TC_GARM_026: Multi Group list add, edit, delete and search/reset work without blank rows (MBC-18959)
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:garment, masters, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group list -> create QA_Tmp2 -> search 'QA_Tmp2' -> reset -> edit -> delete
//   - KB: jira:MBC-18959 (verify Group Master add, edit, delete, search/reset without blank rows or console errors)
// Expected:
//   - Groups display correctly; search filters, reset restores the list; no blank rows
// Destructive: yes
// spec-hash: a69dacb820376229
import { test, expect } from '../../lib/fixtures';

test('Multi Group list add, edit, delete and search/reset work without blank rows (MB… → in QA Garment → pick QA_Tmp2_026_ → save → Groups display correctly; search filters, reset restores the list; no…', { tag: ['@TC_GARM_026', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_026', createsData: true });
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
  await app.fill('#txtGroupname', 'QA_Tmp2_026_{now}');
  // Parameter Wise
  await app.click('#txtisParameter', { optional: true });
  // Parameter 1
  await app.fill('xpath=(//input[starts-with(@id,"txtparamname")])[1]', 'QA_Size');
  await app.press('Enter');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Tmp2_026_{now}');
  await app.sleep(2);
  // Search shows the group
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp2_026_{now}"]]');
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', '');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp2_026_{now}"]]');
  // Edit
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp2_026_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(2);
  // Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp2_026_{now}"]]');
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp2_026_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Gone after delete
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp2_026_{now}"]]');
  // No blank rows
  await app.assertNotVisible('xpath=//div[@role="row" and not(normalize-space())]');
  await app.screenshot('TC_GARM_026');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
