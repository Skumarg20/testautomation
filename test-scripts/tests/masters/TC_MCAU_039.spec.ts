// TC_MCAU_039: Delete an unused Multi Group after confirmation
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:mobile, trade:computer, trade:automobile, masters, delete, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: a group not used by any item
//   - Manual steps: Multi Group list -> Delete -> confirm
//   - KB: item-and-pricing-masters.md 6.8 (confirms, marks every parameter ActionType D / isdelete 1, posts the group with ActionType D)
// Expected:
//   - Confirmation is asked; after Yes the group disappears from the list and from the item Groups picker
// Destructive: yes
// spec-hash: d1dd2d770c5f142c
import { test, expect } from '../../lib/fixtures';

test('Delete an unused Multi Group after confirmation → in QA Mobile Trade → pick QA_TmpDel_039_ → pick QA_Size → save → Confirmation is asked; after Yes the group disappears from the list a…', { tag: ['@TC_MCAU_039', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_039', createsData: true });
  await app.useCompany('QA Mobile Trade');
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
  await app.fill('#txtGroupname', 'QA_TmpDel_039_{now}');
  // Parameter Wise
  await app.click('#txtisParameter', { optional: true });
  // Parameter 1
  await app.fill('xpath=(//input[starts-with(@id,"txtparamname")])[1]', 'QA_Size');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_TmpDel_039_{now}"]]');
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_TmpDel_039_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  // Confirmation asked
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_TmpDel_039_{now}"]]');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Deleted group not offered
  await app.assertNoText('QA_TmpDel_039_{now}');
  await app.screenshot('TC_MCAU_039');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
